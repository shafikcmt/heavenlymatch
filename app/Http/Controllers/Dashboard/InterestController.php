<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\ConnectionRequest;
use App\Models\Conversation;
use App\Models\Registration;
use App\Models\UserNotification;
use App\Notifications\HeavenlyMatchNotification;
use App\Services\ProfileCompletionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Throwable;

class InterestController extends Controller
{
    /** Only the columns the list UIs need — never ship whole Registration/Biodata rows to the client. */
    private const PERSON_COLS = 'registration_id,name,gender,platform_mode,identity_verification_status';
    private const BIO_COLS = 'registration_id,birth_date,marital_status,district,division,occupation,height_cm,highest_qualification,residing_country,photos';

    public function received(Request $request): Response
    {
        /** @var Registration $user */
        $user = Auth::user();
        $status = in_array($request->query('status'), ['pending', 'accepted', 'declined'])
            ? $request->query('status')
            : 'pending';

        $myId = $user->registration_id;

        $interests = ConnectionRequest::with([
                'sender:'.self::PERSON_COLS,
                'sender.biodata:'.self::BIO_COLS,
                'conversation',
            ])
            ->where('receiver_id', $myId)
            ->where('status', $status)
            ->latest()
            ->paginate(20);

        $counts = [
            'pending'  => ConnectionRequest::where('receiver_id', $myId)->where('status', 'pending')->count(),
            'accepted' => ConnectionRequest::where('receiver_id', $myId)->where('status', 'accepted')->count(),
            'declined' => ConnectionRequest::where('receiver_id', $myId)->where('status', 'declined')->count(),
        ];

        return Inertia::render('Dashboard/Interests/Received', [
            'interests'     => $interests,
            'counts'        => $counts,
            'currentStatus' => $status,
        ]);
    }

    public function sent(Request $request): Response
    {
        /** @var Registration $user */
        $user = Auth::user();
        $status = in_array($request->query('status'), ['pending', 'accepted', 'declined'])
            ? $request->query('status')
            : 'pending';

        $myId = $user->registration_id;

        $interests = ConnectionRequest::with([
                'receiver:'.self::PERSON_COLS,
                'receiver.biodata:'.self::BIO_COLS,
                'conversation',
            ])
            ->where('sender_id', $myId)
            ->where('status', $status)
            ->latest()
            ->paginate(20);

        $counts = [
            'pending'  => ConnectionRequest::where('sender_id', $myId)->where('status', 'pending')->count(),
            'accepted' => ConnectionRequest::where('sender_id', $myId)->where('status', 'accepted')->count(),
            'declined' => ConnectionRequest::where('sender_id', $myId)->where('status', 'declined')->count(),
        ];

        return Inertia::render('Dashboard/Interests/Sent', [
            'interests'     => $interests,
            'counts'        => $counts,
            'currentStatus' => $status,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        /** @var Registration $user */
        $user = Auth::user();

        // Block if profile completion is too low
        $completion = ProfileCompletionService::compute($user);
        if (!$completion['can_send_interest']) {
            return back()->with('error', __('dashboard.interest_block_body'));
        }

        $validated = $request->validate([
            'receiver_id' => ['required', 'string', 'exists:registrations,registration_id'],
            'note'        => ['nullable', 'string', 'max:500'],
        ]);

        if ($validated['receiver_id'] === $user->registration_id) {
            return back()->with('error', __('common.error'));
        }

        $receiverOk = Registration::where('registration_id', $validated['receiver_id'])
            ->where('account_status', 'active')
            ->whereHas('biodata', fn($q) => $q->where('status', 'approved'))
            ->exists();
        if ($receiverOk && \App\Models\ProfileBlock::blockedBetween($user->registration_id, $validated['receiver_id'])) {
            $receiverOk = false;
        }
        if (!$receiverOk) {
            return back()->with('error', __('common.error'));
        }

        $exists = ConnectionRequest::where('sender_id', $user->registration_id)
            ->where('receiver_id', $validated['receiver_id'])
            ->exists();

        if ($exists) {
            return back()->with('info', __('dashboard.interest_sent_label'));
        }

        ConnectionRequest::create([
            'sender_id'       => $user->registration_id,
            'receiver_id'     => $validated['receiver_id'],
            'initial_message' => $validated['note'] ?? null,
            'status'          => 'pending',
        ]);

        $receiver = Registration::where('registration_id', $validated['receiver_id'])
            ->select(['id', 'registration_id', 'name', 'email', 'preferred_language'])
            ->first();

        // Tracks whether the email notification could not be delivered, so we can
        // show the sender a soft warning instead of crashing the request.
        $emailFailed = false;

        if ($receiver) {
            $lang = $receiver->preferred_language ?? 'bn';

            // Internal (database) notification must always succeed regardless of email.
            UserNotification::send(
                $receiver->registration_id,
                'interest',
                trans('notifications.interest_received_title', ['name' => $user->name], $lang),
                trans('notifications.interest_received_body', ['name' => $user->name], $lang),
                ['from' => $user->registration_id],
            );

            // Only attempt email if the receiver has a syntactically valid address.
            $email = trim((string) $receiver->email);
            if ($email === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $emailFailed = true;
                Log::warning('Interest email notification skipped: missing or invalid receiver email.', [
                    'receiver_registration_id' => $receiver->registration_id,
                    'receiver_email'           => $receiver->email,
                ]);
            } else {
                try {
                    $receiver->notify(new HeavenlyMatchNotification(
                        subject: trans('notifications.email_subject_interest', ['name' => $user->name], $lang),
                        greeting: trans('notifications.email_greeting', ['name' => $receiver->name], $lang),
                        introLines: [
                            trans('notifications.interest_received_body', ['name' => $user->name], $lang),
                        ],
                        actionUrl: url('/interests/received'),
                        actionText: trans('notifications.email_action_view_interests', [], $lang),
                    ));
                } catch (TransportExceptionInterface | Throwable $e) {
                    // Email delivery failed (e.g. SMTP 550, unreachable host). The interest
                    // is already saved and the in-app notification sent, so we swallow the
                    // exception, log the technical details for admins, and warn the sender
                    // gently — without exposing the receiver's email or the raw error.
                    $emailFailed = true;
                    Log::error('Interest email notification failed to send.', [
                        'receiver_registration_id' => $receiver->registration_id,
                        'receiver_email'           => $receiver->email,
                        'exception'                => $e::class,
                        'message'                  => $e->getMessage(),
                    ]);
                }
            }
        }

        if ($emailFailed) {
            return back()->with('warning', __('dashboard.interest_sent_email_failed'));
        }

        return back()->with('success', __('dashboard.interest_sent_success'));
    }

    /** Max reminders per interest, and the pause between two reminders. */
    public const MAX_REMINDERS = 5;
    public const REMINDER_COOLDOWN_HOURS = 24;

    /** "4th reminder sent. Please wait 24 hours." — or, after the last one, "send a message or contact directly". */
    public static function reminderNotice(int $count, \Carbon\CarbonInterface $until): string
    {
        if ($count >= self::MAX_REMINDERS) {
            return __('dashboard.interest_remind_limit');
        }
        $hours = (string) max(1, (int) ceil(now()->diffInMinutes($until, true) / 60));

        return __('dashboard.interest_remind_wait', [
            'nth' => __('dashboard.interest_nth_' . max(1, $count)),
            'h'   => app()->getLocale() === 'bn' ? strtr($hours, ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']) : $hours,
        ]);
    }

    /**
     * When the next reminder is allowed, for the interests still cooling down.
     *
     * @return array<string,string> receiver id => ISO time
     */
    public static function reminderCooldowns(string $senderId, array $receiverIds): array
    {
        return ConnectionRequest::where('sender_id', $senderId)->whereIn('receiver_id', $receiverIds)
            ->where('last_reminded_at', '>', now()->subHours(self::REMINDER_COOLDOWN_HOURS))
            ->get(['receiver_id', 'last_reminded_at'])
            ->mapWithKeys(fn ($r) => [$r->receiver_id => $r->last_reminded_at->copy()->addHours(self::REMINDER_COOLDOWN_HOURS)->toIso8601String()])
            ->all();
    }

    /** Re-notify the receiver of a still-pending interest (up to 5 times). JSON response. */
    public function remind(Request $request): \Illuminate\Http\JsonResponse
    {
        /** @var Registration $user */
        $user = Auth::user();
        $data = $request->validate(['receiver_id' => ['required', 'string', 'exists:registrations,registration_id']]);

        $interest = ConnectionRequest::where('sender_id', $user->registration_id)
            ->where('receiver_id', $data['receiver_id'])
            ->whereIn('status', ['pending', 'declined'])
            ->first();
        if (! $interest) {
            return response()->json(['message' => __('common.error')], 404);
        }

        $count = (int) $interest->reminder_count;
        if ($count >= self::MAX_REMINDERS) {
            return response()->json([
                'count' => $count, 'max' => true,
                'message' => __('dashboard.interest_remind_limit'),
            ], 422);
        }

        $next = $interest->last_reminded_at?->copy()->addHours(self::REMINDER_COOLDOWN_HOURS);
        if ($next && $next->isFuture()) {
            return response()->json([
                'count' => $count, 'cooldown_until' => $next->toIso8601String(),
                'message' => self::reminderNotice($count, $next),
            ], 429);
        }

        if (\App\Models\ProfileBlock::blockedBetween($user->registration_id, $data['receiver_id'])) {
            return response()->json(['message' => __('common.error')], 403);
        }

        // A declined interest can be re-sent with a reminder: it goes back to pending.
        $interest->update(['reminder_count' => $count + 1, 'last_reminded_at' => now(), 'status' => 'pending', 'responded_at' => null]);

        $receiver = Registration::where('registration_id', $data['receiver_id'])
            ->select(['id', 'registration_id', 'preferred_language'])->first();
        if ($receiver) {
            $lang = $receiver->preferred_language ?? 'bn';
            UserNotification::send(
                $receiver->registration_id,
                'interest',
                trans('notifications.interest_reminder_title', ['name' => $user->name], $lang),
                trans('notifications.interest_reminder_body', ['name' => $user->name], $lang),
                ['from' => $user->registration_id],
            );
        }

        return response()->json([
            'ok' => true,
            'count' => $count + 1,
            'max' => ($count + 1) >= self::MAX_REMINDERS,
            'message' => self::reminderNotice($count + 1, now()->addHours(self::REMINDER_COOLDOWN_HOURS)),
            'cooldown_until' => now()->addHours(self::REMINDER_COOLDOWN_HOURS)->toIso8601String(),
        ]);
    }

    public function respond(Request $request, int $id): RedirectResponse
    {
        /** @var Registration $user */
        $user = Auth::user();

        $validated = $request->validate([
            'action' => ['required', 'in:accept,reject'],
        ]);

        $interest = ConnectionRequest::where('id', $id)
            ->where('receiver_id', $user->registration_id)
            ->pending()
            ->firstOrFail();

        $interest->update([
            'status'      => $validated['action'] === 'accept' ? 'accepted' : 'declined',
            'responded_at'=> now(),
        ]);

        if ($validated['action'] === 'accept') {
            Conversation::firstOrCreate(
                ['connection_request_id' => $interest->id],
                [
                    'user_a_id' => $interest->sender_id,
                    'user_b_id' => $user->registration_id,
                    'is_active' => true,
                ],
            );
        }

        $sender = Registration::where('registration_id', $interest->sender_id)
            ->select(['id', 'registration_id', 'name', 'email', 'preferred_language'])
            ->first();

        if ($sender) {
            $lang = $sender->preferred_language ?? 'bn';

            if ($validated['action'] === 'accept') {
                UserNotification::send(
                    $sender->registration_id,
                    'interest',
                    trans('notifications.interest_accepted_title', ['name' => $user->name], $lang),
                    trans('notifications.interest_accepted_body', ['name' => $user->name], $lang),
                    ['from' => $user->registration_id],
                );

                $sender->notify(new HeavenlyMatchNotification(
                    subject: trans('notifications.email_subject_accepted', [], $lang),
                    greeting: trans('notifications.email_greeting', ['name' => $sender->name], $lang),
                    introLines: [
                        trans('notifications.interest_accepted_body', ['name' => $user->name], $lang),
                    ],
                    actionUrl: url('/interests/sent'),
                    actionText: trans('notifications.email_action_view_interests', [], $lang),
                ));
            } else {
                UserNotification::send(
                    $sender->registration_id,
                    'interest',
                    trans('notifications.interest_declined_title', ['name' => $user->name], $lang),
                    trans('notifications.interest_declined_body', ['name' => $user->name], $lang),
                    ['from' => $user->registration_id],
                );

                $sender->notify(new HeavenlyMatchNotification(
                    subject: trans('notifications.email_subject_declined', [], $lang),
                    greeting: trans('notifications.email_greeting', ['name' => $sender->name], $lang),
                    introLines: [
                        trans('notifications.interest_declined_body', ['name' => $user->name], $lang),
                    ],
                ));
            }
        }

        $message = $validated['action'] === 'accept'
            ? __('dashboard.interest_accepted_success')
            : __('dashboard.interest_declined_success');

        return back()->with('success', $message);
    }

    public function withdraw(int $id): RedirectResponse
    {
        /** @var Registration $user */
        $user = Auth::user();

        ConnectionRequest::where('id', $id)
            ->where('sender_id', $user->registration_id)
            ->pending()
            ->firstOrFail()
            ->delete();

        return back()->with('success', __('dashboard.interest_withdrawn_success'));
    }
}
