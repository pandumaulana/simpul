<?php

namespace App\Controllers\Api;

use App\Models\DonationModel;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class DonationController extends ResourceController
{
    protected $format = 'json';

    /** POST /api/v1/donations/create — no auth */
    public function create(): ResponseInterface
    {
        $body = $this->request->getJSON(true) ?? [];

        $amount = isset($body['amount']) ? (int) $body['amount'] : 0;
        if ($amount < 1000 || $amount > 10_000_000) {
            return $this->respond(['error' => 'invalid_amount'], 422);
        }

        $siteId = isset($body['site_id']) ? (int) $body['site_id'] : 0;
        if ($siteId < 1) {
            return $this->respond(['error' => 'site_id_required'], 422);
        }

        $orderId = sprintf('DONATE-%d-%d-%s', $siteId, time(), substr(bin2hex(random_bytes(4)), 0, 6));

        $cfg = config('Midtrans');
        \Midtrans\Config::$serverKey    = $cfg->serverKey;
        \Midtrans\Config::$isProduction = $cfg->isProduction;
        \Midtrans\Config::$isSanitized  = true;
        \Midtrans\Config::$is3ds        = true;

        $params = [
            'transaction_details' => [
                'order_id'     => $orderId,
                'gross_amount' => $amount,
            ],
            'item_details' => [[
                'id'       => 'DONATION',
                'price'    => $amount,
                'quantity' => 1,
                'name'     => 'Donasi Dukung Kami',
            ]],
        ];

        if (!empty($body['donor_name']) || !empty($body['donor_email'])) {
            $params['customer_details'] = array_filter([
                'first_name' => $body['donor_name'] ?? null,
                'email'      => $body['donor_email'] ?? null,
            ]);
        }

        try {
            $snapToken = \Midtrans\Snap::getSnapToken($params);
        } catch (\Exception $e) {
            log_message('error', 'Midtrans error: ' . $e->getMessage());
            return $this->respond(['error' => 'payment_gateway_error'], 500);
        }

        $model = new DonationModel();
        $model->insert([
            'site_id'     => $siteId,
            'article_id'  => !empty($body['article_id']) ? (int) $body['article_id'] : null,
            'order_id'    => $orderId,
            'donor_name'  => $body['donor_name'] ?? null,
            'donor_email' => $body['donor_email'] ?? null,
            'amount'      => $amount,
            'message'     => $body['message'] ?? null,
            'status'      => 'pending',
            'snap_token'  => $snapToken,
        ]);

        return $this->respond(['snap_token' => $snapToken, 'order_id' => $orderId], 201);
    }

    /** POST /api/v1/donations/notify — Midtrans webhook, no auth */
    public function notify(): ResponseInterface
    {
        $body = $this->request->getJSON(true) ?? [];

        $orderId     = $body['order_id']     ?? '';
        $statusCode  = $body['status_code']  ?? '';
        $grossAmount = $body['gross_amount'] ?? '';

        $cfg = config('Midtrans');
        $expected = hash('sha512', $orderId . $statusCode . $grossAmount . $cfg->serverKey);
        if (($body['signature_key'] ?? '') !== $expected) {
            return $this->respond(['error' => 'invalid_signature'], 403);
        }

        $transactionStatus = $body['transaction_status'] ?? '';
        $fraudStatus       = $body['fraud_status'] ?? '';

        $status = match (true) {
            $transactionStatus === 'capture' && $fraudStatus === 'accept' => 'settlement',
            $transactionStatus === 'settlement'                           => 'settlement',
            $transactionStatus === 'cancel'                               => 'cancel',
            $transactionStatus === 'deny'                                 => 'deny',
            $transactionStatus === 'expire'                               => 'expire',
            default                                                        => 'pending',
        };

        $model = new DonationModel();
        $row   = $model->where('order_id', $orderId)->first();
        if (!$row) {
            return $this->respond(['error' => 'order_not_found'], 404);
        }

        $update = [
            'status'       => $status,
            'payment_type' => $body['payment_type'] ?? null,
        ];
        if ($status === 'settlement') {
            $update['paid_at'] = date('Y-m-d H:i:s');
        }
        $model->update($row['id'], $update);

        return $this->respond(['ok' => true]);
    }

    /** GET /api/admin/donations — JWT protected */
    public function index(): ResponseInterface
    {
        $role   = $_SERVER['ANS_ROLE']     ?? 'viewer';
        $siteId = $_SERVER['ANS_SITE_IDS'] ?? [0];

        $filters = [];

        if ($role === 'superadmin') {
            if ($this->request->getGet('site_id')) {
                $filters['site_id'] = (int) $this->request->getGet('site_id');
            }
        } else {
            $filters['site_id'] = (int) ($siteId[0] ?? 0);
        }

        if ($this->request->getGet('status')) {
            $allowed = ['pending', 'settlement', 'expire', 'cancel', 'deny'];
            if (in_array($this->request->getGet('status'), $allowed, true)) {
                $filters['status'] = $this->request->getGet('status');
            }
        }
        if ($this->request->getGet('date_from')) $filters['date_from'] = $this->request->getGet('date_from');
        if ($this->request->getGet('date_to'))   $filters['date_to']   = $this->request->getGet('date_to');

        $page    = max(1, (int) ($this->request->getGet('page')     ?? 1));
        $perPage = min(100, max(10, (int) ($this->request->getGet('per_page') ?? 20)));

        $model  = new DonationModel();
        $result = $model->listForAdmin($filters, $page, $perPage);

        return $this->respond($result);
    }
}
