<?php
declare(strict_types=1);

namespace StaticLite;

final class Vault
{
    private const GUARD = "<?php http_response_code(404); exit; ?>\n";
    private const BLOB_GUARD = '<?php http_response_code(404); exit; __halt_compiler();';
    private static array $dirsReady = [];

    public static function ensureDir(string $dir): void
    {
        if (is_dir($dir)) {
            return;
        }
        if (!@mkdir($dir, 0755, true) && !is_dir($dir)) {
            throw new ApiError(Lang::t('Не удалось создать папку хранилища. Проверьте права на StaticLiteCMS/storage.'), 500);
        }
    }

    public static function path(string $name): string
    {
        if (!preg_match('/^[a-z0-9-]+$/', $name)) {
            throw new \InvalidArgumentException('Bad vault name');
        }
        if ($name === 'vault') {
            return self::vaultPath();
        }
        return Kernel::$storage . DIRECTORY_SEPARATOR . $name . '.php';
    }

    private static function vaultPath(): string
    {
        $external = rtrim(Kernel::$root, "/\\") . DIRECTORY_SEPARATOR . '.slc-auth.php';
        $legacy = Kernel::$storage . DIRECTORY_SEPARATOR . 'vault.php';
        if (!is_file($external) && is_file($legacy)) {
            $raw = @file_get_contents($legacy);
            if ($raw !== false) {
                try {
                    self::atomicWrite($external, $raw);
                    @unlink($legacy);
                    return $external;
                } catch (\Throwable $e) {
                    return $legacy;
                }
            }
        }
        if (is_file($external)) {
            return $external;
        }
        if (is_file($legacy)) {
            return $legacy;
        }
        return is_writable(Kernel::$root) ? $external : $legacy;
    }

    public static function exists(string $name): bool
    {
        return is_file(self::path($name));
    }

    public static function load(string $name, array $default = []): array
    {
        $path = self::path($name);
        if (!is_file($path)) {
            return $default;
        }
        return self::readData($path, $default);
    }

    public static function store(string $name, array $data): void
    {
        self::ensureDir(Kernel::$storage);
        self::writeData(self::path($name), $data);
    }

    public static function update(string $name, callable $fn, array $default = []): array
    {
        self::ensureDir(Kernel::$storage);
        $lockPath = Kernel::$storage . DIRECTORY_SEPARATOR . $name . '.lock';
        $lock = @fopen($lockPath, 'c');
        if ($lock) {
            @flock($lock, LOCK_EX);
        }
        try {
            $data = self::load($name, $default);
            $next = $fn($data);
            if (is_array($next)) {
                $data = $next;
            }
            self::store($name, $data);
            return $data;
        } finally {
            if ($lock) {
                @flock($lock, LOCK_UN);
                @fclose($lock);
            }
        }
    }

    public static function readData(string $absPath, array $default = []): array
    {
        $raw = @file_get_contents($absPath);
        if ($raw === false) {
            return $default;
        }
        $pos = strpos($raw, "\n");
        $json = $pos === false ? '' : substr($raw, $pos + 1);
        if ($json === '') {
            return $default;
        }
        $data = json_decode($json, true);
        return is_array($data) ? $data : $default;
    }

    public static function writeData(string $absPath, array $data): void
    {
        $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
        if ($json === false) {
            throw new ApiError(Lang::t('Не удалось сохранить служебные данные.'), 500);
        }
        self::atomicWrite($absPath, self::GUARD . $json);
    }

    public static function writeBlob(string $absPath, string $bytes): void
    {
        self::atomicWrite($absPath, self::BLOB_GUARD . $bytes);
    }

    public static function readBlob(string $absPath): ?string
    {
        $raw = @file_get_contents($absPath);
        if ($raw === false) {
            return null;
        }
        $len = strlen(self::BLOB_GUARD);
        if (strncmp($raw, self::BLOB_GUARD, $len) !== 0) {
            return null;
        }
        return substr($raw, $len);
    }

    public static function atomicWrite(string $absPath, string $content): void
    {
        $dir = dirname($absPath);
        self::ensureDir($dir);
        $tmp = $absPath . '.tmp-' . bin2hex(random_bytes(4));
        if (@file_put_contents($tmp, $content, LOCK_EX) === false) {
            throw new ApiError(Lang::t('Не удалось записать файл. Проверьте права доступа.'), 500);
        }
        @chmod($tmp, 0644);
        if (!@rename($tmp, $absPath)) {
            $ok = @file_put_contents($absPath, $content, LOCK_EX) !== false;
            @unlink($tmp);
            if (!$ok) {
                throw new ApiError(Lang::t('Не удалось записать файл. Проверьте права доступа.'), 500);
            }
        }
        if (function_exists('opcache_invalidate')) {
            @opcache_invalidate($absPath, true);
        }
    }

    public static function prefs(): array
    {
        $vault = self::load('vault');
        $prefs = isset($vault['prefs']) && is_array($vault['prefs']) ? $vault['prefs'] : [];
        return [
            'history_limit' => max(3, min(50, (int) ($prefs['history_limit'] ?? 10))),
        ];
    }

    public static function purgeName(string $name): void
    {
        $path = self::path($name);
        if (is_file($path)) {
            @unlink($path);
        }
    }
}
