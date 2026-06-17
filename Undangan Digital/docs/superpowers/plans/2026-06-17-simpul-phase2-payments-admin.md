# SIMPUL Phase 2 — Amplop Digital, Pembayaran & Admin Panel

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add digital envelopes (bank accounts / QRIS) per invitation, a manual bank transfer payment/upgrade flow, and a Laravel Filament v3 admin panel for payment confirmation and user management.

**Architecture:** Two new DB tables (`digital_envelopes`, `payments`) with dedicated controllers and policies following the existing Phase 1 patterns. Filament v3 is installed as a separate panel at `/admin` using the `web` (session) guard — entirely independent of the Sanctum API. Frontend gets a new Editor amplop tab, an updated InvitationView amplop section, and a Dashboard Upgrade tab with payment form.

**Tech Stack:** Laravel 10 · Laravel Filament v3 · React 18 + Vite · PHP 8.1 · MySQL · SQLite (tests) · Zustand

---

## Branch Setup

Before starting, create and check out:
```bash
cd "/Users/panduarc/Undangan Digital"
git checkout -b feature/phase2-payments-admin
```

---

## File Map

**Backend (new files):**
- `api/database/migrations/2026_06_17_000001_create_digital_envelopes_table.php`
- `api/database/migrations/2026_06_17_000002_create_payments_table.php`
- `api/app/Models/DigitalEnvelope.php`
- `api/app/Models/Payment.php`
- `api/app/Http/Controllers/DigitalEnvelopeController.php`
- `api/app/Http/Controllers/PaymentController.php`
- `api/app/Policies/DigitalEnvelopePolicy.php`
- `api/tests/Feature/DigitalEnvelopeTest.php`
- `api/tests/Feature/PaymentTest.php`

**Backend (modified files):**
- `api/app/Models/Invitation.php` — add `digitalEnvelopes()` HasMany
- `api/app/Models/User.php` — add `payments()` HasMany, implement `FilamentUser`, add `canAccessPanel()`
- `api/app/Providers/AuthServiceProvider.php` — register `DigitalEnvelopePolicy`
- `api/app/Http/Controllers/InvitationController.php` — eager-load `digitalEnvelopes` in `showPublic`
- `api/routes/api.php` — add envelope and payment routes

**Filament Admin (new files — created after `filament:install`):**
- `api/app/Providers/Filament/AdminPanelProvider.php` — created by artisan, then configured
- `api/app/Filament/Resources/PaymentResource.php`
- `api/app/Filament/Resources/PaymentResource/Pages/ListPayments.php`
- `api/app/Filament/Resources/UserResource.php`
- `api/app/Filament/Resources/UserResource/Pages/ListUsers.php`
- `api/app/Filament/Widgets/StatsOverview.php`

**Frontend (new files):**
- `web/src/api/envelopes.js`
- `web/src/api/payments.js`

**Frontend (modified files):**
- `web/src/pages/Editor.jsx` — add Amplop tab (bank account CRUD + QRIS upload)
- `web/src/pages/InvitationView.jsx` — amplop section reads `invitation.digital_envelopes` from API
- `web/src/pages/Dashboard.jsx` — add Upgrade tab (plan cards + payment form)

---

## Task 1: Migrations — digital_envelopes + payments

**Files:**
- Create: `api/database/migrations/2026_06_17_000001_create_digital_envelopes_table.php`
- Create: `api/database/migrations/2026_06_17_000002_create_payments_table.php`

- [ ] **Step 1: Create digital_envelopes migration**

```bash
cd "/Users/panduarc/Undangan Digital/api"
php artisan make:migration create_digital_envelopes_table
```

Rename the generated file to `2026_06_17_000001_create_digital_envelopes_table.php`, then write:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('digital_envelopes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invitation_id')->constrained()->cascadeOnDelete();
            $table->string('bank_name');
            $table->string('account_name');
            $table->string('account_number')->nullable();
            $table->string('qris_image_url')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('digital_envelopes');
    }
};
```

- [ ] **Step 2: Create payments migration**

```bash
php artisan make:migration create_payments_table
```

Rename to `2026_06_17_000002_create_payments_table.php`, then write:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->enum('plan', ['pro', 'organizer']);
            $table->unsignedInteger('amount');
            $table->string('bank_from');
            $table->string('transfer_proof_url');
            $table->enum('status', ['pending', 'confirmed', 'rejected'])->default('pending');
            $table->timestamp('confirmed_at')->nullable();
            $table->foreignId('confirmed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['user_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
```

- [ ] **Step 3: Run migrations**

```bash
cd "/Users/panduarc/Undangan Digital/api"
php artisan migrate
```

Expected: `digital_envelopes` and `payments` tables created.

- [ ] **Step 4: Commit**

```bash
cd "/Users/panduarc/Undangan Digital"
git add api/database/migrations/
git commit -m "feat: add digital_envelopes and payments migrations"
```

---

## Task 2: Models — DigitalEnvelope, Payment, and Relationships

**Files:**
- Create: `api/app/Models/DigitalEnvelope.php`
- Create: `api/app/Models/Payment.php`
- Modify: `api/app/Models/Invitation.php`
- Modify: `api/app/Models/User.php`

- [ ] **Step 1: Create DigitalEnvelope model**

```php
<?php
// api/app/Models/DigitalEnvelope.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DigitalEnvelope extends Model
{
    use HasFactory;

    protected $fillable = [
        'invitation_id', 'bank_name', 'account_name',
        'account_number', 'qris_image_url',
    ];

    public function invitation(): BelongsTo
    {
        return $this->belongsTo(Invitation::class);
    }
}
```

- [ ] **Step 2: Create Payment model**

```php
<?php
// api/app/Models/Payment.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 'plan', 'amount', 'bank_from',
        'transfer_proof_url', 'status', 'confirmed_at', 'confirmed_by',
    ];

    protected $casts = [
        'confirmed_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function confirmedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'confirmed_by');
    }

    public function activatePlan(): void
    {
        $expiresAt = $this->plan === 'organizer' ? now()->addMonth() : null;
        $this->user->update([
            'plan'            => $this->plan,
            'plan_expires_at' => $expiresAt,
        ]);
    }
}
```

- [ ] **Step 3: Add `digitalEnvelopes()` to Invitation model**

In `api/app/Models/Invitation.php`, add this import and method:

```php
// Add import at top (after existing use statements):
use Illuminate\Database\Eloquent\Relations\HasMany;

// Add method after guests():
public function digitalEnvelopes(): HasMany
{
    return $this->hasMany(DigitalEnvelope::class);
}
```

(Note: `HasMany` is already imported — just add the method body.)

- [ ] **Step 4: Add `payments()` to User model**

In `api/app/Models/User.php`, add after the `invitations()` method:

```php
public function payments(): HasMany
{
    return $this->hasMany(Payment::class);
}
```

- [ ] **Step 5: Commit**

```bash
cd "/Users/panduarc/Undangan Digital"
git add api/app/Models/
git commit -m "feat: DigitalEnvelope and Payment models with relationships"
```

---

## Task 3: Digital Envelope API + Tests

**Files:**
- Create: `api/app/Http/Controllers/DigitalEnvelopeController.php`
- Create: `api/app/Policies/DigitalEnvelopePolicy.php`
- Modify: `api/app/Providers/AuthServiceProvider.php`
- Modify: `api/routes/api.php`
- Modify: `api/app/Http/Controllers/InvitationController.php` (showPublic eager-load)
- Create: `api/tests/Feature/DigitalEnvelopeTest.php`

- [ ] **Step 1: Write failing tests**

```php
<?php
// api/tests/Feature/DigitalEnvelopeTest.php

namespace Tests\Feature;

use App\Models\DigitalEnvelope;
use App\Models\Invitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DigitalEnvelopeTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsUser(array $attrs = []): array
    {
        $user  = User::factory()->create($attrs);
        $token = $user->createToken('test')->plainTextToken;
        return [$user, $token];
    }

    public function test_owner_can_list_envelopes(): void
    {
        [$user, $token] = $this->actingAsUser();
        $invitation = Invitation::factory()->create(['user_id' => $user->id]);
        DigitalEnvelope::create([
            'invitation_id'  => $invitation->id,
            'bank_name'      => 'BCA',
            'account_name'   => 'Salma N.',
            'account_number' => '1234567890',
        ]);

        $response = $this->withToken($token)
            ->getJson("/api/invitations/{$invitation->id}/envelopes");

        $response->assertStatus(200)
                 ->assertJsonCount(1);
    }

    public function test_owner_can_create_envelope(): void
    {
        [$user, $token] = $this->actingAsUser();
        $invitation = Invitation::factory()->create(['user_id' => $user->id]);

        $response = $this->withToken($token)
            ->postJson("/api/invitations/{$invitation->id}/envelopes", [
                'bank_name'      => 'BCA',
                'account_name'   => 'Salma N.',
                'account_number' => '1234567890',
            ]);

        $response->assertStatus(201)
                 ->assertJsonFragment(['bank_name' => 'BCA']);

        $this->assertDatabaseHas('digital_envelopes', ['bank_name' => 'BCA']);
    }

    public function test_non_owner_cannot_create_envelope(): void
    {
        [$owner, ]   = $this->actingAsUser();
        [$other, $token] = $this->actingAsUser();
        $invitation  = Invitation::factory()->create(['user_id' => $owner->id]);

        $response = $this->withToken($token)
            ->postJson("/api/invitations/{$invitation->id}/envelopes", [
                'bank_name'      => 'BCA',
                'account_name'   => 'Salma N.',
                'account_number' => '1234567890',
            ]);

        $response->assertStatus(403);
    }

    public function test_owner_can_delete_envelope(): void
    {
        [$user, $token] = $this->actingAsUser();
        $invitation = Invitation::factory()->create(['user_id' => $user->id]);
        $envelope   = DigitalEnvelope::create([
            'invitation_id'  => $invitation->id,
            'bank_name'      => 'BCA',
            'account_name'   => 'Salma N.',
            'account_number' => '1234567890',
        ]);

        $response = $this->withToken($token)
            ->deleteJson("/api/envelopes/{$envelope->id}");

        $response->assertStatus(204);
        $this->assertDatabaseMissing('digital_envelopes', ['id' => $envelope->id]);
    }

    public function test_public_invitation_includes_envelopes(): void
    {
        $user       = User::factory()->create();
        $invitation = Invitation::factory()->create([
            'user_id' => $user->id,
            'status'  => 'active',
        ]);
        DigitalEnvelope::create([
            'invitation_id'  => $invitation->id,
            'bank_name'      => 'BCA',
            'account_name'   => 'Salma N.',
            'account_number' => '1234567890',
        ]);

        $response = $this->getJson("/api/i/{$invitation->slug}");

        $response->assertStatus(200)
                 ->assertJsonPath('digital_envelopes.0.bank_name', 'BCA');
    }
}
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
cd "/Users/panduarc/Undangan Digital/api"
php artisan test --filter=DigitalEnvelopeTest
```

Expected: All 5 tests FAIL (class/route not found).

- [ ] **Step 3: Create DigitalEnvelopePolicy**

```php
<?php
// api/app/Policies/DigitalEnvelopePolicy.php

namespace App\Policies;

use App\Models\DigitalEnvelope;
use App\Models\Invitation;
use App\Models\User;

class DigitalEnvelopePolicy
{
    public function create(User $user, Invitation $invitation): bool
    {
        return $user->id === $invitation->user_id;
    }

    public function delete(User $user, DigitalEnvelope $envelope): bool
    {
        return $user->id === $envelope->invitation->user_id;
    }
}
```

- [ ] **Step 4: Register policy in AuthServiceProvider**

In `api/app/Providers/AuthServiceProvider.php`, add to `$policies`:

```php
protected $policies = [
    \App\Models\Invitation::class     => \App\Policies\InvitationPolicy::class,
    \App\Models\DigitalEnvelope::class => \App\Policies\DigitalEnvelopePolicy::class,
];
```

- [ ] **Step 5: Create DigitalEnvelopeController**

```php
<?php
// api/app/Http/Controllers/DigitalEnvelopeController.php

namespace App\Http\Controllers;

use App\Models\DigitalEnvelope;
use App\Models\Invitation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DigitalEnvelopeController extends Controller
{
    public function index(Invitation $invitation): JsonResponse
    {
        $this->authorize('create', [DigitalEnvelope::class, $invitation]);
        return response()->json($invitation->digitalEnvelopes);
    }

    public function store(Request $request, Invitation $invitation): JsonResponse
    {
        $this->authorize('create', [DigitalEnvelope::class, $invitation]);

        $data = $request->validate([
            'bank_name'      => 'required|string|max:100',
            'account_name'   => 'required|string|max:150',
            'account_number' => 'nullable|string|max:50',
            'qris_image_url' => 'nullable|string|max:500',
        ]);

        $envelope = $invitation->digitalEnvelopes()->create($data);

        return response()->json($envelope, 201);
    }

    public function destroy(DigitalEnvelope $envelope): JsonResponse
    {
        $this->authorize('delete', $envelope);
        $envelope->delete();
        return response()->json(null, 204);
    }
}
```

- [ ] **Step 6: Update showPublic to eager-load envelopes**

In `api/app/Http/Controllers/InvitationController.php`, find `showPublic` and replace:

```php
public function showPublic(string $slug): JsonResponse
{
    $invitation = Invitation::where('slug', $slug)
        ->where('status', 'active')
        ->with('digitalEnvelopes')
        ->firstOrFail();

    return response()->json($invitation);
}
```

- [ ] **Step 7: Add routes**

In `api/routes/api.php`, inside the `auth:sanctum` middleware group, add:

```php
Route::get('/invitations/{invitation}/envelopes',  [DigitalEnvelopeController::class, 'index']);
Route::post('/invitations/{invitation}/envelopes', [DigitalEnvelopeController::class, 'store']);
Route::delete('/envelopes/{envelope}',             [DigitalEnvelopeController::class, 'destroy']);
```

Also add the import at the top of the file:
```php
use App\Http\Controllers\DigitalEnvelopeController;
```

- [ ] **Step 8: Run tests — must pass**

```bash
cd "/Users/panduarc/Undangan Digital/api"
php artisan test --filter=DigitalEnvelopeTest
```

Expected: 5 tests PASS.

- [ ] **Step 9: Run full test suite to verify no regression**

```bash
php artisan test
```

Expected: 24 tests pass, 0 failures.

- [ ] **Step 10: Commit**

```bash
cd "/Users/panduarc/Undangan Digital"
git add api/
git commit -m "feat: digital envelope API with owner policy and public eager-load"
```

---

## Task 4: Payment API + Tests

**Files:**
- Create: `api/app/Http/Controllers/PaymentController.php`
- Modify: `api/routes/api.php`
- Create: `api/tests/Feature/PaymentTest.php`

- [ ] **Step 1: Write failing tests**

```php
<?php
// api/tests/Feature/PaymentTest.php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PaymentTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsUser(array $attrs = []): array
    {
        $user  = User::factory()->create($attrs);
        $token = $user->createToken('test')->plainTextToken;
        return [$user, $token];
    }

    public function test_user_can_submit_payment(): void
    {
        Storage::fake('public');
        [$user, $token] = $this->actingAsUser();

        $response = $this->withToken($token)
            ->postJson('/api/payments', [
                'plan'           => 'pro',
                'bank_from'      => 'BCA a.n. Budi Santoso - 1234567890',
                'transfer_proof' => UploadedFile::fake()->image('proof.jpg'),
            ]);

        $response->assertStatus(201)
                 ->assertJsonFragment(['plan' => 'pro', 'status' => 'pending'])
                 ->assertJsonStructure(['id', 'plan', 'amount', 'status', 'transfer_proof_url']);

        $this->assertDatabaseHas('payments', [
            'user_id' => $user->id,
            'plan'    => 'pro',
            'amount'  => 99000,
            'status'  => 'pending',
        ]);
    }

    public function test_user_can_list_own_payments(): void
    {
        [$user, $token] = $this->actingAsUser();
        Payment::factory()->create(['user_id' => $user->id]);

        $other = User::factory()->create();
        Payment::factory()->create(['user_id' => $other->id]);

        $response = $this->withToken($token)->getJson('/api/payments');

        $response->assertStatus(200);
        $this->assertCount(1, $response->json());
    }

    public function test_organizer_payment_amount_is_correct(): void
    {
        Storage::fake('public');
        [$user, $token] = $this->actingAsUser();

        $response = $this->withToken($token)
            ->postJson('/api/payments', [
                'plan'           => 'organizer',
                'bank_from'      => 'BCA a.n. Budi - 9876543210',
                'transfer_proof' => UploadedFile::fake()->image('proof.jpg'),
            ]);

        $response->assertStatus(201)
                 ->assertJsonFragment(['amount' => 299000]);
    }

    public function test_plan_activates_after_confirmation(): void
    {
        $user    = User::factory()->create(['plan' => 'free']);
        $payment = Payment::factory()->create([
            'user_id' => $user->id,
            'plan'    => 'pro',
            'status'  => 'pending',
        ]);

        $payment->activatePlan();

        $this->assertDatabaseHas('users', [
            'id'   => $user->id,
            'plan' => 'pro',
        ]);
    }
}
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
cd "/Users/panduarc/Undangan Digital/api"
php artisan test --filter=PaymentTest
```

Expected: All 4 tests FAIL.

- [ ] **Step 3: Create Payment factory**

```bash
php artisan make:factory PaymentFactory --model=Payment
```

Write `api/database/factories/PaymentFactory.php`:

```php
<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class PaymentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id'            => User::factory(),
            'plan'               => $this->faker->randomElement(['pro', 'organizer']),
            'amount'             => $this->faker->randomElement([99000, 299000]),
            'bank_from'          => 'BCA a.n. ' . $this->faker->name(),
            'transfer_proof_url' => 'https://via.placeholder.com/300',
            'status'             => 'pending',
        ];
    }
}
```

- [ ] **Step 4: Create PaymentController**

```php
<?php
// api/app/Http/Controllers/PaymentController.php

namespace App\Http\Controllers;

use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    private const AMOUNTS = [
        'pro'       => 99000,
        'organizer' => 299000,
    ];

    public function index(Request $request): JsonResponse
    {
        $payments = $request->user()->payments()->latest()->get();
        return response()->json($payments);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'plan'           => 'required|in:pro,organizer',
            'bank_from'      => 'required|string|max:200',
            'transfer_proof' => 'required|file|mimes:jpg,jpeg,png|max:5120',
        ]);

        $file = $request->file('transfer_proof');
        $name = Str::uuid() . '.' . $file->getClientOriginalExtension();
        $path = $file->storeAs('proofs', $name, 'public');

        $payment = $request->user()->payments()->create([
            'plan'               => $request->plan,
            'amount'             => self::AMOUNTS[$request->plan],
            'bank_from'          => $request->bank_from,
            'transfer_proof_url' => asset("storage/{$path}"),
            'status'             => 'pending',
        ]);

        return response()->json($payment, 201);
    }
}
```

- [ ] **Step 5: Add routes**

In `api/routes/api.php`, inside the `auth:sanctum` group, add:

```php
use App\Http\Controllers\PaymentController;

Route::get('/payments',  [PaymentController::class, 'index']);
Route::post('/payments', [PaymentController::class, 'store']);
```

- [ ] **Step 6: Run tests — must pass**

```bash
cd "/Users/panduarc/Undangan Digital/api"
php artisan test --filter=PaymentTest
```

Expected: 4 tests PASS.

- [ ] **Step 7: Run full test suite**

```bash
php artisan test
```

Expected: 28 tests pass, 0 failures.

- [ ] **Step 8: Commit**

```bash
cd "/Users/panduarc/Undangan Digital"
git add api/
git commit -m "feat: payment API — submit with proof upload, list, plan activation"
```

---

## Task 5: Install Laravel Filament v3 + Admin Panel Setup

**Files:**
- Creates: `api/app/Providers/Filament/AdminPanelProvider.php` (via artisan)
- Modify: `api/app/Models/User.php` (implement FilamentUser)
- Create: `api/database/seeders/AdminSeeder.php`

- [ ] **Step 1: Install Filament v3**

```bash
cd "/Users/panduarc/Undangan Digital/api"
composer require filament/filament:"^3.2" -W
```

Expected: Composer resolves and installs `filament/filament ^3.2` and its dependencies. This takes a minute.

- [ ] **Step 2: Run Filament install command**

```bash
php artisan filament:install --panels
```

When prompted for panel ID, type: `admin`

This creates `app/Providers/Filament/AdminPanelProvider.php` and registers it in `bootstrap/providers.php` (or `config/app.php` for Laravel 10 — check and ensure it's registered in `config/app.php` under `providers`).

For Laravel 10, manually add to `config/app.php` providers array if not auto-added:
```php
App\Providers\Filament\AdminPanelProvider::class,
```

- [ ] **Step 3: Configure AdminPanelProvider to restrict to admin role**

Replace contents of `api/app/Providers/Filament/AdminPanelProvider.php`:

```php
<?php

namespace App\Providers\Filament;

use Filament\Http\Middleware\Authenticate;
use Filament\Http\Middleware\DisableBladeIconComponents;
use Filament\Http\Middleware\DispatchServingFilamentEvent;
use Filament\Panel;
use Filament\PanelProvider;
use Filament\Support\Colors\Color;
use Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse;
use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Http\Middleware\VerifyCsrfToken;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Session\Middleware\AuthenticateSession;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\View\Middleware\ShareErrorsFromSession;

class AdminPanelProvider extends PanelProvider
{
    public function panel(Panel $panel): Panel
    {
        return $panel
            ->default()
            ->id('admin')
            ->path('admin')
            ->login()
            ->colors(['primary' => Color::Purple])
            ->discoverResources(in: app_path('Filament/Resources'), for: 'App\\Filament\\Resources')
            ->discoverWidgets(in: app_path('Filament/Widgets'), for: 'App\\Filament\\Widgets')
            ->middleware([
                EncryptCookies::class,
                AddQueuedCookiesToResponse::class,
                StartSession::class,
                AuthenticateSession::class,
                ShareErrorsFromSession::class,
                VerifyCsrfToken::class,
                SubstituteBindings::class,
                DisableBladeIconComponents::class,
                DispatchServingFilamentEvent::class,
            ])
            ->authMiddleware([Authenticate::class]);
    }
}
```

- [ ] **Step 4: Implement FilamentUser on User model**

In `api/app/Models/User.php`, add the interface and method:

```php
// Add to class declaration:
use Filament\Models\Contracts\FilamentUser;
use Filament\Panel;

class User extends Authenticatable implements FilamentUser
{
    // ... existing code ...

    public function canAccessPanel(Panel $panel): bool
    {
        return $this->role === 'admin';
    }
}
```

Also add to the `use` imports at the top:
```php
use Filament\Models\Contracts\FilamentUser;
use Filament\Panel;
```

- [ ] **Step 5: Create admin seeder**

```php
<?php
// api/database/seeders/AdminSeeder.php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@simpul.id'],
            [
                'name'     => 'Admin SIMPUL',
                'password' => Hash::make('simpul-admin-2026'),
                'role'     => 'admin',
                'plan'     => 'organizer',
            ]
        );
    }
}
```

Run the seeder:
```bash
cd "/Users/panduarc/Undangan Digital/api"
php artisan db:seed --class=AdminSeeder
```

- [ ] **Step 6: Publish Filament assets**

```bash
php artisan filament:assets
```

- [ ] **Step 7: Verify Filament is accessible**

Start the server and open `http://localhost:8000/admin`. Should see Filament login page. Login with `admin@simpul.id` / `simpul-admin-2026`. Should be allowed in. Non-admin users should be redirected away.

- [ ] **Step 8: Run full test suite to confirm no regression**

```bash
cd "/Users/panduarc/Undangan Digital/api"
php artisan test
```

Expected: 28 tests pass (Filament install does not break existing tests).

- [ ] **Step 9: Commit**

```bash
cd "/Users/panduarc/Undangan Digital"
git add api/
git commit -m "feat: install Filament v3, configure admin panel, restrict to role=admin"
```

---

## Task 6: Filament PaymentResource

**Files:**
- Create: `api/app/Filament/Resources/PaymentResource.php`
- Create: `api/app/Filament/Resources/PaymentResource/Pages/ListPayments.php`

- [ ] **Step 1: Generate resource via artisan**

```bash
cd "/Users/panduarc/Undangan Digital/api"
php artisan make:filament-resource Payment --simple
```

This creates `app/Filament/Resources/PaymentResource.php` with a basic structure.

- [ ] **Step 2: Replace PaymentResource with full implementation**

Write `api/app/Filament/Resources/PaymentResource.php`:

```php
<?php

namespace App\Filament\Resources;

use App\Filament\Resources\PaymentResource\Pages;
use App\Models\Payment;
use Filament\Forms;
use Filament\Forms\Form;
use Filament\Notifications\Notification;
use Filament\Resources\Resource;
use Filament\Tables;
use Filament\Tables\Table;

class PaymentResource extends Resource
{
    protected static ?string $model = Payment::class;
    protected static ?string $navigationIcon = 'heroicon-o-banknotes';
    protected static ?string $navigationLabel = 'Pembayaran';
    protected static ?int $navigationSort = 1;

    public static function form(Form $form): Form
    {
        return $form->schema([
            Forms\Components\Select::make('status')
                ->options(['pending' => 'Pending', 'confirmed' => 'Konfirmasi', 'rejected' => 'Tolak'])
                ->required(),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->defaultSort('created_at', 'desc')
            ->columns([
                Tables\Columns\TextColumn::make('user.name')
                    ->label('User')
                    ->searchable(),
                Tables\Columns\TextColumn::make('user.email')
                    ->label('Email')
                    ->searchable(),
                Tables\Columns\BadgeColumn::make('plan')
                    ->label('Paket')
                    ->colors(['warning' => 'pro', 'success' => 'organizer']),
                Tables\Columns\TextColumn::make('amount')
                    ->label('Nominal')
                    ->formatStateUsing(fn ($state) => 'Rp ' . number_format($state, 0, ',', '.')),
                Tables\Columns\TextColumn::make('bank_from')
                    ->label('Bank Pengirim')
                    ->limit(40),
                Tables\Columns\ImageColumn::make('transfer_proof_url')
                    ->label('Bukti'),
                Tables\Columns\BadgeColumn::make('status')
                    ->label('Status')
                    ->colors([
                        'warning' => 'pending',
                        'success' => 'confirmed',
                        'danger'  => 'rejected',
                    ]),
                Tables\Columns\TextColumn::make('created_at')
                    ->label('Tanggal')
                    ->dateTime('d M Y H:i')
                    ->sortable(),
            ])
            ->filters([
                Tables\Filters\SelectFilter::make('status')
                    ->options([
                        'pending'   => 'Pending',
                        'confirmed' => 'Dikonfirmasi',
                        'rejected'  => 'Ditolak',
                    ]),
                Tables\Filters\SelectFilter::make('plan')
                    ->options(['pro' => 'Pro', 'organizer' => 'Organizer']),
            ])
            ->actions([
                Tables\Actions\Action::make('confirm')
                    ->label('Konfirmasi')
                    ->icon('heroicon-o-check-circle')
                    ->color('success')
                    ->visible(fn (Payment $record) => $record->status === 'pending')
                    ->requiresConfirmation()
                    ->action(function (Payment $record) {
                        $record->update([
                            'status'       => 'confirmed',
                            'confirmed_at' => now(),
                            'confirmed_by' => auth()->id(),
                        ]);
                        $record->activatePlan();
                        Notification::make()
                            ->title('Pembayaran dikonfirmasi & paket diaktifkan')
                            ->success()
                            ->send();
                    }),
                Tables\Actions\Action::make('reject')
                    ->label('Tolak')
                    ->icon('heroicon-o-x-circle')
                    ->color('danger')
                    ->visible(fn (Payment $record) => $record->status === 'pending')
                    ->requiresConfirmation()
                    ->action(function (Payment $record) {
                        $record->update(['status' => 'rejected']);
                        Notification::make()
                            ->title('Pembayaran ditolak')
                            ->warning()
                            ->send();
                    }),
            ])
            ->bulkActions([]);
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListPayments::route('/'),
        ];
    }
}
```

- [ ] **Step 3: Create ListPayments page**

Write `api/app/Filament/Resources/PaymentResource/Pages/ListPayments.php`:

```php
<?php

namespace App\Filament\Resources\PaymentResource\Pages;

use App\Filament\Resources\PaymentResource;
use Filament\Resources\Pages\ListRecords;

class ListPayments extends ListRecords
{
    protected static string $resource = PaymentResource::class;
}
```

- [ ] **Step 4: Verify in browser**

Start server, go to `http://localhost:8000/admin`, login. The "Pembayaran" menu should appear. Confirm and Reject buttons should work on pending records (create a test payment first via the API if needed).

- [ ] **Step 5: Commit**

```bash
cd "/Users/panduarc/Undangan Digital"
git add api/app/Filament/
git commit -m "feat: Filament PaymentResource with confirm/reject actions and plan activation"
```

---

## Task 7: Filament UserResource + StatsOverview Widget

**Files:**
- Create: `api/app/Filament/Resources/UserResource.php`
- Create: `api/app/Filament/Resources/UserResource/Pages/ListUsers.php`
- Create: `api/app/Filament/Widgets/StatsOverview.php`

- [ ] **Step 1: Generate UserResource**

```bash
cd "/Users/panduarc/Undangan Digital/api"
php artisan make:filament-resource User --simple
```

- [ ] **Step 2: Write full UserResource**

```php
<?php
// api/app/Filament/Resources/UserResource.php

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
                Tables\Columns\BadgeColumn::make('role')
                    ->colors(['primary' => 'admin', 'success' => 'organizer']),
                Tables\Columns\BadgeColumn::make('plan')
                    ->colors(['warning' => 'pro', 'success' => 'organizer']),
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
```

- [ ] **Step 3: Create ListUsers and EditUser pages**

`api/app/Filament/Resources/UserResource/Pages/ListUsers.php`:
```php
<?php

namespace App\Filament\Resources\UserResource\Pages;

use App\Filament\Resources\UserResource;
use Filament\Resources\Pages\ListRecords;

class ListUsers extends ListRecords
{
    protected static string $resource = UserResource::class;
}
```

`api/app/Filament/Resources/UserResource/Pages/EditUser.php`:
```php
<?php

namespace App\Filament\Resources\UserResource\Pages;

use App\Filament\Resources\UserResource;
use Filament\Resources\Pages\EditRecord;

class EditUser extends EditRecord
{
    protected static string $resource = UserResource::class;
}
```

- [ ] **Step 4: Create StatsOverview widget**

```bash
cd "/Users/panduarc/Undangan Digital/api"
php artisan make:filament-widget StatsOverview --stats-overview
```

Write `api/app/Filament/Widgets/StatsOverview.php`:

```php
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
```

- [ ] **Step 5: Run full test suite**

```bash
cd "/Users/panduarc/Undangan Digital/api"
php artisan test
```

Expected: 28 tests pass.

- [ ] **Step 6: Commit**

```bash
cd "/Users/panduarc/Undangan Digital"
git add api/app/Filament/
git commit -m "feat: Filament UserResource, EditUser, StatsOverview widget"
```

---

## Task 8: Frontend API Functions

**Files:**
- Create: `web/src/api/envelopes.js`
- Create: `web/src/api/payments.js`

- [ ] **Step 1: Create envelopes.js**

```js
// web/src/api/envelopes.js
import client from './client'

export const listEnvelopes   = (invId)       => client.get(`/invitations/${invId}/envelopes`)
export const createEnvelope  = (invId, data) => client.post(`/invitations/${invId}/envelopes`, data)
export const deleteEnvelope  = (id)          => client.delete(`/envelopes/${id}`)
export const uploadQris      = (file)        => {
  const form = new FormData()
  form.append('file', file)
  return client.post('/media', form, { headers: { 'Content-Type': 'multipart/form-data' } })
}
```

- [ ] **Step 2: Create payments.js**

```js
// web/src/api/payments.js
import client from './client'

export const listPayments  = ()     => client.get('/payments')
export const submitPayment = (data) => {
  const form = new FormData()
  form.append('plan',           data.plan)
  form.append('bank_from',      data.bank_from)
  form.append('transfer_proof', data.transfer_proof)
  return client.post('/payments', form, { headers: { 'Content-Type': 'multipart/form-data' } })
}
```

- [ ] **Step 3: Build to verify no import errors**

```bash
cd "/Users/panduarc/Undangan Digital/web"
npm run build 2>&1 | tail -5
```

Expected: `✓ built in ...ms`, no errors.

- [ ] **Step 4: Commit**

```bash
cd "/Users/panduarc/Undangan Digital"
git add web/src/api/
git commit -m "feat: frontend API functions for envelopes and payments"
```

---

## Task 9: Editor Amplop Tab

**Files:**
- Modify: `web/src/pages/Editor.jsx`

The Editor currently has tabs: `['Konten', 'Desain', 'Blok', 'Galeri', 'Pengaturan']`. Add `'Amplop'` as the 5th tab (before Pengaturan) at module scope in the `TABS` constant.

The Amplop tab lets the host:
1. See existing bank accounts for this invitation
2. Add a new bank account (bank_name, account_name, account_number)
3. Add a QRIS entry (upload image → get URL → save envelope with qris_image_url)
4. Delete an existing envelope

- [ ] **Step 1: Add imports and state to Editor.jsx**

At the top of `web/src/pages/Editor.jsx`, add imports:

```js
import { listEnvelopes, createEnvelope, deleteEnvelope, uploadQris } from '../api/envelopes'
```

Inside the `Editor` component, after existing state declarations, add:

```js
const [envelopes, setEnvelopes]   = useState([])
const [envForm, setEnvForm]       = useState({ bank_name: '', account_name: '', account_number: '' })
const [envLoading, setEnvLoading] = useState(false)
```

- [ ] **Step 2: Add envelope load effect**

After the existing `useEffect` for loading the invitation (around line 122), add:

```js
useEffect(() => {
  if (!invitation?.id) return
  listEnvelopes(invitation.id).then((res) => setEnvelopes(res.data))
}, [invitation?.id])
```

- [ ] **Step 3: Add envelope handlers**

After the existing `publish` handler, add:

```js
const addEnvelope = async () => {
  if (!envForm.bank_name || !envForm.account_name) return
  setEnvLoading(true)
  try {
    const res = await createEnvelope(invitation.id, envForm)
    setEnvelopes((prev) => [...prev, res.data])
    setEnvForm({ bank_name: '', account_name: '', account_number: '' })
  } catch { toast('Gagal menyimpan rekening.') }
  finally { setEnvLoading(false) }
}

const removeEnvelope = async (id) => {
  await deleteEnvelope(id)
  setEnvelopes((prev) => prev.filter((e) => e.id !== id))
}

const addQris = async (file) => {
  try {
    const res = await uploadQris(file)
    await createEnvelope(invitation.id, {
      bank_name: 'QRIS', account_name: invitation.title || 'QRIS', qris_image_url: res.data.url,
    })
    const updated = await listEnvelopes(invitation.id)
    setEnvelopes(updated.data)
    toast('QRIS disimpan ✓')
  } catch { toast('Gagal upload QRIS.') }
}
```

- [ ] **Step 4: Add 'Amplop' to the TABS constant**

Find `const TABS = [...]` at module scope and add `'Amplop'` as the 5th item:

```js
const TABS = ['Konten', 'Desain', 'Blok', 'Galeri', 'Amplop', 'Pengaturan']
```

- [ ] **Step 5: Add Amplop tab render block**

In the JSX where tabs are rendered (inside the `{activeTab === 'Galeri' && ...}` section), add after it:

```jsx
{activeTab === 'Amplop' && (
  <div className="ed-panel-body">
    <p style={{ fontSize: 12.5, color: 'var(--c-muted)', marginBottom: 16, lineHeight: 1.5 }}>
      Tambahkan rekening bank atau QRIS yang akan ditampilkan di undangan untuk tamu.
    </p>

    {/* Existing envelopes */}
    {envelopes.map((env) => (
      <div key={env.id} className="ed-block" style={{ cursor: 'default', marginBottom: 8 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: 13.5 }}>{env.bank_name}</div>
          <div style={{ fontSize: 12, color: 'var(--c-muted)' }}>
            {env.qris_image_url ? 'QRIS' : `${env.account_name} · ${env.account_number}`}
          </div>
        </div>
        <button
          onClick={() => removeEnvelope(env.id)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-muted)', padding: 4 }}
        >
          <Icon name="trash" size={15} />
        </button>
      </div>
    ))}

    {/* Add bank account form */}
    <div className="ed-fld" style={{ marginTop: 16 }}>
      <label>Nama Bank / E-Wallet</label>
      <input className="ed-inp" placeholder="BCA, Mandiri, OVO, GoPay…"
        value={envForm.bank_name}
        onChange={(e) => setEnvForm((f) => ({ ...f, bank_name: e.target.value }))} />
    </div>
    <div className="ed-fld">
      <label>Nama Pemilik Rekening</label>
      <input className="ed-inp" placeholder="Nama lengkap"
        value={envForm.account_name}
        onChange={(e) => setEnvForm((f) => ({ ...f, account_name: e.target.value }))} />
    </div>
    <div className="ed-fld">
      <label>Nomor Rekening</label>
      <input className="ed-inp" placeholder="1234567890"
        value={envForm.account_number}
        onChange={(e) => setEnvForm((f) => ({ ...f, account_number: e.target.value }))} />
    </div>
    <button className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}
      onClick={addEnvelope} disabled={envLoading}>
      + Tambah Rekening
    </button>

    {/* QRIS upload */}
    <div style={{ borderTop: '1px solid var(--c-border)', margin: '20px 0' }} />
    <label style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 8 }}>
      Upload QRIS (opsional)
    </label>
    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', gap: 8 }}>
      <Icon name="image" size={15} /> Pilih Gambar QRIS
      <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }}
        onChange={(e) => e.target.files[0] && addQris(e.target.files[0])} />
    </label>
  </div>
)}
```

- [ ] **Step 6: Build to verify**

```bash
cd "/Users/panduarc/Undangan Digital/web"
npm run build 2>&1 | tail -5
```

Expected: `✓ built in ...ms`, no errors.

- [ ] **Step 7: Commit**

```bash
cd "/Users/panduarc/Undangan Digital"
git add web/src/pages/Editor.jsx
git commit -m "feat: Editor Amplop tab — bank account CRUD and QRIS upload"
```

---

## Task 10: InvitationView Amplop Section (Real API Data)

**Files:**
- Modify: `web/src/pages/InvitationView.jsx`

Currently the amplop section reads from `data.amplop` (JSON blob). Now that `showPublic` eager-loads `digital_envelopes`, the section should read from `invitation.digital_envelopes`.

- [ ] **Step 1: Find and update the amplop block**

In `web/src/pages/InvitationView.jsx`, find the `amplop` block render section. It currently reads something like `data.amplop`. Replace the entire amplop section with:

```jsx
amplop: (
  <section className="inv-sec" key="amplop">
    <div className="inv-eye">Tanda Kasih</div>
    <div className="inv-rule" />
    {(!invitation.digital_envelopes || invitation.digital_envelopes.length === 0) ? (
      <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--c-muted)', marginTop: 16 }}>
        Doa dan kehadiran Anda adalah hadiah terbaik untuk kami.
      </p>
    ) : (
      <div className="gift-card">
        <Icon name="gift" size={30} style={{ margin: '0 auto 12px', display: 'block' }} />
        <p style={{ fontSize: 13, opacity: .85, lineHeight: 1.5, margin: '0 0 8px' }}>
          Bila berkenan memberi tanda kasih:
        </p>
        {invitation.digital_envelopes.map((env) => (
          env.qris_image_url ? (
            <div key={env.id} style={{ marginTop: 14 }}>
              <div style={{ fontSize: 12, opacity: .8, marginBottom: 8 }}>QRIS</div>
              <img src={env.qris_image_url} alt="QRIS"
                style={{ width: '100%', maxWidth: 220, borderRadius: 12, margin: '0 auto', display: 'block' }} />
            </div>
          ) : (
            <div key={env.id} className="gift-acct">
              <span style={{ opacity: .8 }}>{env.bank_name} · a.n {env.account_name}</span>
              <b>{env.account_number}</b>
            </div>
          )
        ))}
      </div>
    )}
  </section>
),
```

- [ ] **Step 2: Build to verify**

```bash
cd "/Users/panduarc/Undangan Digital/web"
npm run build 2>&1 | tail -5
```

Expected: `✓ built in ...ms`, no errors.

- [ ] **Step 3: Commit**

```bash
cd "/Users/panduarc/Undangan Digital"
git add web/src/pages/InvitationView.jsx
git commit -m "feat: InvitationView amplop section reads digital_envelopes from API"
```

---

## Task 11: Dashboard Upgrade Tab

**Files:**
- Modify: `web/src/pages/Dashboard.jsx`

The Dashboard currently has tabs: Beranda, Undangan Saya, Buku Tamu, Pengaturan. Add an **Upgrade** tab that shows:
- Current plan badge
- If there's a pending payment: "Pembayaran kamu sedang diverifikasi"
- If plan is already pro or organizer: shows current plan with expiry (for organizer)
- Plan cards: Free / Pro / Organizer
- Clicking Pro or Organizer shows the payment form
- Payment form: bank_from input, file upload for proof, submit button

- [ ] **Step 1: Add imports and state to Dashboard.jsx**

At the top of `web/src/pages/Dashboard.jsx`, add:

```js
import { listPayments, submitPayment } from '../api/payments'
```

Inside the `Dashboard` component, add state:

```js
const [payments, setPayments]         = useState([])
const [selectedPlan, setSelectedPlan] = useState(null)
const [payForm, setPayForm]           = useState({ bank_from: '', transfer_proof: null })
const [paySubmitting, setPaySubmitting] = useState(false)
const [paySuccess, setPaySuccess]     = useState(false)
```

- [ ] **Step 2: Load payments on mount**

Add a `useEffect` to load payments when the component mounts:

```js
useEffect(() => {
  listPayments().then((res) => setPayments(res.data)).catch(() => {})
}, [])
```

- [ ] **Step 3: Add 'Upgrade' to the tabs list**

Find the Dashboard tabs array (e.g., `['Beranda', 'Undangan Saya', 'Buku Tamu', 'Pengaturan']`) and add `'Upgrade'` before `'Pengaturan'`:

```js
const TABS = ['Beranda', 'Undangan Saya', 'Buku Tamu', 'Upgrade', 'Pengaturan']
```

- [ ] **Step 4: Add payment submit handler**

```js
const handlePaySubmit = async () => {
  if (!payForm.bank_from || !payForm.transfer_proof || !selectedPlan) return
  setPaySubmitting(true)
  try {
    const res = await submitPayment({
      plan:           selectedPlan,
      bank_from:      payForm.bank_from,
      transfer_proof: payForm.transfer_proof,
    })
    setPayments((prev) => [res.data, ...prev])
    setPaySuccess(true)
    setSelectedPlan(null)
  } catch {
    toast('Gagal mengirim pembayaran. Coba lagi.')
  } finally { setPaySubmitting(false) }
}
```

- [ ] **Step 5: Add Upgrade tab render block**

In the JSX section where tab content is rendered, add the Upgrade tab:

```jsx
{activeTab === 'Upgrade' && (
  <div style={{ maxWidth: 480, margin: '0 auto', padding: '24px 0' }}>
    {/* Current plan */}
    <div className="ds-card" style={{ marginBottom: 24, textAlign: 'center' }}>
      <div style={{ fontSize: 12, color: 'var(--c-muted)', marginBottom: 6 }}>Paket Aktif</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--c-primary)', textTransform: 'capitalize' }}>
        {user?.plan || 'free'}
      </div>
      {user?.plan_expires_at && (
        <div style={{ fontSize: 12, color: 'var(--c-muted)', marginTop: 4 }}>
          Berakhir: {new Date(user.plan_expires_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
        </div>
      )}
    </div>

    {/* Pending payment notice */}
    {payments.some((p) => p.status === 'pending') && (
      <div className="ds-card" style={{ marginBottom: 20, background: 'color-mix(in oklab, var(--c-gold) 10%, #fff)', borderColor: 'var(--c-gold)' }}>
        <div style={{ fontWeight: 600, marginBottom: 4 }}>⏳ Pembayaran sedang diverifikasi</div>
        <div style={{ fontSize: 13, color: 'var(--c-muted)' }}>
          Admin akan mengkonfirmasi dalam 1×24 jam. Paket akan aktif otomatis setelah dikonfirmasi.
        </div>
      </div>
    )}

    {paySuccess && (
      <div className="ds-card" style={{ marginBottom: 20, background: 'color-mix(in oklab, var(--c-ok) 8%, #fff)', borderColor: 'var(--c-ok)' }}>
        <div style={{ fontWeight: 600, color: 'var(--c-ok)' }}>✓ Pembayaran terkirim!</div>
        <div style={{ fontSize: 13, color: 'var(--c-muted)', marginTop: 4 }}>
          Terima kasih. Admin akan memverifikasi dalam 1×24 jam.
        </div>
      </div>
    )}

    {/* Plan cards */}
    {!selectedPlan && !paySuccess && (
      <>
        <div style={{ fontWeight: 600, marginBottom: 12 }}>Pilih Paket Upgrade:</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
          {[
            { plan: 'pro', label: 'Pro', price: 'Rp 99.000', desc: 'Per acara · Unlimited tamu & template' },
            { plan: 'organizer', label: 'Organizer', price: 'Rp 299.000', desc: 'Per bulan · Multi-klien + white-label' },
          ].map(({ plan, label, price, desc }) => (
            <button key={plan} className="ds-card"
              onClick={() => { setSelectedPlan(plan); setPaySuccess(false) }}
              style={{ textAlign: 'left', cursor: 'pointer', border: '2px solid var(--c-accent)', background: 'none' }}>
              <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--c-primary)' }}>{label}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--c-accent)', margin: '6px 0' }}>{price}</div>
              <div style={{ fontSize: 12, color: 'var(--c-muted)', lineHeight: 1.4 }}>{desc}</div>
            </button>
          ))}
        </div>
      </>
    )}

    {/* Payment form */}
    {selectedPlan && !paySuccess && (
      <div className="ds-card">
        <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 4 }}>
          Upgrade ke {selectedPlan === 'pro' ? 'Pro' : 'Organizer'}
        </div>
        <div style={{ fontSize: 13, color: 'var(--c-muted)', marginBottom: 20 }}>
          {selectedPlan === 'pro' ? 'Rp 99.000 per acara' : 'Rp 299.000 per bulan'}
        </div>

        {/* Bank info */}
        <div style={{ background: 'color-mix(in oklab, var(--c-primary) 5%, #fff)', borderRadius: 12, padding: '14px 16px', marginBottom: 20 }}>
          <div style={{ fontSize: 12, color: 'var(--c-muted)', marginBottom: 4 }}>Transfer ke:</div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>Bank Mandiri</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--c-primary)', letterSpacing: '.06em', margin: '4px 0' }}>
            9000034978875
          </div>
          <div style={{ fontSize: 13, color: 'var(--c-muted)' }}>a.n. Pandu Maulana</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--c-accent)', marginTop: 8 }}>
            Nominal: {selectedPlan === 'pro' ? 'Rp 99.000' : 'Rp 299.000'}
          </div>
        </div>

        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 }}>
            Bank & Nama Rekening Pengirim
          </label>
          <input
            className="inv-in"
            placeholder="Contoh: BCA a.n. Budi Santoso - 1234567890"
            value={payForm.bank_from}
            onChange={(e) => setPayForm((f) => ({ ...f, bank_from: e.target.value }))}
          />
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 }}>
            Upload Bukti Transfer
          </label>
          {payForm.transfer_proof ? (
            <div style={{ fontSize: 13, color: 'var(--c-ok)' }}>
              ✓ {payForm.transfer_proof.name}
              <button onClick={() => setPayForm((f) => ({ ...f, transfer_proof: null }))}
                style={{ marginLeft: 8, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-muted)' }}>
                ×
              </button>
            </div>
          ) : (
            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', gap: 8 }}>
              <Icon name="image" size={15} /> Pilih File
              <input type="file" accept="image/jpeg,image/png" style={{ display: 'none' }}
                onChange={(e) => setPayForm((f) => ({ ...f, transfer_proof: e.target.files[0] || null }))} />
            </label>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-outline btn-sm" onClick={() => setSelectedPlan(null)} style={{ flex: 1 }}>
            Batal
          </button>
          <button
            className="btn btn-primary"
            onClick={handlePaySubmit}
            disabled={paySubmitting || !payForm.bank_from || !payForm.transfer_proof}
            style={{ flex: 2 }}
          >
            {paySubmitting ? 'Mengirim…' : 'Kirim Bukti Transfer'}
          </button>
        </div>
      </div>
    )}

    {/* Payment history */}
    {payments.length > 0 && (
      <div style={{ marginTop: 24 }}>
        <div style={{ fontWeight: 600, marginBottom: 12 }}>Riwayat Pembayaran</div>
        {payments.map((p) => (
          <div key={p.id} className="ds-card" style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>{p.plan}</div>
              <div style={{ fontSize: 12, color: 'var(--c-muted)' }}>
                Rp {Number(p.amount).toLocaleString('id-ID')} · {new Date(p.created_at).toLocaleDateString('id-ID')}
              </div>
            </div>
            <span style={{
              fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 99,
              background: p.status === 'confirmed' ? 'color-mix(in oklab, var(--c-ok) 15%, #fff)' :
                          p.status === 'rejected'  ? 'color-mix(in oklab, #e74c3c 15%, #fff)' :
                          'color-mix(in oklab, var(--c-gold) 20%, #fff)',
              color: p.status === 'confirmed' ? 'var(--c-ok)' :
                     p.status === 'rejected'  ? '#e74c3c' : 'var(--c-muted)',
            }}>
              {p.status === 'confirmed' ? 'Dikonfirmasi' : p.status === 'rejected' ? 'Ditolak' : 'Pending'}
            </span>
          </div>
        ))}
      </div>
    )}
  </div>
)}
```

- [ ] **Step 6: Build to verify**

```bash
cd "/Users/panduarc/Undangan Digital/web"
npm run build 2>&1 | tail -5
```

Expected: `✓ built in ...ms`, no errors.

- [ ] **Step 7: Run full API test suite**

```bash
cd "/Users/panduarc/Undangan Digital/api"
php artisan test
```

Expected: 28 tests pass, 0 failures.

- [ ] **Step 8: Commit**

```bash
cd "/Users/panduarc/Undangan Digital"
git add web/src/pages/Dashboard.jsx
git commit -m "feat: Dashboard Upgrade tab — plan cards, payment form, transfer instructions, history"
```

---

## Self-Review

**Spec coverage check:**

| Requirement (PRD Phase 2) | Covered by |
|---------------------------|------------|
| Amplop digital — rekening bank | Task 3 (API), Task 9 (Editor), Task 10 (InvitationView) |
| Amplop digital — QRIS statis | Task 9 (Editor Amplop tab QRIS upload) |
| Sistem upgrade — pilih paket | Task 11 (Upgrade tab plan cards) |
| Sistem upgrade — transfer instructions | Task 11 (rekening Mandiri, nominal) |
| Sistem upgrade — upload bukti transfer | Task 11 + Task 4 (PaymentController) |
| Sistem upgrade — status pending | Task 4 + Task 11 |
| Admin panel — login restricted to admin | Task 5 (canAccessPanel) |
| Admin panel — verifikasi pembayaran | Task 6 (PaymentResource confirm/reject) |
| Admin panel — aktivasi paket otomatis | Task 6 (activatePlan() on confirm) |
| Admin panel — kelola user & paket | Task 7 (UserResource edit) |
| Admin panel — dashboard metrik | Task 7 (StatsOverview) |

**Placeholder scan:** None found. All steps contain actual code.

**Type consistency:** `digital_envelopes` relationship name used consistently in model, controller, test, and frontend. `activatePlan()` defined in Task 2 and called in Task 6.
