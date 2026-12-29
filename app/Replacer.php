<?php
declare(strict_types=1);

namespace StaticLite;

final class Replacer
{
    private const MAX_FILES = 600;
    private const MAX_FILE_BYTES = 4194304;
    private const MAX_REPLACE_FILES = 200;

    public static function search(string $query, bool $regex, bool $caseSensitive, array $types): array
    {
        $typeMap = self::normalizeTypes($types);
        $pattern = self::buildPattern($query, $regex, $caseSensitive);
        $files = [];
        self::collectFiles('', $files);

        $results = [];
        $totalMatches = 0;
        $scanned = 0;
        foreach ($files as $f) {
            $type = self::typeOf($f['rel']);
            if (empty($typeMap[$type])) {
                continue;
            }
            $content = @file_get_contents($f['abs']);
            if ($content === false || !self::isUtf8($content)) {
                continue;
            }
            $scanned++;
            $n = @preg_match_all($pattern, $content, $m, PREG_OFFSET_CAPTURE);
            if ($n === false) {
                throw new ApiError(Lang::t('Ошибка выполнения регулярного выражения.'), 400);
            }
            if ($n === 0) {
                continue;
            }
            $samples = [];
            $limit = min($n, 3);
            for ($i = 0; $i < $limit; $i++) {
                $offset = (int) $m[0][$i][1];
                $matched = (string) $m[0][$i][0];
                $lineNo = substr_count(substr($content, 0, $offset), "\n") + 1;
                $lineStart = strrpos(substr($content, 0, $offset), "\n");
                $lineStart = $lineStart === false ? 0 : $lineStart + 1;
                $lineEnd = strpos($content, "\n", $offset);
                $lineEnd = $lineEnd === false ? strlen($content) : $lineEnd;
                $beforeFrom = max($lineStart, $offset - 100);
                $before = substr($content, $beforeFrom, $offset - $beforeFrom);
                $afterFrom = $offset + strlen($matched);
                $after = substr($content, $afterFrom, min(100, max(0, $lineEnd - $afterFrom)));
                $samples[] = [
                    'line' => $lineNo,
                    'before' => self::cleanPart($before, true),
                    'match' => self::clip(self::cleanPart($matched, false), 200),
                    'after' => self::cleanPart($after, false),
                ];
            }
            $totalMatches += $n;
            $results[] = [
                'path' => $f['rel'],
                'hash' => hash('sha256', $content),
                'name' => basename($f['rel']),
                'kind' => Library::kindOf($f['rel']),
                'type' => $type,
                'count' => $n,
                'samples' => $samples,
            ];
        }
        usort($results, static function (array $a, array $b): int {
            return strnatcasecmp($a['path'], $b['path']);
        });
        return [
            'query' => $query,
            'regex' => $regex,
            'case_sensitive' => $caseSensitive,
            'total_matches' => $totalMatches,
            'files' => $results,
            'scanned' => $scanned,
        ];
    }

    public static function replace(string $query, string $replacement, bool $regex, bool $caseSensitive, array $paths, array $hashes, bool $ignoreSyntax = false): array
    {
        $pattern = self::buildPattern($query, $regex, $caseSensitive);
        if (count($paths) === 0) {
            throw new ApiError(Lang::t('Не выбраны файлы для замены.'), 400);
        }
        if (count($paths) > self::MAX_REPLACE_FILES) {
            throw new ApiError(Lang::t('Слишком много файлов для замены за один раз.'), 400);
        }

        $plan = [];
        $seen = [];
        $conflicts = [];
        foreach ($paths as $rawPath) {
            if (!is_string($rawPath)) {
                continue;
            }
            $rel = Library::normalize($rawPath);
            if ($rel === '' || isset($seen[$rel])) {
                continue;
            }
            $seen[$rel] = true;
            $baseHash = $hashes[$rel] ?? null;
            $abs = Kernel::$root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
            $real = realpath($abs);
            if ($real === false || !is_file($real) || !self::within($real, Kernel::$root) || self::within($real, Kernel::$cms) || !Library::isEditable($rel)) {
                $conflicts[] = $rel;
                continue;
            }
            if ((int) @filesize($real) > self::MAX_FILE_BYTES) {
                $conflicts[] = $rel;
                continue;
            }
            $content = @file_get_contents($real);
            if ($content === false || !is_string($baseHash) || !hash_equals(hash('sha256', $content), $baseHash) || !self::isUtf8($content)) {
                $conflicts[] = $rel;
                continue;
            }
            $count = 0;
            if ($regex) {
                $new = @preg_replace($pattern, $replacement, $content, -1, $count);
            } else {
                $new = @preg_replace_callback($pattern, static function () use ($replacement): string {
                    return $replacement;
                }, $content, -1, $count);
            }
            if ($new === null) {
                throw new ApiError(Lang::t('Ошибка выполнения регулярного выражения.'), 400);
            }
            if ($count <= 0 || $new === $content) {
                continue;
            }
            if (!self::isUtf8($new) || str_contains($new, "\0")) {
                continue;
            }
            if (strlen($new) > self::MAX_FILE_BYTES) {
                throw new ApiError(Lang::t('Файл слишком большой для редактирования (лимит 4 МБ).'), 413);
            }
            $plan[$rel] = ['content' => $new, 'count' => $count, 'hash' => $baseHash];
        }
        if ($conflicts) {
            throw self::conflict($conflicts);
        }

        $syntaxErrors = [];
        foreach ($plan as $rel => $item) {
            try {
                Syntax::check((string) $rel, $item['content']);
            } catch (ApiError $e) {
                $syntaxErrors[] = ['path' => (string) $rel, 'message' => $e->getMessage()];
            }
        }
        if ($syntaxErrors && !$ignoreSyntax) {
            if (count($syntaxErrors) === 1) {
                $msg = $syntaxErrors[0]['path'] . ': ' . $syntaxErrors[0]['message'];
            } else {
                $msg = Lang::t('Ошибки синтаксиса в файлах: {n}. Ничего не записано.', ['n' => count($syntaxErrors)]);
            }
            throw new ApiError($msg, 422, ['syntax' => $syntaxErrors]);
        }

        $changed = [];
        $total = 0;
        foreach ($plan as $rel => $item) {
            try {
                Library::save((string) $rel, $item['content'], 'replace', $item['hash'], false, $ignoreSyntax);
            } catch (ApiError $e) {
                if ($e->status === 409) {
                    throw self::conflict([(string) $rel]);
                }
                throw $e;
            }
            $changed[] = ['path' => $rel, 'count' => $item['count']];
            $total += $item['count'];
        }
        $result = [
            'changed' => count($changed),
            'replacements' => $total,
            'files' => $changed,
        ];
        if ($syntaxErrors && $ignoreSyntax) {
            $result['syntax_ignored'] = array_map(static fn(array $e): string => $e['path'], $syntaxErrors);
        }
        return $result;
    }

    private static function conflict(array $files): ApiError
    {
        $files = array_values($files);
        if (count($files) === 1) {
            return new ApiError(
                Lang::t('Файл {path} изменился или недоступен. Повторите поиск перед заменой.', ['path' => $files[0]]),
                409,
                ['files' => $files]
            );
        }
        return new ApiError(
            Lang::t('Файлы изменились или недоступны. Повторите поиск перед заменой.'),
            409,
            ['files' => $files]
        );
    }

    private static function buildPattern(string $query, bool $regex, bool $caseSensitive): string
    {
        if ($query === '') {
            throw new ApiError(Lang::t('Введите строку для поиска.'), 400);
        }
        if (strlen($query) > 4000) {
            throw new ApiError(Lang::t('Слишком длинный шаблон поиска.'), 400);
        }
        $body = $regex ? str_replace('~', '\~', $query) : preg_quote($query, '~');
        $pattern = '~' . $body . '~u' . ($caseSensitive ? '' : 'i');
        if (@preg_match($pattern, '') === false) {
            throw new ApiError(Lang::t('Некорректное регулярное выражение.'), 400);
        }
        return $pattern;
    }

    private static function normalizeTypes(array $types): array
    {
        $allowed = ['html', 'php', 'css', 'js', 'other'];
        $out = [];
        foreach ($types as $t) {
            if (is_string($t) && in_array($t, $allowed, true)) {
                $out[$t] = true;
            }
        }
        if (!$out) {
            throw new ApiError(Lang::t('Выберите хотя бы один тип файлов.'), 400);
        }
        return $out;
    }

    private static function typeOf(string $rel): string
    {
        $kind = Library::kindOf($rel);
        if ($kind === 'html' || $kind === 'php' || $kind === 'css' || $kind === 'js') {
            return $kind;
        }
        return 'other';
    }

    private static function collectFiles(string $relDir, array &$out): void
    {
        if (count($out) >= self::MAX_FILES) {
            return;
        }
        $absDir = $relDir === '' ? Kernel::$root : Kernel::$root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relDir);
        $entries = @scandir($absDir, SCANDIR_SORT_NONE);
        if ($entries === false) {
            return;
        }
        foreach ($entries as $name) {
            if ($name === '.' || $name === '..' || str_starts_with($name, '.') || $name === 'node_modules') {
                continue;
            }
            $abs = $absDir . DIRECTORY_SEPARATOR . $name;
            $real = realpath($abs);
            if ($real === false || !self::within($real, Kernel::$root) || self::within($real, Kernel::$cms)) {
                continue;
            }
            $rel = ($relDir === '' ? '' : $relDir . '/') . $name;
            if (is_dir($real)) {
                self::collectFiles($rel, $out);
                if (count($out) >= self::MAX_FILES) {
                    return;
                }
                continue;
            }
            if (!is_file($real) || !Library::isEditable($rel)) {
                continue;
            }
            if ((int) @filesize($real) > self::MAX_FILE_BYTES) {
                continue;
            }
            $out[] = ['abs' => $real, 'rel' => $rel];
            if (count($out) >= self::MAX_FILES) {
                return;
            }
        }
    }

    private static function within(string $path, string $dir): bool
    {
        $path = rtrim($path, "/\\");
        $dir = rtrim($dir, "/\\");
        if (DIRECTORY_SEPARATOR === '\\') {
            return strncasecmp($path . '\\', $dir . '\\', strlen($dir) + 1) === 0;
        }
        return strncmp($path . '/', $dir . '/', strlen($dir) + 1) === 0;
    }

    private static function isUtf8(string $s): bool
    {
        if (function_exists('mb_check_encoding')) {
            return mb_check_encoding($s, 'UTF-8');
        }
        return preg_match('//u', $s) === 1;
    }

    private static function cleanPart(string $s, bool $keepRight): string
    {
        if (!$keepRight) {
            $s = preg_replace('/^[\x80-\xBF]+/', '', $s) ?? $s;
        } else {
            $s = preg_replace('/[\xC0-\xFF][\x80-\xBF]*$/', '', $s) ?? $s;
            $s = preg_replace('/[\x80-\xBF]+$/', '', $s) ?? $s;
        }
        $s = preg_replace('/((?:[\x00-\x7F]|[\xC2-\xDF][\x80-\xBF]|\xE0[\xA0-\xBF][\x80-\xBF]|[\xE1-\xEC\xEE\xEF][\x80-\xBF]{2}|\xED[\x80-\x9F][\x80-\xBF]|\xF0[\x90-\xBF][\x80-\xBF]{2}|[\xF1-\xF3][\x80-\xBF]{3}|\xF4[\x80-\x8F][\x80-\xBF]{2}))|./s', '$1', $s) ?? $s;
        $s = preg_replace('/\s+/u', ' ', $s) ?? $s;
        return $keepRight ? rtrim($s) : ltrim($s);
    }

    private static function clip(string $s, int $chars): string
    {
        if (function_exists('mb_substr')) {
            $out = mb_substr($s, 0, $chars, 'UTF-8');
            return mb_strlen($s, 'UTF-8') > $chars ? $out . '…' : $out;
        }
        if (preg_match('/^.{0,' . $chars . '}/us', $s, $m)) {
            return strlen($m[0]) < strlen($s) ? $m[0] . '…' : $m[0];
        }
        return $s;
    }
}
