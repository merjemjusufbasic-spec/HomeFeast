<?php
/**
 * HomeFeast REST API - entry point (FlightPHP).
 *
 * Run locally:   cd backend && php -S localhost:8000 index.php
 * Swagger docs:  http://localhost:8000/docs
 *
 * Request flow:  CORS -> RequestLog (event) -> [AuthMiddleware -> RoleMiddleware] -> route -> service -> DAO -> DB
 *                Any exception on the way is turned into JSON by ErrorHandler.
 */
ini_set('display_errors', '0');                       // never print PHP errors into API responses
error_reporting(E_ALL & ~E_DEPRECATED & ~E_STRICT);

require_once __DIR__ . '/vendor/autoload.php';       // FlightPHP, swagger-php, firebase/php-jwt (Composer)
require_once __DIR__ . '/config/config.php';

require_once __DIR__ . '/middleware/CorsMiddleware.php';
require_once __DIR__ . '/middleware/ErrorHandler.php';
require_once __DIR__ . '/middleware/RequestLogMiddleware.php';
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/middleware/RoleMiddleware.php';
require_once __DIR__ . '/routes/AuthRoutes.php';
require_once __DIR__ . '/routes/UserRoutes.php';
require_once __DIR__ . '/routes/CategoryRoutes.php';
require_once __DIR__ . '/routes/RecipeRoutes.php';
require_once __DIR__ . '/routes/RecipeIngredientRoutes.php';
require_once __DIR__ . '/routes/PantryRoutes.php';
require_once __DIR__ . '/routes/FavoriteRoutes.php';
require_once __DIR__ . '/routes/MealRoutes.php';
require_once __DIR__ . '/routes/DocsRoutes.php';

CorsMiddleware::handle();
ErrorHandler::register();          // error handling middleware (JSON errors + error.log)
RequestLogMiddleware::register();  // request logging middleware (every request -> info.log)

// ---- Public routes (no token needed) ----
AuthRoutes::register();            // POST /auth/register, POST /auth/login
DocsRoutes::register();            // /, /docs, /openapi.json

// ---- Protected routes: AuthMiddleware runs before every route in this group ----
// Admin-only routes additionally use RoleMiddleware::admin() (see the *Routes.php files).
Flight::group('', function () {
    AuthRoutes::registerProtected();   // /auth/me
    UserRoutes::register();
    CategoryRoutes::register();
    RecipeRoutes::register();
    RecipeIngredientRoutes::register();
    PantryRoutes::register();
    FavoriteRoutes::register();
    MealRoutes::register();
}, [new AuthMiddleware()]);

Flight::start();
