<?php
declare(strict_types=1);

define('SLC_DIR', __DIR__);
define('SLC_VERSION', '1.2.0');

ini_set('display_errors', '0');
ini_set('display_startup_errors', '0');
error_reporting(E_ALL);

require __DIR__ . '/app/Kernel.php';

\StaticLite\Kernel::boot();
