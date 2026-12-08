<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactCredit;
use App\Models\ContactPack;
use App\Models\PaymentTransaction;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** Admin CRUD for pay-per-profile contact packs (e.g. 1 / 5 / 10 profiles). */
class AdminContactPackController extends Controller
{
    public function index(): Response
    {
        $sold = PaymentTransaction::where('status', 'paid')->whereNotNull('contact_pack_id')
            ->selectRaw('contact_pack_id, COUNT(*) as c')->groupBy('contact_pack_id')->pluck('c', 'contact_pack_id');

        return Inertia::render('Admin/ContactPacks/Index', [
            'packs' => ContactPack::orderBy('sort_order')->orderBy('profile_count')->get()->map(fn ($p) => [
                'id' => $p->id, 'name' => $p->name, 'profile_count' => $p->profile_count,
                'price' => (float) $p->price, 'description' => $p->description,
                'is_popular' => $p->is_popular, 'is_active' => $p->is_active, 'sort_order' => $p->sort_order,
                'sold' => (int) ($sold[$p->id] ?? 0),
            ]),
            'creditsOutstanding' => (int) ContactCredit::selectRaw('COALESCE(SUM(total - used),0) as r')->value('r'),
        ]);
    }

    private function rules(): array
    {
        return [
            'name'          => ['required', 'string', 'max:80'],
            'profile_count' => ['required', 'integer', 'min:1', 'max:1000'],
            'price'         => ['required', 'numeric', 'min:0', 'max:9999999'],
            'description'   => ['nullable', 'string', 'max:255'],
            'is_popular'    => ['boolean'],
            'is_active'     => ['boolean'],
            'sort_order'    => ['nullable', 'integer', 'min:0'],
        ];
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate($this->rules());
        $data['sort_order'] = $data['sort_order'] ?? 0;
        ContactPack::create($data);

        return back()->with('success', __('admin.pack_saved'));
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        ContactPack::findOrFail($id)->update($request->validate($this->rules()));

        return back()->with('success', __('admin.pack_saved'));
    }

    public function toggle(int $id): RedirectResponse
    {
        $p = ContactPack::findOrFail($id);
        $p->update(['is_active' => ! $p->is_active]);

        return back();
    }

    public function destroy(int $id): RedirectResponse
    {
        // Paid history keeps working: transactions/credits reference the id only.
        ContactPack::findOrFail($id)->delete();

        return back()->with('success', __('admin.pack_deleted'));
    }
}
