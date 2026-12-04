<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\SystemSetting;
use Illuminate\Support\Facades\Crypt;
use Throwable;

/**
 * Lets an admin configure SMTP from the panel. When an SMTP host is saved in
 * system settings it overrides the .env mail configuration at runtime.
 * The SMTP password is stored encrypted (Crypt) and never sent back to the UI.
 */
class MailConfig
{
    public const KEYS = ['mail.host', 'mail.port', 'mail.username', 'mail.password', 'mail.encryption'];

    public static function apply(): void
    {
        try {
            $host = (string) SystemSetting::get('mail.host', '');
            if ($host === '') {
                return;
            }

            $password = '';
            $stored = (string) SystemSetting::get('mail.password', '');
            if ($stored !== '') {
                try {
                    $password = Crypt::decryptString($stored);
                } catch (Throwable) {
                    $password = '';
                }
            }

            $encryption = (string) SystemSetting::get('mail.encryption', 'tls');
            $username   = (string) SystemSetting::get('mail.username', '');

            config([
                'mail.default'                  => 'smtp',
                'mail.mailers.smtp.host'        => $host,
                'mail.mailers.smtp.port'        => (int) SystemSetting::get('mail.port', 587),
                'mail.mailers.smtp.username'    => $username !== '' ? $username : null,
                'mail.mailers.smtp.password'    => $password !== '' ? $password : null,
                'mail.mailers.smtp.encryption'  => in_array($encryption, ['tls', 'ssl'], true) ? $encryption : null,
            ]);

            $fromAddress = (string) SystemSetting::get('notification.mail_from_address', '');
            if ($fromAddress === '' && filter_var($username, FILTER_VALIDATE_EMAIL)) {
                $fromAddress = $username;
            }
            if ($fromAddress !== '') {
                config(['mail.from.address' => $fromAddress]);
            }
            $fromName = (string) SystemSetting::get('notification.mail_from_name', '');
            if ($fromName !== '') {
                config(['mail.from.name' => $fromName]);
            }
        } catch (Throwable) {
            // DB not ready (e.g. during first migrate) — fall back to .env mail config.
        }
    }
}
