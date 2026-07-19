<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PaymentGateway;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Dedicated admin CRUD for payment gateways.
 * Replaces the cramped inline gateway editor that used to live in Admin/Settings.
 * Reuses the existing PaymentGateway model + payment_gateways table (no new schema).
 */
class AdminPaymentGatewayController extends Controller
{
    /** Gateway types the platform understands (mirrors migration comment + model display map). */
    private const TYPES = ['manual', 'bkash', 'nagad', 'sslcommerz', 'stripe', 'redirect'];

    public function index(): Response
    {
        $gateways = PaymentGateway::withCount('payments')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'type', 'checkout_url', 'merchant_id', 'is_active', 'is_default', 'sort_order'])
            ->map(fn ($gw) => [
                'id'             => $gw->id,
                'name'           => $gw->name,
                'slug'           => $gw->slug,
                'type'           => $gw->type,
                'checkout_url'   => $gw->checkout_url,
                'merchant_id'    => $gw->merchant_id,
                'is_active'      => (bool) $gw->is_active,
                'is_default'     => (bool) $gw->is_default,
                'sort_order'     => $gw->sort_order,
                'payments_count' => $gw->payments_count,
            ]);

        return Inertia::render('Admin/PaymentGateways/Index', [
            'gateways' => $gateways,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/PaymentGateways/Form', [
            'gateway' => null,
            'types'   => self::TYPES,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateData($request, null);
        $this->persist(new PaymentGateway(), $data);

        return redirect()->route('admin.payment-gateways.index')
            ->with('success', __('admin.gateway_created'));
    }

    public function edit(int $id): Response
    {
        $gateway = PaymentGateway::findOrFail($id);

        return Inertia::render('Admin/PaymentGateways/Form', [
            'gateway' => [
                'id'             => $gateway->id,
                'name'           => $gateway->name,
                'slug'           => $gateway->slug,
                'type'           => $gateway->type,
                'checkout_url'   => $gateway->checkout_url,
                'merchant_id'    => $gateway->merchant_id,
                'public_key'     => $gateway->public_key,
                // Never expose the stored secret; only signal whether one is saved.
                'secret_key_set' => filled($gateway->secret_key),
                'sandbox'        => (bool) $gateway->sandbox,
                'instructions'   => $gateway->instructions,
                'is_active'      => (bool) $gateway->is_active,
                'is_default'     => (bool) $gateway->is_default,
                'sort_order'     => $gateway->sort_order,
            ],
            'types'   => self::TYPES,
        ]);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $gateway = PaymentGateway::findOrFail($id);
        $data    = $this->validateData($request, $gateway->id);
        $this->persist($gateway, $data);

        return redirect()->route('admin.payment-gateways.index')
            ->with('success', __('admin.gateway_updated'));
    }

    /** Quick enable/disable from the list page switch — no full form round-trip. */
    public function toggleActive(int $id): RedirectResponse
    {
        $gateway = PaymentGateway::findOrFail($id);
        $gateway->update(['is_active' => ! $gateway->is_active]);

        return back()->with('success', __('admin.gateway_updated'));
    }

    public function destroy(int $id): RedirectResponse
    {
        $gateway = PaymentGateway::findOrFail($id);

        // Preserve payment history — disabling is the safe alternative to deletion.
        if ($gateway->payments()->exists()) {
            return back()->with('error', __('admin.gateway_delete_has_history'));
        }

        $gateway->delete();

        return redirect()->route('admin.payment-gateways.index')
            ->with('success', __('admin.gateway_deleted'));
    }

    /** @return array<string, mixed> */
    private function validateData(Request $request, ?int $id): array
    {
        return $request->validate([
            'name'         => ['required', 'string', 'max:80'],
            'slug'         => ['required', 'string', 'max:100', Rule::unique('payment_gateways', 'slug')->ignore($id)],
            'type'         => ['required', Rule::in(self::TYPES)],
            'checkout_url' => ['nullable', 'url', 'max:255'],
            'merchant_id'  => ['nullable', 'string', 'max:100'],
            'public_key'   => ['nullable', 'string', 'max:100'],
            'secret_key'   => ['nullable', 'string', 'max:500'],
            'sandbox'      => ['boolean'],
            'is_active'    => ['boolean'],
            'is_default'   => ['boolean'],
            'instructions' => ['nullable', 'string', 'max:1000'],
            'sort_order'   => ['nullable', 'integer', 'min:0', 'max:65535'],
        ]);
    }

    /** @param array<string, mixed> $data */
    private function persist(PaymentGateway $gateway, array $data): void
    {
        DB::transaction(function () use ($gateway, $data): void {
            $gateway->fill([
                'name'         => $data['name'],
                'slug'         => $data['slug'],
                'type'         => $data['type'],
                'checkout_url' => $data['checkout_url'] ?? null,
                'merchant_id'  => $data['merchant_id'] ?? null,
                'public_key'   => $data['public_key'] ?? null,
                'sandbox'      => $data['sandbox'] ?? false,
                'instructions' => $data['instructions'] ?? null,
                'is_active'    => $data['is_active'] ?? false,
                'is_default'   => $data['is_default'] ?? false,
                'sort_order'   => $data['sort_order'] ?? 0,
            ]);

            // Secret is write-only: a blank field keeps the existing secret, never wipes it.
            if (filled($data['secret_key'] ?? null)) {
                $gateway->secret_key = $data['secret_key'];
            }

            $gateway->save();

            // Only one default gateway may be set at a time.
            if ($gateway->is_default) {
                PaymentGateway::where('id', '!=', $gateway->id)
                    ->where('is_default', true)
                    ->update(['is_default' => false]);
            }
        });
    }
}
