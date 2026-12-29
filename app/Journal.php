<?php
declare(strict_types=1);

namespace StaticLite;

final class Journal
{
    private const MAX_ITEMS = 500;
    private const ERROR_LOG_MAX_BYTES = 262144;

    public static function add(string $action, string $path = ''): void
    {
        try {
            Vault::update('journal', static function (array $list) use ($action, $path): array {
                $list = array_values(array_filter($list, 'is_array'));
                array_unshift($list, [
                    'at' => time(),
                    'action' => $action,
                    'path' => $path,
                ]);
                return array_slice($list, 0, self::MAX_ITEMS);
            }, []);
        } catch (\Throwable $e) {
            Kernel::log($e);
        }
    }

    public static function recent(int $limit = 10): array
    {
        $list = Vault::load('journal', []);
        return array_slice(array_values(array_filter($list, 'is_array')), 0, max(1, $limit));
    }

    public static function all(int $limit = self::MAX_ITEMS): array
    {
        $list = Vault::load('journal', []);
        return array_slice(array_values(array_filter($list, 'is_array')), 0, max(1, min(self::MAX_ITEMS, $limit)));
    }

    public static function errorLog(int $maxBytes = self::ERROR_LOG_MAX_BYTES): array
    {
        $path = self::errorLogPath();
        if (!is_file($path)) {
            return [
                'exists' => false,
                'size' => 0,
                'mtime' => 0,
                'content' => '',
                'truncated' => false,
            ];
        }
        $size = (int) @filesize($path);
        $mtime = (int) @filemtime($path);
        $truncated = $size > $maxBytes;
        $content = '';
        $fp = @fopen($path, 'rb');
        if ($fp) {
            if ($truncated) {
                @fseek($fp, $size - $maxBytes);
            }
            $raw = stream_get_contents($fp);
            @fclose($fp);
            if (is_string($raw)) {
                $content = $raw;
                if ($truncated) {
                    $nl = strpos($content, "\n");
                    if ($nl !== false) {
                        $content = substr($content, $nl + 1);
                    }
                }
            }
        }
        if ($content !== '' && !preg_match('//u', $content)) {
            if (function_exists('mb_convert_encoding')) {
                $content = (string) mb_convert_encoding($content, 'UTF-8', 'UTF-8');
            } elseif (function_exists('iconv')) {
                $converted = @iconv('UTF-8', 'UTF-8//IGNORE', $content);
                $content = is_string($converted) ? $converted : '';
            } else {
                $content = (string) preg_replace('/[^\x09\x0A\x0D\x20-\x7E]/', '?', $content);
            }
        }
        return [
            'exists' => true,
            'size' => $size,
            'mtime' => $mtime,
            'content' => $content,
            'truncated' => $truncated,
        ];
    }

    public static function clearErrorLog(): void
    {
        $path = self::errorLogPath();
        if (is_file($path)) {
            @unlink($path);
        }
    }

    private static function errorLogPath(): string
    {
        return Kernel::$storage . DIRECTORY_SEPARATOR . 'php-error.log';
    }
}
