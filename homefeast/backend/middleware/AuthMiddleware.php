<?php
require_once __DIR__ . '/../services/ApiException.php';

/**
 * Authentication middleware.
 *
 * Registered once for the whole group of protected routes in index.php:
 *     Flight::group('', function () { ... }, [new AuthMiddleware()]);
 *
 * Reads "Authorization: Bearer <token>", lets AuthService verify it and stores the
 * logged-in user in Flight::get('user') for the routes, RoleMiddleware and the logs.
 * Missing, invalid or expired token -> ApiException 401 (ErrorHandler turns it into JSON).
 */
class AuthMiddleware
{
    public function before(array $params): void
    {
        $token = self::bearerToken();
        if ($token === null) {
            throw new ApiException('Authentication required. Please log in.', 401);
        }
        Flight::set('user', Flight::authService()->verifyToken($token));
    }

    /** The token from the Authorization header, or null. */
    private static function bearerToken(): ?string
    {
        // Apache sometimes moves the header to REDIRECT_HTTP_AUTHORIZATION (see .htaccess)
        $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        if ($header === '' && function_exists('getallheaders')) {
            foreach (getallheaders() as $name => $value) {
                if (strtolower($name) === 'authorization') {
                    $header = $value;
                }
            }
        }
        if (preg_match('/^Bearer\s+(\S+)$/i', trim($header), $m)) {
            return $m[1];
        }
        return null;
    }
}
