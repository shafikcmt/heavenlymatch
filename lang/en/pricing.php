<?php

declare(strict_types=1);

return [

    'page_title'    => 'Membership Plans',
    'page_subtitle' => 'Choose the plan that suits your journey',
    'most_popular'  => 'Most Popular',
    'current_plan'  => 'Current Plan',
    'upgrade'       => 'Upgrade',
    'get_started'   => 'Get Started',
    'per_month'     => '/month',
    'per_year'      => '/year',
    'free_forever'  => 'Forever Free',
    'save_percent'  => 'Save :percent%',
    'bdt'           => '৳',

    // Plans
    'plan_free'     => 'Free',
    'plan_silver'   => 'Silver',
    'plan_gold'     => 'Gold',
    'plan_diamond'  => 'Diamond',

    // Durations
    'duration_monthly'    => '1 Month',
    'duration_quarterly'  => '3 Months',
    'duration_biannual'   => '6 Months',
    'duration_annual'     => '1 Year',

    // Features
    'feature_browse'          => 'Browse profiles',
    'feature_interests'       => 'Send up to :n interests per month',
    'feature_interests_unlimited' => 'Unlimited interests',
    'feature_messaging'       => 'Message accepted connections',
    'feature_contact_unlock'  => 'Unlock :n contacts per month',
    'feature_contact_unlimited' => 'Unlimited contact unlock',
    'feature_who_viewed'      => 'See who viewed your profile',
    'feature_advanced_filter' => 'Advanced search filters',
    'feature_priority'        => 'Priority listing in search',
    'feature_boost'           => 'Monthly profile boost (:n boost)',
    'feature_photo_access'    => 'Request photo access',
    'feature_verified_badge'  => 'Verified badge priority',
    'feature_daily_recs'      => 'Enhanced daily recommendations',
    'feature_guardian'        => 'Guardian / Wali messaging support',

    // Payment section
    'payment_title'       => 'Complete Your Payment',
    'payment_method'      => 'Payment Method',
    'payment_bkash'       => 'bKash',
    'payment_nagad'       => 'Nagad',
    'payment_bank'        => 'Bank Transfer',
    'payment_instructions'=> 'How to Pay',
    'bkash_instructions'  => 'Send :amount BDT to our bKash number :number. Use your registered mobile as the reference.',
    'nagad_instructions'  => 'Send :amount BDT to our Nagad number :number. Use your registered mobile as the reference.',
    'sender_number'       => 'Your bKash / Nagad Number',
    'transaction_id'      => 'Transaction ID',
    'transaction_id_hint' => 'Enter the 10-digit transaction ID from your payment confirmation.',
    'screenshot'          => 'Payment Screenshot (Optional)',
    'submit_payment'      => 'Submit for Approval',
    'payment_submitted'   => 'Payment submitted! Your account will be upgraded within 24 hours after verification.',
    'payment_pending'     => 'Your payment is under review.',
    'payment_approved'    => 'Your payment was approved. Enjoy your :plan membership!',
    'payment_rejected'    => 'Your payment was rejected. Please contact support.',

    // Upgrade benefits callout
    'unlock_title'    => 'Why Upgrade?',
    'unlock_matches'  => 'Find matches faster',
    'unlock_contact'  => 'Get direct contact details',
    'unlock_privacy'  => 'Better privacy controls',
    'unlock_support'  => 'Priority customer support',

    // CTA variants
    'cta_choose_plan'          => 'Choose Plan',
    'cta_current_plan'         => 'Current Plan',
    'cta_upgrade_now'          => 'Upgrade Now',
    'cta_renew_plan'           => 'Renew Plan',

    // Feature comparison matrix
    'matrix_title'             => 'Feature Comparison',
    'matrix_feature'           => 'Feature',
    'feature_contacts'         => 'Contact Views',
    'feature_messages'         => 'Messages',
    'feature_boost_hours'      => 'Profile Boost',
    'feature_priority_placement' => 'Priority Placement',
    'feature_family_support'   => 'Family / Wali Support',
    'unlimited'                => 'Unlimited',
    'included'                 => '✓',
    'not_included'             => '—',

    // Status page
    'status_page_title'        => 'Payment Status',
    'status_approved'          => 'Approved',
    'status_rejected_label'    => 'Rejected',
    'status_under_review'      => 'Under Review',

    // Payment incomplete state
    'payment_incomplete_title' => 'Payment Incomplete',
    'payment_incomplete_msg'   => "You haven't submitted your payment details yet.",
    'complete_payment'         => 'Complete Payment',
    'rejection_reason'         => 'Reason:',

    // Transaction detail row labels
    'row_plan'                 => 'Plan',
    'row_amount'               => 'Amount',
    'row_reference'            => 'Ref',
    'row_status'               => 'Status',
    'row_submitted'            => 'Submitted',

    // Manual payment form
    'submit_details_title'     => 'Submit Payment Details',
    'number_label'             => 'Number',
    'upload_hint'              => 'JPG, PNG, WebP · max 2MB',
    'click_to_upload'          => 'Click to upload screenshot',
    'remove'                   => 'Remove',
    'copy'                     => 'Copy',
    'copied'                   => 'Copied!',
    'txn_ref_label'            => 'Transaction ref:',

    // Plans page misc
    'plans_empty'              => 'No plans available at this time.',
    'select_plan_hint'         => 'Select a plan above to continue',
    'select_duration'          => 'Select Duration',
    'manual_no_number_instructions' => 'Send your payment via bKash, Nagad, or Bank Transfer, then enter your sender number and transaction ID below. Our team will verify and activate your membership within 24 hours.',

    // Validation error messages (used in controller __())
    'error_mobile'             => 'Please enter a valid Bangladesh mobile number (01XXXXXXXXX).',
    'error_txn_id_required'    => 'Transaction ID is required.',
    'error_txn_id_min'         => 'Transaction ID must be at least 8 characters.',
    'error_txn_duplicate'      => 'This transaction ID has already been submitted. Please double-check your payment details.',

    'packs_title' => 'Or buy specific profiles',
    'packs_subtitle' => 'No membership needed — pay once to see the contact details of only the profiles you want.',
    'pack_profiles_label' => ':n profiles',
    'pack_one_profile' => '1 profile',
    'pack_per_profile' => '৳:p per profile',
    'pack_contact_all' => 'Phone & WhatsApp numbers',
    'pack_no_expiry' => 'No expiry — use whenever you like',
    'pack_buy' => 'Buy this pack',
    'pack_selected' => 'Selected',
    'pack_credits_banner' => 'You have :n profile contact credit(s).',
    'carryover_active' => 'You still have :n profile view(s) left on your current plan. Renew now and they are added to your new plan — none are lost!',
    'carryover_expired' => 'You had :n profile view(s) left on your previous plan. Renew your plan and they will be added to your new plan.',
    'coupon_chat_name'           => 'Message coupon (one person)',
    'coupon_contact_name'        => 'Contact details coupon (one profile)',
];
