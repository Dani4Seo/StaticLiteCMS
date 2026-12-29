<?php
declare(strict_types=1);

namespace StaticLite;

final class History
{
    private static function dirFor(string $rel): string
    {
        return Kernel::$storage . DIRECTORY_SEPARATOR . 'history' . DIRECTORY_SEPARATOR . sha1($rel);
    }

    private static function metaPath(string $rel): string
    {
        return self::dirFor($rel) . DIRECTORY_SEPARATOR . 'meta.php';
    }

    public static function remember(string $rel, string $content, string $reason = 'save'): ?array
    {
        $limit = Vault::prefs()['history_limit'];
        if ($limit < 1 || Kernel::$root === '') {
            return null;
        }
        try {
            $dir = self::dirFor($rel);
            Vault::ensureDir($dir);
            $id = date('Ymd-His') . '-' . bin2hex(random_bytes(3));
            $gz = gzencode($content, 6);
            if ($gz === false) {
                return null;
            }
            Vault::writeBlob($dir . DIRECTORY_SEPARATOR . $id . '.php', $gz);
            $entry = [
                'id' => $id,
                'at' => time(),
                'size' => strlen($content),
                'reason' => $reason,
            ];
            $meta = Vault::readData(self::metaPath($rel), []);
            array_unshift($meta, $entry);
            while (count($meta) > $limit) {
                $old = array_pop($meta);
                if (is_array($old) && isset($old['id'])) {
                    $oldFile = $dir . DIRECTORY_SEPARATOR . self::safeId((string) $old['id']) . '.php';
                    if (is_file($oldFile)) {
                        @unlink($oldFile);
                    }
                }
            }
            Vault::writeData(self::metaPath($rel), $meta);
            return $entry;
        } catch (\Throwable $e) {
            Kernel::log($e);
            return null;
        }
    }

    public static function listFor(string $rel): array
    {
        $meta = Vault::readData(self::metaPath($rel), []);
        $dir = self::dirFor($rel);
        $out = [];
        foreach ($meta as $entry) {
            if (!is_array($entry) || !isset($entry['id'])) {
                continue;
            }
            $id = self::safeId((string) $entry['id']);
            if ($id === '' || !is_file($dir . DIRECTORY_SEPARATOR . $id . '.php')) {
                continue;
            }
            $out[] = [
                'id' => $id,
                'at' => (int) ($entry['at'] ?? 0),
                'size' => (int) ($entry['size'] ?? 0),
                'reason' => (string) ($entry['reason'] ?? 'save'),
            ];
        }
        return $out;
    }

    public static function read(string $rel, string $id): string
    {
        $id = self::safeId($id);
        $path = self::dirFor($rel) . DIRECTORY_SEPARATOR . $id . '.php';
        if ($id === '' || !is_file($path)) {
            throw new ApiError(Lang::t('Версия не найдена. Возможно, она уже удалена.'), 404);
        }
        $gz = Vault::readBlob($path);
        $content = $gz === null ? false : @gzdecode($gz);
        if ($content === false) {
            throw new ApiError(Lang::t('Не удалось прочитать версию файла.'), 500);
        }
        return $content;
    }

    public static function movePath(string $oldRel, string $newRel): void
    {
        $oldDir = self::dirFor($oldRel);
        if (!is_dir($oldDir)) {
            return;
        }
        $newDir = self::dirFor($newRel);
        if (is_dir($newDir)) {
            return;
        }
        Vault::ensureDir(dirname($newDir));
        @rename($oldDir, $newDir);
    }

    private static function safeId(string $id): string
    {
        return preg_match('/^[A-Za-z0-9_-]{4,80}$/', $id) ? $id : '';
    }
}
