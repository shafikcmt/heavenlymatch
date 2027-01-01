<?php

declare(strict_types=1);

/**
 * Notification messages — used in both database notifications and emails.
 * Use :placeholder syntax for dynamic values.
 */
return [

    // ── Interest / connection ─────────────────────────────────────────────────
    'interest_received_title'   => ':name sent you an interest',
    'interest_received_body'    => ':name is interested in your profile. View their biodata and respond.',
    'interest_accepted_title'   => ':name accepted your interest',
    'interest_accepted_body'    => 'Great news! :name accepted your interest. You can now message each other.',
    'interest_declined_title'   => ':name declined your interest',
    'interest_declined_body'    => ':name has declined your interest.',
    'guardian_pending_title'    => 'Awaiting guardian approval',
    'guardian_pending_body'     => 'The interest request is awaiting approval from :name\'s guardian.',

    // ── Photo access ──────────────────────────────────────────────────────────
    'photo_requested_title'     => ':name requested your photo',
    'photo_requested_body'      => ':name has requested access to your photos. View their profile to decide.',
    'photo_granted_title'       => ':name granted photo access',
    'photo_granted_body'        => ':name has approved your photo request. Visit their profile to see photos.',
    'photo_denied_title'        => 'Photo request not approved',
    'photo_denied_body'         => ':name has declined your photo request.',

    // ── Messaging ─────────────────────────────────────────────────────────────
    'message_reaction_title' => ':name reacted to your message',
    'message_reaction_body' => 'Reaction: :reaction',
    'message_declined_title' => ':name declined your message',
    'message_declined_body' => 'Reason: :reaction',
    'message_received_title'    => 'New message from :name',
    'message_received_body'     => ':name sent you a message.',

    // ── Membership / payment ──────────────────────────────────────────────────
    'payment_received_title'    => 'Payment received',
    'payment_received_body'     => 'We received your :plan payment. It is under review and will be confirmed within 24 hours.',
    'membership_activated_title'=> ':plan membership activated',
    'membership_activated_body' => 'Congratulations! Your :plan membership is now active until :date.',
    'membership_rejected_title' => 'Payment not verified',
    'membership_rejected_body'  => 'We could not verify your payment. Please contact support or resubmit.',
    'membership_expiring_title' => 'Membership expiring soon',
    'membership_expiring_body'  => 'Your :plan membership expires on :date. Renew now to stay connected.',
    'membership_expired_title'  => 'Membership expired',
    'membership_expired_body'   => 'Your :plan membership has expired. Renew to continue accessing premium features.',

    // ── Biodata / verification ────────────────────────────────────────────────
    'biodata_approved_title'    => 'Biodata approved',
    'biodata_approved_body'     => 'Your biodata has been approved and is now visible to members.',
    'biodata_rejected_title'    => 'Biodata needs corrections',
    'biodata_rejected_body'     => 'Your biodata was not approved. Reason: :reason. Please update and resubmit.',
    'biodata_hidden_title'      => 'Biodata hidden',
    'biodata_hidden_body'       => 'Your biodata has been temporarily hidden by our team and is not visible to members right now.',
    'biodata_unhidden_title'    => 'Biodata visible again',
    'biodata_unhidden_body'     => 'Your biodata is visible to members again.',
    'identity_verified_title'   => 'Identity verified',
    'identity_verified_body'    => 'Your identity has been verified. Your profile now shows a Verified badge.',

    // ── Daily matches ─────────────────────────────────────────────────────────
    'daily_match_title'         => ':count new match suggestions for you',
    'daily_match_title_generic' => 'New match suggestions are ready',
    'daily_match_body'          => 'Visit your Matches page to see today\'s suggestions.',

    // ── Re-engagement ─────────────────────────────────────────────────────────
    'reengagement_title'        => 'We miss you on HeavenlyMatch',
    'reengagement_body'         => 'New profiles are waiting. Log in to see your latest match suggestions.',

    // ── Profile views ─────────────────────────────────────────────────────────
    'profile_viewed_title'      => 'Someone viewed your profile',
    'profile_viewed_body'       => ':count people viewed your profile today.',

    // ── Reports ───────────────────────────────────────────────────────────────
    'report_resolved_title'     => 'Report reviewed',
    'report_resolved_body'      => 'Your report has been reviewed by our team. Thank you for helping keep HeavenlyMatch safe.',

    // ── Admin / system ────────────────────────────────────────────────────────
    'account_warning_title'     => 'Account Warning',
    'account_warning_body'      => 'Your account has received a warning: :reason',
    'account_suspended_title'   => 'Account Suspended',
    'account_suspended_body'    => 'Your account has been suspended. Reason: :reason. Contact support to appeal.',

    // ── Email subjects (used in Mailable subject lines) ───────────────────────
    'email_subject_verify'              => 'Verify your HeavenlyMatch email address',
    'email_subject_reset'               => 'Reset your HeavenlyMatch password',
    'email_subject_interest'            => ':name sent you a marriage interest',
    'email_subject_accepted'            => 'Your interest has been accepted',
    'email_subject_declined'            => 'Interest update',
    'email_subject_membership'          => 'Your HeavenlyMatch :plan membership is active',
    'email_subject_payment_submitted'   => 'Payment received — awaiting review',
    'email_subject_payment_rejected'    => 'Your payment could not be verified',
    'email_subject_membership_expired'  => 'Your HeavenlyMatch membership has expired',
    'email_subject_biodata'             => 'Your biodata status update',
    'email_subject_daily'               => 'Your daily match suggestions are ready',
    'email_subject_reengagement'        => 'We miss you on HeavenlyMatch',
    'email_subject_photo_requested'     => ':name requested access to your photos',
    'email_subject_photo_granted'       => 'Photo access granted',
    'email_subject_photo_denied'        => 'Photo access not approved',

    // ── Email greeting ────────────────────────────────────────────────────────
    'email_greeting'                    => 'Hello, :name!',

    // ── Email CTA button labels ───────────────────────────────────────────────
    'email_action_view_interests'       => 'View Interests',
    'email_action_view_profile'         => 'View Profile',
    'email_action_check_status'         => 'Check Payment Status',
    'email_action_go_dashboard'         => 'Go to Dashboard',
    'email_action_renew'                => 'Renew Membership',
    'email_action_edit_biodata'         => 'Update Biodata',
    'email_action_view_matches'         => 'View Matches',
    'email_action_login'                => 'Log In Now',

    'pack_activated_title' => 'Profile pack activated',
    'pack_activated_body' => ':plan — credits added. Open a profile to view its contact details.',
    'membership_expired_carry' => 'You had :n profile view(s) left — renew now and they will be added to your new plan.',
    'contact_request_title' => ':name wants to contact you',
    'contact_request_body' => ':name, profession :job — would like to contact you. Please review the request and respond.',
    'contact_request_body_nojob' => ':name would like to contact you. Please review the request and respond.',
    'contact_approved_title' => ':name allowed contact',
    'contact_approved_body' => ':name has allowed you to view their contact details. Open the profile to see them now.',
    'contact_rejected_title' => 'Contact request not accepted',
    'contact_rejected_body' => ':name is not accepting contact requests right now. You can browse other profiles.',
    'contact_warning_title' => 'A special note about contact requests',
    'contact_warning_body' => 'You have declined many (:n) contact requests. On behalf of HeavenlyMatch we kindly ask you to be sincere about contact, and to decline only those you are genuinely not interested in.',
    'interest_reminder_title'   => ':name reminded you of their interest',
    'interest_reminder_body'    => ':name is waiting for your answer. Please look at the interest and respond.',
];
