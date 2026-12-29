<?php
declare(strict_types=1);

namespace StaticLite;

final class Trash
{
    private const MAX_ITEMS = 120;

    private static function dir(): string
    {
        return Kernel::$storage . DIRECTORY_SEPARATOR . 'trash';
    }

    private static function safeId(string $id): string
    {
        return preg_match('/^[A-Za-z0-9_-]{4,80}$/', $id) ? $id : '';
    }

    public static function put(string $rel, string $content, string $reason = 'delete'): array
    {
        return self::store($rel, $content, $reason, 'file', 1);
    }

    public static function putFolder(string $rel, string $payload, int $size, int $count, string $reason = 'delete'): array
    {
        return self::store($rel, $payload, $reason, 'folder', $count, $size);
    }

    private static function store(string $rel, string $content, string $reason, string $kind, int $count, ?int $size = null): array
    {
        $dir = self::dir();
        Vault::ensureDir($dir);
        $id = date('Ymd-His') . '-' . bin2hex(random_bytes(4));
        $gz = gzencode($content, 6);
        if ($gz === false) {
            throw new ApiError(Lang::t('Не удалось упаковать файл для корзины.'), 500);
        }
        Vault::writeBlob($dir . DIRECTORY_SEPARATOR . $id . '.php', $gz);
        $entry = [
            'id' => $id,
            'path' => $rel,
            'size' => $size ?? strlen($content),
            'at' => time(),
            'reason' => $reason,
            'kind' => $kind,
            'count' => $count,
        ];
        Vault::update('trash', static function (array $list) use ($entry): array {
            $list = array_values(array_filter($list, 'is_array'));
            array_unshift($list, $entry);
            while (count($list) > self::MAX_ITEMS) {
                $old = array_pop($list);
                if (is_array($old) && isset($old['id'])) {
                    $oldId = self::safeId((string) $old['id']);
                    $oldPath = self::dir() . DIRECTORY_SEPARATOR . $oldId . '.php';
                    if ($oldId !== '' && is_file($oldPath)) {
                        @unlink($oldPath);
                    }
                }
            }
            return $list;
        }, []);
        return $entry;
    }

    public static function list(): array
    {
        $list = Vault::load('trash', []);
        $dir = self::dir();
        $out = [];
        foreach ($list as $entry) {
            if (!is_array($entry) || !isset($entry['id'])) {
                continue;
            }
            $id = self::safeId((string) $entry['id']);
            if ($id === '' || !is_file($dir . DIRECTORY_SEPARATOR . $id . '.php')) {
                continue;
            }
            $out[] = [
                'id' => $id,
                'path' => (string) ($entry['path'] ?? ''),
                'size' => (int) ($entry['size'] ?? 0),
                'at' => (int) ($entry['at'] ?? 0),
                'reason' => (string) ($entry['reason'] ?? 'delete'),
                'kind' => ((string) ($entry['kind'] ?? 'file')) === 'folder' ? 'folder' : 'file',
                'count' => max(0, (int) ($entry['count'] ?? 1)),
            ];
        }
        return $out;
    }

    public static function count(): int
    {
        return count(self::list());
    }

    public static function read(string $id): array
    {
        $id = self::safeId($id);
        if ($id === '') {
            throw new ApiError(Lang::t('Элемент корзины не найден.'), 404);
        }
        $entry = null;
        foreach (self::list() as $item) {
            if ($item['id'] === $id) {
                $entry = $item;
                break;
            }
        }
        if ($entry === null) {
            throw new ApiError(Lang::t('Элемент корзины не найден.'), 404);
        }
        $gz = Vault::readBlob(self::dir() . DIRECTORY_SEPARATOR . $id . '.php');
        $content = $gz === null ? false : @gzdecode($gz);
        if ($content === false) {
            throw new ApiError(Lang::t('Не удалось прочитать файл из корзины.'), 500);
        }
        return [$entry, $content];
    }

    public static function remove(string $id): void
    {
        $id = self::safeId($id);
        if ($id === '') {
            return;
        }
        $file = self::dir() . DIRECTORY_SEPARATOR . $id . '.php';
        if (is_file($file)) {
            @unlink($file);
        }
        Vault::update('trash', static function (array $list) use ($id): array {
            return array_values(array_filter($list, static function ($entry) use ($id): bool {
                return !(is_array($entry) && (string) ($entry['id'] ?? '') === $id);
            }));
        }, []);
    }

    public static function clear(): void
    {
        foreach (self::list() as $item) {
            self::remove($item['id']);
        }
        Vault::store('trash', []);
    }
}
