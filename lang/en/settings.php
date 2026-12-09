<?php

declare(strict_types=1);

return [

    // ── Page ───────────────────────────────────────────────────────────────────
    'title'         => 'Settings',
    'page_subtitle' => 'Manage your account, privacy, and preferences',

    // ── Tabs ───────────────────────────────────────────────────────────────────
    'tab_account'  => 'Account',
    'tab_password' => 'Security',
    'tab_danger'   => 'Danger Zone',

    // ── Account Information ────────────────────────────────────────────────────
    'section_account'       => 'Account Information',
    'full_name'             => 'Full Name',
    'email'                 => 'Email Address',
    'email_readonly_hint'   => 'Email cannot be changed. Contact support if needed.',
    'mobile_number'         => 'Mobile Number',
    'mobile_placeholder'    => '01XXXXXXXXX',
    'registration_id_label' => 'Member ID',
    'account_status_label'  => 'Account Status',

    // ── Language Preference ────────────────────────────────────────────────────
    'section_language'   => 'Language Preference',
    'language_en'        => 'English',
    'language_bn'        => 'বাংলা (Bangla)',
    'language_save_hint' => 'Your language preference will apply on the next page load after saving.',

    // ── Platform Mode ──────────────────────────────────────────────────────────
    'section_platform'      => 'Platform Mode',
    'platform_general'      => 'General',
    'platform_general_desc' => 'Standard matrimony experience',
    'platform_islamic'      => 'Islamic / Halal',
    'platform_islamic_desc' => 'Privacy-first, Wali/guardian support, photos blurred by default',

    // ── Photo Privacy ──────────────────────────────────────────────────────────
    'section_photo'          => 'Photo Privacy',
    'photo_vis_public'       => 'Visible to All',
    'photo_vis_public_desc'  => 'Anyone — including guests — can see your photos',
    'photo_vis_members'      => 'Members Only',
    'photo_vis_members_desc' => 'Only registered and logged-in members can see clearly',
    'photo_vis_blurred'      => 'Blurred (Request Required)',
    'photo_vis_blurred_desc' => 'Photos are blurred for everyone until you approve their request',
    'photo_privacy_notice'   => 'In Islamic mode, we recommend "Blurred" visibility for modesty.',

    // ── Save ───────────────────────────────────────────────────────────────────
    'save_account'  => 'Save Changes',
    'account_saved' => 'Account settings saved.',

    // ── Security / Password ────────────────────────────────────────────────────
    'section_password'         => 'Change Password',
    'current_password'         => 'Current Password',
    'new_password'             => 'New Password',
    'new_password_placeholder' => 'Minimum 8 characters',
    'confirm_password'         => 'Confirm New Password',
    'update_password'          => 'Update Password',
    'password_updated'         => 'Password updated successfully.',
    'security_notice'          => 'Use a strong, unique password with letters, numbers, and symbols to keep your account safe.',

    // ── Danger Zone ────────────────────────────────────────────────────────────
    'section_danger'       => 'Delete Account',
    'danger_warning'       => 'This action is permanent and cannot be undone. All your data, biodata, photos, and messages will be permanently deleted.',
    'danger_confirm_label' => 'Enter your current password to confirm deletion',
    'delete_account_btn'   => 'Permanently Delete My Account',
    'account_deleted'      => 'Your account has been deleted.',

    // ── Privacy assurance ─────────────────────────────────────────────────────
    'privacy_protected' => 'Your privacy is protected.',

    // Validation errors
    'error_current_password' => 'The current password you entered is incorrect.',
    'error_delete_password'  => 'Incorrect password. Your account was not deleted.',

    // ── Account settings menu / blocks / visibility ───────────────────────────
    'menu_account' => 'Account Information',
    'menu_privacy' => 'Privacy Settings',
    'menu_blocked' => 'Blocked Profiles',
    'menu_ignored' => 'Ignored Profiles',
    'menu_password' => 'Change Password',
    'menu_visibility' => 'Deactivate / Hide Profile',
    'menu_delete' => 'Delete Account',
    'menu_logout' => 'Logout',
    'menu_back' => 'Settings',
    'blocked_title' => 'Blocked Profiles',
    'blocked_desc' => 'Blocked members cannot see your profile, send you interest or message you, and you will not see them.',
    'blocked_empty' => 'You have not blocked anyone.',
    'ignored_title' => 'Ignored Profiles',
    'ignored_desc' => 'Ignored profiles are removed from your search and matches. They can still see you.',
    'ignored_empty' => 'You have not ignored any profile.',
    'unblock' => 'Unblock',
    'unignore' => 'Remove',
    'blocked_since' => 'Since',
    'blocked_done' => 'Profile blocked. You will not see each other.',
    'ignored_done' => 'Profile ignored. It will no longer appear in your results.',
    'unblocked_done' => 'Removed from the list.',
    'blocked_cannot_message' => 'You cannot message this member.',
    'privacy_title' => 'Privacy Settings',
    'privacy_desc' => 'Choose who can see your photos and how you appear on the platform.',
    'visibility_title' => 'Deactivate / Hide Profile',
    'visibility_desc' => "Hiding your profile removes it from search, matches and other members' view. Your data is kept and you can bring it back any time.",
    'visibility_status_active' => 'Your profile is visible',
    'visibility_status_hidden' => 'Your profile is hidden',
    'hide_profile' => 'Hide My Profile',
    'show_profile' => 'Make My Profile Visible',
    'hide_confirm' => 'Hide your profile from everyone?',
    'profile_hidden_done' => 'Your profile is now hidden.',
    'profile_visible_done' => 'Your profile is visible again.',
    'delete_title' => 'Delete Account',
    'delete_hint' => 'Prefer a break? Hide your profile instead — you can restore it later.',
    'logout_confirm' => 'Log out of your account?',
    'hidden_banner' => 'Your profile is hidden from other members.',
    'action_block' => 'Block this profile',
    'action_ignore' => 'Ignore this profile',
    'block_confirm' => 'Block this profile? You will not see each other anymore.',
    'ignore_confirm' => 'Ignore this profile? It will be removed from your results.',
    'menu_subtitle_account' => 'Name, contact, language',
    'menu_subtitle_privacy' => 'Photos & profile visibility',
    'menu_subtitle_blocked' => 'Manage blocked members',
    'menu_subtitle_ignored' => 'Profiles hidden from your results',
    'menu_subtitle_password' => 'Update your password',
    'menu_subtitle_visibility' => 'Pause your profile temporarily',
    'menu_subtitle_delete' => 'Permanently remove your data',
    'photo_visibility_unchosen' => 'You have not chosen your photo visibility yet. Pick one below and save. Until then your photo stays restricted for safety.',
];
