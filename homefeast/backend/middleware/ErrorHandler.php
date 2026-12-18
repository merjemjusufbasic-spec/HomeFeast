<?php
require_once __DIR__ . '/../services/ApiException.php';
require_once __DIR__ . '/../services/Logger.php';
require_once __DIR__ . '/RequestLogMiddleware.php';

/**
 * Error handling middleware: turns every exception / unknown URL into a JSON response.
 *  - ApiException        -> its own status (400, 401, 403, 404, 503...) and message
 *                           401/403 are also written to logs/error.log as rejected requests
 *  - database constraint -> 400 (e.g. duplicate or invalid foreign key), logged
 *  - anything else       -> 500 with a generic message, logged
 * The client never sees stack traces, SQL or file paths; those only go to logs/error.log, e.g.
 *     [2026-12-01 14:05:13] ERROR POST /recipes 500 user=2 role=user PDOException: ... (RecipeDao.php:42)
 */
class ErrorHandler
{
    public static function register(): void
    {
        Flight::map('error', [self::class, 'handleException']);
        Flight::map('notFound', [self::class, 'handleNotFound']);
    }

    public static function handleException(Throwable $e): void
    {
        if ($e instanceof ApiException) {
            $status = $e->getStatus();
            if ($status === 401 || $status === 403) {
                Logger::error(RequestLogMiddleware::describe($status) . ' Rejected: ' . $e->getMessage());
            }
            $payload = ['error' => $e->getMessage()];
            if ($e->getErrors()) {
                $payload['details'] = $e->getErrors();
            }
            self::send($status, $payload);
            return;
        }

        $isConstraint = $e instanceof PDOException && (string) $e->getCode() === '23000';
        $status = $isConstraint ? 400 : 500;
        $where  = basename($e->getFile()) . ':' . $e->getLine();
        Logger::error(RequestLogMiddleware::describe($status) . ' ' . get_class($e) . ': ' . $e->getMessage() . " ($where)");

        if ($isConstraint) {
            self::send(400, ['error' => 'The request conflicts with existing data (duplicate or invalid reference).']);
            return;
        }
        self::send(500, ['error' => 'Internal server error.']);
    }

    public static function handleNotFound(): void
    {
        self::send(404, ['error' => 'Route not found.']);
    }

    private static function send(int $status, array $payload): void
    {
        Flight::response()
            ->clear()
            ->status($status)
            ->header('Content-Type', 'application/json; charset=utf-8')
            ->write(json_encode($payload))
            ->send();
    }
}
