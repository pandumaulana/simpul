<?php

namespace App\Filament\Widgets;

use App\Models\Invitation;
use App\Models\Payment;
use App\Models\User;
use Filament\Widgets\StatsOverviewWidget as BaseWidget;
use Filament\Widgets\StatsOverviewWidget\Stat;

class StatsOverview extends BaseWidget
{
    protected function getStats(): array
    {
        return [
            Stat::make('Total User', User::where('role', '!=', 'admin')->count())
                ->description('Terdaftar')
                ->color('primary'),
            Stat::make('Undangan Aktif', Invitation::where('status', 'active')->count())
                ->description('Sedang aktif')
                ->color('success'),
            Stat::make('Pembayaran Pending', Payment::where('status', 'pending')->count())
                ->description('Menunggu konfirmasi')
                ->color('warning'),
        ];
    }
}
