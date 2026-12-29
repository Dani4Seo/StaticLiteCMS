<?php
declare(strict_types=1);

namespace StaticLite;

final class Library
{
    private const EDITABLE = ['html', 'htm', 'php', 'css', 'js', 'mjs', 'json', 'xml', 'txt', 'md', 'svg', 'csv', 'map', 'webmanifest', 'ini'];
    private const SERVICE_FILES = ['.htaccess', '.user.ini'];
    private const UPLOADABLE = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'ico', 'avif', 'pdf', 'woff', 'woff2', 'ttf', 'otf', 'mp4', 'webm', 'mp3', 'webmanifest'];
    private const MAX_EDIT_BYTES = 4194304;
    private const MAX_SEARCH_FILE = 1048576;
    private const MAX_FOLDER_DELETE_FILES = 500;
    private const MAX_FOLDER_DELETE_BYTES = 20971520;
    private const MAX_BULK_ITEMS = 200;
    private const MAX_ZIP_FILES = 2000;
    private const MAX_ZIP_BYTES = 209715200;

    public static function kindOf(string $name): string
    {
        $ext = strtolower((string) pathinfo($name, PATHINFO_EXTENSION));
        if ($ext === '' && in_array($name, self::SERVICE_FILES, true)) {
            return 'config';
        }
        return match ($ext) {
            'html', 'htm', 'shtml', 'shtm' => 'html',
            'php', 'phtml', 'inc' => 'php',
            'css' => 'css',
            'js', 'mjs', 'cjs' => 'js',
            'json' => 'json',
            'xml' => 'xml',
            'svg' => 'svg',
            'txt' => 'txt',
            'md' => 'md',
            'csv' => 'csv',
            'webmanifest' => 'manifest',
            'htaccess', 'ini' => 'config',
            'jpg', 'jpeg', 'png', 'webp', 'gif', 'ico', 'avif' => 'image',
            'woff', 'woff2', 'ttf', 'otf', 'eot' => 'font',
            'pdf' => 'pdf',
            'mp4', 'webm', 'mp3', 'ogg' => 'media',
            default => 'other',
        };
    }

    public static function isEditable(string $rel): bool
    {
        $base = basename($rel);
        if (in_array($base, self::SERVICE_FILES, true)) {
            return true;
        }
        if (str_starts_with($base, '.')) {
            return false;
        }
        $ext = strtolower((string) pathinfo($base, PATHINFO_EXTENSION));
        return in_array($ext, self::EDITABLE, true);
    }

    public static function normalize(string $rel): string
    {
        $rel = str_replace('\\', '/', $rel);
        $rel = trim($rel);
        $rel = trim($rel, '/');
        if ($rel === '') {
            return '';
        }
        $out = [];
        $segments = explode('/', $rel);
        $count = count($segments);
        foreach ($segments as $i => $seg) {
            if ($seg === '') {
                continue;
            }
            if ($seg === '.' || $seg === '..') {
                throw new ApiError(Lang::t('Недопустимый путь.'), 400);
            }
            if (preg_match('/[\x00-\x1F\x7F]/', $seg)) {
                throw new ApiError(Lang::t('Недопустимый путь.'), 400);
            }
            if (strlen($seg) > 240) {
                throw new ApiError(Lang::t('Слишком длинное имя файла или папки.'), 400);
            }
            if (str_starts_with($seg, '.')) {
                $isLast = $i === $count - 1;
                if (!($isLast && in_array($seg, self::SERVICE_FILES, true))) {
                    throw new ApiError(Lang::t('Доступ к скрытым файлам запрещён.'), 403);
                }
            }
            $out[] = $seg;
        }
        return implode('/', $out);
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

    private static function toRel(string $abs): string
    {
        $root = rtrim(Kernel::$root, "/\\");
        $rel = substr($abs, strlen($root));
        return str_replace('\\', '/', ltrim((string) $rel, "/\\"));
    }

    private static function assertName(string $name): string
    {
        $name = trim($name);
        if ($name === '' || preg_match('/^[\p{L}\p{N}][\p{L}\p{N}._-]{0,149}$/u', $name) !== 1 || str_contains($name, '..') || str_ends_with($name, '.')) {
            throw new ApiError(Lang::t('Имя может содержать буквы, цифры, точку, дефис и подчёркивание. Пробелы и спецсимволы не допускаются.'), 400);
        }
        return $name;
    }

    private static function isUtf8(string $s): bool
    {
        if (function_exists('mb_check_encoding')) {
            return mb_check_encoding($s, 'UTF-8');
        }
        return preg_match('//u', $s) === 1;
    }

    private static function charLen(string $s): int
    {
        if (function_exists('mb_strlen')) {
            return mb_strlen($s, 'UTF-8');
        }
        $n = preg_match_all('/./us', $s);
        return $n === false ? strlen($s) : $n;
    }

    private static function clip(string $s, int $chars): string
    {
        if (function_exists('mb_substr')) {
            return mb_substr($s, 0, $chars, 'UTF-8');
        }
        if (preg_match('/^.{0,' . $chars . '}/us', $s, $m)) {
            return $m[0];
        }
        return $s;
    }

    private static function utf8Clean(string $s): string
    {
        if (self::isUtf8($s)) {
            return $s;
        }
        $pattern = '/((?:[\x00-\x7F]|[\xC2-\xDF][\x80-\xBF]|\xE0[\xA0-\xBF][\x80-\xBF]|[\xE1-\xEC\xEE\xEF][\x80-\xBF]{2}|\xED[\x80-\x9F][\x80-\xBF]|\xF0[\x90-\xBF][\x80-\xBF]{2}|[\xF1-\xF3][\x80-\xBF]{3}|\xF4[\x80-\x8F][\x80-\xBF]{2}))|./s';
        $clean = preg_replace($pattern, '$1', $s);
        return is_string($clean) ? $clean : '';
    }

    private static function assertContent(string $content, int $max = self::MAX_EDIT_BYTES): void
    {
        if (strlen($content) > $max) {
            $mb = round($max / 1048576, 1);
            throw new ApiError(Lang::t('Файл слишком большой для редактирования (лимит {n} МБ).', ['n' => $mb]), 413);
        }
        if (str_contains($content, "\0") || !self::isUtf8($content)) {
            throw new ApiError(Lang::t('Файл не является текстом в кодировке UTF-8.'), 415);
        }
    }

    private static function resolveFile(string $rel): array
    {
        $rel = self::normalize($rel);
        if ($rel === '') {
            throw new ApiError(Lang::t('Путь к файлу не указан.'), 400);
        }
        $abs = Kernel::$root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
        $real = realpath($abs);
        if ($real === false || !is_file($real)) {
            throw new ApiError(Lang::t('Файл не найден. Возможно, он был перемещён или удалён.'), 404);
        }
        if (!self::within($real, Kernel::$root) || self::within($real, Kernel::$cms)) {
            throw new ApiError(Lang::t('Доступ к этому пути запрещён.'), 403);
        }
        return ['abs' => $real, 'rel' => self::toRel($real)];
    }

    private static function resolveNew(string $rel): array
    {
        $rel = self::normalize($rel);
        if ($rel === '') {
            throw new ApiError(Lang::t('Укажите имя файла.'), 400);
        }
        $base = basename($rel);
        self::assertName($base);
        $parentRel = trim(dirname($rel), '.');
        $parentRel = str_replace('\\', '/', $parentRel);
        if ($parentRel === '.' || $parentRel === '/') {
            $parentRel = '';
        }
        $parent = self::resolveDir($parentRel);
        $target = $parent['abs'] . DIRECTORY_SEPARATOR . $base;
        if (file_exists($target)) {
            throw new ApiError(Lang::t('Файл с таким именем уже существует в этой папке.'), 409);
        }
        $relOut = ($parent['rel'] === '' ? '' : $parent['rel'] . '/') . $base;
        return ['abs' => $target, 'rel' => $relOut];
    }

    private static function resolveDir(string $dir): array
    {
        $dir = self::normalize($dir);
        $abs = $dir === '' ? Kernel::$root : Kernel::$root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $dir);
        $real = realpath($abs);
        if ($real === false || !is_dir($real)) {
            throw new ApiError(Lang::t('Папка не найдена.'), 404);
        }
        if (!self::within($real, Kernel::$root) || self::within($real, Kernel::$cms)) {
            throw new ApiError(Lang::t('Доступ к этой папке запрещён.'), 403);
        }
        return ['abs' => $real, 'rel' => self::toRel($real)];
    }

    private static function writeSiteFile(string $abs, string $content, ?string $modeFrom = null): void
    {
        $dir = dirname($abs);
        if (!is_dir($dir) || !is_writable($dir)) {
            throw new ApiError(Lang::t('Папка недоступна для записи. Проверьте права на сервере.'), 500);
        }
        $tmp = $abs . '.slc-' . bin2hex(random_bytes(4)) . '.tmp';
        if (@file_put_contents($tmp, $content, LOCK_EX) === false) {
            throw new ApiError(Lang::t('Не удалось записать файл. Проверьте права доступа.'), 500);
        }
        $mode = 0644;
        if ($modeFrom !== null && is_file($modeFrom)) {
            $perm = @fileperms($modeFrom);
            if ($perm !== false) {
                $mode = $perm & 0777;
            }
        }
        @chmod($tmp, $mode);
        if (!@rename($tmp, $abs)) {
            $ok = @file_put_contents($abs, $content, LOCK_EX) !== false;
            @unlink($tmp);
            if (!$ok) {
                throw new ApiError(Lang::t('Не удалось записать файл. Проверьте права доступа.'), 500);
            }
        }
        if (strtolower((string) pathinfo($abs, PATHINFO_EXTENSION)) === 'php' && function_exists('opcache_invalidate')) {
            @opcache_invalidate($abs, true);
        }
        clearstatcache(true, $abs);
    }

    public static function listDir(string $dir): array
    {
        $resolved = self::resolveDir($dir);
        $absDir = $resolved['abs'];
        $relDir = $resolved['rel'];
        $entries = @scandir($absDir, SCANDIR_SORT_NONE);
        if ($entries === false) {
            throw new ApiError(Lang::t('Не удалось прочитать содержимое папки.'), 500);
        }
        $items = [];
        foreach ($entries as $name) {
            if ($name === '.' || $name === '..') {
                continue;
            }
            $isService = in_array($name, self::SERVICE_FILES, true);
            if (str_starts_with($name, '.') && !$isService) {
                continue;
            }
            $abs = $absDir . DIRECTORY_SEPARATOR . $name;
            $real = realpath($abs);
            if ($real === false) {
                continue;
            }
            if (!self::within($real, Kernel::$root)) {
                continue;
            }
            if (self::within($real, Kernel::$cms) || self::within(Kernel::$cms, $real) && $real !== Kernel::$root) {
                continue;
            }
            $rel = ($relDir === '' ? '' : $relDir . '/') . $name;
            if (is_dir($real)) {
                if (str_starts_with($name, '.')) {
                    continue;
                }
                if ($name === 'node_modules') {
                    continue;
                }
                $items[] = [
                    'name' => $name,
                    'path' => $rel,
                    'kind' => 'dir',
                    'editable' => false,
                    'size' => 0,
                    'mtime' => (int) @filemtime($real),
                ];
                continue;
            }
            if (!is_file($real)) {
                continue;
            }
            $size = (int) @filesize($real);
            $kind = self::kindOf($name);
            $title = $kind === 'html' ? self::extractTitle($real) : null;
            $items[] = [
                'name' => $name,
                'path' => $rel,
                'kind' => $kind,
                'editable' => self::isEditable($rel),
                'size' => $size,
                'mtime' => (int) @filemtime($real),
                'title' => $title,
            ];
        }
        usort($items, static function (array $a, array $b): int {
            if ($a['kind'] === 'dir' && $b['kind'] !== 'dir') {
                return -1;
            }
            if ($a['kind'] !== 'dir' && $b['kind'] === 'dir') {
                return 1;
            }
            return strnatcasecmp($a['name'], $b['name']);
        });
        return [
            'dir' => $relDir,
            'items' => $items,
            'parent' => $relDir === '' ? null : (dirname($relDir) === '.' ? '' : dirname($relDir)),
        ];
    }

    private static function extractTitle(string $abs): ?string
    {
        if (!is_file($abs) || (int) @filesize($abs) <= 0) {
            return null;
        }
        $head = @file_get_contents($abs, false, null, 0, 12000);
        if (!is_string($head) || !preg_match('/<title[^>]*>(.*?)<\/title>/is', $head, $m)) {
            return null;
        }
        $t = html_entity_decode(strip_tags($m[1]), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $t = trim((string) preg_replace('/\s+/u', ' ', $t));
        return $t === '' ? null : self::clip($t, 90);
    }

    public static function pages(): array
    {
        $pages = [];
        $walk = static function (string $absDir, string $relDir) use (&$walk, &$pages): void {
            if (count($pages) >= 600) {
                return;
            }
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
                    $walk($real, $rel);
                    continue;
                }
                if (!is_file($real) || self::kindOf($name) !== 'html') {
                    continue;
                }
                $pages[] = [
                    'path' => $rel,
                    'name' => $name,
                    'title' => self::extractTitle($real),
                ];
            }
        };
        $walk(Kernel::$root, '');
        usort($pages, static function (array $a, array $b): int {
            return strnatcasecmp($a['path'], $b['path']);
        });
        return $pages;
    }

    public static function dirs(): array
    {
        $dirs = [];
        $walk = static function (string $abs, string $rel, int $depth) use (&$walk, &$dirs): void {
            if ($depth > 5) {
                return;
            }
            $entries = @scandir($abs, SCANDIR_SORT_NONE);
            if ($entries === false) {
                return;
            }
            foreach ($entries as $name) {
                if ($name === '.' || $name === '..' || str_starts_with($name, '.') || $name === 'node_modules') {
                    continue;
                }
                $childAbs = $abs . DIRECTORY_SEPARATOR . $name;
                if (!is_dir($childAbs)) {
                    continue;
                }
                $real = realpath($childAbs);
                if ($real === false || !self::within($real, Kernel::$root) || self::within($real, Kernel::$cms)) {
                    continue;
                }
                $childRel = ($rel === '' ? '' : $rel . '/') . $name;
                $dirs[] = $childRel;
                $walk($real, $childRel, $depth + 1);
            }
        };
        $walk(Kernel::$root, '', 1);
        usort($dirs, 'strnatcasecmp');
        return $dirs;
    }

    public static function read(string $rel): array
    {
        $f = self::resolveFile($rel);
        if (!self::isEditable($f['rel'])) {
            throw new ApiError(Lang::t('Файл этого типа нельзя редактировать как текст.'), 415);
        }
        $size = (int) @filesize($f['abs']);
        if ($size > self::MAX_EDIT_BYTES) {
            throw new ApiError(Lang::t('Файл слишком большой для редактирования (лимит 4 МБ).'), 413);
        }
        $content = @file_get_contents($f['abs']);
        if ($content === false) {
            throw new ApiError(Lang::t('Не удалось прочитать файл.'), 500);
        }
        if (str_contains($content, "\0") || !self::isUtf8($content)) {
            throw new ApiError(Lang::t('Файл не является текстом в кодировке UTF-8.'), 415);
        }
        return [
            'path' => $f['rel'],
            'name' => basename($f['rel']),
            'kind' => self::kindOf($f['rel']),
            'content' => $content,
            'size' => strlen($content),
            'mtime' => (int) @filemtime($f['abs']),
            'hash' => hash('sha256', $content),
            'editable' => true,
        ];
    }

    public static function save(string $rel, string $content, string $reason = 'save', ?string $baseHash = null, bool $force = false, bool $ignoreSyntax = false): array
    {
        $f = self::resolveFile($rel);
        if (!self::isEditable($f['rel'])) {
            throw new ApiError(Lang::t('Файл этого типа нельзя редактировать как текст.'), 415);
        }
        self::assertContent($content);
        $old = @file_get_contents($f['abs']);
        if ($old === false) {
            throw new ApiError(Lang::t('Не удалось прочитать исходный файл.'), 500);
        }
        $rel = $f['rel'];
        if ($old === $content) {
            return [
                'path' => $rel,
                'saved' => true,
                'unchanged' => true,
                'backup' => false,
                'size' => strlen($content),
                'mtime' => (int) @filemtime($f['abs']),
                'hash' => hash('sha256', $old),
            ];
        }
        if ($baseHash !== null && !$force && !hash_equals($baseHash, hash('sha256', $old))) {
            throw new ApiError(Lang::t('Файл был изменён на сервере после открытия. Загрузите новую версию или перезапишите файл.'), 409);
        }
        if (!$ignoreSyntax) {
            Syntax::check($rel, $content);
        }
        $reason = $reason === 'replace' ? 'replace' : 'save';
        $backup = History::remember($rel, $old, $reason) !== null;
        self::writeSiteFile($f['abs'], $content, $f['abs']);
        Journal::add($reason === 'replace' ? 'replace' : 'save', $rel);
        return [
            'path' => $rel,
            'saved' => true,
            'unchanged' => false,
            'backup' => $backup,
            'size' => strlen($content),
            'mtime' => (int) @filemtime($f['abs']),
            'hash' => hash('sha256', $content),
        ];
    }

    public static function writeBlock(string $rel, string $content): bool
    {
        $f = self::resolveFile($rel);
        if (!self::isEditable($f['rel'])) {
            throw new ApiError(Lang::t('Файл этого типа нельзя редактировать как текст.'), 415);
        }
        self::assertContent($content);
        $old = @file_get_contents($f['abs']);
        if ($old === false) {
            throw new ApiError(Lang::t('Не удалось прочитать исходный файл.'), 500);
        }
        if ($old === $content) {
            return false;
        }
        History::remember($f['rel'], $old, 'save');
        self::writeSiteFile($f['abs'], $content, $f['abs']);
        return true;
    }

    public static function create(string $rel, string $content, bool $ignoreSyntax = false): array
    {
        $t = self::resolveNew($rel);
        if (!self::isEditable($t['rel'])) {
            throw new ApiError(Lang::t('Создавать файлы с таким расширением нельзя.'), 400);
        }
        self::assertContent($content);
        // The new-file dialog can request an empty template. Later writes must validate it.
        if (!$ignoreSyntax && $content !== '') {
            Syntax::check($t['rel'], $content);
        }
        self::writeSiteFile($t['abs'], $content);
        Journal::add('create', $t['rel']);
        return [
            'path' => $t['rel'],
            'name' => basename($t['rel']),
            'kind' => self::kindOf($t['rel']),
            'size' => strlen($content),
            'mtime' => (int) @filemtime($t['abs']),
        ];
    }

    public static function createFolder(string $parentDir, string $name): array
    {
        $name = self::assertName($name);
        if (str_contains($name, '.')) {
            throw new ApiError(Lang::t('В имени папки не используйте точки.'), 400);
        }
        $parent = self::resolveDir($parentDir);
        $target = $parent['abs'] . DIRECTORY_SEPARATOR . $name;
        if (file_exists($target)) {
            throw new ApiError(Lang::t('Папка или файл с таким именем уже существует.'), 409);
        }
        if (!@mkdir($target, 0755)) {
            throw new ApiError(Lang::t('Не удалось создать папку. Проверьте права доступа.'), 500);
        }
        $rel = ($parent['rel'] === '' ? '' : $parent['rel'] . '/') . $name;
        Journal::add('mkdir', $rel);
        return ['path' => $rel, 'name' => $name];
    }

    public static function rename(string $rel, string $newName): array
    {
        $f = self::resolveFile($rel);
        $newName = self::assertName($newName);
        $oldRel = $f['rel'];
        if ($newName === basename($oldRel)) {
            return ['path' => $oldRel, 'old' => $oldRel, 'unchanged' => true];
        }
        $dirAbs = dirname($f['abs']);
        $target = $dirAbs . DIRECTORY_SEPARATOR . $newName;
        if (file_exists($target)) {
            throw new ApiError(Lang::t('Файл с таким именем уже существует.'), 409);
        }
        if (!@rename($f['abs'], $target)) {
            throw new ApiError(Lang::t('Не удалось переименовать файл. Проверьте права доступа.'), 500);
        }
        $parentRel = dirname($oldRel);
        $newRel = ($parentRel === '.' || $parentRel === '' ? '' : $parentRel . '/') . $newName;
        History::movePath($oldRel, $newRel);
        Journal::add('rename', $newRel);
        return ['path' => $newRel, 'old' => $oldRel];
    }

    public static function moveFile(string $rel, string $destDir): array
    {
        $f = self::resolveFile($rel);
        $dest = self::resolveDir($destDir);
        $base = basename($f['rel']);
        $oldDirRel = dirname($f['rel']);
        $oldDirRel = ($oldDirRel === '.' || $oldDirRel === '' || $oldDirRel === '/') ? '' : $oldDirRel;
        if ($dest['rel'] === $oldDirRel) {
            return ['path' => $f['rel'], 'old' => $f['rel'], 'name' => $base, 'unchanged' => true];
        }
        $target = $dest['abs'] . DIRECTORY_SEPARATOR . $base;
        if (file_exists($target)) {
            throw new ApiError(Lang::t('В целевой папке уже есть файл с таким именем.'), 409);
        }
        if (!@rename($f['abs'], $target)) {
            throw new ApiError(Lang::t('Не удалось переместить файл. Проверьте права доступа.'), 500);
        }
        $newRel = ($dest['rel'] === '' ? '' : $dest['rel'] . '/') . $base;
        History::movePath($f['rel'], $newRel);
        Journal::add('move', $newRel);
        return [
            'path' => $newRel,
            'old' => $f['rel'],
            'name' => $base,
            'kind' => self::kindOf($newRel),
            'unchanged' => false,
        ];
    }

    public static function moveFolder(string $rel, string $destDir): array
    {
        $rel = self::normalize($rel);
        if ($rel === '') {
            throw new ApiError(Lang::t('Нельзя переместить корневую папку сайта.'), 400);
        }
        $src = self::resolveDir($rel);
        $dest = self::resolveDir($destDir);
        $name = basename($src['rel']);
        $parentRel = dirname($src['rel']);
        $parentRel = ($parentRel === '.' || $parentRel === '/' || $parentRel === '') ? '' : $parentRel;
        if ($dest['rel'] === $parentRel) {
            return ['path' => $src['rel'], 'old' => $src['rel'], 'name' => $name, 'kind' => 'dir', 'unchanged' => true];
        }
        if ($dest['rel'] === $src['rel'] || str_starts_with($dest['rel'] . '/', $src['rel'] . '/')) {
            throw new ApiError(Lang::t('Нельзя переместить папку внутрь самой себя.'), 400);
        }
        $target = $dest['abs'] . DIRECTORY_SEPARATOR . $name;
        if (file_exists($target)) {
            throw new ApiError(Lang::t('В целевой папке уже есть папка или файл с таким именем.'), 409);
        }
        if (!@rename($src['abs'], $target)) {
            throw new ApiError(Lang::t('Не удалось переместить папку. Проверьте права доступа.'), 500);
        }
        $newRel = ($dest['rel'] === '' ? '' : $dest['rel'] . '/') . $name;
        $walk = static function (string $absDir, string $relDir) use (&$walk, $src, $newRel): void {
            $entries = @scandir($absDir, SCANDIR_SORT_NONE);
            if ($entries === false) {
                return;
            }
            foreach ($entries as $entry) {
                if ($entry === '.' || $entry === '..' || str_starts_with($entry, '.') || $entry === 'node_modules') {
                    continue;
                }
                $p = $absDir . DIRECTORY_SEPARATOR . $entry;
                $r = $relDir . '/' . $entry;
                if (is_dir($p)) {
                    $walk($p, $r);
                } elseif (is_file($p)) {
                    $oldPath = $src['rel'] . substr($r, strlen($newRel));
                    if ($oldPath !== $r) {
                        History::movePath($oldPath, $r);
                    }
                }
            }
        };
        $walk($target, $newRel);
        Journal::add('move-folder', $newRel);
        return [
            'path' => $newRel,
            'old' => $src['rel'],
            'name' => $name,
            'kind' => 'dir',
            'unchanged' => false,
        ];
    }

    public static function renameFolder(string $rel, string $newName): array
    {
        $rel = self::normalize($rel);
        if ($rel === '') {
            throw new ApiError(Lang::t('Нельзя переименовать корневую папку сайта.'), 400);
        }
        $src = self::resolveDir($rel);
        $newName = self::assertName($newName);
        if (str_contains($newName, '.')) {
            throw new ApiError(Lang::t('В имени папки не используйте точки.'), 400);
        }
        $oldRel = $src['rel'];
        $oldName = basename($oldRel);
        if ($newName === $oldName) {
            return ['path' => $oldRel, 'old' => $oldRel, 'unchanged' => true];
        }
        $parentRel = dirname($oldRel);
        $parentRel = ($parentRel === '.' || $parentRel === '') ? '' : $parentRel;
        $parent = self::resolveDir($parentRel);
        $target = $parent['abs'] . DIRECTORY_SEPARATOR . $newName;
        if (file_exists($target)) {
            throw new ApiError(Lang::t('Папка или файл с таким именем уже существует.'), 409);
        }
        if (!@rename($src['abs'], $target)) {
            throw new ApiError(Lang::t('Не удалось переименовать папку. Проверьте права доступа.'), 500);
        }
        $newRel = ($parent['rel'] === '' ? '' : $parent['rel'] . '/') . $newName;
        $walk = static function (string $absDir, string $relDir) use (&$walk, $oldRel, $newRel): void {
            $entries = @scandir($absDir, SCANDIR_SORT_NONE);
            if ($entries === false) {
                return;
            }
            foreach ($entries as $name) {
                if ($name === '.' || $name === '..' || str_starts_with($name, '.') || $name === 'node_modules') {
                    continue;
                }
                $p = $absDir . DIRECTORY_SEPARATOR . $name;
                $r = $relDir . '/' . $name;
                if (is_dir($p)) {
                    $walk($p, $r);
                } elseif (is_file($p)) {
                    $oldPath = $oldRel . substr($r, strlen($newRel));
                    if ($oldPath !== $r) {
                        History::movePath($oldPath, $r);
                    }
                }
            }
        };
        $walk($target, $newRel);
        Journal::add('rename-folder', $newRel);
        return ['path' => $newRel, 'old' => $oldRel, 'name' => $newName];
    }

    public static function duplicate(string $rel): array
    {
        $f = self::resolveFile($rel);
        if (str_starts_with(basename($f['rel']), '.')) {
            throw new ApiError(Lang::t('Служебные файлы нельзя дублировать.'), 400);
        }
        $size = (int) @filesize($f['abs']);
        if ($size > 52428800) {
            throw new ApiError(Lang::t('Файл слишком большой для копирования.'), 413);
        }
        $raw = @file_get_contents($f['abs']);
        if ($raw === false) {
            throw new ApiError(Lang::t('Не удалось прочитать файл.'), 500);
        }
        $dirAbs = dirname($f['abs']);
        $dirRel = dirname($f['rel']);
        $dirRel = ($dirRel === '.' || $dirRel === '' ? '' : $dirRel . '/');
        $info = pathinfo($f['rel']);
        $base = $info['filename'] ?? 'file';
        $ext = isset($info['extension']) ? '.' . $info['extension'] : '';
        $candidate = $base . '-copy' . $ext;
        $i = 2;
        while (file_exists($dirAbs . DIRECTORY_SEPARATOR . $candidate)) {
            $candidate = $base . '-copy-' . $i . $ext;
            $i++;
            if ($i > 500) {
                throw new ApiError(Lang::t('Не удалось подобрать имя для копии.'), 409);
            }
        }
        self::assertName($candidate);
        $target = $dirAbs . DIRECTORY_SEPARATOR . $candidate;
        self::writeSiteFile($target, $raw, $f['abs']);
        $newRel = $dirRel . $candidate;
        Journal::add('duplicate', $newRel);
        return [
            'path' => $newRel,
            'name' => $candidate,
            'kind' => self::kindOf($candidate),
            'size' => strlen($raw),
            'mtime' => (int) @filemtime($target),
        ];
    }

    public static function duplicateFolder(string $rel): array
    {
        $rel = self::normalize($rel);
        if ($rel === '') {
            throw new ApiError(Lang::t('Нельзя копировать корневую папку сайта.'), 400);
        }
        $src = self::resolveDir($rel);
        $parentRel = dirname($rel);
        $parentRel = ($parentRel === '.' || $parentRel === '') ? '' : $parentRel;
        $parent = self::resolveDir($parentRel);
        $base = basename($rel);
        $candidate = $base . '-copy';
        $i = 2;
        while (file_exists($parent['abs'] . DIRECTORY_SEPARATOR . $candidate)) {
            $candidate = $base . '-copy-' . $i;
            $i++;
            if ($i > 500) {
                throw new ApiError(Lang::t('Не удалось подобрать имя для копии.'), 409);
            }
        }
        $candidate = self::assertName($candidate);
        $target = $parent['abs'] . DIRECTORY_SEPARATOR . $candidate;
        $copied = 0;
        $copyTree = static function (string $from, string $to) use (&$copyTree, &$copied): void {
            if (!@mkdir($to, 0755) && !is_dir($to)) {
                throw new ApiError(Lang::t('Не удалось скопировать папку. Проверьте права доступа.'), 500);
            }
            $entries = @scandir($from, SCANDIR_SORT_NONE);
            if ($entries === false) {
                throw new ApiError(Lang::t('Не удалось скопировать папку. Проверьте права доступа.'), 500);
            }
            foreach ($entries as $name) {
                if ($name === '.' || $name === '..' || str_starts_with($name, '.') || $name === 'node_modules') {
                    continue;
                }
                $srcPath = $from . DIRECTORY_SEPARATOR . $name;
                $real = realpath($srcPath);
                if ($real === false || !self::within($real, Kernel::$root) || self::within($real, Kernel::$cms)) {
                    continue;
                }
                $dstPath = $to . DIRECTORY_SEPARATOR . $name;
                if (is_dir($real)) {
                    $copyTree($real, $dstPath);
                    continue;
                }
                if (!is_file($real)) {
                    continue;
                }
                if (!@copy($real, $dstPath)) {
                    throw new ApiError(Lang::t('Не удалось скопировать папку. Проверьте права доступа.'), 500);
                }
                $perm = @fileperms($real);
                if ($perm !== false) {
                    @chmod($dstPath, $perm & 0777);
                }
                $copied++;
            }
        };
        $cleanup = static function (string $dir) use (&$cleanup): void {
            $entries = @scandir($dir, SCANDIR_SORT_NONE);
            if ($entries !== false) {
                foreach ($entries as $name) {
                    if ($name === '.' || $name === '..') {
                        continue;
                    }
                    $p = $dir . DIRECTORY_SEPARATOR . $name;
                    if (is_dir($p)) {
                        $cleanup($p);
                    } else {
                        @unlink($p);
                    }
                }
            }
            @rmdir($dir);
        };
        try {
            $copyTree($src['abs'], $target);
        } catch (\Throwable $e) {
            $cleanup($target);
            if ($e instanceof ApiError) {
                throw $e;
            }
            throw new ApiError(Lang::t('Не удалось скопировать папку. Проверьте права доступа.'), 500);
        }
        $newRel = ($parent['rel'] === '' ? '' : $parent['rel'] . '/') . $candidate;
        Journal::add('duplicate-folder', $newRel);
        return ['path' => $newRel, 'name' => $candidate, 'files' => $copied];
    }

    public static function deleteFolder(string $rel): array
    {
        $rel = self::normalize($rel);
        if ($rel === '') {
            throw new ApiError(Lang::t('Нельзя удалить корневую папку сайта.'), 400);
        }
        $src = self::resolveDir($rel);
        if (self::within(Kernel::$cms, $src['abs'])) {
            throw new ApiError(Lang::t('Нельзя удалить папку, в которой находится панель.'), 400);
        }
        $dirs = [];
        $files = [];
        $total = 0;
        $walk = static function (string $absDir, string $relDir) use (&$walk, &$dirs, &$files, &$total): void {
            $entries = @scandir($absDir, SCANDIR_SORT_NONE);
            if ($entries === false) {
                throw new ApiError(Lang::t('Не удалось прочитать папку. Проверьте права доступа.'), 500);
            }
            foreach ($entries as $name) {
                if ($name === '.' || $name === '..') {
                    continue;
                }
                $p = $absDir . DIRECTORY_SEPARATOR . $name;
                $r = $relDir === '' ? $name : $relDir . '/' . $name;
                if (is_link($p)) {
                    throw new ApiError(Lang::t('В папке есть символические ссылки — удалить её через панель нельзя.'), 400);
                }
                if (is_dir($p)) {
                    $real = realpath($p);
                    if ($real === false || !self::within($real, Kernel::$root) || self::within($real, Kernel::$cms)) {
                        throw new ApiError(Lang::t('В папке есть элементы, которые нельзя удалить через панель.'), 403);
                    }
                    $dirs[] = $r;
                    $walk($p, $r);
                    continue;
                }
                if (!is_file($p)) {
                    continue;
                }
                if (count($files) >= self::MAX_FOLDER_DELETE_FILES) {
                    throw new ApiError(Lang::t('В папке слишком много файлов для корзины (лимит {n}).', ['n' => self::MAX_FOLDER_DELETE_FILES]), 413);
                }
                $size = (int) @filesize($p);
                $total += $size;
                if ($total > self::MAX_FOLDER_DELETE_BYTES) {
                    throw new ApiError(Lang::t('Папка слишком большая для корзины (лимит {n} МБ).', ['n' => (int) round(self::MAX_FOLDER_DELETE_BYTES / 1048576)]), 413);
                }
                $raw = @file_get_contents($p);
                if ($raw === false) {
                    throw new ApiError(Lang::t('Не удалось прочитать файл перед удалением.'), 500);
                }
                $perm = @fileperms($p);
                $files[] = [
                    'path' => $r,
                    'data' => base64_encode($raw),
                    'mode' => $perm === false ? 0644 : ($perm & 0777),
                ];
            }
        };
        $walk($src['abs'], '');
        $payload = json_encode(['v' => 1, 'dirs' => $dirs, 'files' => $files], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($payload === false) {
            throw new ApiError(Lang::t('Не удалось упаковать папку для корзины.'), 500);
        }
        $entry = Trash::putFolder($src['rel'], $payload, $total, count($files), 'delete');
        $ok = true;
        $remove = static function (string $absDir) use (&$remove, &$ok): void {
            $entries = @scandir($absDir, SCANDIR_SORT_NONE);
            if ($entries === false) {
                $ok = false;
                return;
            }
            foreach ($entries as $name) {
                if ($name === '.' || $name === '..') {
                    continue;
                }
                $p = $absDir . DIRECTORY_SEPARATOR . $name;
                if (is_link($p) || is_file($p)) {
                    if (!@unlink($p)) {
                        $ok = false;
                    }
                } elseif (is_dir($p)) {
                    $remove($p);
                }
            }
            if (!@rmdir($absDir)) {
                $ok = false;
            }
        };
        $remove($src['abs']);
        if (!$ok) {
            throw new ApiError(Lang::t('Не удалось удалить папку полностью. Проверьте права доступа. Копия сохранена в корзине.'), 500);
        }
        Journal::add('delete-folder', $src['rel']);
        return ['path' => $src['rel'], 'trashId' => $entry['id'], 'count' => count($files)];
    }

    public static function delete(string $rel): array
    {
        $f = self::resolveFile($rel);
        $size = (int) @filesize($f['abs']);
        if ($size > 52428800) {
            throw new ApiError(Lang::t('Файл больше 50 МБ нельзя переместить в корзину.'), 413);
        }
        $raw = @file_get_contents($f['abs']);
        if ($raw === false) {
            throw new ApiError(Lang::t('Не удалось прочитать файл перед удалением.'), 500);
        }
        $entry = Trash::put($f['rel'], $raw, 'delete');
        if (!@unlink($f['abs'])) {
            Trash::remove($entry['id']);
            throw new ApiError(Lang::t('Не удалось удалить файл. Проверьте права доступа.'), 500);
        }
        Journal::add('delete', $f['rel']);
        return ['path' => $f['rel'], 'trashId' => $entry['id']];
    }

    // Trash entries refer to existing site names, which can differ from new CMS names.
    private static function restoreTarget(string $rel): array
    {
        $rel = self::normalize($rel);
        if ($rel === '' || str_contains($rel, ':')) {
            throw new ApiError(Lang::t('Недопустимый путь.'), 400);
        }
        $parts = explode('/', $rel);
        $base = array_pop($parts);
        $parent = self::resolveDir(implode('/', $parts));
        $target = $parent['abs'] . DIRECTORY_SEPARATOR . $base;
        if (file_exists($target) || is_link($target)) {
            throw new ApiError(Lang::t('На этом месте уже есть файл или папка. Переименуйте или удалите их, затем повторите восстановление.'), 409);
        }
        $newRel = ($parent['rel'] === '' ? '' : $parent['rel'] . '/') . $base;
        return [$newRel, $target, $base];
    }

    public static function restoreDeleted(string $rel, string $content): array
    {
        [$newRel, $target] = self::restoreTarget($rel);
        self::writeSiteFile($target, $content);
        Journal::add('restore-trash', $newRel);
        return ['path' => $newRel];
    }

    public static function restoreDeletedFolder(string $rel, string $payload): array
    {
        [$rel, $target, $base] = self::restoreTarget($rel);
        $data = json_decode($payload, true);
        if (!is_array($data) || !isset($data['dirs'], $data['files']) || !is_array($data['dirs']) || !is_array($data['files'])) {
            throw new ApiError(Lang::t('Повреждённый архив корзины.'), 500);
        }
        $safeRel = static function (string $p): string {
            $p = str_replace('\\', '/', $p);
            if ($p === '' || str_contains($p, "\0") || str_contains($p, ':')) {
                throw new ApiError(Lang::t('Повреждённый архив корзины.'), 500);
            }
            foreach (explode('/', $p) as $seg) {
                if ($seg === '' || $seg === '.' || $seg === '..') {
                    throw new ApiError(Lang::t('Повреждённый архив корзины.'), 500);
                }
            }
            return $p;
        };
        $cleanup = static function (string $dir) use (&$cleanup): void {
            $entries = @scandir($dir, SCANDIR_SORT_NONE);
            if ($entries !== false) {
                foreach ($entries as $name) {
                    if ($name === '.' || $name === '..') {
                        continue;
                    }
                    $p = $dir . DIRECTORY_SEPARATOR . $name;
                    if (is_dir($p) && !is_link($p)) {
                        $cleanup($p);
                    } else {
                        @unlink($p);
                    }
                }
            }
            @rmdir($dir);
        };
        try {
            if (!@mkdir($target, 0755) && !is_dir($target)) {
                throw new ApiError(Lang::t('Не удалось восстановить папку. Проверьте права доступа.'), 500);
            }
            foreach ($data['dirs'] as $dir) {
                if (!is_string($dir)) {
                    continue;
                }
                $d = $safeRel($dir);
                $abs = $target . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $d);
                if (!is_dir($abs) && !@mkdir($abs, 0755, true)) {
                    throw new ApiError(Lang::t('Не удалось восстановить папку. Проверьте права доступа.'), 500);
                }
            }
            foreach ($data['files'] as $file) {
                if (!is_array($file) || !isset($file['path'], $file['data']) || !is_string($file['path']) || !is_string($file['data'])) {
                    continue;
                }
                $p = $safeRel($file['path']);
                $raw = base64_decode($file['data'], true);
                if ($raw === false) {
                    throw new ApiError(Lang::t('Повреждённый архив корзины.'), 500);
                }
                $abs = $target . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $p);
                $dir = dirname($abs);
                if (!is_dir($dir) && !@mkdir($dir, 0755, true)) {
                    throw new ApiError(Lang::t('Не удалось восстановить папку. Проверьте права доступа.'), 500);
                }
                self::writeSiteFile($abs, $raw);
                $mode = isset($file['mode']) ? ((int) $file['mode'] & 0777) : 0;
                if ($mode > 0) {
                    @chmod($abs, $mode);
                }
            }
        } catch (\Throwable $e) {
            $cleanup($target);
            if ($e instanceof ApiError) {
                throw $e;
            }
            throw new ApiError(Lang::t('Не удалось восстановить папку. Проверьте права доступа.'), 500);
        }
        Journal::add('restore-trash', $rel);
        return ['path' => $rel, 'name' => $base, 'kind' => 'dir', 'count' => count($data['files'])];
    }

    public static function restoreVersion(string $rel, string $versionId, bool $ignoreSyntax = false): array
    {
        $f = self::resolveFile($rel);
        if (!self::isEditable($f['rel'])) {
            throw new ApiError(Lang::t('Файл этого типа нельзя редактировать как текст.'), 415);
        }
        $content = History::read($f['rel'], $versionId);
        self::assertContent($content);
        if (!$ignoreSyntax) {
            Syntax::check($f['rel'], $content);
        }
        $old = @file_get_contents($f['abs']);
        if ($old === false) {
            throw new ApiError(Lang::t('Не удалось прочитать текущий файл.'), 500);
        }
        if ($old !== $content) {
            History::remember($f['rel'], $old, 'restore');
            self::writeSiteFile($f['abs'], $content, $f['abs']);
            Journal::add('restore-version', $f['rel']);
        }
        return [
            'path' => $f['rel'],
            'name' => basename($f['rel']),
            'kind' => self::kindOf($f['rel']),
            'content' => $content,
            'size' => strlen($content),
            'mtime' => (int) @filemtime($f['abs']),
            'hash' => hash('sha256', $content),
            'editable' => true,
            'unchanged' => $old === $content,
        ];
    }

    public static function upload(string $dir, array $file): array
    {
        $resolved = self::resolveDir($dir);
        $err = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($err !== UPLOAD_ERR_OK) {
            $msg = match ($err) {
                UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => Lang::t('Файл превышает лимит загрузки на сервере ({n}).', ['n' => Kernel::uploadLimitText()]),
                UPLOAD_ERR_PARTIAL => Lang::t('Файл загрузился не полностью. Повторите попытку.'),
                UPLOAD_ERR_NO_FILE => Lang::t('Файл не выбран.'),
                UPLOAD_ERR_NO_TMP_DIR, UPLOAD_ERR_CANT_WRITE => Lang::t('На сервере нет доступа к временной папке для загрузки.'),
                UPLOAD_ERR_EXTENSION => Lang::t('Загрузка остановлена расширением PHP.'),
                default => Lang::t('Не удалось загрузить файл.'),
            };
            throw new ApiError($msg, 400);
        }
        $tmp = (string) ($file['tmp_name'] ?? '');
        if ($tmp === '' || !is_uploaded_file($tmp)) {
            throw new ApiError(Lang::t('Файл не был загружен через форму.'), 400);
        }
        $size = (int) ($file['size'] ?? 0);
        if ($size > 31457280) {
            throw new ApiError(Lang::t('Файл больше 30 МБ загружать нельзя.'), 413);
        }
        $name = basename(str_replace('\\', '/', (string) ($file['name'] ?? '')));
        $name = preg_replace('/\s+/u', '-', $name) ?? $name;
        self::assertName($name);
        $ext = strtolower((string) pathinfo($name, PATHINFO_EXTENSION));
        if ($ext === '' || !in_array($ext, self::UPLOADABLE, true)) {
            throw new ApiError(Lang::t('Загружать можно изображения, шрифты, PDF, аудио, видео и SVG. Для текста используйте создание файла.'), 400);
        }
        $target = $resolved['abs'] . DIRECTORY_SEPARATOR . $name;
        if (file_exists($target)) {
            throw new ApiError(Lang::t('Файл с таким именем уже существует в этой папке.'), 409);
        }
        if (!@move_uploaded_file($tmp, $target)) {
            throw new ApiError(Lang::t('Не удалось сохранить загруженный файл. Проверьте права на папку.'), 500);
        }
        @chmod($target, 0644);
        $rel = ($resolved['rel'] === '' ? '' : $resolved['rel'] . '/') . $name;
        Journal::add('upload', $rel);
        return [
            'path' => $rel,
            'name' => $name,
            'kind' => self::kindOf($name),
            'size' => (int) @filesize($target),
            'mtime' => (int) @filemtime($target),
        ];
    }

    public static function search(string $q): array
    {
        $q = trim($q);
        if ($q === '' || self::charLen($q) < 2) {
            return [];
        }
        $results = [];
        $state = ['scanned' => 0, 'bytes' => 0, 'stop' => false];
        self::walkSearch(Kernel::$root, '', $q, $results, $state);
        return $results;
    }

    private static function walkSearch(string $absDir, string $relDir, string $q, array &$results, array &$state): void
    {
        if ($state['stop']) {
            return;
        }
        $entries = @scandir($absDir, SCANDIR_SORT_NONE);
        if ($entries === false) {
            return;
        }
        $entries = array_values(array_filter($entries, static function (string $n): bool {
            return $n !== '.' && $n !== '..';
        }));
        usort($entries, 'strnatcasecmp');
        foreach ($entries as $name) {
            if ($state['stop']) {
                return;
            }
            $isService = in_array($name, self::SERVICE_FILES, true);
            if (str_starts_with($name, '.') && !$isService) {
                continue;
            }
            $abs = $absDir . DIRECTORY_SEPARATOR . $name;
            $real = realpath($abs);
            if ($real === false || !self::within($real, Kernel::$root)) {
                continue;
            }
            if (self::within($real, Kernel::$cms)) {
                continue;
            }
            $rel = ($relDir === '' ? '' : $relDir . '/') . $name;
            if (is_dir($real)) {
                if ($name === 'node_modules' || str_starts_with($name, '.')) {
                    continue;
                }
                self::walkSearch($real, $rel, $q, $results, $state);
                continue;
            }
            if (!is_file($real) || !self::isEditable($rel)) {
                continue;
            }
            $size = (int) @filesize($real);
            if ($size > self::MAX_SEARCH_FILE) {
                continue;
            }
            $state['scanned']++;
            $state['bytes'] += $size;
            if ($state['scanned'] > 800 || $state['bytes'] > 16777216) {
                $state['stop'] = true;
                break;
            }
            $nameMatch = self::containsText($name, $q);
            $content = @file_get_contents($real);
            if ($content === false) {
                continue;
            }
            $contentMatch = false;
            $snippet = null;
            $kind = self::kindOf($name);
            if (self::isUtf8($content)) {
                $bytePos = self::findText($content, $q);
                if ($bytePos !== null) {
                    $contentMatch = true;
                    $from = max(0, $bytePos - 220);
                    $part = substr($content, $from, 660);
                    if ($from > 0) {
                        $part = preg_replace('/^[\x80-\xBF]+/', '', $part) ?? $part;
                    }
                    $part = self::utf8Clean($part);
                    if ($kind === 'html' || $kind === 'xml' || $kind === 'svg') {
                        $part = html_entity_decode(strip_tags($part), ENT_QUOTES | ENT_HTML5, 'UTF-8');
                    }
                    $part = preg_replace('/\s+/u', ' ', $part) ?? $part;
                    $part = trim($part);
                    if (function_exists('mb_strlen') && mb_strlen($part, 'UTF-8') > 220) {
                        $part = mb_substr($part, 0, 220, 'UTF-8') . '…';
                    }
                    $snippet = ($from > 0 ? '…' : '') . $part . ($from + 660 < strlen($content) ? '…' : '');
                }
            }
            if ($nameMatch || $contentMatch) {
                $results[] = [
                    'path' => $rel,
                    'name' => $name,
                    'kind' => $kind,
                    'match' => $nameMatch ? 'name' : 'content',
                    'snippet' => $snippet,
                ];
                if (count($results) >= 80) {
                    $state['stop'] = true;
                    break;
                }
            }
        }
    }

    private static function containsText(string $haystack, string $needle): bool
    {
        if (function_exists('mb_stripos')) {
            return mb_stripos($haystack, $needle, 0, 'UTF-8') !== false;
        }
        return @preg_match('/' . preg_quote($needle, '/') . '/iu', $haystack) === 1;
    }

    private static function findText(string $haystack, string $needle): ?int
    {
        if (function_exists('mb_stripos')) {
            $pos = mb_stripos($haystack, $needle, 0, 'UTF-8');
            if ($pos === false) {
                return null;
            }
            return strlen(substr($haystack, 0, $pos));
        }
        if (@preg_match('/' . preg_quote($needle, '/') . '/iu', $haystack, $m, PREG_OFFSET_CAPTURE)) {
            return (int) $m[0][1];
        }
        return null;
    }

    public static function collection(string $type): array
    {
        if (!in_array($type, ['pages', 'php', 'media', 'all'], true)) {
            throw new ApiError(Lang::t('Неизвестный тип коллекции.'), 400);
        }
        $items = [];
        $walk = static function (string $absDir, string $relDir) use (&$walk, &$items): void {
            $entries = @scandir($absDir, SCANDIR_SORT_NONE);
            if ($entries === false) {
                return;
            }
            foreach ($entries as $name) {
                if ($name === '.' || $name === '..' || str_starts_with($name, '.')) {
                    continue;
                }
                $abs = $absDir . DIRECTORY_SEPARATOR . $name;
                $real = realpath($abs);
                if ($real === false || !self::within($real, Kernel::$root) || self::within($real, Kernel::$cms)) {
                    continue;
                }
                $rel = ($relDir === '' ? '' : $relDir . '/') . $name;
                if (is_dir($real)) {
                    if ($name !== 'node_modules') {
                        $walk($real, $rel);
                    }
                    continue;
                }
                if (!is_file($real)) {
                    continue;
                }
                $kind = self::kindOf($name);
                $item = [
                    'path' => $rel,
                    'name' => $name,
                    'dir' => $relDir,
                    'kind' => $kind,
                    'editable' => self::isEditable($rel),
                    'size' => (int) @filesize($real),
                    'mtime' => (int) @filemtime($real),
                    'title' => $kind === 'html' ? self::extractTitle($real) : null,
                    'isImage' => false,
                    'w' => null,
                    'h' => null,
                ];
                if ($kind === 'image' || $kind === 'svg') {
                    $item['isImage'] = true;
                    if ($kind === 'image') {
                        $info = @getimagesize($real);
                        if (is_array($info)) {
                            $item['w'] = (int) $info[0];
                            $item['h'] = (int) $info[1];
                        }
                    }
                }
                $items[] = $item;
            }
        };
        $walk(Kernel::$root, '');
        foreach (['.htaccess', '.user.ini'] as $service) {
            $p = Kernel::$root . DIRECTORY_SEPARATOR . $service;
            if (is_file($p)) {
                $items[] = [
                    'path' => $service,
                    'name' => $service,
                    'dir' => '',
                    'kind' => self::kindOf($service),
                    'editable' => self::isEditable($service),
                    'size' => (int) @filesize($p),
                    'mtime' => (int) @filemtime($p),
                    'title' => null,
                    'isImage' => false,
                    'w' => null,
                    'h' => null,
                ];
            }
        }
        $out = array_values(array_filter($items, static function (array $it) use ($type): bool {
            $k = $it['kind'];
            if ($type === 'all') {
                return true;
            }
            if ($type === 'pages') {
                return $k === 'html';
            }
            if ($type === 'php') {
                return $k === 'php';
            }
            if ($type === 'media') {
                return in_array($k, ['image', 'svg', 'font', 'media', 'pdf'], true);
            }
            return false;
        }));
        usort($out, static function (array $a, array $b): int {
            return strnatcasecmp($a['path'], $b['path']);
        });
        $bytes = 0;
        foreach ($out as $it) {
            $bytes += $it['size'];
        }
        return ['type' => $type, 'items' => $out, 'count' => count($out), 'bytes' => $bytes];
    }

    public static function overview(): array
    {
        $stats = [
            'pages' => 0,
            'php' => 0,
            'styles' => 0,
            'scripts' => 0,
            'media' => 0,
            'other' => 0,
            'files' => 0,
            'bytes' => 0,
        ];
        $folders = [];
        $walk = static function (string $absDir, string $relDir, ?string $top) use (&$walk, &$stats, &$folders): void {
            $entries = @scandir($absDir, SCANDIR_SORT_NONE);
            if ($entries === false) {
                return;
            }
            foreach ($entries as $name) {
                if ($name === '.' || $name === '..' || str_starts_with($name, '.')) {
                    continue;
                }
                $abs = $absDir . DIRECTORY_SEPARATOR . $name;
                $real = realpath($abs);
                if ($real === false || !self::within($real, Kernel::$root) || self::within($real, Kernel::$cms)) {
                    continue;
                }
                $rel = ($relDir === '' ? '' : $relDir . '/') . $name;
                if (is_dir($real)) {
                    if ($name === 'node_modules') {
                        continue;
                    }
                    $key = $top ?? $rel;
                    if ($top === null) {
                        $folders[$key] = ['name' => $name, 'path' => $rel, 'count' => 0];
                    }
                    $walk($real, $rel, $key);
                    continue;
                }
                if (!is_file($real)) {
                    continue;
                }
                $size = (int) @filesize($real);
                $kind = self::kindOf($name);
                $stats['files']++;
                $stats['bytes'] += $size;
                if ($kind === 'html') {
                    $stats['pages']++;
                } elseif ($kind === 'php') {
                    $stats['php']++;
                } elseif ($kind === 'css') {
                    $stats['styles']++;
                } elseif ($kind === 'js') {
                    $stats['scripts']++;
                } elseif (in_array($kind, ['image', 'svg', 'font', 'media', 'pdf'], true)) {
                    $stats['media']++;
                } else {
                    $stats['other']++;
                }
                if ($top !== null && isset($folders[$top])) {
                    $folders[$top]['count']++;
                }
            }
        };
        $walk(Kernel::$root, '', null);
        foreach (['.htaccess', '.user.ini'] as $service) {
            $p = Kernel::$root . DIRECTORY_SEPARATOR . $service;
            if (is_file($p)) {
                $stats['files']++;
                $stats['other']++;
                $stats['bytes'] += (int) @filesize($p);
            }
        }
        $folderList = array_values($folders);
        usort($folderList, static function (array $a, array $b): int {
            return $b['count'] <=> $a['count'] ?: strnatcasecmp($a['name'], $b['name']);
        });

        $quick = [];
        foreach (['index.html', 'config.php', 'send.php', 'contacts.php', 'metrics.php', 'robots.txt', 'sitemap.xml', '.htaccess'] as $candidate) {
            $p = Kernel::$root . DIRECTORY_SEPARATOR . $candidate;
            if (is_file($p)) {
                $quick[] = [
                    'path' => $candidate,
                    'name' => $candidate,
                    'kind' => self::kindOf($candidate),
                    'editable' => self::isEditable($candidate),
                    'size' => (int) @filesize($p),
                    'mtime' => (int) @filemtime($p),
                ];
            }
        }
        return [
            'stats' => $stats,
            'folders' => array_slice($folderList, 0, 10),
            'recent' => Journal::recent(10),
            'quick' => $quick,
            'trashCount' => Trash::count(),
            'historyLimit' => Vault::prefs()['history_limit'],
        ];
    }

    public static function bulkMove(array $paths, string $destDir): array
    {
        $items = self::uniqueBulkPaths($paths);
        self::resolveDir($destDir);
        $moved = [];
        $unchanged = 0;
        $errors = [];
        foreach ($items as $rel) {
            $abs = Kernel::$root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
            if (!file_exists($abs)) {
                $errors[] = ['path' => $rel, 'error' => Lang::t('Файл или папка не найдены.')];
                continue;
            }
            try {
                $res = is_dir($abs) ? self::moveFolder($rel, $destDir) : self::moveFile($rel, $destDir);
                if (!empty($res['unchanged'])) {
                    $unchanged++;
                } else {
                    $moved[] = $res['path'];
                }
            } catch (ApiError $e) {
                $errors[] = ['path' => $rel, 'error' => $e->getMessage()];
            }
        }
        return [
            'moved' => count($moved),
            'unchanged' => $unchanged,
            'failed' => count($errors),
            'errors' => array_slice($errors, 0, 50),
        ];
    }

    public static function bulkDelete(array $paths): array
    {
        $items = self::uniqueBulkPaths($paths);
        $deleted = [];
        $errors = [];
        foreach ($items as $rel) {
            $abs = Kernel::$root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
            if (!file_exists($abs)) {
                $errors[] = ['path' => $rel, 'error' => Lang::t('Файл или папка не найдены.')];
                continue;
            }
            try {
                if (is_dir($abs)) {
                    self::deleteFolder($rel);
                } else {
                    self::delete($rel);
                }
                $deleted[] = $rel;
            } catch (ApiError $e) {
                $errors[] = ['path' => $rel, 'error' => $e->getMessage()];
            }
        }
        return [
            'deleted' => count($deleted),
            'failed' => count($errors),
            'errors' => array_slice($errors, 0, 50),
            'trashCount' => Trash::count(),
        ];
    }

    private static function uniqueBulkPaths(array $paths): array
    {
        $out = [];
        foreach ($paths as $p) {
            if (!is_string($p) || trim($p) === '') {
                continue;
            }
            $rel = self::normalize($p);
            if ($rel === '' || in_array($rel, $out, true)) {
                continue;
            }
            $abs = Kernel::$root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
            if (self::within($abs, Kernel::$cms) || self::within(Kernel::$cms, $abs)) {
                continue;
            }
            $out[] = $rel;
            if (count($out) >= self::MAX_BULK_ITEMS) {
                break;
            }
        }
        if (!$out) {
            throw new ApiError(Lang::t('Не выбрано ни одного файла или папки.'), 400);
        }
        return $out;
    }

    public static function downloadZip(string $rel): never
    {
        $rel = self::normalize($rel);
        if ($rel === '') {
            throw new ApiError(Lang::t('Нельзя скачать корневую папку сайта архивом.'), 400);
        }
        $dir = self::resolveDir($rel);
        if (self::within(Kernel::$cms, $dir['abs'])) {
            throw new ApiError(Lang::t('Нельзя скачать папку панели управления.'), 400);
        }
        $folderName = basename($dir['rel']);
        $files = [];
        $dirs = [];
        $totalBytes = 0;
        $walk = static function (string $absDir, string $localDir) use (&$walk, &$files, &$dirs, &$totalBytes): void {
            $entries = @scandir($absDir, SCANDIR_SORT_NONE);
            if ($entries === false) {
                throw new ApiError(Lang::t('Не удалось прочитать папку.'), 500);
            }
            foreach ($entries as $name) {
                if ($name === '.' || $name === '..' || str_starts_with($name, '.') || $name === 'node_modules') {
                    continue;
                }
                $abs = $absDir . DIRECTORY_SEPARATOR . $name;
                $local = $localDir . '/' . $name;
                if (is_link($abs)) {
                    continue;
                }
                if (is_dir($abs)) {
                    $dirs[] = $local;
                    $walk($abs, $local);
                    continue;
                }
                if (!is_file($abs)) {
                    continue;
                }
                if (count($files) >= self::MAX_ZIP_FILES) {
                    throw new ApiError(Lang::t('В папке слишком много файлов для архива (лимит {n}).', ['n' => self::MAX_ZIP_FILES]), 413);
                }
                $size = (int) @filesize($abs);
                $totalBytes += $size;
                if ($totalBytes > self::MAX_ZIP_BYTES) {
                    throw new ApiError(Lang::t('Папка слишком большая для архива (лимит {n} МБ).', ['n' => (int) round(self::MAX_ZIP_BYTES / 1048576)]), 413);
                }
                $files[] = ['abs' => $abs, 'local' => $local];
            }
        };
        $walk($dir['abs'], $folderName);

        $tmp = tempnam(sys_get_temp_dir(), 'slc-zip-');
        if ($tmp === false) {
            throw new ApiError(Lang::t('Не удалось создать временный файл для архива.'), 500);
        }
        @unlink($tmp);
        if (class_exists(\ZipArchive::class)) {
            $zip = new \ZipArchive();
            if ($zip->open($tmp, \ZipArchive::CREATE | \ZipArchive::OVERWRITE) !== true) {
                @unlink($tmp);
                throw new ApiError(Lang::t('Не удалось создать ZIP-архив.'), 500);
            }
            foreach ($dirs as $d) {
                $zip->addEmptyDir($d);
            }
            foreach ($files as $f) {
                $zip->addFile($f['abs'], $f['local']);
            }
            if (!$zip->close()) {
                @unlink($tmp);
                throw new ApiError(Lang::t('Не удалось записать ZIP-архив.'), 500);
            }
        } else {
            self::writeZipStore($tmp, $dirs, $files);
        }
        $size = (int) @filesize($tmp);
        $zipName = $folderName . '.zip';
        $ascii = preg_replace('/[^\x20-\x7E]/', '_', $zipName) ?? 'folder.zip';
        $ascii = str_replace(['"', '\\'], '_', $ascii);
        Journal::add('download-zip', $dir['rel']);
        if (!headers_sent()) {
            header('Content-Type: application/zip');
            header('Content-Length: ' . $size);
            header('Content-Disposition: attachment; filename="' . $ascii . '"; filename*=UTF-8\'\'' . rawurlencode($zipName));
            header('Cache-Control: no-store');
            header('X-Content-Type-Options: nosniff');
        }
        readfile($tmp);
        @unlink($tmp);
        exit;
    }

    private static function writeZipStore(string $tmp, array $dirs, array $files): void
    {
        $fp = @fopen($tmp, 'wb');
        if (!$fp) {
            @unlink($tmp);
            throw new ApiError(Lang::t('Не удалось создать ZIP-архив.'), 500);
        }
        $entries = [];
        $offset = 0;
        $dosTime = static function (int $ts): array {
            $d = getdate($ts ?: time());
            $year = max(1980, min(2107, (int) $d['year']));
            $time = (((int) $d['hours']) << 11) | (((int) $d['minutes']) << 5) | ((int) floor(((int) $d['seconds']) / 2));
            $date = (($year - 1980) << 9) | (((int) $d['mon']) << 5) | ((int) $d['mday']);
            return [$time, $date];
        };
        $write = static function (string $data) use ($fp, &$offset): void {
            $len = strlen($data);
            if ($len === 0) {
                return;
            }
            $written = fwrite($fp, $data);
            if ($written === false || $written < $len) {
                throw new ApiError(Lang::t('Не удалось записать ZIP-архив.'), 500);
            }
            $offset += $len;
        };
        $addDir = static function (string $name) use ($fp, $write, &$offset, &$entries, $dosTime): void {
            $name = rtrim(str_replace('\\', '/', $name), '/') . '/';
            $ts = time();
            [$t, $d] = $dosTime($ts);
            $headOffset = $offset;
            $write(pack('VvvvvvVVVvv', 0x04034b50, 20, 0x0800, 0, $t, $d, 0, 0, 0, strlen($name), 0));
            $write($name);
            $entries[] = ['name' => $name, 'crc' => 0, 'size' => 0, 't' => $t, 'd' => $d, 'offset' => $headOffset, 'dir' => true];
        };
        try {
            foreach ($dirs as $dirName) {
                $addDir((string) $dirName);
            }
            foreach ($files as $f) {
                $abs = (string) $f['abs'];
                $name = ltrim(str_replace('\\', '/', (string) $f['local']), '/');
                $size = (int) @filesize($abs);
                $mtime = (int) @filemtime($abs);
                $crcHex = hash_file('crc32b', $abs);
                $crc = $crcHex === false ? 0 : (int) hexdec($crcHex);
                [$t, $d] = $dosTime($mtime);
                $headOffset = $offset;
                $write(pack('VvvvvvVVVvv', 0x04034b50, 20, 0x0800, 0, $t, $d, $crc & 0xFFFFFFFF, $size, $size, strlen($name), 0));
                $write($name);
                $src = @fopen($abs, 'rb');
                if (!$src) {
                    throw new ApiError(Lang::t('Не удалось прочитать папку.'), 500);
                }
                $copied = stream_copy_to_stream($src, $fp);
                fclose($src);
                if ($copied === false || $copied !== $size) {
                    throw new ApiError(Lang::t('Не удалось записать ZIP-архив.'), 500);
                }
                $offset += $size;
                $entries[] = ['name' => $name, 'crc' => $crc & 0xFFFFFFFF, 'size' => $size, 't' => $t, 'd' => $d, 'offset' => $headOffset, 'dir' => false];
            }
            $cdStart = $offset;
            foreach ($entries as $e) {
                $write(pack(
                    'VvvvvvvVVVvvvvvVV',
                    0x02014b50,
                    20,
                    20,
                    0x0800,
                    0,
                    $e['t'],
                    $e['d'],
                    $e['crc'],
                    $e['size'],
                    $e['size'],
                    strlen($e['name']),
                    0,
                    0,
                    0,
                    0,
                    $e['dir'] ? 0x10 : 0,
                    $e['offset']
                ));
                $write($e['name']);
            }
            $cdSize = $offset - $cdStart;
            $count = count($entries);
            $write(pack('VvvvvVVv', 0x06054b50, 0, 0, $count, $count, $cdSize, $cdStart, 0));
        } finally {
            fclose($fp);
        }
    }

    public static function download(string $rel): never
    {
        $f = self::resolveFile($rel);
        $size = (int) @filesize($f['abs']);
        if ($size > 62914560) {
            throw new ApiError(Lang::t('Файл больше 60 МБ нельзя скачать через панель.'), 413);
        }
        $name = basename($f['rel']);
        $ascii = preg_replace('/[^\x20-\x7E]/', '_', $name) ?? 'file';
        $ascii = str_replace(['"', '\\'], '_', $ascii);
        if (!headers_sent()) {
            header('Content-Type: application/octet-stream');
            header('Content-Length: ' . $size);
            header('Content-Disposition: attachment; filename="' . $ascii . '"; filename*=UTF-8\'\'' . rawurlencode($name));
            header('Cache-Control: no-store');
            header('X-Content-Type-Options: nosniff');
        }
        readfile($f['abs']);
        exit;
    }

    public static function blankHtml(string $title): string
    {
        $title = trim($title) !== '' ? trim($title) : Lang::t('Новая страница');
        $t = htmlspecialchars($title, ENT_QUOTES, 'UTF-8');
        return "<!doctype html>\n<html lang=\"ru\">\n<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <title>{$t}</title>\n  <meta name=\"description\" content=\"\">\n</head>\n<body>\n  <main>\n    <h1>{$t}</h1>\n  </main>\n</body>\n</html>\n";
    }

    public static function blankPhp(): string
    {
        return "<?php\ndeclare(strict_types=1);\n\n";
    }
}
