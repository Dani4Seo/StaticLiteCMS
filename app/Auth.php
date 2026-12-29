<?php
declare(strict_types=1);

namespace StaticLite;

final class Auth
{
    private const IDLE_TTL = 14400;
    private const MAX_FAILS = 5;
    private const FAIL_WINDOW = 900;
    private const LOCK_SECONDS = 300;

    public static function hasVault(): bool
    {
        return Vault::exists('vault');
    }

    public static function isAuthed(): bool
    {
        if (!isset($_SESSION['slc_auth'])) {
            return false;
        }
        $vault = Vault::load('vault');
        if (!isset($vault['session_version']) || $_SESSION['slc_auth'] !== $vault['session_version']) {
            self::clearSession();
            return false;
        }
        $last = (int) ($_SESSION['slc_last'] ?? 0);
        if ($last <= 0 || time() - $last > self::IDLE_TTL) {
            self::clearSession();
            return false;
        }
        $_SESSION['slc_last'] = time();
        return true;
    }

    public static function csrf(): string
    {
        if (empty($_SESSION['slc_csrf']) || !is_string($_SESSION['slc_csrf'])) {
            $_SESSION['slc_csrf'] = bin2hex(random_bytes(24));
        }
        return $_SESSION['slc_csrf'];
    }

    public static function requireAuth(): void
    {
        if (!self::hasVault()) {
            throw new ApiError(Lang::t('Панель ещё не настроена.'), 401);
        }
        if (!self::isAuthed()) {
            throw new ApiError(Lang::t('Сессия истекла. Войдите снова.'), 401);
        }
    }

    public static function requireCsrf(): void
    {
        $sent = (string) ($_SERVER['HTTP_X_SLC_TOKEN'] ?? ($_POST['_token'] ?? ''));
        $mine = (string) ($_SESSION['slc_csrf'] ?? '');
        if ($mine === '' || $sent === '' || !hash_equals($mine, $sent)) {
            throw new ApiError(Lang::t('Проверка безопасности не пройдена. Обновите страницу и повторите действие.'), 403);
        }
    }

    public static function requirePost(): void
    {
        if (strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET')) !== 'POST') {
            throw new ApiError(Lang::t('Метод не поддерживается.'), 405);
        }
    }

    public static function setup(string $password, string $confirm): void
    {
        if (self::hasVault()) {
            throw new ApiError(Lang::t('Панель уже настроена. Войдите с паролем.'), 409);
        }
        self::assertPassword($password);
        if (!hash_equals($password, $confirm)) {
            throw new ApiError(Lang::t('Пароли не совпадают.'), 400);
        }
        $hash = password_hash($password, PASSWORD_DEFAULT);
        Vault::ensureDir(Kernel::$storage);
        Vault::ensureDir(Kernel::$storage . DIRECTORY_SEPARATOR . 'history');
        Vault::ensureDir(Kernel::$storage . DIRECTORY_SEPARATOR . 'trash');
        $vault = Vault::update('vault', static function (array $v) use ($hash): array {
            if (self::hasVault()) {
                throw new ApiError(Lang::t('Панель уже настроена. Войдите с паролем.'), 409);
            }
            return [
                'hash' => $hash,
                'session_version' => bin2hex(random_bytes(16)),
                'created' => time(),
                'prefs' => ['history_limit' => 10],
                'throttle' => ['fails' => [], 'until' => 0],
            ];
        }, []);
        self::startUserSession($vault['session_version']);
        Journal::add('setup', '');
    }

    public static function login(string $password): void
    {
        if (!self::hasVault()) {
            throw new ApiError(Lang::t('Панель ещё не настроена. Задайте пароль.'), 409);
        }
        $state = ['status' => 401];
        $vault = Vault::update('vault', static function (array $v) use ($password, &$state): array {
            $now = time();
            $t = is_array($v['throttle'] ?? null) ? $v['throttle'] : ['fails' => [], 'until' => 0];
            $until = (int) ($t['until'] ?? 0);
            if ($until > $now) {
                $state = ['status' => 429, 'wait' => $until - $now];
                return $v;
            }

            $hash = (string) ($v['hash'] ?? '');
            if (self::charLen($password) > 200 || $hash === '' || !password_verify($password, $hash)) {
                $fails = array_values(array_filter((array) ($t['fails'] ?? []), static function ($ts) use ($now): bool {
                    return is_int($ts) || ctype_digit((string) $ts) ? ($now - (int) $ts) < self::FAIL_WINDOW : false;
                }));
                $fails[] = $now;
                if (count($fails) >= self::MAX_FAILS) {
                    $v['throttle'] = ['fails' => [], 'until' => $now + self::LOCK_SECONDS];
                } else {
                    $v['throttle'] = ['fails' => $fails, 'until' => 0];
                }
                $state = ['status' => 401];
                return $v;
            }

            if (password_needs_rehash($hash, PASSWORD_DEFAULT)) {
                $v['hash'] = password_hash($password, PASSWORD_DEFAULT);
            }
            $v['throttle'] = ['fails' => [], 'until' => 0];
            $v['session_version'] ??= bin2hex(random_bytes(16));
            $state = ['status' => 200];
            return $v;
        }, []);

        if (($state['status'] ?? 0) === 429) {
            $wait = max(1, (int) ($state['wait'] ?? 1));
            throw new ApiError(Lang::t('Слишком много попыток входа. Повторите через {n} сек.', ['n' => $wait]), 429);
        }
        if (($state['status'] ?? 0) !== 200) {
            Journal::add('login-fail', '');
            throw new ApiError(Lang::t('Неверный пароль.'), 401);
        }
        self::startUserSession($vault['session_version']);
        Journal::add('login', '');
    }

    public static function logout(): void
    {
        self::clearSession();
    }

    public static function changePassword(string $current, string $new, string $confirm): string
    {
        if (!self::hasVault()) {
            throw new ApiError(Lang::t('Панель ещё не настроена.'), 409);
        }
        self::assertPassword($new);
        if (!hash_equals($new, $confirm)) {
            throw new ApiError(Lang::t('Новый пароль и повтор не совпадают.'), 400);
        }
        $vault = Vault::update('vault', static function (array $v) use ($current, $new): array {
            if (!password_verify($current, (string) ($v['hash'] ?? ''))) {
                throw new ApiError(Lang::t('Текущий пароль указан неверно.'), 400);
            }
            $v['hash'] = password_hash($new, PASSWORD_DEFAULT);
            $v['session_version'] = bin2hex(random_bytes(16));
            return $v;
        });
        self::startUserSession($vault['session_version']);
        Journal::add('password', '');
        return $_SESSION['slc_csrf'];
    }

    public static function updatePrefs(array $input): array
    {
        $limit = (int) ($input['history_limit'] ?? 0);
        if ($limit < 3 || $limit > 50) {
            throw new ApiError(Lang::t('Хранить можно от 3 до 50 версий.'), 400);
        }
        Vault::update('vault', static function (array $v) use ($limit): array {
            if (!isset($v['prefs']) || !is_array($v['prefs'])) {
                $v['prefs'] = [];
            }
            $v['prefs']['history_limit'] = $limit;
            return $v;
        });
        Journal::add('prefs', '');
        return Vault::prefs();
    }

    private static function startUserSession(string $version): void
    {
        if (session_status() !== PHP_SESSION_ACTIVE) {
            return;
        }
        session_regenerate_id(true);
        $_SESSION['slc_auth'] = $version;
        $_SESSION['slc_at'] = time();
        $_SESSION['slc_last'] = time();
        $_SESSION['slc_csrf'] = bin2hex(random_bytes(24));
    }

    private static function clearSession(): void
    {
        if (session_status() !== PHP_SESSION_ACTIVE) {
            return;
        }
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $p = session_get_cookie_params();
            setcookie(session_name(), '', [
                'expires' => time() - 42000,
                'path' => $p['path'] ?: '/',
                'secure' => (bool) $p['secure'],
                'httponly' => (bool) $p['httponly'],
                'samesite' => $p['samesite'] ?: 'Lax',
            ]);
        }
        @session_destroy();
    }

    private static function charLen(string $s): int
    {
        if (function_exists('mb_strlen')) {
            return mb_strlen($s, 'UTF-8');
        }
        $n = preg_match_all('/./us', $s);
        return $n === false ? strlen($s) : $n;
    }

    private static function assertPassword(string $password): void
    {
        $len = self::charLen($password);
        if ($len < 8) {
            throw new ApiError(Lang::t('Пароль должен быть не короче 8 символов.'), 400);
        }
        if ($len > 200) {
            throw new ApiError(Lang::t('Пароль слишком длинный.'), 400);
        }
    }
}
