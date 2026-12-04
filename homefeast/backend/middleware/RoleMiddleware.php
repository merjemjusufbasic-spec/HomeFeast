<?php
require_once __DIR__ . '/../services/ApiException.php';

/**
 * Authorization middleware: a reusable role check.
 *
 * Added to single routes after AuthMiddleware has run, e.g.
 *     Flight::route('POST /categories', [...])->addMiddleware(RoleMiddleware::admin());
 * If the logged-in user's role is not in the allowed list -> ApiException 403.
 */
class RoleMiddleware
{
    /** @var string[] */
    private array $allowedRoles;

    public function __construct(array $allowedRoles)
    {
        $this->allowedRoles = $allowedRoles;
    }

    /** Shortcut for the most common case. */
    public static function admin(): self
    {
        return new self(['admin']);
    }

    public function before(array $params): void
    {
        $user = Flight::get('user');
        if ($user === null) {
            throw new ApiException('Authentication required. Please log in.', 401);
        }
        if (!in_array($user['role'], $this->allowedRoles, true)) {
            throw new ApiException('You do not have permission to do this.', 403);
        }
    }
}
