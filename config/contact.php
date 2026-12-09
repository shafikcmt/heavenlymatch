<?php

return [
    // Rejected contact requests after which the member gets a "please be sincere" notice.
    'warn_after' => (int) env('CONTACT_WARN_AFTER', 10),
    // Rejected contact requests after which the member is listed for admin follow-up.
    'flag_after' => (int) env('CONTACT_FLAG_AFTER', 15),
    // After a rejection the same member may ask again only after this many days.
    'retry_days' => (int) env('CONTACT_RETRY_DAYS', 7),
];
