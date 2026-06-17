<?php

namespace App\Http\Controllers;

use App\Models\Invitation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InvitationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $invitations = $request->user()
            ->invitations()
            ->withCount('guests')
            ->latest()
            ->get();

        return response()->json(['data' => $invitations]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->plan === 'free') {
            $activeCount = $user->invitations()->where('status', 'active')->count();
            if ($activeCount >= 1) {
                return response()->json([
                    'message' => 'Paket Free hanya mendukung 1 undangan aktif. Upgrade ke Pro untuk unlimited.',
                ], 403);
            }
        }

        $validated = $request->validate([
            'title'      => 'required|string|max:255',
            'type'       => 'required|in:pernikahan,khitanan,ultah,wisuda,lainnya',
            'data'       => 'nullable|array',
            'theme'      => 'nullable|array',
            'blocks'     => 'nullable|array',
            'cover_text' => 'nullable|string|max:500',
            'music_url'  => 'nullable|url|max:500',
        ]);

        $invitation = $user->invitations()->create($validated);

        return response()->json($invitation, 201);
    }

    public function show(Request $request, Invitation $invitation): JsonResponse
    {
        $this->authorize('view', $invitation);
        return response()->json($invitation->load('guests'));
    }

    public function update(Request $request, Invitation $invitation): JsonResponse
    {
        $this->authorize('update', $invitation);

        $validated = $request->validate([
            'title'      => 'sometimes|string|max:255',
            'type'       => 'sometimes|in:pernikahan,khitanan,ultah,wisuda,lainnya',
            'slug'       => 'sometimes|string|unique:invitations,slug,' . $invitation->id,
            'status'     => 'sometimes|in:draft,active,archived',
            'data'       => 'sometimes|nullable|array',
            'theme'      => 'sometimes|nullable|array',
            'blocks'     => 'sometimes|nullable|array',
            'cover_text' => 'sometimes|nullable|string|max:500',
            'music_url'  => 'sometimes|nullable|url|max:500',
        ]);

        $invitation->update($validated);

        return response()->json($invitation);
    }

    public function destroy(Request $request, Invitation $invitation): JsonResponse
    {
        $this->authorize('delete', $invitation);
        $invitation->delete();
        return response()->json(['message' => 'Undangan dihapus.']);
    }

    public function showPublic(string $slug): JsonResponse
    {
        $invitation = Invitation::where('slug', $slug)
            ->where('status', 'active')
            ->with('digitalEnvelopes')
            ->firstOrFail();

        return response()->json($invitation);
    }
}
