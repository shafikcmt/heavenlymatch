<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Mail;
use Throwable;

class AdminMailSettingsController extends Controller
{
    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'host'       => 'nullable|string|max:190',
            'port'       => 'nullable|integer|between:1,65535',
            'username'   => 'nullable|string|max:190',
            'password'   => 'nullable|string|max:500',
            'encryption' => 'nullable|in:tls,ssl,none',
        ]);

        SystemSetting::setValue('mail.host', trim((string) ($data['host'] ?? '')));
        SystemSetting::setValue('mail.port', (string) ($data['port'] ?? 587));
        SystemSetting::setValue('mail.username', trim((string) ($data['username'] ?? '')));
        SystemSetting::setValue('mail.encryption', (string) ($data['encryption'] ?? 'tls'));

        // Blank password = keep the stored one. Stored encrypted, never echoed back.
        if (($data['password'] ?? '') !== '') {
            SystemSetting::setValue('mail.password', Crypt::encryptString($data['password']));
        }

        return back()->with('success', __('admin.mail_saved'));
    }

    public function test(Request $request): RedirectResponse
    {
        $to = $request->validate(['to' => 'nullable|email'])['to'] ?? $request->user()->email;

        try {
            Mail::raw(
                'This is a test email from your HeavenlyMatch admin panel. If you can read this, email (OTP) delivery works.',
                fn ($m) => $m->to($to)->subject('HeavenlyMatch test email')
            );
        } catch (Throwable $e) {
            return back()->with('error', __('admin.mail_test_failed') . ' ' . mb_substr($e->getMessage(), 0, 220));
        }

        return back()->with('success', __('admin.mail_test_sent', ['to' => $to]));
    }
}
