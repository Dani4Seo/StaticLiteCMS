<?php
declare(strict_types=1);

namespace StaticLite;

final class Redirects
{
    private const BEGIN = '# BEGIN StaticLiteCMS redirects';
    private const END = '# END StaticLiteCMS redirects';
    private const MAX_RULES = 200;
    private const CODES = [301, 302, 307, 308];

    public static function all(): array
    {
        $stored = Vault::load('redirects', []);
        $out = [];
        foreach ($stored as $rule) {
            if (!is_array($rule)) {
                continue;
            }
            $from = (string) ($rule['from'] ?? '');
            $to = (string) ($rule['to'] ?? '');
            if ($from === '' || $to === '') {
                continue;
            }
            $code = (int) ($rule['code'] ?? 301);
            if (!in_array($code, self::CODES, true)) {
                $code = 301;
            }
            $out[] = ['from' => $from, 'to' => $to, 'code' => $code];
        }
        return $out;
    }

    public static function info(): array
    {
        $file = self::htaccessPath();
        $exists = is_file($file);
        $writable = $exists ? is_writable($file) : is_writable(Kernel::$root);
        $content = $exists ? (string) @file_get_contents($file) : '';
        $warnings = [];
        if ($exists && !$writable) {
            $warnings[] = Lang::t('Файл .htaccess недоступен для записи. Проверьте права доступа.');
        } elseif (!$exists && !$writable) {
            $warnings[] = Lang::t('Корень сайта недоступен для записи: нельзя создать .htaccess.');
        }
        return [
            'rules' => self::all(),
            'htaccess' => [
                'exists' => $exists,
                'writable' => $writable,
                'managed' => $exists && str_contains($content, self::BEGIN),
            ],
            'warnings' => $warnings,
        ];
    }

    public static function save(array $rules): array
    {
        if (count($rules) > self::MAX_RULES) {
            throw new ApiError(Lang::t('Слишком много редиректов (максимум {n}).', ['n' => self::MAX_RULES]), 400);
        }
        $clean = [];
        $seen = [];
        foreach ($rules as $rule) {
            if (!is_array($rule)) {
                throw new ApiError(Lang::t('Некорректные данные редиректа.'), 400);
            }
            $from = self::normalizeFrom((string) ($rule['from'] ?? ''));
            $to = self::normalizeTo((string) ($rule['to'] ?? ''));
            $code = (int) ($rule['code'] ?? 301);
            if (!in_array($code, self::CODES, true)) {
                $code = 301;
            }
            if (isset($seen[$from])) {
                throw new ApiError(Lang::t('Правило для {from} уже есть.', ['from' => $from]), 409);
            }
            if ($from === $to) {
                throw new ApiError(Lang::t('Адрес назначения совпадает с исходным: {from}', ['from' => $from]), 400);
            }
            $seen[$from] = true;
            $clean[] = ['from' => $from, 'to' => $to, 'code' => $code];
        }
        self::writeHtaccess($clean);
        Vault::store('redirects', $clean);
        Journal::add('redirects', (string) count($clean));
        $status = self::info();
        $status['rules'] = $clean;
        return $status;
    }

    private static function htaccessPath(): string
    {
        return Kernel::$root . DIRECTORY_SEPARATOR . '.htaccess';
    }

    private static function normalizeFrom(string $from): string
    {
        $from = trim($from);
        if ($from === '') {
            throw new ApiError(Lang::t('Укажите путь, с которого перенаправлять.'), 400);
        }
        if (preg_match('~[\x00-\x20\x7f]~', $from)) {
            throw new ApiError(Lang::t('Путь «откуда» не должен содержать пробелы и управляющие символы.'), 400);
        }
        if (str_contains($from, '?') || str_contains($from, '#') || str_contains($from, '\\')) {
            throw new ApiError(Lang::t('Путь «откуда» указывается без ?, # и обратных слешей.'), 400);
        }
        if ($from[0] !== '/') {
            $from = '/' . $from;
        }
        $from = (string) preg_replace('~/{2,}~', '/', $from);
        if ($from === '/') {
            throw new ApiError(Lang::t('Нельзя перенаправлять главную страницу сайта целиком.'), 400);
        }
        if (str_contains($from, '..')) {
            throw new ApiError(Lang::t('Путь не должен содержать «..».'), 400);
        }
        if (strlen($from) > 500) {
            throw new ApiError(Lang::t('Слишком длинный путь редиректа.'), 400);
        }
        return $from;
    }

    private static function normalizeTo(string $to): string
    {
        $to = trim($to);
        if ($to === '') {
            throw new ApiError(Lang::t('Укажите адрес, куда перенаправлять.'), 400);
        }
        if (preg_match('~[\x00-\x20\x7f"\\\\#$]~', $to)) {
            throw new ApiError(Lang::t('Адрес назначения содержит недопустимые символы (пробелы, #, кавычки, $ или \\).'), 400);
        }
        if (preg_match('~^(https?://|/)[^\s]*$~i', $to) !== 1 || str_starts_with($to, '//')) {
            throw new ApiError(Lang::t('Адрес назначения должен начинаться с / или http(s)://.'), 400);
        }
        if (strlen($to) > 2000) {
            throw new ApiError(Lang::t('Слишком длинный адрес назначения.'), 400);
        }
        return $to;
    }

    private static function ruleLine(array $rule): string
    {
        $path = trim((string) $rule['from'], '/');
        $pattern = '^' . preg_quote($path, '~') . '/?$';
        return '    RewriteRule ' . $pattern . ' ' . $rule['to'] . ' [R=' . (int) $rule['code'] . ',L]';
    }

    private static function writeHtaccess(array $rules): void
    {
        $file = self::htaccessPath();
        $exists = file_exists($file);
        if ($exists && is_link($file)) {
            throw new ApiError(Lang::t('Файл .htaccess является символической ссылкой — запись запрещена.'), 400);
        }
        if ($exists && !is_file($file)) {
            throw new ApiError(Lang::t('На месте .htaccess находится папка — запись невозможна.'), 500);
        }
        $raw = $exists ? @file_get_contents($file) : '';
        if ($raw === false) {
            throw new ApiError(Lang::t('Не удалось прочитать .htaccess.'), 500);
        }
        $raw = (string) preg_replace('/^\xEF\xBB\xBF/', '', $raw);
        $eol = str_contains($raw, "\r\n") ? "\r\n" : "\n";
        $pattern = '~' . preg_quote(self::BEGIN, '~') . '\r?\n.*?' . preg_quote(self::END, '~') . '(?:\r?\n)?~s';
        $hadBlock = preg_match($pattern, $raw) === 1;
        $rest = $hadBlock ? (string) preg_replace($pattern, '', $raw, 1) : $raw;
        $rest = ltrim($rest, "\r\n");
        $block = '';
        if ($rules) {
            $lines = [
                self::BEGIN,
                '# Managed by StaticLiteCMS (panel: Redirects). Edits inside this block are overwritten.',
                '<IfModule mod_rewrite.c>',
                '    RewriteEngine On',
            ];
            foreach ($rules as $rule) {
                $lines[] = self::ruleLine($rule);
            }
            $lines[] = '</IfModule>';
            $lines[] = self::END;
            $block = implode($eol, $lines) . $eol;
        }
        $new = $block;
        if ($rest !== '') {
            $new .= ($new !== '' ? $eol : '') . $rest;
        }
        if ($new === '') {
            if ($exists) {
                if (!@unlink($file)) {
                    throw new ApiError(Lang::t('Не удалось очистить .htaccess. Проверьте права доступа.'), 500);
                }
            }
            return;
        }
        $dir = dirname($file);
        if (!is_writable($dir) || ($exists && !is_writable($file))) {
            throw new ApiError(Lang::t('Файл .htaccess недоступен для записи. Проверьте права доступа.'), 500);
        }
        $tmp = $file . '.slc-' . bin2hex(random_bytes(4)) . '.tmp';
        if (@file_put_contents($tmp, $new, LOCK_EX) === false) {
            throw new ApiError(Lang::t('Не удалось записать .htaccess. Проверьте права доступа.'), 500);
        }
        $mode = 0644;
        if ($exists) {
            $perm = @fileperms($file);
            if ($perm !== false) {
                $mode = $perm & 0777;
            }
        }
        @chmod($tmp, $mode);
        if (!@rename($tmp, $file)) {
            @unlink($tmp);
            throw new ApiError(Lang::t('Не удалось записать .htaccess. Проверьте права доступа.'), 500);
        }
        clearstatcache(true, $file);
    }
}
