<?php

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

// Keep PHP diagnostics in the development server log and out of HTTP responses.
if (PHP_SAPI === 'cli-server') {
    ini_set('display_errors', '0');
    ini_set('log_errors', '1');
}

define('LARAVEL_START', microtime(true));

// Determine if the application is in maintenance mode...
if (file_exists($maintenance = __DIR__.'/../storage/framework/maintenance.php')) {
    require $maintenance;
}

// Register the Composer autoloader...
require __DIR__.'/../vendor/autoload.php';

// Bootstrap Laravel and handle the request...
/** @var Application $app */
$app = require_once __DIR__.'/../bootstrap/app.php';

if (PHP_SAPI === 'cli-server' && PHP_VERSION_ID >= 80600 && PHP_VERSION_ID < 90000) {
    $app->afterBootstrapping(Illuminate\Foundation\Bootstrap\HandleExceptions::class, static function (): void {
        $laravelHandler = null;
        $laravelHandler = set_error_handler(static function (int $level, string $message, string $file, int $line) use (&$laravelHandler) {
            // PHP 8.6 warns about the PHP 9 session interface before Laravel can start.
            if ($level === E_WARNING && str_starts_with($message, 'Class Illuminate\Session')
                && preg_match('/implementing SessionHandlerInterface is missing the (create_sid|validateId|updateTimestamp)\(\) method which will be required in PHP 9\.0$/', $message)) {
                return false;
            }

            return $laravelHandler ? $laravelHandler($level, $message, $file, $line) : false;
        });
    });
}

$app->handleRequest(Request::capture());
