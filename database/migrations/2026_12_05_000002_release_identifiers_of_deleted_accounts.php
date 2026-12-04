<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Earlier deletions kept the email/phone, blocking re-registration. Release them. */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('registrations')) {
            return;
        }

        DB::table('registrations')
            ->whereNotNull('deleted_at')
            ->where('email', 'not like', 'deleted+%@deleted.invalid')
            ->orderBy('id')
            ->each(function ($r) {
                DB::table('registrations')->where('id', $r->id)->update([
                    'email'                    => 'deleted+' . $r->id . '.' . substr(md5($r->email . $r->id), 0, 8) . '@deleted.invalid',
                    'mobile_number'            => null,
                    'google_id'                => null,
                    'email_verification_token' => null,
                    'account_status'           => 'inactive',
                ]);
            });
    }

    public function down(): void {}
};
