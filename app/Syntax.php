<?php
declare(strict_types=1);

namespace StaticLite;

final class Syntax
{
    public static function check(string $rel, string $content): void
    {
        $ext = strtolower((string) pathinfo($rel, PATHINFO_EXTENSION));
        if ($ext === 'webmanifest' || $ext === 'json') {
            self::checkJson($content);
            return;
        }
        if ($ext === 'xml' || $ext === 'svg') {
            self::checkXml($content);
            return;
        }
        if ($ext === 'php' || $ext === 'phtml' || $ext === 'inc') {
            self::checkPhp($content);
        }
    }

    private static function checkPhp(string $content): void
    {
        try {
            token_get_all($content, TOKEN_PARSE);
        } catch (\ParseError $e) {
            throw new ApiError(Lang::t('Синтаксическая ошибка PHP (строка {line}): {message}', [
                'line' => $e->getLine(),
                'message' => $e->getMessage(),
            ]), 422);
        } catch (\Throwable $e) {
            throw new ApiError(Lang::t('Не удалось проверить синтаксис PHP: {message}', [
                'message' => $e->getMessage(),
            ]), 422);
        }
    }

    private static function checkJson(string $content): void
    {
        $raw = self::stripBom($content);
        try {
            json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException $e) {
            throw new ApiError(Lang::t('Ошибка в JSON: {message}', [
                'message' => $e->getMessage(),
            ]), 422);
        }
    }

    private static function checkXml(string $content): void
    {
        $raw = self::stripBom($content);
        if (trim($raw) === '') {
            throw new ApiError(Lang::t('XML-файл пуст.'), 422);
        }
        if (!class_exists(\DOMDocument::class) || !function_exists('libxml_use_internal_errors')) {
            return;
        }
        $prev = libxml_use_internal_errors(true);
        libxml_clear_errors();
        try {
            $dom = new \DOMDocument();
            $ok = $dom->loadXML($raw, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
            $errors = libxml_get_errors();
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($prev);
        }
        if ($ok) {
            return;
        }
        $first = $errors ? $errors[0] : null;
        if ($first) {
            throw new ApiError(Lang::t('Ошибка в XML (строка {line}): {message}', [
                'line' => (int) $first->line,
                'message' => trim((string) $first->message),
            ]), 422);
        }
        throw new ApiError(Lang::t('Некорректный XML-файл.'), 422);
    }

    private static function stripBom(string $content): string
    {
        return str_starts_with($content, "\xEF\xBB\xBF") ? substr($content, 3) : $content;
    }
}
