<?php
require_once __DIR__ . '/../services/Logger.php';

/**
 * Request logging middleware.
 *
 * Hooks into FlightPHP's "flight.response.sent" event, which fires for EVERY response
 * (normal JSON, 401/403/404 from the ErrorHandler, 500...). Writes one line to logs/info.log:
 *     [2026-12-01 14:05:12] INFO GET /recipes 200 user=2 role=user 35ms
 */
class RequestLogMiddleware
{
    public static function register(): void
    {
        Flight::onEvent('flight.response.sent', [self::class, 'log']);
    }

    public static function log($response): void
    {
        $ms = (int) round((microtime(true) - $_SERVER['REQUEST_TIME_FLOAT']) * 1000);
        Logger::info(self::describe((int) $response->status()) . " {$ms}ms");
    }

    /** "GET /recipes 200 user=2 role=user" - also used by ErrorHandler for error.log lines. */
    public static function describe(int $status): string
    {
        $request = Flight::request();
        $user    = Flight::get('user');
        return sprintf(
            '%s %s %d user=%s role=%s',
            $request->method,
            $request->url,
            $status,
            $user['id'] ?? '-',
            $user['role'] ?? '-'
        );
    }
}
