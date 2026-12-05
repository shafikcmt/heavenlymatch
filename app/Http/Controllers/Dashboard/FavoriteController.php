<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Registration;
use App\Services\PhotoPrivacyService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** Favorites (heart) — a second, separate list from the shortlist (star). */
class FavoriteController extends Controller
{
    public function __construct(private PhotoPrivacyService $photoPrivacy) {}

    public function index(): Response
    {
        /** @var Registration $user */
        $user = Auth::user();

        $rows = DB::table('favorites')
            ->join('registrations', 'favorites.favorite_id', '=', 'registrations.registration_id')
            ->leftJoin('biodatas', 'biodatas.registration_id', '=', 'registrations.registration_id')
            ->where('favorites.user_id', $user->registration_id)
            ->select([
                'registrations.registration_id', 'registrations.name', 'registrations.gender',
                'registrations.platform_mode', 'registrations.photo_visibility',
                'registrations.identity_verification_status',
                'biodatas.district', 'biodatas.division', 'biodatas.occupation', 'biodatas.height_cm',
                'biodatas.birth_date', 'biodatas.marital_status', 'biodatas.photos',
                'favorites.created_at as shortlisted_at',
            ])
            ->orderByDesc('favorites.created_at')
            ->paginate(20);

        $rows->through(function ($row) use ($user) {
            $photos = [];
            if (!empty($row->photos)) {
                $decoded = is_string($row->photos) ? json_decode($row->photos, true) : $row->photos;
                $photos  = is_array($decoded) ? $decoded : [];
            }
            $row->photo_url = !empty($photos)
                ? $this->photoPrivacy->photoUrl($row->registration_id, 0, $user->registration_id)
                : null;
            $row->has_photo = !empty($photos);
            $row->photos    = $photos;
            return $row;
        });

        return Inertia::render('Dashboard/Favorites', ['shortlisted' => $rows]);
    }

    public function toggle(Request $request): RedirectResponse
    {
        $user = Auth::user();
        $data = $request->validate([
            'target_id' => ['required', 'string', 'exists:registrations,registration_id'],
        ]);
        if ($data['target_id'] === $user->registration_id) {
            return back();
        }

        $q = DB::table('favorites')->where('user_id', $user->registration_id)->where('favorite_id', $data['target_id']);
        if ($q->exists()) {
            $q->delete();
            return back()->with('info', __('dashboard.favorite_removed'));
        }
        DB::table('favorites')->insert([
            'user_id' => $user->registration_id, 'favorite_id' => $data['target_id'],
            'created_at' => now(), 'updated_at' => now(),
        ]);
        return back()->with('info', __('dashboard.favorite_added'));
    }
}
