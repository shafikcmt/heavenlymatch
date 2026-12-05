<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Registration;
use App\Services\PhotoPrivacyService;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** Contact history: profiles whose contact I viewed, and members who viewed mine. */
class ContactHistoryController extends Controller
{
    public function __construct(private PhotoPrivacyService $photoPrivacy) {}

    public function mine(): Response
    {
        return $this->render('mine', 'profile_id', 'viewer_id');
    }

    public function viewers(): Response
    {
        return $this->render('viewers', 'viewer_id', 'profile_id');
    }

    /** @param string $otherCol column holding the other member; $meCol the column holding me */
    private function render(string $mode, string $otherCol, string $meCol): Response
    {
        /** @var Registration $user */
        $user = Auth::user();

        $rows = DB::table('contact_views')
            ->join('registrations', "contact_views.{$otherCol}", '=', 'registrations.registration_id')
            ->leftJoin('biodatas', 'biodatas.registration_id', '=', 'registrations.registration_id')
            ->where("contact_views.{$meCol}", $user->registration_id)
            ->whereNull('registrations.deleted_at')
            ->select([
                'registrations.registration_id', 'registrations.name', 'registrations.gender',
                'registrations.photo_visibility',
                'biodatas.district', 'biodatas.occupation', 'biodatas.height_cm',
                'biodatas.birth_date', 'biodatas.photos',
                'contact_views.created_at as viewed_at',
            ])
            ->orderByDesc('contact_views.created_at')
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
            unset($row->photos);
            return $row;
        });

        return Inertia::render('Dashboard/ContactHistory', ['mode' => $mode, 'items' => $rows]);
    }
}
