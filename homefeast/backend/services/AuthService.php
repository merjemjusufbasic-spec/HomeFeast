<?php
require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/ApiException.php';
require_once __DIR__ . '/Logger.php';
require_once __DIR__ . '/UserService.php';
require_once __DIR__ . '/../dao/UserDao.php';

use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Firebase\JWT\ExpiredException;

/**
 * Registration, login and JWT tokens.
 *
 *  register()     -> creates a normal "user" account (password hashed by UserService)
 *  login()        -> checks email + password, returns a signed JWT token
 *  verifyToken()  -> used by AuthMiddleware on every protected request
 *
 * Library: firebase/php-jwt (HS256, secret from config.php).
 */
class AuthService
{
    private UserDao $userDao;
    private UserService $userService;

    public function __construct()
    {
        $this->userDao     = new UserDao();
        $this->userService = new UserService();
    }

    /** New accounts are ALWAYS regular users; only an admin can create admins (POST /users). */
    public function register(array $data): array
    {
        unset($data['role']);
        $user = $this->userService->create($data);
        Logger::info("Registration successful user={$user['id']} email={$user['email']}");
        return $user;
    }

    /** @return array ['token' => '...', 'user' => [...]] */
    public function login(array $data): array
    {
        $email    = is_string($data['email'] ?? null) ? strtolower(trim($data['email'])) : '';
        $password = is_string($data['password'] ?? null) ? $data['password'] : '';
        if ($email === '' || $password === '') {
            throw new ApiException('Email and password are required.', 400);
        }

        if (strlen($email) > 150 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new ApiException('Enter a valid email address.', 400);
        }

        $user = $this->userDao->getByEmail($email);
        if ($user === null || !password_verify($password, $user['password'])) {
            // Same message in both cases, so nobody can find out which emails are registered.
            $reason = $user === null ? 'unknown email' : 'wrong password';
            Logger::error("Failed login email=$email ($reason)");
            throw new ApiException('Invalid email or password.', 401);
        }

        unset($user['password']);
        $user['id'] = (int) $user['id'];
        Logger::info("Login successful user={$user['id']} role={$user['role']}");

        return [
            'token' => $this->createToken($user),
            'user'  => $user,
        ];
    }

    /**
     * Checks the signature and expiry of a token and returns the CURRENT user from the database
     * (so a deleted user or a changed role takes effect immediately). Any problem -> 401.
     */
    public function verifyToken(string $token): array
    {
        try {
            $payload = JWT::decode($token, new Key(Config::JWT_SECRET(), 'HS256'));
        } catch (ExpiredException $e) {
            throw new ApiException('Your session has expired. Please log in again.', 401);
        } catch (UnexpectedValueException | DomainException | InvalidArgumentException $e) {
            // bad signature, malformed token, wrong algorithm...
            throw new ApiException('Invalid authentication token.', 401);
        }

        $user = isset($payload->sub) ? $this->userDao->getById((int) $payload->sub) : null;
        if ($user === null) {
            throw new ApiException('This account no longer exists.', 401);
        }
        unset($user['password']);
        $user['id'] = (int) $user['id'];
        return $user;
    }

    private function createToken(array $user): string
    {
        $now = time();
        $payload = [
            'iat'   => $now,                                  // issued at
            'exp'   => $now + Config::JWT_EXPIRES_IN(),       // expires at
            'sub'   => $user['id'],                           // subject = user id
            'email' => $user['email'],
            'role'  => $user['role'],
        ];
        return JWT::encode($payload, Config::JWT_SECRET(), 'HS256');
    }
}
