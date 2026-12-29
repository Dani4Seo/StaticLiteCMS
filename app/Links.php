<?php
declare(strict_types=1);

namespace StaticLite;

final class Links
{
    private const MAX_FILES = 4000;
    private const MAX_FILE_BYTES = 4194304;
    private const MAX_REFS = 60000;

    private static string $root = '';
    private static string $cms = '';
    private static array $dirCache = [];
    private static array $idCache = [];
    private static ?array $redirectMap = null;

    public static function scan(): array
    {
        self::$root = Kernel::$root;
        self::$cms = Kernel::$cms;
        self::$dirCache = [];
        self::$idCache = [];
        self::$redirectMap = null;

        $files = [];
        self::collect(Kernel::$root, '', $files);

        $pages = 0;
        $styles = 0;
        $refs = 0;
        $issues = [];
        $seen = [];
        $truncated = false;

        foreach ($files as $rel) {
            if ($pages + $styles >= self::MAX_FILES || $refs >= self::MAX_REFS) {
                $truncated = true;
                break;
            }
            $abs = self::$root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
            if (!is_file($abs) || (int) @filesize($abs) > self::MAX_FILE_BYTES) {
                continue;
            }
            $ext = strtolower((string) pathinfo($rel, PATHINFO_EXTENSION));
            $content = @file_get_contents($abs);
            if ($content === false) {
                continue;
            }
            if ($ext === 'html' || $ext === 'htm') {
                $pages++;
                self::scanHtml($rel, $content, $issues, $seen, $refs);
            } elseif ($ext === 'css') {
                $styles++;
                self::scanCss($rel, $content, $issues, $seen, $refs);
            }
        }

        usort($issues, static function (array $a, array $b): int {
            return strnatcasecmp((string) $a['source'], (string) $b['source'])
                ?: ((int) $a['line'] <=> (int) $b['line'])
                ?: strcmp((string) $a['value'], (string) $b['value']);
        });

        $missing = 0;
        $anchors = 0;
        $redirectedCount = 0;
        foreach ($issues as $issue) {
            if (($issue['reason'] ?? '') === 'anchor') {
                $anchors++;
            } else {
                $missing++;
                if (!empty($issue['redirected'])) {
                    $redirectedCount++;
                }
            }
        }

        return [
            'summary' => [
                'pages' => $pages,
                'styles' => $styles,
                'refs' => $refs,
                'issues' => count($issues),
                'missing' => $missing,
                'redirected' => $redirectedCount,
                'anchors' => $anchors,
                'truncated' => $truncated,
            ],
            'issues' => $issues,
            'scannedAt' => time(),
        ];
    }

    private static function collect(string $absDir, string $relDir, array &$out): void
    {
        $entries = @scandir($absDir, SCANDIR_SORT_NONE);
        if ($entries === false) {
            return;
        }
        foreach ($entries as $name) {
            if ($name === '.' || $name === '..' || str_starts_with($name, '.')) {
                continue;
            }
            if ($name === 'node_modules') {
                continue;
            }
            $abs = $absDir . DIRECTORY_SEPARATOR . $name;
            if (is_link($abs)) {
                continue;
            }
            $real = realpath($abs);
            if ($real === false || !self::within($real, self::$root) || self::within($real, self::$cms)) {
                continue;
            }
            $rel = ($relDir === '' ? '' : $relDir . '/') . $name;
            if (is_dir($real)) {
                self::collect($real, $rel, $out);
                continue;
            }
            if (!is_file($real)) {
                continue;
            }
            $ext = strtolower((string) pathinfo($name, PATHINFO_EXTENSION));
            if ($ext === 'html' || $ext === 'htm' || $ext === 'css') {
                $out[] = $rel;
            }
        }
    }

    private static function scanHtml(string $rel, string $html, array &$issues, array &$seen, int &$refs): void
    {
        $dir = dirname($rel);
        if ($dir === '.') {
            $dir = '';
        }

        $clean = (string) preg_replace_callback('/<!--[\s\S]*?-->/', static function (array $m): string {
            return str_repeat("\n", substr_count($m[0], "\n"));
        }, $html);

        if (preg_match_all('/<style\b[^>]*>([\s\S]*?)<\/style\s*>/i', $clean, $styleMatches, PREG_OFFSET_CAPTURE | PREG_SET_ORDER)) {
            foreach ($styleMatches as $sm) {
                $css = (string) $sm[1][0];
                $offset = (int) $sm[1][1];
                $line = substr_count(substr($clean, 0, $offset), "\n") + 1;
                self::scanCssText($rel, $dir, $css, $line, $issues, $seen, $refs);
            }
        }

        $forTags = (string) preg_replace_callback('/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>/i', static function (array $m): string {
            return '<' . $m[1] . $m[2] . '>' . str_repeat("\n", substr_count($m[3], "\n")) . '</' . $m[1] . '>';
        }, $clean);

        if (preg_match_all('/<([a-zA-Z][a-zA-Z0-9:-]*)((?:[^>"\']|"[^"]*"|\'[^\']*\')*)>/s', $forTags, $tags, PREG_OFFSET_CAPTURE | PREG_SET_ORDER)) {
            foreach ($tags as $tagMatch) {
                if ($refs >= self::MAX_REFS) {
                    break;
                }
                $tag = strtolower((string) $tagMatch[1][0]);
                $attrText = (string) $tagMatch[2][0];
                $attrs = self::parseAttrs($attrText);
                $line = substr_count(substr($forTags, 0, (int) $tagMatch[0][1]), "\n") + 1;

                if (!empty($attrs['style'])) {
                    self::scanCssText($rel, $dir, (string) $attrs['style'], $line, $issues, $seen, $refs);
                }

                $specs = [];
                if ($tag === 'a' || $tag === 'area') {
                    if (isset($attrs['href'])) {
                        $specs[] = ['link', 'href', $attrs['href']];
                    }
                } elseif ($tag === 'link') {
                    if (isset($attrs['href'])) {
                        $relAttr = strtolower((string) ($attrs['rel'] ?? ''));
                        $kind = str_contains($relAttr, 'stylesheet') ? 'style' : (str_contains($relAttr, 'icon') ? 'image' : 'link');
                        $specs[] = [$kind, 'href', $attrs['href']];
                    }
                } elseif ($tag === 'script') {
                    if (isset($attrs['src'])) {
                        $specs[] = ['script', 'src', $attrs['src']];
                    }
                } elseif ($tag === 'img') {
                    if (isset($attrs['src'])) {
                        $specs[] = ['image', 'src', $attrs['src']];
                    }
                    if (isset($attrs['srcset'])) {
                        foreach (self::srcsetCandidates((string) $attrs['srcset']) as $candidate) {
                            $specs[] = ['image', 'srcset', $candidate];
                        }
                    }
                } elseif ($tag === 'source') {
                    foreach (['src', 'srcset'] as $attrName) {
                        if (!isset($attrs[$attrName])) {
                            continue;
                        }
                        if ($attrName === 'srcset') {
                            foreach (self::srcsetCandidates((string) $attrs[$attrName]) as $candidate) {
                                $specs[] = ['media', 'srcset', $candidate];
                            }
                        } else {
                            $specs[] = ['media', 'src', $attrs[$attrName]];
                        }
                    }
                } elseif ($tag === 'video' || $tag === 'audio') {
                    foreach (['src', 'poster'] as $attrName) {
                        if (isset($attrs[$attrName])) {
                            $specs[] = ['media', $attrName, $attrs[$attrName]];
                        }
                    }
                } elseif ($tag === 'iframe') {
                    if (isset($attrs['src'])) {
                        $specs[] = ['frame', 'src', $attrs['src']];
                    }
                } elseif ($tag === 'embed') {
                    if (isset($attrs['src'])) {
                        $specs[] = ['media', 'src', $attrs['src']];
                    }
                } elseif ($tag === 'object') {
                    if (isset($attrs['data'])) {
                        $specs[] = ['media', 'data', $attrs['data']];
                    }
                } elseif ($tag === 'form') {
                    if (isset($attrs['action'])) {
                        $specs[] = ['form', 'action', $attrs['action']];
                    }
                } elseif ($tag === 'meta') {
                    $key = strtolower((string) ($attrs['property'] ?? $attrs['name'] ?? ''));
                    if (($key === 'og:image' || $key === 'twitter:image') && isset($attrs['content'])) {
                        $specs[] = ['image', 'content', $attrs['content']];
                    }
                }

                foreach ($specs as $spec) {
                    self::checkRef($rel, $line, $spec[0], $spec[1], (string) $spec[2], $dir, $issues, $seen, $refs);
                }
            }
        }
    }

    private static function scanCss(string $rel, string $css, array &$issues, array &$seen, int &$refs): void
    {
        $dir = dirname($rel);
        if ($dir === '.') {
            $dir = '';
        }
        self::scanCssText($rel, $dir, $css, 1, $issues, $seen, $refs);
    }

    private static function scanCssText(string $sourceRel, string $baseDir, string $css, int $startLine, array &$issues, array &$seen, int &$refs): void
    {
        if (trim($css) === '' || $refs >= self::MAX_REFS) {
            return;
        }
        $clean = (string) preg_replace_callback('/\/\*[\s\S]*?\*\//', static function (array $m): string {
            return str_repeat("\n", substr_count($m[0], "\n"));
        }, $css);

        if (preg_match_all('/url\(\s*(?:"([^"]*)"|\'([^\']*)\'|([^)\s"\']+))\s*\)/i', $clean, $urls, PREG_OFFSET_CAPTURE | PREG_SET_ORDER)) {
            foreach ($urls as $u) {
                if ($refs >= self::MAX_REFS) {
                    break;
                }
                $raw = '';
                if (isset($u[1]) && $u[1][0] !== '') {
                    $raw = $u[1][0];
                } elseif (isset($u[2]) && $u[2][0] !== '') {
                    $raw = $u[2][0];
                } elseif (isset($u[3]) && $u[3][0] !== '') {
                    $raw = $u[3][0];
                }
                if ($raw === '') {
                    continue;
                }
                $line = $startLine + substr_count(substr($clean, 0, (int) $u[0][1]), "\n");
                self::checkRef($sourceRel, $line, 'css', 'url', $raw, $baseDir, $issues, $seen, $refs);
            }
        }

        if (preg_match_all('/@import\s+["\']([^"\']+)["\']/i', $clean, $imports, PREG_OFFSET_CAPTURE | PREG_SET_ORDER)) {
            foreach ($imports as $im) {
                if ($refs >= self::MAX_REFS) {
                    break;
                }
                $line = $startLine + substr_count(substr($clean, 0, (int) $im[0][1]), "\n");
                self::checkRef($sourceRel, $line, 'css', 'import', (string) $im[1][0], $baseDir, $issues, $seen, $refs);
            }
        }
    }

    private static function checkRef(string $sourceRel, int $line, string $kind, string $attr, string $raw, string $baseDir, array &$issues, array &$seen, int &$refs): void
    {
        $raw = trim($raw);
        if ($raw === '') {
            return;
        }
        $refs++;
        $value = trim(html_entity_decode($raw, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
        if ($value === '' || $value === '#') {
            return;
        }

        $sourceIsHtml = (bool) preg_match('/\.html?$/i', $sourceRel);
        $path = '';
        $fragment = '';
        $isAbsolutePath = false;

        if (str_starts_with($value, '#')) {
            if (!$sourceIsHtml) {
                return;
            }
            $fragment = rawurldecode(substr($value, 1));
            $path = '';
        } elseif (str_starts_with($value, '//')) {
            $parsed = parse_url('https:' . $value);
            if (!is_array($parsed) || !self::isSameHost((string) ($parsed['host'] ?? ''))) {
                return;
            }
            $path = (string) ($parsed['path'] ?? '/');
            $fragment = rawurldecode((string) ($parsed['fragment'] ?? ''));
            $isAbsolutePath = true;
        } elseif (preg_match('/^([a-zA-Z][a-zA-Z0-9+.-]*):/', $value, $sm)) {
            $scheme = strtolower($sm[1]);
            if ($scheme !== 'http' && $scheme !== 'https') {
                return;
            }
            $parsed = parse_url($value);
            if (!is_array($parsed) || !self::isSameHost((string) ($parsed['host'] ?? ''))) {
                return;
            }
            $path = (string) ($parsed['path'] ?? '/');
            $fragment = rawurldecode((string) ($parsed['fragment'] ?? ''));
            $isAbsolutePath = true;
        } else {
            $hashPos = strpos($value, '#');
            if ($hashPos !== false) {
                $fragment = rawurldecode(substr($value, $hashPos + 1));
                $value = substr($value, 0, $hashPos);
            }
            $queryPos = strpos($value, '?');
            if ($queryPos !== false) {
                $value = substr($value, 0, $queryPos);
            }
            if ($value === '') {
                if ($fragment !== '' && $sourceIsHtml) {
                    self::checkTarget($sourceRel, $line, $kind, $attr, $raw, $sourceRel, $fragment, $issues, $seen);
                }
                return;
            }
            $path = $value;
        }

        if ($path === '') {
            if ($fragment !== '' && $sourceIsHtml) {
                self::checkTarget($sourceRel, $line, $kind, $attr, $raw, $sourceRel, $fragment, $issues, $seen);
            }
            return;
        }

        $path = rawurldecode($path);
        if (str_contains($path, "\0")) {
            return;
        }
        $hadSlash = str_ends_with($path, '/');
        if (!$isAbsolutePath && !str_starts_with($path, '/')) {
            $path = ($baseDir === '' ? '' : $baseDir . '/') . $path;
        }
        $segments = [];
        foreach (explode('/', str_replace('\\', '/', $path)) as $seg) {
            if ($seg === '' || $seg === '.') {
                continue;
            }
            if ($seg === '..') {
                if (!$segments) {
                    self::addIssue($issues, $seen, [
                        'source' => $sourceRel,
                        'line' => $line,
                        'kind' => $kind,
                        'attr' => $attr,
                        'value' => $raw,
                        'target' => $path,
                        'reason' => 'missing',
                        'expected' => '',
                    ]);
                    return;
                }
                array_pop($segments);
                continue;
            }
            $segments[] = $seg;
        }
        $clean = implode('/', $segments);
        $candidates = self::candidates($clean, $hadSlash);
        $found = null;
        foreach ($candidates as $candidate) {
            if (self::existsExact($candidate)) {
                $found = $candidate;
                break;
            }
        }
        $targetUrl = '/' . $clean . ($hadSlash && $clean !== '' ? '/' : '');
        if ($found === null) {
            $redirectTo = self::redirectedTo($targetUrl);
            self::addIssue($issues, $seen, [
                'source' => $sourceRel,
                'line' => $line,
                'kind' => $kind,
                'attr' => $attr,
                'value' => $raw,
                'target' => $targetUrl,
                'reason' => 'missing',
                'expected' => $candidates[0],
                'redirected' => $redirectTo !== null,
                'redirect_to' => $redirectTo ?? '',
            ]);
            return;
        }
        if ($fragment !== '') {
            self::checkTarget($sourceRel, $line, $kind, $attr, $raw, $found, $fragment, $issues, $seen);
        }
    }

    private static function checkTarget(string $sourceRel, int $line, string $kind, string $attr, string $raw, string $targetRel, string $fragment, array &$issues, array &$seen): void
    {
        if ($fragment === '' || !preg_match('/\.html?$/i', $targetRel)) {
            return;
        }
        $ids = self::idsFor($targetRel);
        if (isset($ids[$fragment])) {
            return;
        }
        self::addIssue($issues, $seen, [
            'source' => $sourceRel,
            'line' => $line,
            'kind' => 'anchor',
            'attr' => $attr,
            'value' => $raw,
            'target' => '/' . $targetRel,
            'anchor' => $fragment,
            'reason' => 'anchor',
            'expected' => '',
        ]);
    }

    private static function addIssue(array &$issues, array &$seen, array $issue): void
    {
        $key = strtolower((string) $issue['source']) . '|' . $issue['kind'] . '|' . ($issue['value'] ?? '') . '|' . ($issue['target'] ?? '') . '|' . ($issue['reason'] ?? '');
        if (isset($seen[$key])) {
            return;
        }
        $seen[$key] = true;
        $issues[] = $issue;
    }

    private static function candidates(string $clean, bool $hadSlash): array
    {
        if ($clean === '') {
            return ['index.html', 'index.htm'];
        }
        $out = [];
        if ($hadSlash) {
            $out[] = $clean . '/index.html';
            $out[] = $clean . '/index.htm';
            $out[] = $clean . '.html';
            $out[] = $clean . '.htm';
        } else {
            $out[] = $clean;
            $ext = strtolower((string) pathinfo($clean, PATHINFO_EXTENSION));
            if ($ext === '') {
                $out[] = $clean . '.html';
                $out[] = $clean . '.htm';
                $out[] = $clean . '/index.html';
                $out[] = $clean . '/index.htm';
            } else {
                if ($ext === 'html' || $ext === 'htm') {
                    $base = substr($clean, 0, -(strlen($ext) + 1));
                    if ($base !== '') {
                        $out[] = $base . '/index.html';
                        $out[] = $base . '/index.htm';
                    }
                }
                $out[] = $clean . '/index.html';
                $out[] = $clean . '/index.htm';
            }
        }
        return array_values(array_unique($out));
    }

    private static function existsExact(string $rel): bool
    {
        $rel = trim(str_replace('\\', '/', $rel), '/');
        if ($rel === '') {
            return false;
        }
        $cur = rtrim(self::$root, "/\\");
        foreach (explode('/', $rel) as $seg) {
            if ($seg === '' || $seg === '.') {
                continue;
            }
            if ($seg === '..') {
                return false;
            }
            $entries = self::entries($cur);
            if (!in_array($seg, $entries, true)) {
                return false;
            }
            $cur .= DIRECTORY_SEPARATOR . $seg;
        }
        $real = realpath($cur);
        return $real !== false && is_file($real) && self::within($real, self::$root) && !self::within($real, self::$cms);
    }

    private static function entries(string $dir): array
    {
        if (isset(self::$dirCache[$dir])) {
            return self::$dirCache[$dir];
        }
        $list = @scandir($dir, SCANDIR_SORT_NONE);
        $out = [];
        if (is_array($list)) {
            foreach ($list as $name) {
                if ($name !== '.' && $name !== '..') {
                    $out[] = $name;
                }
            }
        }
        self::$dirCache[$dir] = $out;
        return $out;
    }

    private static function idsFor(string $rel): array
    {
        if (isset(self::$idCache[$rel])) {
            return self::$idCache[$rel];
        }
        $abs = self::$root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
        $html = @file_get_contents($abs);
        $ids = [];
        if (is_string($html)) {
            $html = (string) preg_replace('/<!--[\s\S]*?-->/', '', $html);
            if (preg_match_all('/\b(?:id|name)\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s"\'=<>`]+))/i', $html, $matches, PREG_SET_ORDER)) {
                foreach ($matches as $m) {
                    $val = $m[1] ?? ($m[2] ?? ($m[3] ?? ''));
                    if ($val !== '') {
                        $ids[$val] = true;
                        $decoded = html_entity_decode((string) $val, ENT_QUOTES | ENT_HTML5, 'UTF-8');
                        if ($decoded !== '') {
                            $ids[$decoded] = true;
                        }
                    }
                }
            }
        }
        self::$idCache[$rel] = $ids;
        return $ids;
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

    private static function srcsetCandidates(string $srcset): array
    {
        $out = [];
        foreach (preg_split('/\s*,\s*/', trim($srcset)) ?: [] as $part) {
            $part = trim($part);
            if ($part === '') {
                continue;
            }
            $bits = preg_split('/\s+/', $part) ?: [];
            $url = $bits[0] ?? '';
            if ($url !== '') {
                $out[] = $url;
            }
        }
        return $out;
    }

    private static function isSameHost(string $host): bool
    {
        $host = strtolower(trim($host, "[] \t\r\n"));
        if ($host === '') {
            return false;
        }
        $current = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
        $current = preg_replace('/:\d+$/', '', $current) ?? $current;
        $current = trim($current, "[] \t\r\n");
        if ($current === '') {
            return false;
        }
        $stripWww = static function (string $h): string {
            return str_starts_with($h, 'www.') ? substr($h, 4) : $h;
        };
        return $host === $current || $stripWww($host) === $stripWww($current);
    }

    private static function redirectedTo(string $target): ?string
    {
        if (self::$redirectMap === null) {
            self::$redirectMap = [];
            try {
                foreach (Redirects::all() as $rule) {
                    $from = rtrim((string) ($rule['from'] ?? ''), '/');
                    if ($from !== '') {
                        self::$redirectMap[$from] = (string) ($rule['to'] ?? '');
                    }
                }
            } catch (\Throwable $e) {
                self::$redirectMap = [];
            }
        }
        $target = rtrim($target, '/');
        if ($target === '') {
            return null;
        }
        return self::$redirectMap[$target] ?? null;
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
