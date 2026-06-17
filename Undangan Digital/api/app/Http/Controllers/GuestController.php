<?php

namespace App\Http\Controllers;

use App\Models\Guest;
use App\Models\Invitation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GuestController extends Controller
{
    public function index(Request $request, Invitation $invitation): JsonResponse
    {
        if ($request->user()->id !== $invitation->user_id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $guests = $invitation->guests()->latest()->get();
        return response()->json(['data' => $guests]);
    }

    public function rsvp(Request $request, string $slug): JsonResponse
    {
        $invitation = Invitation::where('slug', $slug)
            ->where('status', 'active')
            ->firstOrFail();

        // Enforce free-plan guest limit
        if ($invitation->user->plan === 'free') {
            if ($invitation->guests()->count() >= 50) {
                return response()->json([
                    'message' => 'Batas tamu undangan ini telah tercapai.',
                ], 403);
            }
        }

        $validated = $request->validate([
            'name'        => 'required|string|max:255',
            'phone'       => 'nullable|string|max:20',
            'email'       => 'nullable|email|max:255',
            'rsvp_status' => 'required|in:hadir,tidak_hadir',
            'pax'         => 'nullable|integer|min:1|max:10',
            'message'     => 'nullable|string|max:500',
        ]);

        $guest = $invitation->guests()->create($validated);

        return response()->json($guest, 201);
    }
}
