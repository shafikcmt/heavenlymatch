<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Gift;
use App\Models\GiftPurchase;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminGiftController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Gifts', [
            'gifts'     => Gift::orderBy('sort_order')->get(),
            'purchases' => GiftPurchase::with(['gift:id,emoji,name_en', 'registration:registration_id,name'])
                ->orderByRaw("status = 'pending' desc")->latest()->limit(100)->get(),
        ]);
    }

    private function rules(): array
    {
        return [
            'emoji'      => ['required', 'string', 'max:16'],
            'name_en'    => ['required', 'string', 'max:60'],
            'name_bn'    => ['required', 'string', 'max:60'],
            'price'      => ['required', 'numeric', 'min:0'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active'  => ['boolean'],
        ];
    }

    public function store(Request $request): RedirectResponse
    {
        $d = $request->validate($this->rules());
        Gift::create($d + ['sort_order' => $d['sort_order'] ?? 0]);
        return back()->with('success', 'Gift added.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        Gift::findOrFail($id)->update($request->validate($this->rules()));
        return back()->with('success', 'Gift updated.');
    }

    public function destroy(int $id): RedirectResponse
    {
        Gift::findOrFail($id)->delete();
        return back()->with('success', 'Gift deleted.');
    }

    public function review(Request $request, int $id): RedirectResponse
    {
        $d = $request->validate(['action' => ['required', 'in:approve,reject']]);
        $p = GiftPurchase::where('status', 'pending')->findOrFail($id);
        $p->update(['status' => $d['action'] === 'approve' ? 'approved' : 'rejected', 'reviewed_at' => now()]);
        return back()->with('success', 'Purchase ' . $d['action'] . 'd.');
    }
}
