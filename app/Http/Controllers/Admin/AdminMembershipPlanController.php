<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MembershipPlan;
use App\Models\Registration;
use App\Models\SystemSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Dedicated admin CRUD for membership plans.
 * Mirrors AdminPaymentGatewayController conventions (index/create/store/edit/
 * update/toggleActive/destroy) with a plan-specific duplicate() helper.
 * Reuses the existing MembershipPlan model + membership_plans table (no new schema).
 */
class AdminMembershipPlanController extends Controller
{
    public function index(): Response
    {
        // Subscriber counts per plan (registrations currently on membership_plan_id).
        $subscriberCounts = Registration::whereNotNull('membership_plan_id')
            ->selectRaw('membership_plan_id, COUNT(*) as c')
            ->groupBy('membership_plan_id')
            ->pluck('c', 'membership_plan_id');

        $plans = MembershipPlan::withCount('payments')
            ->orderBy('sort_order')
            ->orderBy('duration_months')
            ->get();

        // Group by name so Gold-3mo / Gold-6mo / Gold-12mo appear under one "Gold" card.
        $groups = $plans
            ->groupBy('name')
            ->map(fn ($rows, $name) => [
                'name'  => $name,
                'plans' => $rows->map(fn ($p) => $this->rowFor($p, (int) ($subscriberCounts[$p->id] ?? 0)))->values(),
            ])
            ->values();

        return Inertia::render('Admin/MembershipPlans/Index', [
            'groups' => $groups,
            'carryover' => [
                'enabled'     => SystemSetting::bool('membership.carryover_enabled', true),
                'window_days' => (int) SystemSetting::get('membership.carryover_window_days', 0),
                'cap'         => (int) SystemSetting::get('membership.carryover_cap', 0),
            ],
        ]);
    }

    public function create(Request $request): Response
    {
        // duplicate() redirects here with ?from={id} to pre-fill a new duration variant.
        $defaults = null;
        if ($request->filled('from')) {
            $source = MembershipPlan::find((int) $request->query('from'));
            if ($source) {
                $defaults = $this->formData($source);
                $defaults['id']   = null;   // create mode
                $defaults['slug'] = '';     // force a fresh auto-slug
            }
        }

        return Inertia::render('Admin/MembershipPlans/Form', [
            'plan' => $defaults,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateData($request, null);
        $this->persist(new MembershipPlan(), $data);

        return redirect()->route('admin.membership-plans.index')
            ->with('success', __('admin.plan_created'));
    }

    /** Clone an existing plan's fields as a starting point for a new duration variant. */
    public function duplicate(int $id): RedirectResponse
    {
        $plan = MembershipPlan::findOrFail($id);

        return redirect()->route('admin.membership-plans.create', ['from' => $plan->id]);
    }

    public function edit(int $id): Response
    {
        $plan = MembershipPlan::findOrFail($id);

        return Inertia::render('Admin/MembershipPlans/Form', [
            'plan' => $this->formData($plan),
        ]);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $plan = MembershipPlan::findOrFail($id);
        $data = $this->validateData($request, $plan->id);
        $this->persist($plan, $data);

        return redirect()->route('admin.membership-plans.index')
            ->with('success', __('admin.plan_updated'));
    }

    /** Global carry-over switch + limits (dynamic, no code change needed). */
    public function saveCarryover(Request $request): RedirectResponse
    {
        $d = $request->validate([
            'enabled'     => ['required', 'boolean'],
            'window_days' => ['nullable', 'integer', 'min:0', 'max:3650'],
            'cap'         => ['nullable', 'integer', 'min:0', 'max:100000'],
        ]);
        SystemSetting::setValue('membership.carryover_enabled', $d['enabled'] ? '1' : '0', 'boolean');
        SystemSetting::setValue('membership.carryover_window_days', (string) ($d['window_days'] ?? 0), 'integer');
        SystemSetting::setValue('membership.carryover_cap', (string) ($d['cap'] ?? 0), 'integer');

        return back()->with('success', __('admin.carryover_saved'));
    }

    /** Quick enable/disable from the list page switch. */
    public function toggleActive(int $id): RedirectResponse
    {
        $plan = MembershipPlan::findOrFail($id);
        $plan->update(['is_active' => ! $plan->is_active]);

        return back()->with('success', __('admin.plan_updated'));
    }

    public function destroy(int $id): RedirectResponse
    {
        $plan = MembershipPlan::findOrFail($id);

        $hasHistory     = $plan->payments()->exists();
        $hasSubscribers = Registration::where('membership_plan_id', $plan->id)->exists();

        if ($hasHistory || $hasSubscribers) {
            return back()->with('error', __('admin.plan_delete_blocked'));
        }

        $plan->delete();

        return redirect()->route('admin.membership-plans.index')
            ->with('success', __('admin.plan_deleted'));
    }

    /** Compact row for the grouped list page. */
    private function rowFor(MembershipPlan $p, int $subscribers): array
    {
        return [
            'id'                  => $p->id,
            'name'                => $p->name,
            'slug'                => $p->slug,
            'duration_months'     => $p->duration_months,
            'price'               => (float) $p->price,
            'currency'            => $p->currency,
            'badge'               => $p->badge,
            'color_hex'           => $p->color_hex,
            'is_popular'          => (bool) $p->is_popular,
            'is_active'           => (bool) $p->is_active,
            'contact_view_limit'  => $p->contact_view_limit,
            'message_limit'       => $p->message_limit,
            'profile_boost_hours' => $p->profile_boost_hours,
            'priority_placement'  => (bool) $p->priority_placement,
            'family_support'      => (bool) $p->family_support,
            'allow_carryover'     => (bool) $p->allow_carryover,
            'payments_count'      => $p->payments_count,
            'subscribers_count'   => $subscribers,
        ];
    }

    /** Full form payload for create (duplicate) / edit. */
    private function formData(MembershipPlan $p): array
    {
        return [
            'id'                  => $p->id,
            'name'                => $p->name,
            'slug'                => $p->slug,
            'duration_months'     => $p->duration_months,
            'price'               => (float) $p->price,
            'currency'            => $p->currency ?? 'BDT',
            'features'            => is_array($p->features) ? array_values($p->features) : [],
            'contact_view_limit'  => $p->contact_view_limit,
            'message_limit'       => $p->message_limit,
            'shortlist_limit'     => $p->shortlist_limit,
            'profile_boost_hours' => $p->profile_boost_hours,
            'can_see_photos'      => (bool) $p->can_see_photos,
            'can_send_interest'   => (bool) $p->can_send_interest,
            'priority_placement'  => (bool) $p->priority_placement,
            'family_support'      => (bool) $p->family_support,
            'allow_carryover'     => (bool) $p->allow_carryover,
            'badge'               => $p->badge,
            'color_hex'           => $p->color_hex ?? '#4F46E5',
            'is_popular'          => (bool) $p->is_popular,
            'is_active'           => (bool) $p->is_active,
            'sort_order'          => $p->sort_order,
        ];
    }

    /** @return array<string, mixed> */
    private function validateData(Request $request, ?int $id): array
    {
        // Auto-generate slug from name + duration when the field is left blank.
        $slug = $request->input('slug')
            ?: Str::slug(trim((string) $request->input('name')) . '-' . (int) $request->input('duration_months') . '-months');
        $request->merge(['slug' => $slug]);

        return $request->validate([
            'name'             => ['required', 'string', 'max:80'],
            'slug'             => ['required', 'string', 'max:100', Rule::unique('membership_plans', 'slug')->ignore($id)],
            'duration_months'  => ['required', 'integer', 'min:1', 'max:60'],
            'price'            => ['required', 'numeric', 'min:0'],
            'currency'         => ['nullable', 'string', 'max:10'],
            'features'         => ['nullable', 'array'],
            'features.*'       => ['nullable', 'string', 'max:255'],
            'contact_view_limit'  => ['nullable', 'integer', 'min:0'],
            'message_limit'       => ['nullable', 'integer', 'min:0'],
            'shortlist_limit'     => ['nullable', 'integer', 'min:0'],
            'profile_boost_hours' => ['nullable', 'integer', 'min:0'],
            'can_see_photos'      => ['boolean'],
            'can_send_interest'   => ['boolean'],
            'priority_placement'  => ['boolean'],
            'family_support'      => ['boolean'],
            'allow_carryover'     => ['boolean'],
            'is_popular'          => ['boolean'],
            'is_active'           => ['boolean'],
            'badge'            => ['nullable', 'string', 'max:50'],
            'color_hex'        => ['nullable', 'string', 'max:10', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'sort_order'       => ['nullable', 'integer', 'min:0', 'max:65535'],
        ]);
    }

    /** @param array<string, mixed> $data */
    private function persist(MembershipPlan $plan, array $data): void
    {
        // Drop empty feature rows so the stored JSON stays clean.
        $features = array_values(array_filter(
            $data['features'] ?? [],
            fn ($f) => is_string($f) && trim($f) !== '',
        ));

        $plan->fill([
            'name'                => $data['name'],
            'slug'                => $data['slug'],
            'duration_months'     => $data['duration_months'],
            'price'               => $data['price'],
            'currency'            => $data['currency'] ?: 'BDT',
            'features'            => $features,
            'contact_view_limit'  => $data['contact_view_limit'] ?? 0,
            'message_limit'       => $data['message_limit'] ?? 0,
            'shortlist_limit'     => $data['shortlist_limit'] ?? 0,
            'profile_boost_hours' => $data['profile_boost_hours'] ?? 0,
            'can_see_photos'      => $data['can_see_photos'] ?? false,
            'can_send_interest'   => $data['can_send_interest'] ?? false,
            'priority_placement'  => $data['priority_placement'] ?? false,
            'family_support'      => $data['family_support'] ?? false,
            'allow_carryover'     => $data['allow_carryover'] ?? false,
            'badge'               => $data['badge'] ?? null,
            'color_hex'           => $data['color_hex'] ?: '#4F46E5',
            'is_popular'          => $data['is_popular'] ?? false,
            'is_active'           => $data['is_active'] ?? false,
            'sort_order'          => $data['sort_order'] ?? 0,
        ]);

        $plan->save();
    }
}
