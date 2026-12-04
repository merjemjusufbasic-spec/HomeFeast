<?php
require_once __DIR__ . '/RequestHelper.php';
require_once __DIR__ . '/../services/AuthService.php';
require_once __DIR__ . '/../services/UserService.php';

/**
 * Authentication routes.
 *   Public (registered outside the protected group in index.php):  POST /auth/register, POST /auth/login
 *   Protected (registerProtected(), inside the AuthMiddleware group): /auth/me (own profile)
 */
class AuthRoutes
{
    public static function register(): void
    {
        Flight::register('authService', AuthService::class);

        Flight::route('POST /auth/register', [self::class, 'registerUser']);
        Flight::route('POST /auth/login',    [self::class, 'login']);
    }

    public static function registerProtected(): void
    {
        Flight::route('GET /auth/me',          [self::class, 'me']);
        Flight::route('PUT /auth/me',          [self::class, 'updateMe']);
        Flight::route('PUT /auth/me/password', [self::class, 'changePassword']);
    }

    /**
     * @OA\Post(
     *     path="/auth/register",
     *     tags={"Auth"},
     *     summary="Create a new account (always with role user)",
     *     security={},
     *     @OA\RequestBody(required=true, @OA\JsonContent(required={"name", "email", "password"},
     *             @OA\Property(property="name", type="string", example="Amela Hodzic"),
     *             @OA\Property(property="email", type="string", example="amela@example.com"),
     *             @OA\Property(property="password", type="string", example="Secret123!", description="8-72 characters"))),
     *     @OA\Response(response=201, description="Account created", @OA\JsonContent(ref="#/components/schemas/User")),
     *     @OA\Response(response=400, description="Validation failed (e.g. email already registered)", @OA\JsonContent(ref="#/components/schemas/Error")),
     *     @OA\Response(response=500, description="Server error", @OA\JsonContent(ref="#/components/schemas/Error"))
     * )
     */
    public static function registerUser(): void
    {
        Flight::json(Flight::authService()->register(RequestHelper::body()), 201);
    }

    /**
     * @OA\Post(
     *     path="/auth/login",
     *     tags={"Auth"},
     *     summary="Log in and receive a JWT token",
     *     description="Copy the returned token into the Authorize button (Bearer) to call the protected endpoints.",
     *     security={},
     *     @OA\RequestBody(required=true, @OA\JsonContent(required={"email", "password"},
     *             @OA\Property(property="email", type="string", example="admin@homefeast.com"),
     *             @OA\Property(property="password", type="string", example="Admin123!"))),
     *     @OA\Response(response=200, description="Logged in", @OA\JsonContent(ref="#/components/schemas/LoginResponse")),
     *     @OA\Response(response=400, description="Email or password missing", @OA\JsonContent(ref="#/components/schemas/Error")),
     *     @OA\Response(response=401, description="Invalid email or password", @OA\JsonContent(ref="#/components/schemas/Error")),
     *     @OA\Response(response=500, description="Server error", @OA\JsonContent(ref="#/components/schemas/Error"))
     * )
     */
    public static function login(): void
    {
        $result = Flight::authService()->login(RequestHelper::body());
        Flight::set('user', $result['user']);   // so the request log line shows who logged in
        Flight::json($result);
    }

    /**
     * @OA\Get(
     *     path="/auth/me",
     *     tags={"Auth"},
     *     summary="The logged-in user (from the token)",
     *     @OA\Response(response=200, description="Current user", @OA\JsonContent(ref="#/components/schemas/User")),
     *     @OA\Response(response=401, description="Missing, invalid or expired token", @OA\JsonContent(ref="#/components/schemas/Error"))
     * )
     */
    public static function me(): void
    {
        Flight::json(RequestHelper::user());
    }

    /**
     * @OA\Put(
     *     path="/auth/me",
     *     tags={"Auth"},
     *     summary="Update own name and/or email (role cannot be changed here)",
     *     @OA\RequestBody(required=true, @OA\JsonContent(
     *             @OA\Property(property="name", type="string", example="Amela Hodzic"),
     *             @OA\Property(property="email", type="string", example="amela@example.com"))),
     *     @OA\Response(response=200, description="Profile updated", @OA\JsonContent(ref="#/components/schemas/User")),
     *     @OA\Response(response=400, description="Validation failed", @OA\JsonContent(ref="#/components/schemas/Error")),
     *     @OA\Response(response=401, description="Missing, invalid or expired token", @OA\JsonContent(ref="#/components/schemas/Error")),
     *     @OA\Response(response=500, description="Server error", @OA\JsonContent(ref="#/components/schemas/Error"))
     * )
     */
    public static function updateMe(): void
    {
        Flight::json(Flight::userService()->updateProfile(RequestHelper::user()['id'], RequestHelper::body()));
    }

    /**
     * @OA\Put(
     *     path="/auth/me/password",
     *     tags={"Auth"},
     *     summary="Change own password",
     *     @OA\RequestBody(required=true, @OA\JsonContent(required={"current_password", "new_password"},
     *             @OA\Property(property="current_password", type="string", example="User123!"),
     *             @OA\Property(property="new_password", type="string", example="NewSecret123!"))),
     *     @OA\Response(response=200, description="Password changed", @OA\JsonContent(@OA\Property(property="message", type="string", example="Password changed."))),
     *     @OA\Response(response=400, description="Current password wrong or new password invalid", @OA\JsonContent(ref="#/components/schemas/Error")),
     *     @OA\Response(response=401, description="Missing, invalid or expired token", @OA\JsonContent(ref="#/components/schemas/Error")),
     *     @OA\Response(response=500, description="Server error", @OA\JsonContent(ref="#/components/schemas/Error"))
     * )
     */
    public static function changePassword(): void
    {
        Flight::userService()->changePassword(RequestHelper::user()['id'], RequestHelper::body());
        Flight::json(['message' => 'Password changed.']);
    }
}
