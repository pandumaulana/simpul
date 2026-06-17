<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    private const AMOUNTS = [
        'pro'       => 99000,
        'organizer' => 299000,
    ];

    public function index(Request $request): JsonResponse
    {
        $payments = $request->user()->payments()->latest()->get();
        return response()->json($payments);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'plan'           => 'required|in:pro,organizer',
            'bank_from'      => 'required|string|max:200',
            'transfer_proof' => 'required|file|mimes:jpg,jpeg,png|max:5120',
        ]);

        $file = $request->file('transfer_proof');
        $name = Str::uuid() . '.' . $file->getClientOriginalExtension();
        $path = $file->storeAs('proofs', $name, 'public');

        $payment = $request->user()->payments()->create([
            'plan'               => $request->plan,
            'amount'             => self::AMOUNTS[$request->plan],
            'bank_from'          => $request->bank_from,
            'transfer_proof_url' => asset("storage/{$path}"),
            'status'             => 'pending',
        ]);

        return response()->json($payment, 201);
    }
}
