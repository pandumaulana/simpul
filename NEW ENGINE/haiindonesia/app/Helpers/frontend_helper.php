<?php

if (! function_exists('timeAgo')) {
    function timeAgo(string $datetime): string
    {
        if (! $datetime) return '';

        $now  = new DateTime();
        $past = new DateTime($datetime);
        $diff = $now->diff($past);

        if ($diff->days === 0) {
            if ($diff->h === 0) {
                return $diff->i <= 1 ? 'Baru saja' : $diff->i . ' menit lalu';
            }
            return $diff->h . ' jam lalu';
        }
        if ($diff->days < 7) {
            return $diff->days . ' hari lalu';
        }

        return $past->format('d M Y');
    }
}
