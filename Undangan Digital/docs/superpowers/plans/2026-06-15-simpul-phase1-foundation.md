# SIMPUL SaaS — Phase 1: Foundation + Core Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the working foundation of SIMPUL SaaS — Laravel API backend, React SPA frontend, auth, invitation CRUD, public invitation view with RSVP, and host dashboard. Result: users can register, build an undangan, publish it, and receive RSVPs.

**Architecture:** Laravel 11 REST API at `api/` serves JSON to a React 18 + Vite SPA at `web/`. Auth via Laravel Sanctum (Bearer tokens, stored in localStorage via Zustand persist). Invitation content (data, theme, blocks) stored as JSON columns. Public invitation view is fully unauthenticated. Existing SIMPUL HTML prototype files at repo root are reference only — do not modify them.

**Tech Stack:** PHP 8.2+, Laravel 11, MySQL 8, Laravel Sanctum, PHPUnit — React 18, Vite 5, React Router v6, Zustand 4, Axios, CSS Variables (from prototype)

---

## File Map

### Backend `api/`
```
api/
├── app/
│   ├── Http/Controllers/
│   │   ├── Auth/AuthController.php
│   │   ├── InvitationController.php
│   │   ├── GuestController.php
│   │   └── MediaController.php
│   ├── Models/
│   │   ├── User.php          (modify: add role, plan, plan_expires_at)
│   │   ├── Invitation.php    (create)
│   │   └── Guest.php         (create)
│   └── Policies/
│       └── InvitationPolicy.php
├── database/migrations/
│   ├── xxxx_add_plan_fields_to_users_table.php
│   ├── xxxx_create_invitations_table.php
│   └── xxxx_create_guests_table.php
├── routes/api.php
└── tests/Feature/
    ├── Auth/AuthTest.php
    ├── InvitationTest.php
    └── GuestTest.php
```

### Frontend `web/`
```
web/
├── src/
│   ├── api/
│   │   ├── client.js         (Axios instance + auth interceptor)
│   │   ├── auth.js
│   │   └── invitations.js    (invitation CRUD + submitRsvp + uploadMedia)
│   ├── store/
│   │   ├── authStore.js      (Zustand, persisted)
│   │   └── inviteStore.js    (current invitation being edited)
│   ├── components/
│   │   ├── Icon.jsx          (ported from prototype)
│   │   ├── PhoneFrame.jsx    (ported from prototype)
│   │   ├── ProtectedRoute.jsx
│   │   └── Toast.jsx
│   ├── pages/
│   │   ├── Landing.jsx       (ported from prototype)
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── Dashboard.jsx     (ported + API-connected)
│   │   ├── Editor.jsx        (ported + API-connected)
│   │   └── InvitationView.jsx (ported + API-connected, public)
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css            (copied from prototype)
├── index.html
├── vite.config.js
└── package.json
```

---

## Task 1: Scaffold Laravel API Project

**Files:**
- Create: `api/` (new Laravel project)
- Modify: `api/config/cors.php`
- Modify: `api/bootstrap/app.php`
- Create: `api/.env` (from `.env.example`)

- [ ] **Step 1: Create Laravel project**

```bash
cd "Undangan Digital"
composer create-project laravel/laravel api
cd api
composer require laravel/sanctum
```

- [ ] **Step 2: Publish Sanctum config**

```bash
php artisan vendor:publish --provider="Laravel\Sanctum\SanctumServiceProvider"
```

- [ ] **Step 3: Configure CORS**

Edit `api/config/cors.php`:
```php
return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => [
        'http://localhost:5173',
        'https://simpul.id',
    ],
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => false,
];
```

- [ ] **Step 4: Add Sanctum middleware in bootstrap/app.php**

In `api/bootstrap/app.php`, inside `->withMiddleware(function (Middleware $middleware) { ... })`, add:
```php
$middleware->statefulApi();
```

- [ ] **Step 5: Set up .env**

Copy `.env.example` to `.env`, then edit:
```
APP_NAME=SIMPUL
APP_URL=http://localhost:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=simpul
DB_USERNAME=root
DB_PASSWORD=your_password

SANCTUM_STATEFUL_DOMAINS=localhost:5173
```

- [ ] **Step 6: Create database and generate key**

```bash
mysql -u root -p -e "CREATE DATABASE simpul CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
php artisan key:generate
```

- [ ] **Step 7: Verify Laravel is working**

```bash
php artisan serve
# Expected: Server running at http://127.0.0.1:8000
curl http://localhost:8000/api/
# Expected: 404 JSON (not HTML — means API is responding)
```

- [ ] **Step 8: Commit**

```bash
cd ..
git add api/
git commit -m "feat: scaffold Laravel API with Sanctum and CORS"
```

---

## Task 2: Database Migrations

**Files:**
- Modify: `api/database/migrations/xxxx_create_users_table.php`
- Create: `api/database/migrations/xxxx_create_invitations_table.php`
- Create: `api/database/migrations/xxxx_create_guests_table.php`

- [ ] **Step 1: Add plan fields to users migration**

Edit the existing `create_users_table` migration — add these columns after `$table->string('password')`:
```php
$table->string('role')->default('individual'); // individual|organizer|admin
$table->string('plan')->default('free');       // free|pro|organizer
$table->timestamp('plan_expires_at')->nullable();
```

- [ ] **Step 2: Create invitations migration**

```bash
cd api
php artisan make:migration create_invitations_table
```

Edit the generated file:
```php
public function up(): void
{
    Schema::create('invitations', function (Blueprint $table) {
        $table->id();
        $table->foreignId('user_id')->constrained()->cascadeOnDelete();
        $table->string('slug')->unique();
        $table->string('title');
        $table->string('type')->default('pernikahan'); // pernikahan|khitanan|ultah|wisuda|lainnya
        $table->json('data')->nullable();    // semua konten editor
        $table->json('theme')->nullable();   // palette, font, radius, density
        $table->json('blocks')->nullable();  // urutan & visibilitas section
        $table->string('status')->default('draft'); // draft|active|archived
        $table->string('music_url')->nullable();
        $table->string('cover_text')->nullable();
        $table->timestamps();
    });
}

public function down(): void
{
    Schema::dropIfExists('invitations');
}
```

- [ ] **Step 3: Create guests migration**

```bash
php artisan make:migration create_guests_table
```

Edit:
```php
public function up(): void
{
    Schema::create('guests', function (Blueprint $table) {
        $table->id();
        $table->foreignId('invitation_id')->constrained()->cascadeOnDelete();
        $table->string('name');
        $table->string('phone')->nullable();
        $table->string('email')->nullable();
        $table->string('rsvp_status')->default('pending'); // pending|hadir|tidak_hadir
        $table->unsignedInteger('pax')->default(1);
        $table->text('message')->nullable();
        $table->timestamp('opened_at')->nullable();
        $table->timestamps();
    });
}

public function down(): void
{
    Schema::dropIfExists('guests');
}
```

- [ ] **Step 4: Run migrations**

```bash
php artisan migrate
# Expected: all migrations ran successfully
```

- [ ] **Step 5: Verify tables exist**

```bash
php artisan tinker --execute="echo implode(', ', DB::connection()->getDoctrineSchemaManager()->listTableNames());"
# Expected output includes: users, invitations, guests, personal_access_tokens
```

- [ ] **Step 6: Commit**

```bash
cd ..
git add api/database/
git commit -m "feat: add invitations and guests migrations, extend users with plan fields"
```

---

## Task 3: Auth API + Tests

**Files:**
- Create: `api/app/Http/Controllers/Auth/AuthController.php`
- Modify: `api/routes/api.php`
- Modify: `api/app/Models/User.php`
- Create: `api/tests/Feature/Auth/AuthTest.php`

- [ ] **Step 1: Update User model**

Edit `api/app/Models/User.php` — add `role`, `plan`, `plan_expires_at` to `$fillable`, and cast `plan_expires_at`:
```php
protected $fillable = [
    'name', 'email', 'password', 'role', 'plan', 'plan_expires_at',
];

protected $casts = [
    'email_verified_at' => 'datetime',
    'plan_expires_at'   => 'datetime',
    'password'          => 'hashed',
];
```

- [ ] **Step 2: Write failing auth tests**

Create `api/tests/Feature/Auth/AuthTest.php`:
```php
<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name'                  => 'Salma',
            'email'                 => 'salma@test.com',
            'password'              => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertStatus(201)
                 ->assertJsonStructure(['user' => ['id', 'name', 'email', 'plan'], 'token']);

        $this->assertDatabaseHas('users', ['email' => 'salma@test.com']);
    }

    public function test_register_fails_with_duplicate_email(): void
    {
        User::factory()->create(['email' => 'salma@test.com']);

        $response = $this->postJson('/api/auth/register', [
            'name'                  => 'Salma Dua',
            'email'                 => 'salma@test.com',
            'password'              => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertStatus(422);
    }

    public function test_user_can_login(): void
    {
        $user = User::factory()->create(['password' => bcrypt('password123')]);

        $response = $this->postJson('/api/auth/login', [
            'email'    => $user->email,
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
                 ->assertJsonStructure(['user', 'token']);
    }

    public function test_login_fails_with_wrong_password(): void
    {
        $user = User::factory()->create();

        $response = $this->postJson('/api/auth/login', [
            'email'    => $user->email,
            'password' => 'wrong-password',
        ]);

        $response->assertStatus(401);
    }

    public function test_authenticated_user_can_get_profile(): void
    {
        $user  = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;

        $response = $this->withToken($token)->getJson('/api/auth/me');

        $response->assertStatus(200)
                 ->assertJsonFragment(['email' => $user->email]);
    }

    public function test_user_can_logout(): void
    {
        $user  = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;

        $response = $this->withToken($token)->postJson('/api/auth/logout');

        $response->assertStatus(200);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }
}
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
cd api
php artisan test tests/Feature/Auth/AuthTest.php
# Expected: FAIL — route [api/auth/register] not defined
```

- [ ] **Step 4: Create AuthController**

Create `api/app/Http/Controllers/Auth/AuthController.php`:
```php
<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'     => 'required|string|max:255',
            'email'    => 'required|email|unique:users',
            'password' => 'required|min:8|confirmed',
        ]);

        $user  = User::create($validated);
        $token = $user->createToken('simpul-spa')->plainTextToken;

        return response()->json(['user' => $user, 'token' => $token], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email'    => 'required|email',
            'password' => 'required',
        ]);

        if (!Auth::attempt($credentials)) {
            return response()->json(['message' => 'Email atau password salah.'], 401);
        }

        $user  = Auth::user();
        $token = $user->createToken('simpul-spa')->plainTextToken;

        return response()->json(['user' => $user, 'token' => $token]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Logout berhasil.']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($request->user());
    }
}
```

- [ ] **Step 5: Add auth routes**

Edit `api/routes/api.php` — replace default content:
```php
<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\InvitationController;
use App\Http\Controllers\GuestController;
use App\Http\Controllers\MediaController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login',    [AuthController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me',      [AuthController::class, 'me']);
    });
});
```

- [ ] **Step 6: Run tests — expect pass**

```bash
php artisan test tests/Feature/Auth/AuthTest.php
# Expected: 6 tests, 0 failures
```

- [ ] **Step 7: Commit**

```bash
cd ..
git add api/app/ api/routes/ api/tests/
git commit -m "feat: auth API — register, login, logout, me with Sanctum"
```

---

## Task 4: Invitation Model + CRUD API + Tests

**Files:**
- Create: `api/app/Models/Invitation.php`
- Create: `api/app/Http/Controllers/InvitationController.php`
- Create: `api/app/Policies/InvitationPolicy.php`
- Modify: `api/routes/api.php`
- Create: `api/tests/Feature/InvitationTest.php`

- [ ] **Step 1: Write failing tests**

Create `api/tests/Feature/InvitationTest.php`:
```php
<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InvitationTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsUser(array $attrs = []): array
    {
        $user  = User::factory()->create($attrs);
        $token = $user->createToken('test')->plainTextToken;
        return [$user, $token];
    }

    public function test_user_can_create_invitation(): void
    {
        [$user, $token] = $this->actingAsUser();

        $response = $this->withToken($token)->postJson('/api/invitations', [
            'title' => 'Pernikahan Salma & Arif',
            'type'  => 'pernikahan',
        ]);

        $response->assertStatus(201)
                 ->assertJsonStructure(['id', 'slug', 'title', 'status']);

        $this->assertDatabaseHas('invitations', ['title' => 'Pernikahan Salma & Arif']);
    }

    public function test_free_user_cannot_create_second_active_invitation(): void
    {
        [$user, $token] = $this->actingAsUser(['plan' => 'free']);

        Invitation::factory()->create(['user_id' => $user->id, 'status' => 'active']);

        $response = $this->withToken($token)->postJson('/api/invitations', [
            'title' => 'Undangan Kedua',
            'type'  => 'pernikahan',
        ]);

        $response->assertStatus(403);
    }

    public function test_user_can_list_own_invitations(): void
    {
        [$user, $token] = $this->actingAsUser();
        Invitation::factory(3)->create(['user_id' => $user->id]);

        $other = User::factory()->create();
        Invitation::factory(2)->create(['user_id' => $other->id]);

        $response = $this->withToken($token)->getJson('/api/invitations');

        $response->assertStatus(200)
                 ->assertJsonCount(3, 'data');
    }

    public function test_user_can_update_own_invitation(): void
    {
        [$user, $token] = $this->actingAsUser();
        $invitation = Invitation::factory()->create(['user_id' => $user->id]);

        $response = $this->withToken($token)->putJson("/api/invitations/{$invitation->id}", [
            'title' => 'Judul Baru',
            'data'  => ['bride' => 'Salma', 'groom' => 'Arif'],
        ]);

        $response->assertStatus(200)
                 ->assertJsonFragment(['title' => 'Judul Baru']);
    }

    public function test_user_cannot_update_others_invitation(): void
    {
        [$user, $token] = $this->actingAsUser();
        $other      = User::factory()->create();
        $invitation = Invitation::factory()->create(['user_id' => $other->id]);

        $response = $this->withToken($token)->putJson("/api/invitations/{$invitation->id}", [
            'title' => 'Hack',
        ]);

        $response->assertStatus(403);
    }

    public function test_public_can_view_active_invitation_by_slug(): void
    {
        $invitation = Invitation::factory()->create(['status' => 'active']);

        $response = $this->getJson("/api/i/{$invitation->slug}");

        $response->assertStatus(200)
                 ->assertJsonFragment(['slug' => $invitation->slug]);
    }

    public function test_public_cannot_view_draft_invitation(): void
    {
        $invitation = Invitation::factory()->create(['status' => 'draft']);

        $response = $this->getJson("/api/i/{$invitation->slug}");

        $response->assertStatus(404);
    }
}
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
php artisan test tests/Feature/InvitationTest.php
# Expected: FAIL — class InvitationController not found
```

- [ ] **Step 3: Create Invitation model**

Create `api/app/Models/Invitation.php`:
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Invitation extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 'slug', 'title', 'type', 'data', 'theme',
        'blocks', 'status', 'music_url', 'cover_text',
    ];

    protected $casts = [
        'data'   => 'array',
        'theme'  => 'array',
        'blocks' => 'array',
    ];

    protected static function booted(): void
    {
        static::creating(function (Invitation $invitation) {
            if (empty($invitation->slug)) {
                $base = Str::slug($invitation->title);
                $slug = $base;
                $i    = 1;
                while (static::where('slug', $slug)->exists()) {
                    $slug = "{$base}-{$i}";
                    $i++;
                }
                $invitation->slug = $slug;
            }
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function guests(): HasMany
    {
        return $this->hasMany(Guest::class);
    }
}
```

- [ ] **Step 4: Create Invitation factory**

```bash
php artisan make:factory InvitationFactory --model=Invitation
```

Edit `api/database/factories/InvitationFactory.php`:
```php
<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class InvitationFactory extends Factory
{
    public function definition(): array
    {
        $title = $this->faker->words(3, true);
        return [
            'user_id'    => User::factory(),
            'slug'       => Str::slug($title) . '-' . $this->faker->unique()->numberBetween(1, 9999),
            'title'      => $title,
            'type'       => 'pernikahan',
            'data'       => ['bride' => 'Salma', 'groom' => 'Arif'],
            'theme'      => ['palette' => '#3A1F3D', 'headingFont' => 'Cormorant'],
            'blocks'     => ['mempelai', 'tanggal', 'acara', 'rsvp'],
            'status'     => 'draft',
            'cover_text' => 'Kepada Yth.',
        ];
    }
}
```

- [ ] **Step 5: Create InvitationPolicy**

```bash
php artisan make:policy InvitationPolicy --model=Invitation
```

Edit `api/app/Policies/InvitationPolicy.php`:
```php
<?php

namespace App\Policies;

use App\Models\Invitation;
use App\Models\User;

class InvitationPolicy
{
    public function view(User $user, Invitation $invitation): bool
    {
        return $user->id === $invitation->user_id;
    }

    public function update(User $user, Invitation $invitation): bool
    {
        return $user->id === $invitation->user_id;
    }

    public function delete(User $user, Invitation $invitation): bool
    {
        return $user->id === $invitation->user_id;
    }
}
```

- [ ] **Step 6: Create InvitationController**

Create `api/app/Http/Controllers/InvitationController.php`:
```php
<?php

namespace App\Http\Controllers;

use App\Models\Invitation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InvitationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $invitations = $request->user()
            ->invitations()
            ->withCount('guests')
            ->latest()
            ->get();

        return response()->json(['data' => $invitations]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->plan === 'free') {
            $activeCount = $user->invitations()->where('status', 'active')->count();
            if ($activeCount >= 1) {
                return response()->json([
                    'message' => 'Paket Free hanya mendukung 1 undangan aktif. Upgrade ke Pro untuk unlimited.',
                ], 403);
            }
        }

        $validated = $request->validate([
            'title'      => 'required|string|max:255',
            'type'       => 'required|in:pernikahan,khitanan,ultah,wisuda,lainnya',
            'data'       => 'nullable|array',
            'theme'      => 'nullable|array',
            'blocks'     => 'nullable|array',
            'cover_text' => 'nullable|string|max:255',
            'music_url'  => 'nullable|url|max:500',
        ]);

        $invitation = $user->invitations()->create($validated);

        return response()->json($invitation, 201);
    }

    public function show(Request $request, Invitation $invitation): JsonResponse
    {
        $this->authorize('view', $invitation);
        return response()->json($invitation->load('guests'));
    }

    public function update(Request $request, Invitation $invitation): JsonResponse
    {
        $this->authorize('update', $invitation);

        $validated = $request->validate([
            'title'      => 'sometimes|string|max:255',
            'type'       => 'sometimes|in:pernikahan,khitanan,ultah,wisuda,lainnya',
            'slug'       => 'sometimes|string|unique:invitations,slug,' . $invitation->id,
            'status'     => 'sometimes|in:draft,active,archived',
            'data'       => 'sometimes|nullable|array',
            'theme'      => 'sometimes|nullable|array',
            'blocks'     => 'sometimes|nullable|array',
            'cover_text' => 'sometimes|nullable|string|max:255',
            'music_url'  => 'sometimes|nullable|url|max:500',
        ]);

        $invitation->update($validated);

        return response()->json($invitation);
    }

    public function destroy(Request $request, Invitation $invitation): JsonResponse
    {
        $this->authorize('delete', $invitation);
        $invitation->delete();
        return response()->json(['message' => 'Undangan dihapus.']);
    }

    public function showPublic(string $slug): JsonResponse
    {
        $invitation = Invitation::where('slug', $slug)
            ->where('status', 'active')
            ->firstOrFail();

        return response()->json($invitation);
    }
}
```

- [ ] **Step 7: Add User → invitations relationship**

In `api/app/Models/User.php`, add:
```php
use Illuminate\Database\Eloquent\Relations\HasMany;

public function invitations(): HasMany
{
    return $this->hasMany(Invitation::class);
}
```

- [ ] **Step 8: Register policy and add routes**

In `api/routes/api.php`, add inside the file (after auth routes):
```php
// Public invitation view (no auth)
Route::get('/i/{slug}', [InvitationController::class, 'showPublic']);

// Protected invitation routes
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('invitations', InvitationController::class);
});
```

- [ ] **Step 9: Run tests — expect pass**

```bash
php artisan test tests/Feature/InvitationTest.php
# Expected: 6 tests, 0 failures
```

- [ ] **Step 10: Commit**

```bash
cd ..
git add api/app/ api/routes/ api/tests/ api/database/
git commit -m "feat: invitation CRUD API with plan limits and public slug view"
```

---

## Task 5: Guest / RSVP API + Tests

**Files:**
- Create: `api/app/Models/Guest.php`
- Create: `api/app/Http/Controllers/GuestController.php`
- Modify: `api/routes/api.php`
- Create: `api/tests/Feature/GuestTest.php`

- [ ] **Step 1: Write failing tests**

Create `api/tests/Feature/GuestTest.php`:
```php
<?php

namespace Tests\Feature;

use App\Models\Guest;
use App\Models\Invitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GuestTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_submit_rsvp(): void
    {
        $invitation = Invitation::factory()->create(['status' => 'active']);

        $response = $this->postJson("/api/i/{$invitation->slug}/rsvp", [
            'name'        => 'Budi Santoso',
            'rsvp_status' => 'hadir',
            'pax'         => 2,
            'message'     => 'Semoga bahagia selalu!',
        ]);

        $response->assertStatus(201)
                 ->assertJsonFragment(['name' => 'Budi Santoso']);

        $this->assertDatabaseHas('guests', [
            'invitation_id' => $invitation->id,
            'name'          => 'Budi Santoso',
            'rsvp_status'   => 'hadir',
        ]);
    }

    public function test_free_plan_blocks_rsvp_after_50_guests(): void
    {
        $user       = User::factory()->create(['plan' => 'free']);
        $invitation = Invitation::factory()->create(['user_id' => $user->id, 'status' => 'active']);
        Guest::factory(50)->create(['invitation_id' => $invitation->id]);

        $response = $this->postJson("/api/i/{$invitation->slug}/rsvp", [
            'name'        => 'Tamu ke-51',
            'rsvp_status' => 'hadir',
        ]);

        $response->assertStatus(403);
    }

    public function test_host_can_list_guests(): void
    {
        $user       = User::factory()->create();
        $token      = $user->createToken('test')->plainTextToken;
        $invitation = Invitation::factory()->create(['user_id' => $user->id]);
        Guest::factory(5)->create(['invitation_id' => $invitation->id]);

        $response = $this->withToken($token)
            ->getJson("/api/invitations/{$invitation->id}/guests");

        $response->assertStatus(200)
                 ->assertJsonCount(5, 'data');
    }

    public function test_host_cannot_view_other_invitation_guests(): void
    {
        $user       = User::factory()->create();
        $token      = $user->createToken('test')->plainTextToken;
        $other      = User::factory()->create();
        $invitation = Invitation::factory()->create(['user_id' => $other->id]);
        Guest::factory(3)->create(['invitation_id' => $invitation->id]);

        $response = $this->withToken($token)
            ->getJson("/api/invitations/{$invitation->id}/guests");

        $response->assertStatus(403);
    }
}
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
php artisan test tests/Feature/GuestTest.php
# Expected: FAIL
```

- [ ] **Step 3: Create Guest model + factory**

Create `api/app/Models/Guest.php`:
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Guest extends Model
{
    use HasFactory;

    protected $fillable = [
        'invitation_id', 'name', 'phone', 'email',
        'rsvp_status', 'pax', 'message', 'opened_at',
    ];

    protected $casts = [
        'opened_at' => 'datetime',
    ];

    public function invitation(): BelongsTo
    {
        return $this->belongsTo(Invitation::class);
    }
}
```

```bash
php artisan make:factory GuestFactory --model=Guest
```

Edit `api/database/factories/GuestFactory.php`:
```php
public function definition(): array
{
    return [
        'invitation_id' => Invitation::factory(),
        'name'          => $this->faker->name(),
        'phone'         => $this->faker->phoneNumber(),
        'rsvp_status'   => 'hadir',
        'pax'           => $this->faker->numberBetween(1, 4),
        'message'       => $this->faker->sentence(),
    ];
}
```

- [ ] **Step 4: Create GuestController**

Create `api/app/Http/Controllers/GuestController.php`:
```php
<?php

namespace App\Http\Controllers;

use App\Models\Guest;
use App\Models\Invitation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GuestController extends Controller
{
    public function index(Request $request, Invitation $invitation): JsonResponse
    {
        if ($request->user()->id !== $invitation->user_id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $guests = $invitation->guests()->latest()->get();
        return response()->json(['data' => $guests]);
    }

    public function rsvp(Request $request, string $slug): JsonResponse
    {
        $invitation = Invitation::where('slug', $slug)
            ->where('status', 'active')
            ->firstOrFail();

        // Free plan guest limit
        if ($invitation->user->plan === 'free') {
            if ($invitation->guests()->count() >= 50) {
                return response()->json([
                    'message' => 'Batas tamu undangan ini telah tercapai.',
                ], 403);
            }
        }

        $validated = $request->validate([
            'name'        => 'required|string|max:255',
            'phone'       => 'nullable|string|max:20',
            'email'       => 'nullable|email|max:255',
            'rsvp_status' => 'required|in:hadir,tidak_hadir',
            'pax'         => 'nullable|integer|min:1|max:10',
            'message'     => 'nullable|string|max:500',
        ]);

        $guest = $invitation->guests()->create($validated);

        return response()->json($guest, 201);
    }

    public function markOpened(string $slug): JsonResponse
    {
        $invitation = Invitation::where('slug', $slug)
            ->where('status', 'active')
            ->firstOrFail();

        // Record open timestamp (best-effort, no auth required)
        $invitation->guests()->create([
            'name'      => 'unknown',
            'opened_at' => now(),
        ]);

        return response()->json(['ok' => true]);
    }
}
```

- [ ] **Step 5: Add guest routes**

In `api/routes/api.php`, add:
```php
// Public RSVP (no auth)
Route::post('/i/{slug}/rsvp', [GuestController::class, 'rsvp']);

// Inside the auth:sanctum middleware group, add:
Route::get('/invitations/{invitation}/guests', [GuestController::class, 'index']);
```

- [ ] **Step 6: Run tests — expect pass**

```bash
php artisan test tests/Feature/GuestTest.php
# Expected: 4 tests, 0 failures
```

- [ ] **Step 7: Run all tests**

```bash
php artisan test
# Expected: all pass
```

- [ ] **Step 8: Commit**

```bash
cd ..
git add api/
git commit -m "feat: guest RSVP API with free-plan 50-guest limit"
```

---

## Task 6: Media Upload API

**Files:**
- Create: `api/app/Http/Controllers/MediaController.php`
- Modify: `api/routes/api.php`

- [ ] **Step 1: Create MediaController**

Create `api/app/Http/Controllers/MediaController.php`:
```php
<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class MediaController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file|mimes:jpg,jpeg,png,webp|max:5120', // 5MB
        ]);

        $file = $request->file('file');
        $name = Str::uuid() . '.' . $file->getClientOriginalExtension();
        $path = $file->storeAs('uploads', $name, 'public');

        return response()->json([
            'url'  => asset("storage/{$path}"),
            'path' => $path,
        ], 201);
    }
}
```

- [ ] **Step 2: Add media route**

In `api/routes/api.php`, inside the auth:sanctum middleware group:
```php
Route::post('/media', [MediaController::class, 'store']);
```

- [ ] **Step 3: Link storage**

```bash
cd api
php artisan storage:link
# Expected: symbolic link created: public/storage -> storage/app/public
```

- [ ] **Step 4: Manual test with curl**

```bash
# Start server first: php artisan serve
# Get a token by registering via Postman or curl, then:
curl -X POST http://localhost:8000/api/media \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@/path/to/test-image.jpg"
# Expected: {"url":"http://localhost:8000/storage/uploads/uuid.jpg","path":"uploads/uuid.jpg"}
```

- [ ] **Step 5: Commit**

```bash
cd ..
git add api/app/Http/Controllers/MediaController.php api/routes/api.php
git commit -m "feat: media upload API with type/size validation"
```

---

## Task 7: Scaffold React + Vite Frontend

**Files:**
- Create: `web/` (new Vite project)
- Create: `web/src/styles.css`
- Create: `web/vite.config.js`

- [ ] **Step 1: Create Vite project**

```bash
cd "Undangan Digital"
npm create vite@latest web -- --template react
cd web
npm install
```

- [ ] **Step 2: Install dependencies**

```bash
npm install react-router-dom zustand axios
```

- [ ] **Step 3: Configure Vite proxy**

Edit `web/vite.config.js`:
```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
```

- [ ] **Step 4: Set up global CSS from prototype**

Copy the contents of `../styles.css` (prototype) to `web/src/styles.css`, then add at the top:
```css
/* SIMPUL global CSS variables and base styles */
:root {
  --c-primary:   #3A1F3D;
  --c-accent:    #B5547A;
  --c-gold:      #C2A15B;
  --c-tint:      #F7ECF0;
  --c-bg:        #FBF6F4;
  --c-surface:   #FFFFFF;
  --c-ink:       #1C1018;
  --c-muted:     #7A6570;
  --c-border:    rgba(58,31,61,.10);
  --c-border-d:  rgba(58,31,61,.20);
  --c-accent-soft: color-mix(in oklab, var(--c-accent) 12%, #fff);
  --c-accent-d:  color-mix(in oklab, var(--c-accent) 80%, #000);
  --c-ok:        #2E7D55;
  --font-display: "Cormorant Garamond", Georgia, serif;
  --font-sans:   "Plus Jakarta Sans", system-ui, sans-serif;
  --r:           14px;
  --r-lg:        20px;
  --d:           1;
  --sh-sm:       0 1px 4px rgba(0,0,0,.07), 0 2px 8px rgba(0,0,0,.05);
  --sh-md:       0 4px 16px rgba(0,0,0,.10), 0 2px 6px rgba(0,0,0,.06);
  --sh-lg:       0 8px 32px rgba(0,0,0,.12), 0 2px 8px rgba(0,0,0,.06);
  --sh-xl:       0 16px 56px rgba(0,0,0,.16);
}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: var(--font-sans); background: var(--c-bg); color: var(--c-ink); -webkit-font-smoothing: antialiased; }
```

- [ ] **Step 5: Update main.jsx**

Edit `web/src/main.jsx`:
```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
)
```

- [ ] **Step 6: Add Google Fonts to index.html**

Edit `web/index.html` — add inside `<head>`:
```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,500;1,600&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=DM+Serif+Display:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
<title>SIMPUL — Undangan Digital</title>
```

- [ ] **Step 7: Verify dev server starts**

```bash
npm run dev
# Expected: Local: http://localhost:5173/  (Vite default React page)
```

- [ ] **Step 8: Commit**

```bash
cd ..
git add web/
git commit -m "feat: scaffold React/Vite frontend with SIMPUL CSS vars and fonts"
```

---

## Task 8: API Client + Auth Store + Auth Pages

**Files:**
- Create: `web/src/api/client.js`
- Create: `web/src/api/auth.js`
- Create: `web/src/api/invitations.js`
- Create: `web/src/api/guests.js`
- Create: `web/src/store/authStore.js`
- Create: `web/src/store/inviteStore.js`
- Create: `web/src/components/ProtectedRoute.jsx`
- Create: `web/src/pages/Login.jsx`
- Create: `web/src/pages/Register.jsx`
- Create: `web/src/App.jsx`

- [ ] **Step 1: Create Axios client**

Create `web/src/api/client.js`:
```js
import axios from 'axios'
import { useAuthStore } from '../store/authStore'

const client = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
})

client.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      useAuthStore.getState().clearAuth()
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default client
```

- [ ] **Step 2: Create auth API calls**

Create `web/src/api/auth.js`:
```js
import client from './client'

export const register = (data) => client.post('/auth/register', data)
export const login    = (data) => client.post('/auth/login', data)
export const logout   = ()     => client.post('/auth/logout')
export const getMe    = ()     => client.get('/auth/me')
```

- [ ] **Step 3: Create invitation API calls**

Create `web/src/api/invitations.js`:
```js
import client from './client'

export const listInvitations  = ()           => client.get('/invitations')
export const createInvitation = (data)       => client.post('/invitations', data)
export const getInvitation    = (id)         => client.get(`/invitations/${id}`)
export const updateInvitation = (id, data)   => client.put(`/invitations/${id}`, data)
export const deleteInvitation = (id)         => client.delete(`/invitations/${id}`)
export const getPublicInvitation = (slug)    => client.get(`/i/${slug}`)
export const listGuests       = (invId)      => client.get(`/invitations/${invId}/guests`)
export const submitRsvp       = (slug, data) => client.post(`/i/${slug}/rsvp`, data)
export const uploadMedia      = (file)       => {
  const form = new FormData()
  form.append('file', file)
  return client.post('/media', form, { headers: { 'Content-Type': 'multipart/form-data' } })
}
```

- [ ] **Step 4: Create auth store**

Create `web/src/store/authStore.js`:
```js
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useAuthStore = create(
  persist(
    (set) => ({
      user:  null,
      token: null,
      setAuth:   (user, token) => set({ user, token }),
      updateUser: (user)       => set({ user }),
      clearAuth: ()            => set({ user: null, token: null }),
    }),
    { name: 'simpul-auth' }
  )
)
```

- [ ] **Step 5: Create invite store**

Create `web/src/store/inviteStore.js`:
```js
import { create } from 'zustand'

export const useInviteStore = create((set) => ({
  invitation: null,
  isDirty:    false,
  setInvitation: (inv)  => set({ invitation: inv, isDirty: false }),
  patchInvitation: (patch) =>
    set((s) => ({ invitation: { ...s.invitation, ...patch }, isDirty: true })),
  markSaved: () => set({ isDirty: false }),
}))
```

- [ ] **Step 6: Create ProtectedRoute**

Create `web/src/components/ProtectedRoute.jsx`:
```jsx
import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

export default function ProtectedRoute({ children }) {
  const token = useAuthStore((s) => s.token)
  if (!token) return <Navigate to="/login" replace />
  return children
}
```

- [ ] **Step 7: Create Login page**

Create `web/src/pages/Login.jsx`:
```jsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../api/auth'
import { useAuthStore } from '../store/authStore'

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)
  const setAuth    = useAuthStore((s) => s.setAuth)
  const navigate   = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await login(form)
      setAuth(res.data.user, res.data.token)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Login gagal.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--c-bg)' }}>
      <div style={{ width: '100%', maxWidth: 400, padding: '0 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 600, color: 'var(--c-primary)' }}>SIMPUL</div>
          <p style={{ color: 'var(--c-muted)', marginTop: 8 }}>Masuk ke akun Anda</p>
        </div>
        <form onSubmit={submit} style={{ background: 'var(--c-surface)', borderRadius: 20, padding: 28, boxShadow: 'var(--sh-lg)' }}>
          {error && <div style={{ color: '#c0392b', background: '#fdf0f0', borderRadius: 10, padding: '10px 14px', marginBottom: 18, fontSize: 14 }}>{error}</div>}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontWeight: 700, fontSize: 13, marginBottom: 7 }}>Email</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
              style={{ width: '100%', padding: '11px 14px', border: '1px solid var(--c-border-d)', borderRadius: 11, font: 'inherit', fontSize: 14, background: 'var(--c-bg)', color: 'var(--c-ink)', outline: 'none' }} />
          </div>
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontWeight: 700, fontSize: 13, marginBottom: 7 }}>Password</label>
            <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
              style={{ width: '100%', padding: '11px 14px', border: '1px solid var(--c-border-d)', borderRadius: 11, font: 'inherit', fontSize: 14, background: 'var(--c-bg)', color: 'var(--c-ink)', outline: 'none' }} />
          </div>
          <button type="submit" disabled={loading}
            style={{ width: '100%', padding: '13px', background: 'var(--c-accent)', color: '#fff', border: 'none', borderRadius: 12, font: 'inherit', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>
            {loading ? 'Masuk...' : 'Masuk'}
          </button>
          <p style={{ textAlign: 'center', marginTop: 18, fontSize: 14, color: 'var(--c-muted)' }}>
            Belum punya akun? <Link to="/register" style={{ color: 'var(--c-accent)', fontWeight: 600 }}>Daftar</Link>
          </p>
        </form>
      </div>
    </div>
  )
}
```

- [ ] **Step 8: Create Register page**

Create `web/src/pages/Register.jsx`:
```jsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../api/auth'
import { useAuthStore } from '../store/authStore'

export default function Register() {
  const [form, setForm]     = useState({ name: '', email: '', password: '', password_confirmation: '' })
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)
  const setAuth  = useAuthStore((s) => s.setAuth)
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.password_confirmation) {
      setError('Password tidak cocok.')
      return
    }
    setLoading(true)
    try {
      const res = await register(form)
      setAuth(res.data.user, res.data.token)
      navigate('/dashboard')
    } catch (err) {
      const errors = err.response?.data?.errors
      if (errors) {
        setError(Object.values(errors).flat().join(' '))
      } else {
        setError(err.response?.data?.message || 'Pendaftaran gagal.')
      }
    } finally {
      setLoading(false)
    }
  }

  const field = (key, label, type = 'text') => (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontWeight: 700, fontSize: 13, marginBottom: 7 }}>{label}</label>
      <input type={type} required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        style={{ width: '100%', padding: '11px 14px', border: '1px solid var(--c-border-d)', borderRadius: 11, font: 'inherit', fontSize: 14, background: 'var(--c-bg)', color: 'var(--c-ink)', outline: 'none' }} />
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--c-bg)', padding: '40px 24px' }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 600, color: 'var(--c-primary)' }}>SIMPUL</div>
          <p style={{ color: 'var(--c-muted)', marginTop: 8 }}>Buat akun gratis</p>
        </div>
        <form onSubmit={submit} style={{ background: 'var(--c-surface)', borderRadius: 20, padding: 28, boxShadow: 'var(--sh-lg)' }}>
          {error && <div style={{ color: '#c0392b', background: '#fdf0f0', borderRadius: 10, padding: '10px 14px', marginBottom: 18, fontSize: 14 }}>{error}</div>}
          {field('name', 'Nama lengkap')}
          {field('email', 'Email', 'email')}
          {field('password', 'Password', 'password')}
          {field('password_confirmation', 'Ulangi password', 'password')}
          <button type="submit" disabled={loading}
            style={{ width: '100%', padding: '13px', background: 'var(--c-accent)', color: '#fff', border: 'none', borderRadius: 12, font: 'inherit', fontWeight: 700, fontSize: 15, cursor: 'pointer', marginTop: 8 }}>
            {loading ? 'Mendaftar...' : 'Daftar Gratis'}
          </button>
          <p style={{ textAlign: 'center', marginTop: 18, fontSize: 14, color: 'var(--c-muted)' }}>
            Sudah punya akun? <Link to="/login" style={{ color: 'var(--c-accent)', fontWeight: 600 }}>Masuk</Link>
          </p>
        </form>
      </div>
    </div>
  )
}
```

- [ ] **Step 9: Create App.jsx with routes**

Create `web/src/App.jsx`:
```jsx
import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import Login          from './pages/Login'
import Register       from './pages/Register'
import Landing        from './pages/Landing'
import Dashboard      from './pages/Dashboard'
import Editor         from './pages/Editor'
import InvitationView from './pages/InvitationView'

export default function App() {
  return (
    <Routes>
      <Route path="/"         element={<Landing />} />
      <Route path="/login"    element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/u/:slug"  element={<InvitationView />} />

      <Route path="/dashboard" element={
        <ProtectedRoute><Dashboard /></ProtectedRoute>
      } />
      <Route path="/editor/:id" element={
        <ProtectedRoute><Editor /></ProtectedRoute>
      } />
      <Route path="/editor/new" element={
        <ProtectedRoute><Editor /></ProtectedRoute>
      } />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
```

- [ ] **Step 10: Smoke test auth flow in browser**

```bash
cd web && npm run dev
# Open http://localhost:5173/register
# Fill form and submit
# Expected: redirect to /dashboard (404 placeholder is fine — page not built yet)
# Open http://localhost:5173/login
# Expected: login form renders without JS errors
```

- [ ] **Step 11: Commit**

```bash
cd ..
git add web/src/
git commit -m "feat: React auth flow — login, register, Zustand store, Axios client, protected routes"
```

---

## Task 9: Port Prototype Components to ES Modules

**Files:**
- Create: `web/src/components/Icon.jsx`
- Create: `web/src/components/PhoneFrame.jsx`
- Create: `web/src/components/TweaksPanel.jsx`
- Create: `web/src/components/Toast.jsx`

The prototype used global script injection via `injectOnce()`. In Vite/React, we use CSS modules or style tags inside components. Port each component by removing `injectOnce` calls and using inline `<style>` tags or moving CSS to `styles.css`.

- [ ] **Step 1: Create Icon component**

Create `web/src/components/Icon.jsx` — copy the `ICONS` object and `Icon` function from `../components.jsx` (prototype), converting to ES module syntax:
```jsx
const ICONS = {
  heart: "M19 14c1.49-1.46 3-3.2 3-5.5A3.5 3.5 0 0 0 12 5.5 3.5 3.5 0 0 0 2 8.5c0 2.3 1.5 4.04 3 5.5l7 7Z",
  // ... (copy all icon paths from prototype components.jsx ICONS object verbatim)
}

export default function Icon({ name, size = 20, style, strokeWidth = 1.75 }) {
  const d = ICONS[name]
  if (!d) return null
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      style={{ flexShrink: 0, display: 'block', ...style }} aria-hidden="true">
      {d.split('|').map((p, i) => (
        <path key={i} d={p} stroke="currentColor" strokeWidth={strokeWidth}
          strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ))}
    </svg>
  )
}
```

(Copy the full ICONS object from `components.jsx` lines 15–70.)

- [ ] **Step 2: Create PhoneFrame component**

Create `web/src/components/PhoneFrame.jsx`:
```jsx
export default function PhoneFrame({ children, width = 375 }) {
  return (
    <div style={{
      width, borderRadius: 44, border: '10px solid #1C1018', background: '#1C1018',
      boxShadow: '0 30px 80px rgba(0,0,0,.35), inset 0 0 0 1px rgba(255,255,255,.08)',
      overflow: 'hidden', position: 'relative',
    }}>
      <div style={{ height: 28, background: '#1C1018', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 80, height: 6, background: '#333', borderRadius: 3 }} />
      </div>
      <div style={{ borderRadius: '34px 34px 0 0', overflow: 'hidden', background: 'var(--c-bg)' }}>
        {children}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create Toast component**

Create `web/src/components/Toast.jsx`:
```jsx
import Icon from './Icon'

export default function Toast({ toasts }) {
  if (!toasts.length) return null
  return (
    <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
      {toasts.map((t) => (
        <div key={t.id} style={{
          background: '#1C1018', color: '#fff', borderRadius: 999, padding: '12px 20px',
          display: 'flex', alignItems: 'center', gap: 9, fontSize: 14, fontWeight: 600,
          boxShadow: '0 8px 24px rgba(0,0,0,.25)', animation: 'fadeUp .25s both',
        }}>
          <Icon name="checkCircle" size={16} />
          {t.msg}
        </div>
      ))}
    </div>
  )
}
```

Add `@keyframes fadeUp` to `web/src/styles.css`:
```css
@keyframes fadeUp { from { opacity:0; transform: translateY(8px); } to { opacity:1; transform: translateY(0); } }
```

- [ ] **Step 4: Commit**

```bash
git add web/src/components/
git commit -m "feat: port prototype shared components (Icon, PhoneFrame, Toast) to ES modules"
```

---

## Task 10: Landing Page

**Files:**
- Create: `web/src/pages/Landing.jsx`

- [ ] **Step 1: Port Landing from prototype**

Create `web/src/pages/Landing.jsx`. Port `landing.jsx` from the prototype root directory — convert from IIFE/global pattern to ES module:

1. Remove the `(function () { ... })()` wrapper
2. Remove `injectOnce("landing-css", ...)` call — move all CSS to a `<style>` tag at the top of the component using a one-time inject pattern, or add to `styles.css`
3. Replace `go("dashboard")` prototype calls with `useNavigate()` from React Router
4. Replace `go("editor")` with `navigate('/editor/new')`
5. Import `Icon` from `../components/Icon`
6. Import `useAuthStore` and conditionally show "Buat Undangan" vs "Dashboard" in the nav CTA

Minimal shell to start (expand with full prototype content):
```jsx
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import { useAuthStore } from '../store/authStore'

export default function Landing() {
  const navigate = useNavigate()
  const user     = useAuthStore((s) => s.user)

  return (
    <div className="lp">
      {/* Port full landing content from prototype landing.jsx */}
      {/* Replace go("dashboard") → navigate('/dashboard') */}
      {/* Replace go("editor") → navigate('/editor/new') */}
    </div>
  )
}
```

Add all landing CSS from prototype `injectOnce("landing-css", ...)` block to `web/src/styles.css`.

- [ ] **Step 2: Verify in browser**

```bash
# Open http://localhost:5173/
# Expected: Landing page renders with hero, nav, and CTA buttons
# Clicking "Buat Undangan" → navigates to /register (if not logged in) or /editor/new
```

- [ ] **Step 3: Commit**

```bash
git add web/src/pages/Landing.jsx web/src/styles.css
git commit -m "feat: landing page ported from prototype with React Router navigation"
```

---

## Task 11: Dashboard Page

**Files:**
- Create: `web/src/pages/Dashboard.jsx`

- [ ] **Step 1: Create Dashboard page with API integration**

Create `web/src/pages/Dashboard.jsx` — port `dashboard.jsx` from prototype, replacing hardcoded `INVITATIONS` array with live API data:

```jsx
import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import Toast from '../components/Toast'
import { useAuthStore } from '../store/authStore'
import { listInvitations, deleteInvitation, createInvitation } from '../api/invitations'
import { logout } from '../api/auth'

const TABS = ['Beranda', 'Undangan Saya', 'Buku Tamu', 'Pengaturan']

export default function Dashboard() {
  const [tab, setTab]             = useState('Beranda')
  const [invitations, setInvitations] = useState([])
  const [loading, setLoading]     = useState(true)
  const [toasts, setToasts]       = useState([])
  const user                      = useAuthStore((s) => s.user)
  const clearAuth                 = useAuthStore((s) => s.clearAuth)
  const navigate                  = useNavigate()

  const toast = useCallback((msg) => {
    const id = Math.random()
    setToasts((x) => [...x, { id, msg }])
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), 2600)
  }, [])

  useEffect(() => {
    listInvitations()
      .then((res) => setInvitations(res.data.data))
      .catch(() => toast('Gagal memuat undangan.'))
      .finally(() => setLoading(false))
  }, [])

  const handleCreate = async () => {
    try {
      const res = await createInvitation({ title: 'Undangan Baru', type: 'pernikahan' })
      navigate(`/editor/${res.data.id}`)
    } catch (err) {
      toast(err.response?.data?.message || 'Gagal membuat undangan.')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Hapus undangan ini?')) return
    try {
      await deleteInvitation(id)
      setInvitations((x) => x.filter((i) => i.id !== id))
      toast('Undangan dihapus.')
    } catch {
      toast('Gagal menghapus.')
    }
  }

  const handleLogout = async () => {
    try { await logout() } catch {}
    clearAuth()
    navigate('/login')
  }

  // Port the full dashboard UI from prototype dashboard.jsx
  // Replace hardcoded INVITATIONS data with `invitations` state
  // Replace hardcoded stats with computed values from invitations array
  // Wire "Buat Undangan" button to handleCreate
  // Wire "Edit" card button to navigate(`/editor/${inv.id}`)
  // Wire "Hapus" button to handleDelete(inv.id)
  // Wire "Lihat" to navigate(`/u/${inv.slug}`)
  // Wire logout to handleLogout

  return (
    <div className="ds">
      {/* Port full dashboard sidebar + main from prototype */}
      <Toast toasts={toasts} />
    </div>
  )
}
```

Add all dashboard CSS from prototype `injectOnce("dash-css", ...)` to `web/src/styles.css`.

- [ ] **Step 2: Verify in browser**

```bash
# Log in, then go to /dashboard
# Expected: sidebar renders, invitation list shows (empty for new user)
# Click "Buat Undangan" → redirects to /editor/[new-id]
```

- [ ] **Step 3: Commit**

```bash
git add web/src/pages/Dashboard.jsx web/src/styles.css
git commit -m "feat: dashboard page connected to API — list, create, delete invitations"
```

---

## Task 12: Editor Page

**Files:**
- Create: `web/src/pages/Editor.jsx`

- [ ] **Step 1: Create Editor page with API integration**

Create `web/src/pages/Editor.jsx` — port `editor.jsx` from prototype, adding:
1. Load invitation from API by `id` param
2. Auto-save to API every 30 seconds when `isDirty`
3. Publish/unpublish (update status)
4. Photo upload via `uploadMedia`

```jsx
import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import PhoneFrame from '../components/PhoneFrame'
import Toast from '../components/Toast'
import { useInviteStore } from '../store/inviteStore'
import { getInvitation, updateInvitation, uploadMedia } from '../api/invitations'

export default function Editor() {
  const { id }                        = useParams()
  const navigate                      = useNavigate()
  const [tab, setTab]                 = useState('Konten')
  const [saving, setSaving]           = useState(false)
  const [toasts, setToasts]           = useState([])
  const { invitation, patchInvitation, setInvitation, isDirty, markSaved } = useInviteStore()

  const toast = useCallback((msg) => {
    const tid = Math.random()
    setToasts((x) => [...x, { id: tid, msg }])
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== tid)), 2600)
  }, [])

  // Load invitation on mount
  useEffect(() => {
    if (!id || id === 'new') return
    getInvitation(id)
      .then((res) => setInvitation(res.data))
      .catch(() => { toast('Gagal memuat undangan.'); navigate('/dashboard') })
  }, [id])

  // Auto-save every 30 seconds when dirty
  useEffect(() => {
    if (!isDirty || !invitation?.id) return
    const timer = setTimeout(() => save(), 30_000)
    return () => clearTimeout(timer)
  }, [isDirty, invitation])

  const save = async () => {
    if (!invitation?.id) return
    setSaving(true)
    try {
      await updateInvitation(invitation.id, {
        title:  invitation.title,
        data:   invitation.data,
        theme:  invitation.theme,
        blocks: invitation.blocks,
      })
      markSaved()
    } catch {
      toast('Gagal menyimpan.')
    } finally {
      setSaving(false)
    }
  }

  const publish = async () => {
    if (!invitation?.id) return
    const newStatus = invitation.status === 'active' ? 'draft' : 'active'
    try {
      await updateInvitation(invitation.id, { status: newStatus })
      patchInvitation({ status: newStatus })
      toast(newStatus === 'active' ? 'Undangan dipublikasikan ✓' : 'Undangan dijadikan draft.')
    } catch (err) {
      toast(err.response?.data?.message || 'Gagal mengubah status.')
    }
  }

  const handleUpload = async (file) => {
    try {
      const res = await uploadMedia(file)
      return res.data.url
    } catch {
      toast('Gagal upload foto.')
      return null
    }
  }

  if (!invitation) return <div style={{ display: 'grid', placeItems: 'center', height: '100vh' }}>Memuat...</div>

  // Port full editor UI from prototype editor.jsx
  // Replace all local state for invitation content with:
  //   - Read from `invitation` (from store)
  //   - Write via `patchInvitation({ data: { ...invitation.data, field: value } })`
  // Add "Simpan" button that calls save()
  // Add "Publikasikan/Draft" button that calls publish()
  // Show saving indicator when saving === true
  // Wire photo upload slots to handleUpload(file)

  return (
    <div className="ed">
      <Toast toasts={toasts} />
      {/* Port full editor top bar + split view from prototype */}
    </div>
  )
}
```

Add all editor CSS from prototype `injectOnce("ed-css", ...)` to `web/src/styles.css`.

- [ ] **Step 2: Verify in browser**

```bash
# From dashboard, click "Buat Undangan" → navigates to /editor/[id]
# Expected: editor layout renders with split view
# Edit a field → wait 30s → check network tab: PUT /api/invitations/[id] fires
# Click "Publikasikan" → status changes to active
```

- [ ] **Step 3: Commit**

```bash
git add web/src/pages/Editor.jsx web/src/styles.css
git commit -m "feat: editor page connected to API with auto-save and publish toggle"
```

---

## Task 13: Public Invitation View + RSVP

**Files:**
- Create: `web/src/pages/InvitationView.jsx`

- [ ] **Step 1: Create public invitation page**

Create `web/src/pages/InvitationView.jsx` — port `invitation.jsx` from prototype, connecting to API:

```jsx
import { useState, useEffect } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { getPublicInvitation, submitRsvp } from '../api/invitations'

export default function InvitationView() {
  const { slug }           = useParams()
  const [params]           = useSearchParams()
  const guestName          = params.get('to') || 'Tamu Undangan'

  const [invitation, setInvitation] = useState(null)
  const [loading, setLoading]       = useState(true)
  const [notFound, setNotFound]     = useState(false)
  const [coverOpen, setCoverOpen]   = useState(false)
  const [rsvpDone, setRsvpDone]     = useState(false)

  useEffect(() => {
    getPublicInvitation(slug)
      .then((res) => setInvitation(res.data))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false))
  }, [slug])

  const handleRsvp = async (formData) => {
    try {
      await submitRsvp(slug, formData)
      setRsvpDone(true)
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal mengirim RSVP.')
    }
  }

  if (loading)  return <div style={{ display: 'grid', placeItems: 'center', height: '100vh' }}>Memuat undangan...</div>
  if (notFound) return <div style={{ display: 'grid', placeItems: 'center', height: '100vh', textAlign: 'center' }}><div><h2>Undangan tidak ditemukan</h2><p>Link mungkin sudah tidak aktif.</p></div></div>

  const data = invitation.data || {}

  // Apply theme from invitation.theme to CSS vars
  // Port full Invitation component from prototype invitation.jsx
  // Replace DEFAULT_INVITATION data with `data` from API response
  // Replace guestName placeholder with `guestName` from URL param
  // Wire RSVP form submit to handleRsvp(formData)
  // Show success state when rsvpDone === true

  return (
    <div className="inv">
      {/* Cover */}
      <div className={`inv-cover ${coverOpen ? 'open' : ''}`}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, letterSpacing: '0.2em', opacity: 0.7 }}>
          {invitation.cover_text || 'Kepada Yth.'}
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 600, marginTop: 8 }}>
          {guestName}
        </div>
        <button className="inv-openbtn" onClick={() => setCoverOpen(true)}>
          Buka Undangan
        </button>
      </div>

      {/* Invitation sections — port from prototype invitation.jsx */}
    </div>
  )
}
```

Apply theme CSS vars when invitation loads:
```jsx
useEffect(() => {
  if (!invitation?.theme) return
  const r = document.documentElement.style
  const p = invitation.theme.palette || ['#3A1F3D', '#B5547A', '#C2A15B', '#F7ECF0']
  if (Array.isArray(p)) {
    r.setProperty('--c-primary', p[0])
    r.setProperty('--c-accent',  p[1])
    r.setProperty('--c-gold',    p[2])
    r.setProperty('--c-tint',    p[3])
  }
}, [invitation])
```

Add all invitation CSS from prototype `injectOnce("inv-css", ...)` to `web/src/styles.css`.

- [ ] **Step 2: Verify in browser**

```bash
# 1. Create an invitation via dashboard → publish it → copy slug
# 2. Open http://localhost:5173/u/[slug]
# Expected: cover renders with "Buka Undangan" button
# Click button → cover slides up, invitation sections appear
# 3. Open http://localhost:5173/u/[slug]?to=Budi
# Expected: cover shows "Budi" as guest name
# 4. Fill RSVP form and submit
# Expected: success message; check DB: SELECT * FROM guests;
```

- [ ] **Step 3: Commit**

```bash
git add web/src/pages/InvitationView.jsx web/src/styles.css
git commit -m "feat: public invitation view with cover, RSVP form, and theme from API"
```

---

## Task 14: Nginx Config + Production Build

**Files:**
- Create: `nginx.conf` (at repo root, for reference)
- Create: `deploy.sh` (at repo root)

- [ ] **Step 1: Create Nginx config**

Create `nginx.conf`:
```nginx
server {
    listen 80;
    server_name simpul.id www.simpul.id;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name simpul.id www.simpul.id;

    ssl_certificate     /etc/letsencrypt/live/simpul.id/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/simpul.id/privkey.pem;

    root /var/www/simpul/web/dist;
    index index.html;

    # React SPA — catch-all for client-side routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Laravel API
    location /api/ {
        proxy_pass         http://127.0.0.1:8000;
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
    }

    # Laravel storage (uploaded files)
    location /storage/ {
        alias /var/www/simpul/api/storage/app/public/;
    }

    client_max_body_size 10M;
}
```

- [ ] **Step 2: Create deploy script**

Create `deploy.sh`:
```bash
#!/bin/bash
set -e

echo "=== Deploying SIMPUL ==="

# Build React
cd /var/www/simpul/web
npm install --production=false
npm run build
echo "✓ React built"

# Laravel
cd /var/www/simpul/api
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan storage:link
echo "✓ Laravel ready"

# Restart PHP-FPM
sudo systemctl restart php8.2-fpm
echo "✓ PHP-FPM restarted"

echo "=== Deploy complete ==="
```

```bash
chmod +x deploy.sh
```

- [ ] **Step 3: Test production build locally**

```bash
cd web
npm run build
npm run preview
# Expected: production build serves at http://localhost:4173/
# Navigate to /login, /register, /dashboard — all routes work
```

- [ ] **Step 4: Commit**

```bash
cd ..
git add nginx.conf deploy.sh
git commit -m "chore: add Nginx config and deploy script for VPS"
```

---

## Phase 1 Complete ✓

At this point the following user flows work end-to-end:

- ✅ Register / Login / Logout
- ✅ Create invitation → edit in visual editor → publish
- ✅ Public view undangan via `simpul.id/u/{slug}`
- ✅ Guest submits RSVP → stored in database
- ✅ Host sees guest list in dashboard
- ✅ Photo upload to server storage
- ✅ Free plan enforces 1 active invitation + 50 guest limits

**Next:** Phase 2 plan covers digital envelope, payment/upgrade flow, and admin panel (Laravel Filament).
