<?php

namespace App\Http\Controllers;

use App\Models\DigitalEnvelope;
use App\Models\Invitation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DigitalEnvelopeController extends Controller
{
    public function index(Invitation $invitation): JsonResponse
    {
        $this->authorize('create', [DigitalEnvelope::class, $invitation]);
        return response()->json($invitation->digitalEnvelopes);
    }

    public function store(Request $request, Invitation $invitation): JsonResponse
    {
        $this->authorize('create', [DigitalEnvelope::class, $invitation]);

        $data = $request->validate([
            'bank_name'      => 'required|string|max:100',
            'account_name'   => 'required|string|max:150',
            'account_number' => 'nullable|string|max:50',
            'qris_image_url' => 'nullable|string|max:500',
        ]);

        $envelope = $invitation->digitalEnvelopes()->create($data);

        return response()->json($envelope, 201);
    }

    public function destroy(DigitalEnvelope $envelope): JsonResponse
    {
        $this->authorize('delete', $envelope);
        $envelope->delete();
        return response()->json(null, 204);
    }
}
