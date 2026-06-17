<?php

namespace App\Filament\Resources;

use App\Filament\Resources\UserResource\Pages;
use App\Models\User;
use Filament\Forms;
use Filament\Forms\Form;
use Filament\Resources\Resource;
use Filament\Tables;
use Filament\Tables\Table;

class UserResource extends Resource
{
    protected static ?string $model = User::class;
    protected static ?string $navigationIcon = 'heroicon-o-users';
    protected static ?string $navigationLabel = 'Pengguna';
    protected static ?int $navigationSort = 2;

    public static function form(Form $form): Form
    {
        return $form->schema([
            Forms\Components\TextInput::make('name')->required(),
            Forms\Components\TextInput::make('email')->email()->required(),
            Forms\Components\Select::make('role')
                ->options(['individual' => 'Individual', 'organizer' => 'Organizer', 'admin' => 'Admin'])
                ->required(),
            Forms\Components\Select::make('plan')
                ->options(['free' => 'Free', 'pro' => 'Pro', 'organizer' => 'Organizer'])
                ->required(),
            Forms\Components\DateTimePicker::make('plan_expires_at')
                ->label('Paket Berakhir'),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->defaultSort('created_at', 'desc')
            ->columns([
                Tables\Columns\TextColumn::make('name')->searchable(),
                Tables\Columns\TextColumn::make('email')->searchable(),
                Tables\Columns\TextColumn::make('role')
                    ->badge()
                    ->color(fn (string $state) => match ($state) {
                        'admin'     => 'primary',
                        'organizer' => 'success',
                        default     => 'gray',
                    }),
                Tables\Columns\TextColumn::make('plan')
                    ->badge()
                    ->color(fn (string $state) => match ($state) {
                        'pro'       => 'warning',
                        'organizer' => 'success',
                        default     => 'gray',
                    }),
                Tables\Columns\TextColumn::make('plan_expires_at')
                    ->label('Berakhir')
                    ->dateTime('d M Y')
                    ->placeholder('—'),
                Tables\Columns\TextColumn::make('invitations_count')
                    ->label('Undangan')
                    ->counts('invitations'),
                Tables\Columns\TextColumn::make('created_at')
                    ->label('Daftar')
                    ->dateTime('d M Y')
                    ->sortable(),
            ])
            ->filters([
                Tables\Filters\SelectFilter::make('plan')
                    ->options(['free' => 'Free', 'pro' => 'Pro', 'organizer' => 'Organizer']),
                Tables\Filters\SelectFilter::make('role')
                    ->options(['individual' => 'Individual', 'organizer' => 'Organizer', 'admin' => 'Admin']),
            ])
            ->actions([
                Tables\Actions\EditAction::make(),
            ]);
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListUsers::route('/'),
            'edit'  => Pages\EditUser::route('/{record}/edit'),
        ];
    }
}
