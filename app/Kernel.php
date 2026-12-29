<?php
declare(strict_types=1);

namespace StaticLite;

final class ApiError extends \RuntimeException
{
    public int $status;
    public array $extra;

    public function __construct(string $message, int $status = 400, array $extra = [])
    {
        parent::__construct($message);
        $this->status = $status;
        $this->extra = $extra;
    }
}

final class Kernel
{
    public static string $cms = '';
    public static string $root = '';
    public static string $storage = '';
    public static string $baseUrl = '/';

    private const CLASSES = ['Vault', 'Journal', 'History', 'Trash', 'Auth', 'Syntax', 'Library', 'Links', 'Audit', 'Passport', 'Replacer', 'Redirects', 'Blocks', 'Api'];

    public static function boot(): void
    {
        require_once __DIR__ . '/Lang.php';
        Lang::init(Lang::detect());
        self::$cms = SLC_DIR;
        self::$storage = SLC_DIR . DIRECTORY_SEPARATOR . 'storage';

        $parent = realpath(dirname(SLC_DIR));
        if ($parent === false || dirname($parent) === $parent) {
            self::fatal('Не удалось определить папку сайта. Разместите папку StaticLiteCMS внутри корня сайта.');
        }
        self::$root = $parent;
        self::$baseUrl = self::computeBaseUrl();

        self::sendHeaders();

        if (is_dir(self::$storage) && is_writable(self::$storage)) {
            @ini_set('error_log', self::$storage . DIRECTORY_SEPARATOR . 'php-error.log');
        }

        foreach (self::CLASSES as $class) {
            require_once __DIR__ . '/' . $class . '.php';
        }

        $api = isset($_GET['api']) ? (string) $_GET['api'] : null;
        if ($api === 'widget' && empty($_COOKIE['slc_session'])) {
            self::json(['authed' => false]);
        }

        self::startSession();

        if ($api !== null) {
            try {
                (new Api())->handle($api);
            } catch (ApiError $e) {
                self::json(['error' => $e->getMessage()] + $e->extra, $e->status);
            } catch (\Throwable $e) {
                self::log($e);
                self::json(['error' => Lang::t('Внутренняя ошибка сервера. Подробности записаны в storage/php-error.log.')], 500);
            }
            exit;
        }

        self::renderShell();
    }

    public static function sendHeaders(): void
    {
        if (headers_sent()) {
            return;
        }
        header('X-Content-Type-Options: nosniff');
        header('X-Frame-Options: SAMEORIGIN');
        header('Referrer-Policy: same-origin');
        header('X-Robots-Tag: noindex, nofollow, noarchive');
        header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
        header('Cache-Control: no-store, no-cache, must-revalidate');
    }

    public static function isHttps(): bool
    {
        if (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off') {
            return true;
        }
        if ((int) ($_SERVER['SERVER_PORT'] ?? 0) === 443) {
            return true;
        }
        $proto = strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''));
        return $proto === 'https';
    }

    public static function cookiePath(): string
    {
        $dir = str_replace('\\', '/', dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '/index.php')));
        $dir = rtrim($dir, '/');
        return $dir === '' ? '/' : $dir;
    }

    private static function computeBaseUrl(): string
    {
        $scriptDir = str_replace('\\', '/', dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '/index.php')));
        $scriptDir = rtrim($scriptDir, '/');
        $pos = strrpos($scriptDir, '/');
        if ($pos === false) {
            return '/';
        }
        $base = substr($scriptDir, 0, $pos + 1);
        return $base === '' ? '/' : $base;
    }

    private static function startSession(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        if (headers_sent()) {
            return;
        }
        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        ini_set('session.use_trans_sid', '0');
        session_name('slc_session');
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => self::cookiePath(),
            'secure' => self::isHttps(),
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        @session_start();
    }

    public static function json(array $data, int $status = 200): void
    {
        if (!headers_sent()) {
            http_response_code($status);
            header('Content-Type: application/json; charset=utf-8');
            header('Cache-Control: no-store, no-cache, must-revalidate');
        }
        $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
        if ($json === false) {
            $json = '{"error":' . json_encode(Lang::t('Не удалось сформировать ответ сервера.'), JSON_UNESCAPED_UNICODE) . '}';
        }
        echo $json;
        exit;
    }

    public static function log(\Throwable $e): void
    {
        if (is_dir(self::$storage) && is_writable(self::$storage)) {
            @error_log('[StaticLiteCMS] ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine() . "\n", 3, self::$storage . DIRECTORY_SEPARATOR . 'php-error.log');
        }
    }

    public static function storageReady(): bool
    {
        return is_dir(self::$storage) && is_writable(self::$storage);
    }

    public static function uploadLimitBytes(): int
    {
        $toBytes = static function (string $v): int {
            $v = trim($v);
            if ($v === '' || $v === '-1' || $v === '0') {
                return 0;
            }
            $unit = strtolower(substr($v, -1));
            $num = (int) $v;
            return match ($unit) {
                'g' => $num * 1073741824,
                'm' => $num * 1048576,
                'k' => $num * 1024,
                default => $num,
            };
        };
        $up = $toBytes((string) ini_get('upload_max_filesize'));
        $post = $toBytes((string) ini_get('post_max_size'));
        $caps = array_filter([$up ?: 0, $post ?: 0, 32 * 1048576]);
        return min($caps);
    }

    public static function uploadLimitText(): string
    {
        $bytes = self::uploadLimitBytes();
        if ($bytes >= 1048576) {
            $n = rtrim(rtrim(number_format($bytes / 1048576, 1, '.', ''), '0'), '.');
            return Lang::t('{n} МБ', ['n' => $n]);
        }
        return Lang::t('{n} КБ', ['n' => max(1, (int) round($bytes / 1024))]);
    }

    public static function siteInfo(): array
    {
        return [
            'name' => basename(self::$root),
            'base' => self::$baseUrl,
            'php' => PHP_VERSION,
            'maxUpload' => self::uploadLimitText(),
            'maxUploadBytes' => self::uploadLimitBytes(),
            'version' => SLC_VERSION,
        ];
    }

    public static function fatal(string $message, string $details = ''): never
    {
        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: text/html; charset=utf-8');
            header('Cache-Control: no-store');
        }
        $msg = htmlspecialchars(Lang::t($message), ENT_QUOTES, 'UTF-8');
        $det = htmlspecialchars($details, ENT_QUOTES, 'UTF-8');
        $heading = htmlspecialchars(Lang::t('StaticLiteCMS не может запуститься'), ENT_QUOTES, 'UTF-8');
        echo '<!doctype html><html lang="' . Lang::current() . '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>StaticLiteCMS</title><style>'
            . 'html,body{height:100%;margin:0}body{display:grid;place-items:center;background:#12151a;color:#ece9e2;font:15px/1.6 system-ui,Segoe UI,Roboto,sans-serif;padding:24px}'
            . '.box{max-width:560px;background:#191d24;border:1px solid #2a303a;border-radius:3px;padding:28px 30px}'
            . 'h1{margin:0 0 10px;font-size:20px;letter-spacing:-.01em}p{margin:0 0 8px;color:#b9b5ab}code{font:13px ui-monospace,Consolas,monospace;color:#8fd6ce}'
            . '</style></head><body><div class="box"><h1>' . $heading . '</h1><p>' . $msg . '</p>'
            . ($det !== '' ? '<p><code>' . $det . '</code></p>' : '')
            . '</div></body></html>';
        exit;
    }

    private static function renderShell(): void
    {
        if (!self::storageReady()) {
            self::fatal(
                'Папка storage внутри StaticLiteCMS недоступна для записи. Выдайте ей права 755 (или 775) и обновите страницу.',
                'StaticLiteCMS/storage'
            );
        }

        $setup = !Vault::exists('vault');
        $authed = $setup ? false : Auth::isAuthed();
        $boot = [
            'version' => SLC_VERSION,
            'setup' => $setup,
            'authed' => $authed,
            'csrf' => $authed ? Auth::csrf() : null,
            'site' => $authed ? self::siteInfo() : null,
            'lang' => Lang::current(),
            'prefs' => $authed ? Vault::prefs() : null,
        ];
        $bootJson = json_encode($boot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
        $cssV = @filemtime(SLC_DIR . '/ui/app.css') ?: SLC_VERSION;
        $jsV = @filemtime(SLC_DIR . '/ui/app.js') ?: SLC_VERSION;
        $i18nV = @filemtime(SLC_DIR . '/ui/i18n.js') ?: SLC_VERSION;
        $title = 'StaticLiteCMS';
        ?>
<!doctype html>
<html lang="<?= htmlspecialchars(Lang::current(), ENT_QUOTES, 'UTF-8') ?>" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="color-scheme" content="light dark">
<title><?= $title ?></title>
<link rel="icon" href="ui/mark.svg" type="image/svg+xml">
<script>
(function(){try{var t=localStorage.getItem('slc.theme');if(!t){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){}})();
</script>
<link rel="stylesheet" href="ui/app.css?v=<?= htmlspecialchars((string) $cssV, ENT_QUOTES, 'UTF-8') ?>">
</head>
<body>
<div id="app" class="app-boot">
  <div class="boot-mark" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="34" height="34"><rect x="1" y="1" width="30" height="30" rx="5" fill="#0f5f5c"/><path d="M10 9.5h7.2L21.5 13v9.5h-11.5z" fill="none" stroke="#f7f6f1" stroke-width="1.7" stroke-linejoin="round"/><path d="M17 9.5V13h4.5" fill="none" stroke="#f7f6f1" stroke-width="1.7" stroke-linejoin="round"/><path d="M13 16.5l2 1.7-2 1.7" fill="none" stroke="#f7f6f1" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </div>
  <span class="boot-name">StaticLiteCMS</span>
</div>
<noscript><div class="noscript"><?= htmlspecialchars(Lang::t('Для работы панели нужен включённый JavaScript.'), ENT_QUOTES, 'UTF-8') ?></div></noscript>
<script id="slc-boot" type="application/json"><?= $bootJson ?></script>
<script src="ui/i18n.js?v=<?= htmlspecialchars((string) $i18nV, ENT_QUOTES, 'UTF-8') ?>"></script>
<script src="ui/app.js?v=<?= htmlspecialchars((string) $jsV, ENT_QUOTES, 'UTF-8') ?>" defer></script>
</body>
</html>
        <?php
    }
}
