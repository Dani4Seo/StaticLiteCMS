<?php
declare(strict_types=1);

namespace StaticLite;

final class Blocks
{
    private const MARK_PREFIX = 'slc:block:';
    private const SCAN_SAMPLE = 40;
    private const MAX_CANDIDATES = 30;
    private const MAX_SCAN_BYTES = 4194304;
    private const MAX_TEMPLATE_BYTES = 2097152;
    private const JOB_BATCH = 25;

    public static function listData(): array
    {
        $blocks = self::loadBlocks();
        $existing = [];
        $publicBlocks = [];
        foreach ($blocks as $block) {
            $existing[$block['signature']] = true;
            $publicBlocks[] = self::publicBlock($block);
        }
        $scan = Vault::load('blocks-scan', []);
        $storedCandidates = is_array($scan['candidates'] ?? null) ? $scan['candidates'] : [];
        $candidates = [];
        foreach ($storedCandidates as $candidate) {
            if (!is_array($candidate) || empty($candidate['id']) || empty($candidate['signature'])) {
                continue;
            }
            $id = (string) $candidate['id'];
            $candidates[] = [
                'id' => $id,
                'label' => (string) ($candidate['label'] ?? $id),
                'tag' => (string) ($candidate['tag'] ?? ''),
                'classes' => (string) ($candidate['classes'] ?? ''),
                'pages' => (int) ($candidate['pages'] ?? 0),
                'excerpt' => (string) ($candidate['excerpt'] ?? ''),
                'existing' => isset($existing[(string) $candidate['signature']]),
            ];
        }
        return [
            'blocks' => $publicBlocks,
            'vars' => Passport::placeholderValues(),
            'scan' => [
                'at' => (int) ($scan['at'] ?? 0),
                'scanned' => (int) ($scan['scanned'] ?? 0),
                'total' => (int) ($scan['total'] ?? 0),
                'candidates' => $candidates,
            ],
            'job' => self::publicJob(),
        ];
    }

    public static function scan(): array
    {
        $files = self::pageFiles();
        $sample = self::samplePages($files);
        $stats = [];
        $scanned = 0;

        foreach ($sample as $rel) {
            $abs = self::absPath($rel);
            $size = (int) @filesize($abs);
            if ($size <= 0 || $size > self::MAX_SCAN_BYTES) {
                continue;
            }
            $html = @file_get_contents($abs);
            if ($html === false || $html === '') {
                continue;
            }
            $dom = self::loadDom($html);
            if (!$dom) {
                continue;
            }
            $scanned++;
            $seen = [];
            foreach (self::candidateElements($dom) as $candidate) {
                $sig = $candidate['signature'];
                if (isset($seen[$sig])) {
                    continue;
                }
                $seen[$sig] = true;
                if (!isset($stats[$sig])) {
                    $el = $candidate['el'];
                    $classAttr = self::normalizeClassAttr($el->getAttribute('class'));
                    $classList = trim(preg_replace('/\s+/', ' ', $classAttr) ?? $classAttr);
                    $text = trim((string) preg_replace('/\s+/u', ' ', strip_tags((string) $el->textContent)));
                    $stats[$sig] = [
                        'signature' => $sig,
                        'tag' => $candidate['tag'],
                        'class_attr' => $classAttr,
                        'classes' => $classList,
                        'count' => 0,
                        'sample' => $rel,
                        'ordinal' => self::domOrdinal($dom, $el, $classAttr),
                        'excerpt' => self::clip($text, 160),
                        'html' => (string) $dom->saveHTML($el),
                        'active' => ['elements' => []],
                    ];
                }
                if (empty($stats[$sig]['active']['elements'])) {
                    [, $activeInfo] = self::normalizeTemplate((string) $dom->saveHTML($candidate['el']), '');
                    if (!empty($activeInfo['elements'])) {
                        $stats[$sig]['active'] = $activeInfo;
                    }
                }
                $stats[$sig]['count']++;
            }
        }

        $candidates = [];
        $minPages = 2;
        $minRatio = 0.15;
        foreach ($stats as $stat) {
            $count = (int) $stat['count'];
            if ($count < $minPages || ($scanned > 0 && $count / $scanned < $minRatio)) {
                continue;
            }
            $id = substr(sha1((string) $stat['signature']), 0, 12);
            $label = self::autoLabel((string) $stat['tag'], (string) $stat['classes']);
            $candidates[] = [
                'id' => $id,
                'signature' => (string) $stat['signature'],
                'tag' => (string) $stat['tag'],
                'class_attr' => (string) $stat['class_attr'],
                'classes' => (string) $stat['classes'],
                'label' => $label,
                'pages' => $count,
                'sample' => (string) $stat['sample'],
                'ordinal' => (int) $stat['ordinal'],
                'excerpt' => (string) $stat['excerpt'],
                'html' => (string) $stat['html'],
                'active' => is_array($stat['active'] ?? null) ? $stat['active'] : ['elements' => []],
            ];
        }
        usort($candidates, static function (array $a, array $b): int {
            return $b['pages'] <=> $a['pages']
                ?: strnatcasecmp((string) $a['tag'], (string) $b['tag'])
                ?: strnatcasecmp((string) $a['classes'], (string) $b['classes']);
        });
        $candidates = array_slice($candidates, 0, self::MAX_CANDIDATES);

        Vault::store('blocks-scan', [
            'at' => time(),
            'scanned' => $scanned,
            'total' => count($files),
            'candidates' => $candidates,
        ]);
        return self::listData();
    }

    public static function create(array $items): array
    {
        $job = Vault::load('blocks-job', []);
        if (is_array($job) && ($job['status'] ?? '') === 'running') {
            throw new ApiError(Lang::t('Текущая операция уже выполняется. Дождитесь её завершения.'), 409);
        }
        $scan = Vault::load('blocks-scan', []);
        $stored = is_array($scan['candidates'] ?? null) ? $scan['candidates'] : [];
        $byId = [];
        foreach ($stored as $candidate) {
            if (is_array($candidate) && !empty($candidate['id'])) {
                $byId[(string) $candidate['id']] = $candidate;
            }
        }
        $blocks = self::loadBlocks();
        $usedIds = [];
        $usedSignatures = [];
        foreach ($blocks as $block) {
            $usedIds[$block['id']] = true;
            $usedSignatures[$block['signature']] = true;
        }

        $newBlocks = [];
        $markBlocks = [];
        $counts = [];
        foreach ($items as $item) {
            if (!is_array($item)) {
                continue;
            }
            $candidateId = (string) ($item['id'] ?? '');
            if ($candidateId === '' || !isset($byId[$candidateId])) {
                continue;
            }
            $candidate = $byId[$candidateId];
            $sig = (string) ($candidate['signature'] ?? '');
            if ($sig === '' || isset($usedSignatures[$sig])) {
                continue;
            }
            $name = trim((string) ($item['name'] ?? ''));
            $name = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $name) ?? $name;
            $name = self::clip(trim(preg_replace('/\s+/u', ' ', $name) ?? $name), 80);
            if ($name === '') {
                $name = (string) ($candidate['label'] ?? 'Блок');
            }

            $html = '';
            $sample = (string) ($candidate['sample'] ?? '');
            if ($sample !== '') {
                $raw = @file_get_contents(self::absPath($sample));
                if ($raw !== false) {
                    $range = self::sourceRange($raw, (string) ($candidate['tag'] ?? ''), (string) ($candidate['class_attr'] ?? ''), (int) ($candidate['ordinal'] ?? 0));
                    if ($range) {
                        $html = substr($raw, $range['start'], $range['end'] - $range['start']);
                    }
                }
            }
            if ($html === '') {
                $html = (string) ($candidate['html'] ?? '');
            }
            if ($html === '') {
                continue;
            }
            $baseDir = self::dirForPath($sample);
            [$template, $active] = self::normalizeTemplate($html, $baseDir);
            if (empty($active['elements']) && is_array($candidate['active'] ?? null)) {
                $active = $candidate['active'];
            }

            $baseId = 'blk-' . substr(sha1($sig), 0, 8);
            $id = $baseId;
            $i = 2;
            while (isset($usedIds[$id])) {
                $id = $baseId . '-' . $i;
                $i++;
            }
            $usedIds[$id] = true;
            $usedSignatures[$sig] = true;
            $block = [
                'id' => $id,
                'name' => $name,
                'tag' => (string) ($candidate['tag'] ?? ''),
                'classes' => (string) ($candidate['classes'] ?? ''),
                'signature' => $sig,
                'template' => $template,
                'active' => $active,
                'pages' => (int) ($candidate['pages'] ?? 0),
                'created' => time(),
                'updated' => time(),
            ];
            $newBlocks[] = $block;
            $markBlocks[] = ['id' => $id, 'signature' => $sig];
            $counts[$id] = 0;
        }

        if (!$newBlocks) {
            throw new ApiError(Lang::t('Выберите хотя бы один новый общий блок.'), 422);
        }
        $blocks = array_merge($blocks, $newBlocks);
        self::storeBlocks($blocks);

        $files = self::pageFiles();
        self::storeJob(self::makeJob('mark', $files, [
            'blocks' => $markBlocks,
            'blockCounts' => $counts,
        ]));
        Journal::add('blocks-create', (string) count($newBlocks));
        return self::listData();
    }

    public static function save(string $id, string $name, string $template): array
    {
        $blocks = self::loadBlocks();
        $found = null;
        foreach ($blocks as $i => $block) {
            if ($block['id'] === $id) {
                $found = $i;
                break;
            }
        }
        if ($found === null) {
            throw new ApiError(Lang::t('Блок не найден.'), 404);
        }
        if (strlen($template) > self::MAX_TEMPLATE_BYTES) {
            throw new ApiError(Lang::t('Слишком большой шаблон блока.'), 413);
        }
        if (trim($template) === '') {
            throw new ApiError(Lang::t('Шаблон блока не должен быть пустым.'), 422);
        }
        [$normalized, $active] = self::normalizeTemplate($template, '');
        if (empty($active['elements']) && !empty($blocks[$found]['active']['elements'])) {
            $active = $blocks[$found]['active'];
        }
        $cleanName = trim((string) preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $name));
        $cleanName = self::clip(trim((string) preg_replace('/\s+/u', ' ', $cleanName)), 80);
        if ($cleanName === '') {
            $cleanName = $blocks[$found]['name'];
        }
        $blocks[$found]['name'] = $cleanName;
        $blocks[$found]['template'] = $normalized;
        $blocks[$found]['active'] = $active;
        $blocks[$found]['updated'] = time();
        self::storeBlocks($blocks);
        Journal::add('blocks-save', $id);
        return self::publicBlock($blocks[$found]);
    }

    public static function delete(string $id): array
    {
        $job = Vault::load('blocks-job', []);
        if (is_array($job) && ($job['status'] ?? '') === 'running') {
            throw new ApiError(Lang::t('Текущая операция уже выполняется. Дождитесь её завершения.'), 409);
        }
        $blocks = self::loadBlocks();
        $kept = [];
        $removed = null;
        foreach ($blocks as $block) {
            if ($block['id'] === $id) {
                $removed = $block;
            } else {
                $kept[] = $block;
            }
        }
        if ($removed === null) {
            throw new ApiError(Lang::t('Блок не найден.'), 404);
        }
        self::storeBlocks($kept);
        self::storeJob(self::makeJob('unmark', self::pageFiles(), [
            'blockId' => $id,
            'blockName' => $removed['name'],
        ]));
        Journal::add('blocks-delete', $id);
        return self::listData();
    }

    public static function startApply(string $id): array
    {
        $job = Vault::load('blocks-job', []);
        if (is_array($job) && ($job['status'] ?? '') === 'running') {
            throw new ApiError(Lang::t('Текущая операция уже выполняется. Дождитесь её завершения.'), 409);
        }
        $block = null;
        foreach (self::loadBlocks() as $item) {
            if ($item['id'] === $id) {
                $block = $item;
                break;
            }
        }
        if ($block === null) {
            throw new ApiError(Lang::t('Блок не найден.'), 404);
        }
        $files = self::pageFiles();
        self::storeJob(self::makeJob('apply', $files, [
            'blockId' => $block['id'],
            'blockName' => $block['name'],
            'template' => Passport::renderPlaceholders((string) $block['template']),
            'active' => $block['active'],
            'anchorFallbacks' => self::anchorFallbacks($files),
        ]));
        return self::publicJob();
    }

    public static function jobStep(): ?array
    {
        $job = Vault::update('blocks-job', static function (array $job): array {
            if (empty($job) || ($job['status'] ?? '') !== 'running') {
                return $job;
            }
            $files = is_array($job['files'] ?? null) ? $job['files'] : [];
            $cursor = max(0, (int) ($job['cursor'] ?? 0));
            $batch = array_slice($files, $cursor, self::JOB_BATCH);
            $type = (string) ($job['type'] ?? '');

            foreach ($batch as $rel) {
                $rel = (string) $rel;
                $job['processed'] = (int) ($job['processed'] ?? 0) + 1;
                try {
                    if ($type === 'mark') {
                        [$changed, $matched] = self::markPage($rel, is_array($job['blocks'] ?? null) ? $job['blocks'] : []);
                        if ($changed) {
                            $job['changed'] = (int) ($job['changed'] ?? 0) + 1;
                        } else {
                            $job['skipped'] = (int) ($job['skipped'] ?? 0) + 1;
                        }
                        if (!is_array($job['blockCounts'] ?? null)) {
                            $job['blockCounts'] = [];
                        }
                        foreach ($matched as $blockId) {
                            $job['blockCounts'][$blockId] = (int) ($job['blockCounts'][$blockId] ?? 0) + 1;
                        }
                    } elseif ($type === 'apply') {
                        $changed = self::applyPage(
                            $rel,
                            (string) ($job['blockId'] ?? ''),
                            (string) ($job['template'] ?? ''),
                            is_array($job['active'] ?? null) ? $job['active'] : [],
                            is_array($job['anchorFallbacks'] ?? null) ? $job['anchorFallbacks'] : []
                        );
                        if ($changed) {
                            $job['changed'] = (int) ($job['changed'] ?? 0) + 1;
                        } else {
                            $job['skipped'] = (int) ($job['skipped'] ?? 0) + 1;
                        }
                    } elseif ($type === 'unmark') {
                        $changed = self::unmarkPage($rel, (string) ($job['blockId'] ?? ''));
                        if ($changed) {
                            $job['changed'] = (int) ($job['changed'] ?? 0) + 1;
                        } else {
                            $job['skipped'] = (int) ($job['skipped'] ?? 0) + 1;
                        }
                    }
                } catch (\Throwable $e) {
                    $job['skipped'] = (int) ($job['skipped'] ?? 0) + 1;
                    $errors = is_array($job['errors'] ?? null) ? $job['errors'] : [];
                    if (count($errors) < 20) {
                        $errors[] = $rel . ': ' . $e->getMessage();
                    }
                    $job['errors'] = $errors;
                }
            }

            $job['cursor'] = $cursor + count($batch);
            if ($job['cursor'] >= count($files)) {
                $job['status'] = 'done';
                $job['finished'] = time();
                if ($type === 'mark') {
                    $blocks = self::loadBlocks();
                    $counts = is_array($job['blockCounts'] ?? null) ? $job['blockCounts'] : [];
                    foreach ($blocks as &$block) {
                        if (isset($counts[$block['id']])) {
                            $block['pages'] = (int) $counts[$block['id']];
                        }
                    }
                    unset($block);
                    self::storeBlocks($blocks);
                    Journal::add('blocks-mark', (string) ($job['changed'] ?? 0));
                } elseif ($type === 'apply') {
                    Journal::add('blocks-apply', (string) ($job['blockId'] ?? ''));
                }
            }
            return $job;
        }, []);
        return self::publicJob($job);
    }

    public static function job(): ?array
    {
        return self::publicJob();
    }

    private static function publicJob(?array $job = null): ?array
    {
        if ($job === null) {
            $job = Vault::load('blocks-job', []);
        }
        if (!is_array($job) || empty($job['id'])) {
            return null;
        }
        return [
            'id' => (string) $job['id'],
            'type' => (string) ($job['type'] ?? ''),
            'blockId' => (string) ($job['blockId'] ?? ''),
            'blockName' => (string) ($job['blockName'] ?? ''),
            'status' => (string) ($job['status'] ?? 'done'),
            'total' => (int) ($job['total'] ?? 0),
            'processed' => (int) ($job['processed'] ?? 0),
            'changed' => (int) ($job['changed'] ?? 0),
            'skipped' => (int) ($job['skipped'] ?? 0),
            'errors' => is_array($job['errors'] ?? null) ? array_values($job['errors']) : [],
            'started' => (int) ($job['started'] ?? 0),
            'finished' => isset($job['finished']) ? (int) $job['finished'] : null,
        ];
    }

    private static function makeJob(string $type, array $files, array $extra): array
    {
        return array_merge([
            'id' => bin2hex(random_bytes(6)),
            'type' => $type,
            'status' => 'running',
            'files' => array_values($files),
            'total' => count($files),
            'cursor' => 0,
            'processed' => 0,
            'changed' => 0,
            'skipped' => 0,
            'errors' => [],
            'started' => time(),
            'finished' => null,
        ], $extra);
    }

    private static function storeJob(array $job): void
    {
        Vault::store('blocks-job', $job);
    }

    private static function markPage(string $rel, array $blocks): array
    {
        if (!$blocks) {
            return [false, []];
        }
        $raw = @file_get_contents(self::absPath($rel));
        if ($raw === false || $raw === '') {
            return [false, []];
        }
        $pending = [];
        foreach ($blocks as $block) {
            if (!is_array($block)) {
                continue;
            }
            $id = (string) ($block['id'] ?? '');
            $sig = (string) ($block['signature'] ?? '');
            if (!self::validId($id) || $sig === '') {
                continue;
            }
            if (strpos($raw, self::startMarker($id)) !== false) {
                continue;
            }
            $pending[$sig] = $id;
        }
        if (!$pending) {
            return [false, []];
        }
        $dom = self::loadDom($raw);
        if (!$dom) {
            throw new \RuntimeException('Не удалось разобрать HTML.');
        }
        $ranges = [];
        foreach (self::candidateElements($dom) as $candidate) {
            $sig = $candidate['signature'];
            if (!isset($pending[$sig])) {
                continue;
            }
            $id = $pending[$sig];
            $el = $candidate['el'];
            $classAttr = $el->getAttribute('class');
            $ordinal = self::domOrdinal($dom, $el, $classAttr);
            if ($ordinal < 0) {
                continue;
            }
            $range = self::sourceRange($raw, $candidate['tag'], $classAttr, $ordinal);
            if (!$range) {
                continue;
            }
            $key = $id . ':' . $range['start'] . ':' . $range['end'];
            $ranges[$key] = ['id' => $id, 'start' => $range['start'], 'end' => $range['end']];
        }
        if (!$ranges) {
            return [false, []];
        }
        $inserts = [];
        $matched = [];
        foreach ($ranges as $range) {
            $id = $range['id'];
            $matched[$id] = true;
            $inserts[] = ['pos' => $range['start'], 'text' => self::startMarker($id)];
            $inserts[] = ['pos' => $range['end'], 'text' => self::endMarker($id)];
        }
        usort($inserts, static fn(array $a, array $b): int => $b['pos'] <=> $a['pos']);
        $out = $raw;
        foreach ($inserts as $insert) {
            $out = substr($out, 0, $insert['pos']) . $insert['text'] . substr($out, $insert['pos']);
        }
        Library::writeBlock($rel, $out);
        return [true, array_keys($matched)];
    }

    private static function unmarkPage(string $rel, string $blockId): bool
    {
        if (!self::validId($blockId)) {
            return false;
        }
        $raw = @file_get_contents(self::absPath($rel));
        if ($raw === false || $raw === '') {
            return false;
        }
        if (strpos($raw, self::MARK_PREFIX . $blockId . ':') === false) {
            return false;
        }
        $pattern = '~<!--\s*' . preg_quote(self::MARK_PREFIX, '~') . preg_quote($blockId, '~') . ':(?:start|end)\s*-->~';
        $out = preg_replace($pattern, '', $raw) ?? $raw;
        if ($out === $raw) {
            return false;
        }
        return Library::writeBlock($rel, $out);
    }

    private static function applyPage(string $rel, string $blockId, string $template, array $active, array $anchorFallbacks = []): bool
    {
        if (!self::validId($blockId)) {
            return false;
        }
        $raw = @file_get_contents(self::absPath($rel));
        if ($raw === false || $raw === '') {
            return false;
        }
        $start = self::startMarker($blockId);
        $end = self::endMarker($blockId);
        if (strpos($raw, $start) === false || strpos($raw, $end) === false) {
            return false;
        }
        $rendered = self::applyActive($template, $active, $rel);
        $out = '';
        $pos = 0;
        $found = false;
        while (($s = strpos($raw, $start, $pos)) !== false) {
            $e = strpos($raw, $end, $s + strlen($start));
            if ($e === false) {
                break;
            }
            $found = true;
            $original = substr($raw, $s + strlen($start), $e - $s - strlen($start));
            $blockHtml = self::resolveMissingAnchors($rendered, $original, $raw, $anchorFallbacks, $rel);
            $out .= substr($raw, $pos, $s - $pos) . $start . $blockHtml . $end;
            $pos = $e + strlen($end);
        }
        if (!$found) {
            return false;
        }
        $out .= substr($raw, $pos);
        if ($out === $raw) {
            return false;
        }
        return Library::writeBlock($rel, $out);
    }

    private static function anchorFallbacks(array $files): array
    {
        $counts = [];
        foreach ($files as $rel) {
            $raw = @file_get_contents(self::absPath((string) $rel));
            if (!is_string($raw) || $raw === '') {
                continue;
            }
            if (!preg_match_all('~(?<![\w-])href\s*=\s*(["\'])(.*?)\1~i', $raw, $hits, PREG_SET_ORDER)) {
                continue;
            }
            foreach ($hits as $hit) {
                $href = trim(html_entity_decode((string) $hit[2], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
                if ($href === '' || $href[0] !== '/') {
                    continue;
                }
                $hashPos = strpos($href, '#');
                if ($hashPos === false || $hashPos <= 0) {
                    continue;
                }
                $fragment = rawurldecode(substr($href, $hashPos + 1));
                if ($fragment === '') {
                    continue;
                }
                $counts[$fragment][$href] = (int) ($counts[$fragment][$href] ?? 0) + 1;
            }
        }
        $out = [];
        foreach ($counts as $fragment => $map) {
            arsort($map);
            $out[(string) $fragment] = (string) array_key_first($map);
        }
        return $out;
    }

    private static function resolveMissingAnchors(string $rendered, string $originalBlock, string $pageHtml, array $fallbacks, string $rel): string
    {
        if (!preg_match_all('~(?<![\w-])href\s*=\s*(["\'])(.*?)\1~i', $rendered, $hits, PREG_SET_ORDER)) {
            return $rendered;
        }
        $replacements = [];
        foreach ($hits as $hit) {
            $value = trim(html_entity_decode((string) $hit[2], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
            if ($value === '' || $value[0] !== '#') {
                continue;
            }
            $fragment = rawurldecode(substr($value, 1));
            if ($fragment === '' || isset($replacements[$value]) || self::pageHasAnchor($pageHtml, $fragment)) {
                continue;
            }
            $alt = self::blockAnchorHref($originalBlock, $fragment, $rel);
            if ($alt === null && isset($fallbacks[$fragment]) && is_string($fallbacks[$fragment])) {
                $candidate = trim($fallbacks[$fragment]);
                if ($candidate !== '' && $candidate[0] !== '#') {
                    $alt = $candidate;
                }
            }
            if ($alt !== null) {
                $replacements[$value] = $alt;
            }
        }
        if (!$replacements) {
            return $rendered;
        }
        $result = preg_replace_callback('~(?<![\w-])href\s*=\s*(["\'])(.*?)\1~i', static function (array $m) use ($replacements): string {
            $value = trim(html_entity_decode((string) $m[2], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
            if (!isset($replacements[$value])) {
                return $m[0];
            }
            return 'href=' . $m[1] . htmlspecialchars($replacements[$value], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . $m[1];
        }, $rendered);
        return $result ?? $rendered;
    }

    private static function blockAnchorHref(string $blockHtml, string $fragment, string $rel): ?string
    {
        if (!preg_match_all('~(?<![\w-])href\s*=\s*(["\'])(.*?)\1~i', $blockHtml, $hits, PREG_SET_ORDER)) {
            return null;
        }
        foreach ($hits as $hit) {
            $href = trim(html_entity_decode((string) $hit[2], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
            if ($href === '' || $href[0] === '#' || $href[0] === '?' || str_starts_with($href, '//') || preg_match('~^[a-z][a-z0-9+.-]*:~i', $href)) {
                continue;
            }
            $hashPos = strpos($href, '#');
            if ($hashPos === false || $hashPos <= 0) {
                continue;
            }
            if (rawurldecode(substr($href, $hashPos + 1)) !== $fragment) {
                continue;
            }
            if ($href[0] !== '/') {
                $href = self::resolveUrl($href, self::dirForPath($rel));
            }
            return $href;
        }
        return null;
    }

    private static function pageHasAnchor(string $html, string $id): bool
    {
        if ($id === '' || !preg_match_all('~\b(?:id|name)\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s"\'=<>`]+))~i', $html, $hits, PREG_SET_ORDER)) {
            return false;
        }
        foreach ($hits as $hit) {
            foreach ([1, 2, 3] as $idx) {
                $val = (string) ($hit[$idx] ?? '');
                if ($val === '') {
                    continue;
                }
                if ($val === $id || rawurldecode($val) === $id || html_entity_decode($val, ENT_QUOTES | ENT_HTML5, 'UTF-8') === $id) {
                    return true;
                }
            }
        }
        return false;
    }

    private static function startMarker(string $id): string
    {
        return '<!-- ' . self::MARK_PREFIX . $id . ':start -->';
    }

    private static function endMarker(string $id): string
    {
        return '<!-- ' . self::MARK_PREFIX . $id . ':end -->';
    }

    private static function normalizeTemplate(string $html, string $baseDir): array
    {
        $html = preg_replace('~<!--\s*' . preg_quote(self::MARK_PREFIX, '~') . '[a-z0-9-]+:(?:start|end)\s*-->~i', '', $html) ?? $html;
        $html = self::normalizeUrls($html, $baseDir);

        $elements = [];
        $homeActive = false;
        $tagPattern = '~<[a-zA-Z][\w:-]*(?:[^>"\']|"[^"]*"|\'[^\']*\')*>~';
        if (preg_match_all($tagPattern, $html, $tagHits, PREG_OFFSET_CAPTURE)) {
            foreach ($tagHits[0] as $hit) {
                $raw = (string) $hit[0];
                $offset = (int) $hit[1];
                if (!preg_match('~^<([a-zA-Z][\w:-]*)~', $raw, $nm)) {
                    continue;
                }
                $tagName = strtolower($nm[1]);
                $activeTokens = [];
                $aria = '';
                if (preg_match('~(?<![\w-])aria-current\s*=\s*(["\'])(.*?)\1~i', $raw, $am)) {
                    $aria = trim($am[2]) !== '' ? trim($am[2]) : 'page';
                }
                $base = [];
                if (preg_match('~(?<![\w-])class\s*=\s*(["\'])(.*?)\1~i', $raw, $cm)) {
                    foreach (self::classTokens($cm[2]) as $token) {
                        if (self::isActiveClass($token)) {
                            $activeTokens[] = $token;
                        } elseif (!preg_match('/^(is|has)[-_]/i', $token)) {
                            $base[] = $token;
                        }
                    }
                }
                if (!$activeTokens && $aria === '') {
                    continue;
                }
                $route = '';
                if ($tagName === 'a') {
                    $route = self::routeFromTag($raw);
                } else {
                    $ranges = self::tagRanges($html, $tagName);
                    foreach ($ranges as $range) {
                        if ($range['start'] === $offset) {
                            $fragment = substr($html, $range['start'], $range['end'] - $range['start']);
                            if (preg_match('~<a\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>~i', $fragment, $am2)) {
                                $route = self::routeFromTag($am2[0]);
                            }
                            break;
                        }
                    }
                }
                if ($route === '/') {
                    $homeActive = true;
                }
                $elements[] = [
                    'tag' => $tagName,
                    'classes' => array_values(array_unique($activeTokens)),
                    'aria' => $aria,
                    'base_classes' => array_values(array_unique($base)),
                    'route' => $route,
                ];
            }
        }

        $html = preg_replace_callback($tagPattern, static function (array $m): string {
            $tag = $m[0];
            $aria = false;
            if (preg_match('~(?<![\w-])aria-current\s*=\s*(["\'])(.*?)\1~i', $tag)) {
                $aria = true;
                $tag = preg_replace('~\s+(?<![\w-])aria-current\s*=\s*(["\']).*?\1~i', '', $tag, 1) ?? $tag;
            }
            $hadActive = false;
            if (preg_match('~(?<![\w-])class\s*=\s*(["\'])(.*?)\1~i', $tag, $cm)) {
                $tokens = self::classTokens($cm[2]);
                $kept = [];
                foreach ($tokens as $token) {
                    if (self::isActiveClass($token)) {
                        $hadActive = true;
                    } else {
                        $kept[] = $token;
                    }
                }
                if ($hadActive) {
                    if ($kept) {
                        $replacement = 'class=' . $cm[1] . implode(' ', $kept) . $cm[1];
                        $tag = str_replace($cm[0], $replacement, $tag);
                    } else {
                        $tag = preg_replace('~\s+(?<![\w-])class\s*=\s*(["\']).*?\1~i', '', $tag, 1) ?? $tag;
                    }
                }
            }
            return $tag;
        }, $html) ?? $html;

        $unique = [];
        foreach ($elements as $el) {
            $key = $el['tag'] . '|' . implode(' ', $el['classes']) . '|' . $el['aria'] . '|' . implode(' ', $el['base_classes']);
            if (!isset($unique[$key])) {
                $unique[$key] = $el;
            }
        }
        return [$html, ['elements' => array_values($unique), 'home_active' => $homeActive]];
    }

    private static function normalizeUrls(string $html, string $baseDir): string
    {
        $html = preg_replace_callback('~(?<![\w-])(href|src|action|poster)\s*=\s*(["\'])(.*?)\2~i', static function (array $m) use ($baseDir): string {
            return $m[1] . '=' . $m[2] . self::resolveUrl($m[3], $baseDir) . $m[2];
        }, $html) ?? $html;
        $html = preg_replace_callback('~(?<![\w-])srcset\s*=\s*(["\'])(.*?)\1~i', static function (array $m) use ($baseDir): string {
            $parts = explode(',', $m[2]);
            $out = [];
            foreach ($parts as $part) {
                $part = trim($part);
                if ($part === '') {
                    continue;
                }
                $pieces = preg_split('/\s+/', $part, 2) ?: [$part];
                $url = self::resolveUrl($pieces[0], $baseDir);
                $out[] = $url . (isset($pieces[1]) ? ' ' . $pieces[1] : '');
            }
            return 'srcset=' . $m[1] . implode(', ', $out) . $m[1];
        }, $html) ?? $html;
        return $html;
    }

    private static function resolveUrl(string $url, string $baseDir): string
    {
        $raw = trim($url);
        if ($raw === '' || $raw[0] === '#' || $raw[0] === '?' || $raw[0] === '/' || str_starts_with($raw, '//') || str_starts_with($raw, '{{') || preg_match('~^[a-z][a-z0-9+.-]*:~i', $raw)) {
            return $url;
        }
        $suffix = '';
        $path = $raw;
        $cut = strcspn($path, '?#');
        if ($cut < strlen($path)) {
            $suffix = substr($path, $cut);
            $path = substr($path, 0, $cut);
        }
        if ($path === '') {
            return $url;
        }
        $segments = $baseDir === '' ? [] : explode('/', trim($baseDir, '/'));
        $trailing = str_ends_with($path, '/');
        foreach (explode('/', $path) as $seg) {
            if ($seg === '' || $seg === '.') {
                continue;
            }
            if ($seg === '..') {
                if ($segments) {
                    array_pop($segments);
                }
                continue;
            }
            $segments[] = $seg;
        }
        return '/' . implode('/', $segments) . ($trailing && $segments ? '/' : '') . $suffix;
    }

    private static function applyActive(string $template, array $active, string $rel): string
    {
        $defs = is_array($active['elements'] ?? null) ? $active['elements'] : [];
        $defs = array_values(array_filter($defs, static fn($d): bool => is_array($d) && !empty($d['tag'])));
        if (!$defs) {
            return $template;
        }
        $homeActive = !empty($active['home_active']);
        $pageRoute = self::routeForFile($rel);
        if (!preg_match_all('~<a\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>~i', $template, $anchors, PREG_OFFSET_CAPTURE)) {
            return $template;
        }
        $candidates = [];
        foreach ($anchors[0] as $hit) {
            $tag = (string) $hit[0];
            $offset = (int) $hit[1];
            $route = self::routeFromTag($tag);
            if ($route === '') {
                continue;
            }
            if ($route === '/') {
                $isMatch = $pageRoute === '/' && $homeActive;
            } else {
                $isMatch = $route === $pageRoute || str_starts_with($pageRoute, $route);
            }
            if (!$isMatch) {
                continue;
            }
            $candidates[] = [
                'offset' => $offset,
                'route' => $route,
                'len' => strlen($route),
                'base' => self::baseClassesFromTag($tag),
            ];
        }
        if (!$candidates) {
            return $template;
        }
        $minLen = min(array_column($candidates, 'len'));
        $chosen = array_values(array_filter($candidates, static fn(array $c): bool => $c['len'] === $minLen));
        $seenRoutes = [];
        $uniqueChosen = [];
        foreach ($chosen as $candidate) {
            if (isset($seenRoutes[$candidate['route']])) {
                continue;
            }
            $seenRoutes[$candidate['route']] = true;
            $uniqueChosen[] = $candidate;
        }
        $chosen = $uniqueChosen;

        $edits = [];
        $containerRanges = [];
        $containerDefs = array_values(array_filter($defs, static function (array $d): bool {
            $classes = is_array($d['classes'] ?? null) ? $d['classes'] : [];
            $aria = is_string($d['aria'] ?? null) ? trim($d['aria']) : '';
            return strtolower((string) $d['tag']) !== 'a' && ($classes || $aria !== '');
        }));

        foreach ($containerDefs as $def) {
            $tagName = strtolower((string) $def['tag']);
            $base = is_array($def['base_classes'] ?? null) ? array_values(array_filter($def['base_classes'], 'is_string')) : [];
            $classes = is_array($def['classes'] ?? null) ? $def['classes'] : [];
            $aria = is_string($def['aria'] ?? null) ? trim($def['aria']) : '';
            foreach (self::tagRanges($template, $tagName) as $range) {
                $sub = substr($template, $range['start']);
                if (!preg_match('~^<[a-zA-Z][\w:-]*(?:[^>"\']|"[^"]*"|\'[^\']*\')*>~', $sub, $om)) {
                    continue;
                }
                if ($base && array_diff($base, self::baseClassesFromTag($om[0]))) {
                    continue;
                }
                $inside = false;
                foreach ($chosen as $anchor) {
                    if ($anchor['offset'] > $range['start'] && $anchor['offset'] < $range['end']) {
                        $inside = true;
                        break;
                    }
                }
                if (!$inside) {
                    continue;
                }
                $containerRanges[] = $range;
                self::mergeActiveEdit($edits, $range['start'], $classes, $aria);
            }
        }

        foreach ($defs as $def) {
            if (strtolower((string) $def['tag']) !== 'a') {
                continue;
            }
            $classes = is_array($def['classes'] ?? null) ? $def['classes'] : [];
            $aria = is_string($def['aria'] ?? null) ? trim($def['aria']) : '';
            if (!$classes && $aria === '') {
                continue;
            }
            $base = is_array($def['base_classes'] ?? null) ? array_values(array_filter($def['base_classes'], 'is_string')) : [];
            foreach ($chosen as $anchor) {
                if ($base && array_diff($base, $anchor['base'])) {
                    continue;
                }
                if ($containerDefs) {
                    if (!$containerRanges) {
                        continue;
                    }
                    $inside = false;
                    foreach ($containerRanges as $range) {
                        if ($anchor['offset'] > $range['start'] && $anchor['offset'] < $range['end']) {
                            $inside = true;
                            break;
                        }
                    }
                    if (!$inside) {
                        continue;
                    }
                }
                self::mergeActiveEdit($edits, $anchor['offset'], $classes, $aria);
            }
        }

        if (!$edits) {
            return $template;
        }
        krsort($edits, SORT_NUMERIC);
        foreach ($edits as $offset => $edit) {
            $offset = (int) $offset;
            $sub = substr($template, $offset);
            if (!preg_match('~^<[a-zA-Z][\w:-]*(?:[^>"\']|"[^"]*"|\'[^\']*\')*>~', $sub, $om)) {
                continue;
            }
            $open = self::modifyOpenTag($om[0], $edit['classes'], $edit['aria']);
            $template = substr($template, 0, $offset) . $open . substr($template, $offset + strlen($om[0]));
        }
        return $template;
    }

    private static function mergeActiveEdit(array &$edits, int $offset, array $classes, string $aria): void
    {
        if (!isset($edits[$offset])) {
            $edits[$offset] = ['classes' => [], 'aria' => ''];
        }
        foreach ($classes as $cls) {
            if (is_string($cls) && $cls !== '') {
                $edits[$offset]['classes'][] = $cls;
            }
        }
        if ($aria !== '' && $edits[$offset]['aria'] === '') {
            $edits[$offset]['aria'] = $aria;
        }
    }

    private static function modifyOpenTag(string $open, array $classes, string $aria): string
    {
        $classes = array_values(array_unique(array_filter($classes, 'is_string')));
        if ($classes) {
            if (preg_match('~(?<![\w-])class\s*=\s*(["\'])(.*?)\1~i', $open, $cm)) {
                $tokens = self::classTokens($cm[2]);
                foreach ($classes as $cls) {
                    if (!in_array($cls, $tokens, true)) {
                        $tokens[] = $cls;
                    }
                }
                $open = str_replace($cm[0], 'class=' . $cm[1] . implode(' ', $tokens) . $cm[1], $open);
            } else {
                $open = preg_replace('~\s*/?>$~', ' class="' . htmlspecialchars(implode(' ', $classes), ENT_QUOTES, 'UTF-8') . '"$0', $open, 1) ?? $open;
            }
        }
        if ($aria !== '' && !preg_match('~(?<![\w-])aria-current\s*=\s*~i', $open)) {
            $open = preg_replace('~\s*/?>$~', ' aria-current="' . htmlspecialchars($aria, ENT_QUOTES, 'UTF-8') . '"$0', $open, 1) ?? $open;
        }
        return $open;
    }

    private static function routeFromTag(string $tag): string
    {
        if (!preg_match('~(?<![\w-])href\s*=\s*(["\'])(.*?)\1~i', $tag, $hm)) {
            return '';
        }
        $href = html_entity_decode($hm[2], ENT_QUOTES | ENT_HTML5, 'UTF-8');
        if ($href === '' || $href[0] === '#' || $href[0] === '?' || str_starts_with($href, '//') || preg_match('~^[a-z][a-z0-9+.-]*:~i', $href)) {
            return '';
        }
        if ($href[0] !== '/') {
            $href = '/' . $href;
        }
        $cut = strcspn($href, '?#');
        return self::normalizeRoute(substr($href, 0, $cut));
    }

    private static function baseClassesFromTag(string $tag): array
    {
        $out = [];
        if (preg_match('~(?<![\w-])class\s*=\s*(["\'])(.*?)\1~i', $tag, $cm)) {
            foreach (self::classTokens($cm[2]) as $token) {
                if (!self::isActiveClass($token) && !preg_match('/^(is|has)[-_]/i', $token)) {
                    $out[] = $token;
                }
            }
        }
        return array_values(array_unique($out));
    }

    private static function classTokens(string $classAttr): array
    {
        return preg_split('/\s+/', trim($classAttr), -1, PREG_SPLIT_NO_EMPTY) ?: [];
    }

    private static function routeForFile(string $rel): string
    {
        $rel = ltrim(str_replace('\\', '/', $rel), '/');
        $base = basename($rel);
        $dir = dirname($rel);
        $dir = ($dir === '.' || $dir === '/' || $dir === '') ? '' : trim($dir, '/');
        if (strtolower($base) === 'index.html' || strtolower($base) === 'index.htm') {
            return $dir === '' ? '/' : '/' . $dir . '/';
        }
        $stem = preg_replace('/\.html?$/i', '', $base) ?? $base;
        return '/' . ($dir === '' ? '' : $dir . '/') . $stem . '/';
    }

    private static function normalizeRoute(string $path): string
    {
        $path = '/' . ltrim($path, '/');
        if (preg_match('~(?:^|/)index\.html?$~i', $path)) {
            $path = (string) preg_replace('~index\.html?$~i', '', $path);
        } elseif (preg_match('/\.html?$/i', $path)) {
            $path = (string) preg_replace('/\.html?$/i', '/', $path);
        }
        $path = preg_replace('~/{2,}~', '/', $path) ?? $path;
        if ($path !== '/' && !str_ends_with($path, '/')) {
            $path .= '/';
        }
        return $path;
    }

    private static function isActiveClass(string $token): bool
    {
        return preg_match('/(^|[-_])(active|current|selected|opened|visible)$/i', $token) === 1;
    }

    private static function loadBlocks(): array
    {
        $data = Vault::load('blocks', []);
        $list = [];
        foreach (($data['blocks'] ?? []) as $block) {
            if (!is_array($block) || empty($block['id']) || !self::validId((string) $block['id'])) {
                continue;
            }
            $list[] = [
                'id' => (string) $block['id'],
                'name' => (string) ($block['name'] ?? $block['id']),
                'tag' => (string) ($block['tag'] ?? ''),
                'classes' => (string) ($block['classes'] ?? ''),
                'signature' => (string) ($block['signature'] ?? ''),
                'template' => (string) ($block['template'] ?? ''),
                'active' => is_array($block['active'] ?? null) ? $block['active'] : ['classes' => [], 'aria' => null],
                'pages' => (int) ($block['pages'] ?? 0),
                'created' => (int) ($block['created'] ?? 0),
                'updated' => (int) ($block['updated'] ?? 0),
            ];
        }
        return $list;
    }

    private static function storeBlocks(array $blocks): void
    {
        Vault::store('blocks', ['blocks' => array_values($blocks)]);
    }

    private static function publicBlock(array $block): array
    {
        return [
            'id' => $block['id'],
            'name' => $block['name'],
            'tag' => $block['tag'],
            'classes' => $block['classes'],
            'signature' => $block['signature'],
            'template' => $block['template'],
            'active' => $block['active'],
            'pages' => (int) $block['pages'],
            'size' => strlen($block['template']),
            'created' => (int) $block['created'],
            'updated' => (int) $block['updated'],
        ];
    }

    private static function validId(string $id): bool
    {
        return preg_match('/^[a-z0-9-]{4,40}$/', $id) === 1;
    }

    private static function pageFiles(): array
    {
        $root = realpath(Kernel::$root) ?: Kernel::$root;
        $cms = realpath(Kernel::$cms) ?: Kernel::$cms;
        $files = [];
        $walk = static function (string $dir, string $rel) use (&$walk, &$files, $root, $cms): void {
            $entries = @scandir($dir, SCANDIR_SORT_NONE);
            if ($entries === false) {
                return;
            }
            foreach ($entries as $name) {
                if ($name === '.' || $name === '..' || str_starts_with($name, '.') || $name === 'node_modules') {
                    continue;
                }
                $abs = $dir . DIRECTORY_SEPARATOR . $name;
                if (is_link($abs)) {
                    continue;
                }
                $real = realpath($abs);
                if ($real === false) {
                    continue;
                }
                if (self::withinDir($real, $cms)) {
                    continue;
                }
                if (!self::withinDir($real, $root)) {
                    continue;
                }
                $childRel = $rel === '' ? $name : $rel . '/' . $name;
                if (is_dir($real)) {
                    $walk($real, $childRel);
                    continue;
                }
                $ext = strtolower((string) pathinfo($name, PATHINFO_EXTENSION));
                if ($ext === 'html' || $ext === 'htm') {
                    $files[] = $childRel;
                }
            }
        };
        $walk($root, '');
        sort($files, SORT_STRING);
        return $files;
    }

    private static function samplePages(array $files): array
    {
        $files = array_values(array_filter($files, static function (string $f): bool {
            return strtolower(basename($f)) !== '404.html' && strtolower(basename($f)) !== '404.htm';
        }));
        if (count($files) <= self::SCAN_SAMPLE) {
            return $files;
        }
        $picked = [];
        $pick = static function (string $f) use (&$picked): void {
            if (count($picked) >= self::SCAN_SAMPLE) {
                return;
            }
            $picked[$f] = true;
        };
        if (in_array('index.html', $files, true)) {
            $pick('index.html');
        }
        $sections = [];
        foreach ($files as $f) {
            $dir = dirname($f);
            $section = ($dir === '.' || $dir === '') ? '' : explode('/', $dir)[0];
            $sections[$section][] = $f;
        }
        foreach ($sections as $sectionFiles) {
            $pick($sectionFiles[0]);
            if (count($sectionFiles) > 1) {
                $pick($sectionFiles[count($sectionFiles) - 1]);
            }
        }
        if (count($picked) < self::SCAN_SAMPLE) {
            $remaining = array_values(array_filter($files, static fn(string $f): bool => !isset($picked[$f])));
            $slots = self::SCAN_SAMPLE - count($picked);
            $step = max(1, (int) floor(count($remaining) / max(1, $slots)));
            for ($i = 0; $i < count($remaining) && count($picked) < self::SCAN_SAMPLE; $i += $step) {
                $pick($remaining[$i]);
            }
            if (count($picked) < self::SCAN_SAMPLE) {
                foreach ($remaining as $f) {
                    if (count($picked) >= self::SCAN_SAMPLE) {
                        break;
                    }
                    $pick($f);
                }
            }
        }
        $out = array_keys($picked);
        sort($out, SORT_STRING);
        return $out;
    }

    private static function loadDom(string $html): ?\DOMDocument
    {
        if (!class_exists(\DOMDocument::class)) {
            return null;
        }
        $dom = new \DOMDocument();
        $prev = libxml_use_internal_errors(true);
        libxml_clear_errors();
        try {
            $ok = $dom->loadHTML($html, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING | LIBXML_COMPACT);
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($prev);
        }
        return $ok ? $dom : null;
    }

    private static function candidateElements(\DOMDocument $dom): array
    {
        $body = $dom->getElementsByTagName('body')->item(0);
        if (!$body) {
            return [];
        }
        $out = [];
        $skip = ['script', 'style', 'noscript', 'template', 'main', 'link', 'meta', 'svg', 'head', 'title'];
        $add = static function (\DOMElement $el) use (&$out, $skip): void {
            $tag = strtolower($el->tagName);
            if (in_array($tag, $skip, true)) {
                return;
            }
            if ($el->getElementsByTagName('*')->length < 1) {
                return;
            }
            $sig = self::signature($el);
            if ($sig !== '') {
                $out[] = ['el' => $el, 'tag' => $tag, 'signature' => $sig];
            }
        };
        $children = [];
        foreach ($body->childNodes as $node) {
            if ($node instanceof \DOMElement) {
                $children[] = $node;
            }
        }
        foreach ($children as $child) {
            $tag = strtolower($child->tagName);
            if (in_array($tag, $skip, true)) {
                continue;
            }
            $add($child);
        }
        if (count($children) === 1 && in_array(strtolower($children[0]->tagName), ['div', 'section'], true)) {
            foreach ($children[0]->childNodes as $node) {
                if (!$node instanceof \DOMElement) {
                    continue;
                }
                $tag = strtolower($node->tagName);
                if (in_array($tag, $skip, true)) {
                    continue;
                }
                $add($node);
            }
        }
        return $out;
    }

    private static function signature(\DOMElement $el): string
    {
        return sha1(self::signatureNode($el, 0));
    }

    private static function signatureNode(\DOMElement $el, int $depth): string
    {
        $tag = strtolower($el->tagName);
        $classes = self::stableClasses($el->getAttribute('class'));
        $head = $tag . ($classes ? '.' . implode('.', $classes) : '');
        if ($depth >= 12) {
            return $head;
        }
        $inner = '';
        foreach ($el->childNodes as $child) {
            if ($child instanceof \DOMElement) {
                $inner .= self::signatureNode($child, $depth + 1);
            }
        }
        return $head . '[' . $inner . ']';
    }

    private static function stableClasses(string $classAttr): array
    {
        $tokens = preg_split('/\s+/', trim($classAttr), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $out = [];
        foreach ($tokens as $token) {
            if (preg_match('/(^|[-_])(active|current|selected|opened|open|visible|shown|hidden)$/i', $token)) {
                continue;
            }
            $out[] = $token;
        }
        sort($out, SORT_STRING);
        return $out;
    }

    private static function normalizeClassAttr(string $value): string
    {
        $value = trim((string) preg_replace('/\s+/', ' ', $value));
        return $value;
    }

    private static function domOrdinal(\DOMDocument $dom, \DOMElement $el, string $classAttr): int
    {
        $tag = strtolower($el->tagName);
        $want = self::normalizeClassAttr($classAttr);
        $index = 0;
        foreach ($dom->getElementsByTagName('*') as $node) {
            if (!$node instanceof \DOMElement) {
                continue;
            }
            if (strtolower($node->tagName) !== $tag) {
                continue;
            }
            if (self::normalizeClassAttr($node->getAttribute('class')) !== $want) {
                continue;
            }
            if ($node->isSameNode($el)) {
                return $index;
            }
            $index++;
        }
        return -1;
    }

    private static function sourceRange(string $html, string $tag, string $classAttr, int $ordinal): ?array
    {
        if ($tag === '') {
            return null;
        }
        $ranges = self::tagRanges($html, $tag);
        $want = self::normalizeClassAttr($classAttr);
        $matches = [];
        foreach ($ranges as $range) {
            if ($range['class'] === $want) {
                $matches[] = $range;
            }
        }
        if (!$matches) {
            return null;
        }
        if (isset($matches[$ordinal])) {
            return $matches[$ordinal];
        }
        return count($matches) === 1 ? $matches[0] : null;
    }

    private static function tagRanges(string $html, string $tag): array
    {
        $q = preg_quote($tag, '~');
        $pattern = '~<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<![^>]*>'
            . '|<script\b[^>]*>[\s\S]*?</script\s*>|<style\b[^>]*>[\s\S]*?</style\s*>'
            . '|</?' . $q . '\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>~i';
        if (!preg_match_all($pattern, $html, $m, PREG_OFFSET_CAPTURE)) {
            return [];
        }
        $void = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'];
        $ranges = [];
        $stack = [];
        foreach ($m[0] as $hit) {
            $raw = (string) $hit[0];
            $off = (int) $hit[1];
            if (!preg_match('~^<(/?)' . $q . '\b~i', $raw, $tm)) {
                continue;
            }
            if ($tm[1] === '/') {
                if ($stack) {
                    $rec = array_pop($stack);
                    $rec['end'] = $off + strlen($raw);
                    $ranges[] = $rec;
                }
                continue;
            }
            $self = preg_match('~/\s*>$~', $raw) === 1 || in_array(strtolower($tag), $void, true);
            $cls = '';
            if (preg_match('~(?:^|\s)class\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))~i', $raw, $cm)) {
                $cls = (string) ($cm[1] ?? '');
                if ($cls === '' && isset($cm[2])) {
                    $cls = (string) $cm[2];
                }
                if ($cls === '' && isset($cm[3])) {
                    $cls = (string) $cm[3];
                }
            }
            $rec = ['start' => $off, 'end' => null, 'class' => self::normalizeClassAttr($cls)];
            if ($self) {
                $rec['end'] = $off + strlen($raw);
                $ranges[] = $rec;
            } else {
                $stack[] = $rec;
            }
        }
        $out = [];
        foreach ($ranges as $range) {
            if ($range['end'] !== null) {
                $out[] = $range;
            }
        }
        usort($out, static fn(array $a, array $b): int => $a['start'] <=> $b['start']);
        return $out;
    }

    private static function autoLabel(string $tag, string $classes): string
    {
        $low = strtolower($classes);
        if ($tag === 'header') {
            return 'Шапка сайта';
        }
        if ($tag === 'footer') {
            return 'Подвал сайта';
        }
        if ($tag === 'nav') {
            return 'Меню';
        }
        if ($tag === 'aside') {
            return 'Боковая панель';
        }
        if (str_contains($low, 'cookie')) {
            return 'Cookie-баннер';
        }
        if (str_contains($low, 'cta')) {
            return 'Блок призыва';
        }
        if (str_contains($low, 'top')) {
            return 'Верхняя панель';
        }
        $first = trim($classes) !== '' ? explode(' ', trim($classes))[0] : '';
        return $first !== '' ? $tag . ' .' . $first : $tag;
    }

    private static function dirForPath(string $rel): string
    {
        $dir = dirname(str_replace('\\', '/', $rel));
        return ($dir === '.' || $dir === '/' || $dir === '') ? '' : trim($dir, '/');
    }

    private static function absPath(string $rel): string
    {
        return Kernel::$root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, ltrim($rel, '/'));
    }

    private static function withinDir(string $path, string $dir): bool
    {
        $path = rtrim(str_replace('\\', '/', $path), '/');
        $dir = rtrim(str_replace('\\', '/', realpath($dir) ?: $dir), '/');
        if (DIRECTORY_SEPARATOR === '\\') {
            return strncasecmp($path . '/', $dir . '/', strlen($dir) + 1) === 0;
        }
        return strncmp($path . '/', $dir . '/', strlen($dir) + 1) === 0;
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
