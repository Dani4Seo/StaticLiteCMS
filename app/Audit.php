<?php
declare(strict_types=1);

namespace StaticLite;

final class Audit
{
    private const MAX_FILES = 3000;
    private const MAX_FILE_BYTES = 4194304;

    public static function scan(): array
    {
        $root = Kernel::$root;
        $cms = Kernel::$cms;
        $files = [];
        self::collect($root, '', $root, $cms, $files);

        $pages = [];
        $issues = [];
        $truncated = false;

        foreach ($files as $rel) {
            if (count($pages) >= self::MAX_FILES) {
                $truncated = true;
                break;
            }
            $abs = $root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
            if (!is_file($abs) || (int) @filesize($abs) > self::MAX_FILE_BYTES) {
                continue;
            }
            $name = strtolower(basename($rel));
            if ($name === '404.html' || $name === '404.htm') {
                continue;
            }
            $html = @file_get_contents($abs);
            if ($html === false) {
                continue;
            }
            $pages[] = self::scanPage($rel, $html, $issues);
        }

        self::checkDuplicateTitles($pages, $issues);

        $sitemapRel = 'sitemap.xml';
        $sitemapAbs = $root . DIRECTORY_SEPARATOR . $sitemapRel;
        $sitemapUrls = [];
        if (is_file($sitemapAbs)) {
            $xml = @file_get_contents($sitemapAbs);
            if (is_string($xml) && preg_match_all('~<loc\b[^>]*>(.*?)</loc\s*>~is', $xml, $m)) {
                foreach ($m[1] as $loc) {
                    $loc = trim(html_entity_decode((string) $loc, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
                    $path = parse_url($loc, PHP_URL_PATH);
                    if (!is_string($path) || $path === '') {
                        $path = '/';
                    }
                    $sitemapUrls[self::routeKey($path)] = true;
                }
            }
        }
        if (!$sitemapUrls) {
            $issues[] = [
                'source' => $sitemapRel,
                'line' => 1,
                'kind' => 'sitemap_missing',
                'value' => '',
                'detail' => '',
                'related' => [],
            ];
        } else {
            foreach ($pages as $page) {
                if (!empty($page['noindex'])) {
                    continue;
                }
                $route = self::pageRoute($page['path']);
                if (!isset($sitemapUrls[self::routeKey($route)])) {
                    $issues[] = [
                        'source' => $page['path'],
                        'line' => 1,
                        'kind' => 'not_in_sitemap',
                        'value' => $route,
                        'detail' => '',
                        'related' => [],
                    ];
                }
            }
        }

        try {
            $links = Links::scan();
            foreach ($links['issues'] ?? [] as $item) {
                if (($item['reason'] ?? '') !== 'anchor') {
                    continue;
                }
                $anchor = (string) ($item['anchor'] ?? '');
                $issues[] = [
                    'source' => (string) ($item['source'] ?? ''),
                    'line' => (int) ($item['line'] ?? 1),
                    'kind' => 'anchor',
                    'value' => (string) ($item['value'] ?? ('#' . $anchor)),
                    'detail' => (string) ($item['target'] ?? '') . ($anchor !== '' ? '#' . $anchor : ''),
                    'related' => [],
                ];
            }
        } catch (\Throwable $e) {
            // Аудит страниц не должен падать из-за проверки якорей.
        }

        usort($issues, static function (array $a, array $b): int {
            return strnatcasecmp((string) $a['source'], (string) $b['source'])
                ?: ((int) $a['line'] <=> (int) $b['line'])
                ?: strcmp((string) $a['kind'], (string) $b['kind']);
        });

        $counts = array_count_values(array_map(static fn(array $x): string => (string) $x['kind'], $issues));
        $sources = [];
        foreach ($issues as $item) {
            if ($item['source'] !== $sitemapRel) {
                $sources[$item['source']] = true;
            }
        }
        $h1Count = (int) ($counts['h1_missing'] ?? 0) + (int) ($counts['h1_multiple'] ?? 0);
        $titleMissing = (int) ($counts['title_missing'] ?? 0);
        $descMissing = (int) ($counts['description_missing'] ?? 0);

        return [
            'summary' => [
                'pages' => count($pages),
                'issues' => count($issues),
                'pagesWithIssues' => count($sources),
                'title_missing' => $titleMissing,
                'description_missing' => $descMissing,
                'h1' => $h1Count,
                'alt' => (int) ($counts['alt_missing'] ?? 0),
                'duplicates' => (int) ($counts['duplicate_title'] ?? 0),
                'noindex' => (int) ($counts['noindex'] ?? 0),
                'canonical' => (int) ($counts['canonical_missing'] ?? 0),
                'og' => (int) ($counts['og_missing'] ?? 0),
                'sitemap' => (int) ($counts['not_in_sitemap'] ?? 0),
                'anchors' => (int) ($counts['anchor'] ?? 0),
                'sitemapExists' => $sitemapUrls !== [],
                'sitemapUrls' => count($sitemapUrls),
                'truncated' => $truncated,
            ],
            'issues' => $issues,
            'scannedAt' => time(),
        ];
    }

    private static function collect(string $root, string $relDir, string $rootAbs, string $cmsAbs, array &$out): void
    {
        $absDir = $rootAbs . ($relDir === '' ? '' : DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relDir));
        $entries = @scandir($absDir, SCANDIR_SORT_NONE);
        if ($entries === false) {
            return;
        }
        foreach ($entries as $name) {
            if ($name === '.' || $name === '..' || str_starts_with($name, '.') || $name === 'node_modules') {
                continue;
            }
            $abs = $absDir . DIRECTORY_SEPARATOR . $name;
            if (is_link($abs)) {
                continue;
            }
            $real = realpath($abs);
            if ($real === false || !self::within($real, $rootAbs) || self::within($real, $cmsAbs)) {
                continue;
            }
            $rel = ($relDir === '' ? '' : $relDir . '/') . $name;
            if (is_dir($real)) {
                self::collect($root, $rel, $rootAbs, $cmsAbs, $out);
                continue;
            }
            $ext = strtolower((string) pathinfo($name, PATHINFO_EXTENSION));
            if ($ext === 'html' || $ext === 'htm') {
                $out[] = $rel;
            }
        }
    }

    private static function scanPage(string $rel, string $html, array &$issues): array
    {
        $clean = (string) preg_replace_callback('/<!--[\s\S]*?-->/', static function (array $m): string {
            return (string) preg_replace('/[^\n]/', ' ', $m[0]);
        }, $html);

        $title = '';
        $titleLine = 1;
        if (preg_match('/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i', $clean, $tm, PREG_OFFSET_CAPTURE)) {
            $titleLine = self::lineAt($clean, (int) $tm[0][1]);
            $title = self::text($tm[1][0]);
        }
        if ($title === '') {
            $issues[] = self::issue($rel, $titleLine, 'title_missing', '', '');
        }

        $description = '';
        $robots = '';
        $og = [];
        $canonical = false;
        if (preg_match_all('/<meta\b((?:[^>"\']|"[^"]*"|\'[^\']*\')*)>/is', $clean, $metas, PREG_SET_ORDER | PREG_OFFSET_CAPTURE)) {
            foreach ($metas as $meta) {
                $attrs = self::parseAttrs((string) $meta[1][0]);
                $name = strtolower(trim((string) ($attrs['name'] ?? '')));
                $property = strtolower(trim((string) ($attrs['property'] ?? '')));
                $content = (string) ($attrs['content'] ?? '');
                if ($name === 'description' && $description === '') {
                    $description = self::text($content);
                } elseif ($name === 'robots') {
                    $robots .= ($robots === '' ? '' : ' ') . $content;
                } elseif (str_starts_with($property, 'og:')) {
                    if (!isset($og[$property]) && trim($content) !== '') {
                        $og[$property] = trim($content);
                    }
                }
            }
        }
        if ($description === '') {
            $issues[] = self::issue($rel, 1, 'description_missing', '', '');
        }

        if (preg_match_all('/<link\b((?:[^>"\']|"[^"]*"|\'[^\']*\')*)>/is', $clean, $links, PREG_SET_ORDER)) {
            foreach ($links as $link) {
                $attrs = self::parseAttrs((string) $link[1]);
                $rels = preg_split('/\s+/', strtolower(trim((string) ($attrs['rel'] ?? '')))) ?: [];
                if (in_array('canonical', $rels, true) && trim((string) ($attrs['href'] ?? '')) !== '') {
                    $canonical = true;
                    break;
                }
            }
        }
        if (!$canonical) {
            $issues[] = self::issue($rel, 1, 'canonical_missing', '', '');
        }

        $requiredOg = ['og:title', 'og:description', 'og:image', 'og:url'];
        $missingOg = [];
        foreach ($requiredOg as $prop) {
            if (!isset($og[$prop])) {
                $missingOg[] = $prop;
            }
        }
        if ($missingOg) {
            $issues[] = self::issue($rel, 1, 'og_missing', implode(', ', $missingOg), '');
        }

        $noindex = (bool) preg_match('/\bnoindex\b/i', $robots);
        if ($noindex) {
            $issues[] = self::issue($rel, 1, 'noindex', trim($robots), '');
        }

        $h1Count = preg_match_all('/<h1\b[^>]*>/i', $clean, $h1m, PREG_OFFSET_CAPTURE);
        if (!$h1Count) {
            $issues[] = self::issue($rel, 1, 'h1_missing', '', '');
        } elseif ($h1Count > 1) {
            $issues[] = self::issue($rel, self::lineAt($clean, (int) $h1m[0][0][1]), 'h1_multiple', (string) $h1Count, '');
        }

        $missingAlt = 0;
        $firstAltSrc = '';
        $firstAltLine = 1;
        if (preg_match_all('/<img\b((?:[^>"\']|"[^"]*"|\'[^\']*\')*)>/is', $clean, $imgs, PREG_SET_ORDER | PREG_OFFSET_CAPTURE)) {
            foreach ($imgs as $img) {
                $attrs = self::parseAttrs((string) $img[1][0]);
                if (!array_key_exists('alt', $attrs)) {
                    $missingAlt++;
                    if ($firstAltSrc === '') {
                        $firstAltSrc = (string) ($attrs['src'] ?? '');
                        $firstAltLine = self::lineAt($clean, (int) $img[0][1]);
                    }
                }
            }
        }
        if ($missingAlt > 0) {
            $issues[] = self::issue($rel, $firstAltLine, 'alt_missing', (string) $missingAlt, $firstAltSrc);
        }

        return [
            'path' => $rel,
            'title' => $title,
            'titleLine' => $titleLine,
            'noindex' => $noindex,
        ];
    }

    private static function checkDuplicateTitles(array $pages, array &$issues): void
    {
        $groups = [];
        foreach ($pages as $page) {
            if (!empty($page['noindex']) || $page['title'] === '') {
                continue;
            }
            $key = self::text($page['title']);
            if (function_exists('mb_strtolower')) {
                $key = mb_strtolower($key, 'UTF-8');
            } else {
                $key = strtolower($key);
            }
            $groups[$key][] = $page;
        }
        foreach ($groups as $group) {
            if (count($group) < 2) {
                continue;
            }
            $paths = array_map(static fn(array $p): string => $p['path'], $group);
            foreach ($group as $page) {
                $related = array_values(array_filter($paths, static fn(string $p): bool => $p !== $page['path']));
                $issues[] = [
                    'source' => $page['path'],
                    'line' => (int) $page['titleLine'],
                    'kind' => 'duplicate_title',
                    'value' => $page['title'],
                    'detail' => '',
                    'related' => $related,
                ];
            }
        }
    }

    private static function issue(string $rel, int $line, string $kind, string $value, string $detail): array
    {
        return [
            'source' => $rel,
            'line' => max(1, $line),
            'kind' => $kind,
            'value' => $value,
            'detail' => $detail,
            'related' => [],
        ];
    }

    private static function parseAttrs(string $attrText): array
    {
        $attrs = [];
        if (preg_match_all('/([a-zA-Z_:][a-zA-Z0-9_:.-]*)\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s"\'>]+))/', $attrText, $matches, PREG_SET_ORDER)) {
            foreach ($matches as $m) {
                $name = strtolower((string) $m[1]);
                $val = $m[2] ?? '';
                if ($val === '' && isset($m[3]) && $m[3] !== '') {
                    $val = $m[3];
                }
                if ($val === '' && isset($m[4]) && $m[4] !== '') {
                    $val = $m[4];
                }
                $attrs[$name] = html_entity_decode((string) $val, ENT_QUOTES | ENT_HTML5, 'UTF-8');
            }
        }
        return $attrs;
    }

    private static function text(string $value): string
    {
        $value = html_entity_decode(strip_tags($value), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $value = preg_replace('/\s+/u', ' ', $value) ?? $value;
        return trim($value);
    }

    private static function lineAt(string $html, int $offset): int
    {
        return substr_count(substr($html, 0, max(0, $offset)), "\n") + 1;
    }

    private static function pageRoute(string $rel): string
    {
        $rel = str_replace('\\', '/', $rel);
        if ($rel === 'index.html' || $rel === 'index.htm') {
            return '/';
        }
        if (preg_match('~(^|/)index\.html?$~i', $rel)) {
            $prefix = (string) preg_replace('~index\.html?$~i', '', $rel);
            return '/' . $prefix;
        }
        return '/' . $rel;
    }

    private static function routeKey(string $path): string
    {
        $path = rawurldecode($path);
        $path = (string) preg_replace('~/{2,}~', '/', $path);
        if ($path === '' || $path[0] !== '/') {
            $path = '/' . $path;
        }
        if (preg_match('~(?:^|/)index\.html?$~i', $path)) {
            $path = (string) preg_replace('~index\.html?$~i', '', $path);
        } elseif (preg_match('~\.html?$~i', $path)) {
            $path = (string) preg_replace('~\.html?$~i', '', $path);
        }
        $path = rtrim($path, '/');
        return $path === '' ? '/' : $path;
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
}
