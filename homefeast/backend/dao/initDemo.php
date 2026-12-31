<?php
// CLI entry point for the demo container. Never run a schema import on an HTTP request.
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
require_once __DIR__ . '/Database.php';

foreach (['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'JWT_SECRET'] as $key) {
    if (trim((string) getenv($key)) === '') {
        exitWithError("Missing environment variable $key");
    }
}
if (strlen(Config::JWT_SECRET()) < 32 || str_starts_with(Config::JWT_SECRET(), 'CHANGE_ME')) {
    exitWithError('Configure a random JWT_SECRET of at least 32 bytes.');
}

function exitWithError(string $message): void
{
    fwrite(STDERR, $message . PHP_EOL);
    exit(1);
}

for ($attempt = 0; $attempt < 30; $attempt++) {
    try {
        $db = Database::connect();
        break;
    } catch (PDOException $e) {
        sleep(2);
    }
}
if (!isset($db)) {
    exitWithError('Could not connect to MySQL. Check the private database variables.');
}

try {
    if (!$db->query("SELECT GET_LOCK('homefeast_demo_init', 30)")->fetchColumn()) {
        exitWithError('Database setup is already running.');
    }
    $tables = $db->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    if (!$tables && getenv('INIT_DEMO') === '1') {
        // Only use the committed dump. Stay in the provider-selected database.
        $sql = file_get_contents(__DIR__ . '/../database/homefeast.sql');
        $sql = preg_replace('/^(CREATE DATABASE |USE ).*;\r?$/mi', '', $sql);
        $db->exec($sql);
        $tables = $db->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    }
    $required = ['users', 'categories', 'pantry', 'recipes', 'recipe_ingredients', 'favorites'];
    if (array_diff($required, $tables)) {
        exitWithError('Incomplete schema. Use a fresh demo database with INIT_DEMO=1 or import the schema manually.');
    }
    $db->query('SELECT image_url FROM recipes LIMIT 0');
    $db->query("SELECT RELEASE_LOCK('homefeast_demo_init')");
    echo "Database ready.\n";
} catch (Throwable $e) {
    exitWithError('Database initialization failed. Check database schema and privileges.');
}
