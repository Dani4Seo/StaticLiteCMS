<?php
declare(strict_types=1);

namespace StaticLite;

final class Passport
{
    private const FIELDS = [
        'name' => ['type' => 'text', 'required' => true],
        'domain' => ['type' => 'text'],
        'base_url' => ['type' => 'url', 'aliases' => ['base_url', 'url']],
        'city' => ['type' => 'text'],
        'region' => ['type' => 'text'],
        'price_from' => ['type' => 'text'],
        'phone' => ['type' => 'phone', 'required' => true],
        'email' => ['type' => 'email'],
        'hours' => ['type' => 'text'],
        'hours_short' => ['type' => 'text'],
        'inn' => ['type' => 'digits'],
        'ogrn' => ['type' => 'digits'],
        'address' => ['type' => 'text'],
        'form_email' => ['type' => 'emails', 'required' => true],
        'form_from' => ['type' => 'email'],
        'form_min_seconds' => ['type' => 'int', 'min' => 0],
        'rate_limit_max' => ['type' => 'int', 'min' => 1],
        'rate_limit_window' => ['type' => 'int', 'min' => 1],
    ];

    private const LABELS = [
        'name' => 'Название сайта',
        'domain' => 'Домен',
        'base_url' => 'Базовый URL',
        'city' => 'Город',
        'region' => 'Регион',
        'price_from' => 'Цена от',
        'phone' => 'Телефон',
        'email' => 'Email',
        'hours' => 'Часы работы',
        'hours_short' => 'Часы работы (кратко)',
        'inn' => 'ИНН',
        'ogrn' => 'ОГРН',
        'address' => 'Адрес',
        'form_email' => 'Получатели заявок',
        'form_from' => 'Отправитель писем',
        'form_min_seconds' => 'Мин. время заполнения формы, сек',
        'rate_limit_max' => 'Лимит заявок за окно',
        'rate_limit_window' => 'Окно лимита, сек',
    ];

    private const METRICS = [
        'header' => 'includes/metrics-header.php',
        'footer' => 'includes/metrics-footer.php',
    ];

    private const DEFAULT_SOURCE = 'config.php';

    public static function defaultConfig(): array
    {
        return [
            'name' => '',
            'url' => '',
            'city' => '',
            'region' => '',
            'price_from' => '',
            'phone' => '',
            'tel' => '',
            'email' => '',
            'hours' => '',
            'hours_short' => '',
            'inn' => '',
            'ogrn' => '',
            'address' => '',
            'form_email' => '',
            'form_from' => '',
            'form_min_seconds' => 3,
            'rate_limit_max' => 5,
            'rate_limit_window' => 600,
        ];
    }

    public static function load(): array
    {
        $sourceRel = self::source();
        $path = self::absPath($sourceRel);
        $exists = is_file($path);
        $config = [];
        $error = null;
        if ($exists) {
            try {
                $config = self::readConfig($path);
            } catch (\Throwable $e) {
                $error = Lang::t('Не удалось прочитать {file}: {message}', ['file' => $sourceRel, 'message' => $e->getMessage()]);
            }
        } else {
            $config = self::defaultConfig();
        }
        $values = [];
        $present = [];
        foreach (self::FIELDS as $logical => $def) {
            $key = self::keyFor($config, $logical);
            if ($key === null) {
                continue;
            }
            $present[$logical] = true;
            $val = $config[$key] ?? '';
            $values[$logical] = is_scalar($val) ? (string) $val : '';
        }

        $hashes = ['config' => $exists ? (string) hash_file('sha256', $path) : null];
        $variables = Vault::load('passport-vars');
        $hashes['variables'] = self::variablesHash($variables);
        $metrics = [];
        foreach (self::METRICS as $key => $rel) {
            $m = self::readSnippet($rel);
            $metrics[$key] = $m;
            $hashes['metrics_' . $key] = $m['hash'];
        }

        return [
            'exists' => $exists,
            'source' => $sourceRel,
            'error' => $error,
            'values' => $values,
            'variables' => (object) $variables,
            'present' => $present,
            'labels' => self::LABELS,
            'hashes' => $hashes,
            'metrics' => $metrics,
            'integrations' => [
                'contacts' => is_file(Kernel::$root . DIRECTORY_SEPARATOR . 'contacts.php'),
                'send' => is_file(Kernel::$root . DIRECTORY_SEPARATOR . 'send.php'),
            ],
        ];
    }

    public static function placeholderValues(): array
    {
        $custom = Vault::load('passport-vars');
        $path = self::absPath(self::source());
        if (!is_file($path)) {
            return $custom;
        }
        try {
            $config = self::readConfig($path);
        } catch (\Throwable $e) {
            return $custom;
        }
        $values = [];
        foreach (self::FIELDS as $logical => $def) {
            $key = self::keyFor($config, $logical);
            if ($key === null) {
                continue;
            }
            $val = $config[$key] ?? '';
            if (is_scalar($val)) {
                $values[$logical] = trim((string) $val);
            }
        }
        $phone = $values['phone'] ?? '';
        if ($phone !== '') {
            $digits = preg_replace('/[^0-9+]/', '', $phone);
            if ($digits !== null && $digits !== '') {
                $values['phone_href'] = 'tel:' . $digits;
            }
        }
        $requisites = [];
        if (!empty($values['inn'])) {
            $requisites[] = 'ИНН ' . $values['inn'];
        }
        if (!empty($values['ogrn'])) {
            $requisites[] = 'ОГРН ' . $values['ogrn'];
        }
        if (!empty($values['address'])) {
            $requisites[] = $values['address'];
        }
        if ($requisites) {
            $values['requisites'] = implode('. ', $requisites) . '.';
        }
        return $values + $custom;
    }

    public static function renderPlaceholders(string $html): string
    {
        if (!str_contains($html, '{{')) {
            return $html;
        }
        $values = self::placeholderValues();
        if (!$values) {
            return $html;
        }
        $out = preg_replace_callback('/\{\{\s*([a-z0-9_]+)\s*\}\}/i', static function (array $m) use ($values): string {
            $key = strtolower($m[1]);
            if (!array_key_exists($key, $values)) {
                return $m[0];
            }
            return htmlspecialchars((string) $values[$key], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        }, $html);
        return is_string($out) ? $out : $html;
    }

    private static function variablesHash(array $variables): string
    {
        return hash('sha256', serialize($variables));
    }

    private static function validateVariables(mixed $rows): array
    {
        if (!is_array($rows) || !array_is_list($rows)) {
            throw new ApiError(Lang::t('Некорректный список переменных.'), 422);
        }
        $variables = [];
        foreach ($rows as $row) {
            if (!is_array($row) || !is_string($row['name'] ?? null) || !is_string($row['value'] ?? null)) {
                throw new ApiError(Lang::t('Некорректный список переменных.'), 422);
            }
            $name = strtolower(trim($row['name']));
            if (!preg_match('/^[a-z][a-z0-9_]{0,63}$/D', $name)) {
                throw new ApiError(Lang::t('Начните имя с латинской буквы. Допустимы латинские буквы, цифры и подчёркивание, до 64 символов.'), 422);
            }
            if (isset(self::FIELDS[$name]) || in_array($name, ['phone_href', 'requisites', 'tel', 'url'], true)) {
                throw new ApiError(Lang::t('Имя «{name}» занято полем паспорта.', ['name' => $name]), 422);
            }
            if (isset($variables[$name])) {
                throw new ApiError(Lang::t('Имя «{name}» указано дважды.', ['name' => $name]), 422);
            }
            $variables[$name] = $row['value'];
        }
        return $variables;
    }

    public static function save(array $fields, array $metrics, array $hashes, mixed $rows = null): array
    {
        if ($rows === null) {
            $saved = self::saveFields($fields, $metrics, $hashes);
            return ['ok' => true, 'saved' => $saved, 'passport' => self::load()];
        }
        $variables = self::validateVariables($rows);
        $saved = [];
        Vault::update('passport-vars', static function (array $current) use ($variables, $fields, $metrics, $hashes, &$saved): array {
            if (($hashes['variables'] ?? null) !== self::variablesHash($current)) {
                throw new ApiError(Lang::t('Переменные изменились в другой вкладке. Обновите паспорт сайта.'), 409);
            }
            if ($fields || $metrics) {
                $saved = self::saveFields($fields, $metrics, $hashes);
            }
            if ($variables !== $current) {
                $saved[] = Lang::t('Свои переменные');
            }
            return $variables;
        });
        return ['ok' => true, 'saved' => $saved, 'passport' => self::load()];
    }

    private static function saveFields(array $fields, array $metrics, array $hashes): array
    {
        $sourceRel = self::source();
        $path = self::absPath($sourceRel);
        if (!is_file($path)) {
            return self::createConfig($sourceRel, $fields, $metrics, $hashes);
        }
        $raw = @file_get_contents($path);
        if ($raw === false) {
            throw new ApiError(Lang::t('Не удалось прочитать {file}.', ['file' => $sourceRel]), 500);
        }
        try {
            $config = self::readConfig($path);
        } catch (\Throwable $e) {
            throw new ApiError(Lang::t('Не удалось прочитать {file}: {message}', ['file' => $sourceRel, 'message' => $e->getMessage()]), 422);
        }
        $oldConfig = $config;

        $content = $raw;
        $submittedPhone = null;

        foreach (self::FIELDS as $logical => $def) {
            if (!array_key_exists($logical, $fields)) {
                continue;
            }
            $key = self::keyFor($config, $logical);
            if ($key === null) {
                continue;
            }
            $value = self::validate($logical, $def, $fields[$logical]);
            $literal = ($def['type'] ?? '') === 'int' ? (int) $value : $value;
            if ($logical === 'phone') {
                $submittedPhone = $value;
            }
            $current = is_scalar($config[$key] ?? null) ? (string) ($config[$key] ?? '') : '';
            if ((string) $literal === $current) {
                continue;
            }
            $replaced = self::replaceScalar($content, $key, $literal);
            if ($replaced === null) {
                throw new ApiError(Lang::t('Не удалось обновить поле {field} в {file}.', ['field' => self::LABELS[$logical] ?? $logical, 'file' => $sourceRel]), 500);
            }
            $content = $replaced;
            $config[$key] = $literal;
        }

        if ($submittedPhone !== null) {
            $digits = (string) preg_replace('/[^0-9+]/', '', $submittedPhone);
            if ($digits !== '') {
                $derived = [];
                if (array_key_exists('tel', $config)) {
                    $derived['tel'] = $digits;
                }
                if (array_key_exists('phone_href', $config)) {
                    $derived['phone_href'] = 'tel:' . $digits;
                }
                foreach ($derived as $key => $value) {
                    $current = is_scalar($config[$key] ?? null) ? (string) ($config[$key] ?? '') : '';
                    if ($value === $current) {
                        continue;
                    }
                    $replaced = self::replaceScalar($content, $key, $value);
                    if ($replaced !== null) {
                        $content = $replaced;
                        $config[$key] = $value;
                    }
                }
            }
        }

        $configChanged = $content !== $raw;
        if ($configChanged) {
            Syntax::check($sourceRel, $content);
        }

        $pending = [];
        if ($configChanged) {
            $pending[] = ['rel' => $sourceRel, 'content' => $content, 'hash' => $hashes['config'] ?? null];
        }

        foreach (self::METRICS as $key => $rel) {
            if (!array_key_exists($key, $metrics)) {
                continue;
            }
            $snippet = (string) $metrics[$key];
            $current = self::readSnippet($rel);
            if (!$current['exists']) {
                if (trim($snippet) === '') {
                    continue;
                }
                throw new ApiError(Lang::t('Файл {path} не найден.', ['path' => $rel]), 404);
            }
            $normalized = str_replace(["\r\n", "\r"], "\n", rtrim($snippet));
            $currentNorm = str_replace(["\r\n", "\r"], "\n", rtrim($current['snippet']));
            if ($normalized === $currentNorm) {
                continue;
            }
            $newContent = self::composeSnippet($rel, $snippet);
            Syntax::check($rel, $newContent);
            $pending[] = ['rel' => $rel, 'content' => $newContent, 'hash' => $hashes['metrics_' . $key] ?? $current['hash']];
        }

        $saved = [];
        foreach ($pending as $item) {
            $baseHash = isset($item['hash']) && is_string($item['hash']) && $item['hash'] !== '' ? $item['hash'] : null;
            Library::save($item['rel'], $item['content'], 'save', $baseHash, false);
            $saved[] = $item['rel'];
        }

        self::syncStaticContacts($config);
        self::syncStoredBlocks($oldConfig, $config);

        return $saved;
    }

    private static function createConfig(string $sourceRel, array $fields, array $metrics, array $hashes): array
    {
        $config = self::defaultConfig();
        foreach (self::FIELDS as $logical => $def) {
            $key = self::keyFor($config, $logical);
            if ($key === null) {
                continue;
            }
            if (array_key_exists($logical, $fields)) {
                $value = self::validate($logical, $def, $fields[$logical]);
                $config[$key] = ($def['type'] ?? '') === 'int' ? (int) $value : $value;
            } elseif (!empty($def['required']) && trim((string) ($config[$key] ?? '')) === '') {
                throw new ApiError(Lang::t('Поле «{field}» не должно быть пустым.', ['field' => self::LABELS[$logical] ?? $logical]), 422);
            }
        }
        $phone = trim((string) ($config['phone'] ?? ''));
        if ($phone !== '') {
            $digits = (string) preg_replace('/[^0-9+]/', '', $phone);
            if ($digits !== '') {
                $config['tel'] = $digits;
            }
        }
        $content = self::composeConfig($config);
        Syntax::check($sourceRel, $content);
        Library::create($sourceRel, $content);
        return array_merge([$sourceRel], self::saveFields([], $metrics, $hashes));
    }

    private static function composeConfig(array $config): string
    {
        $lines = [];
        foreach ($config as $key => $value) {
            if (is_int($value) || is_float($value)) {
                $out = (string) $value;
            } elseif (is_bool($value)) {
                $out = $value ? 'true' : 'false';
            } else {
                $out = var_export((string) $value, true);
            }
            $lines[] = '    ' . var_export((string) $key, true) . ' => ' . $out . ',';
        }
        return "<?php\ndeclare(strict_types=1);\n\nreturn [\n" . implode("\n", $lines) . "\n];\n";
    }

    public static function createContactsTemplate(): array
    {
        $rel = 'contacts.php';
        if (is_file(Kernel::$root . DIRECTORY_SEPARATOR . $rel)) {
            throw new ApiError(Lang::t('Файл {path} уже существует.', ['path' => $rel]), 409);
        }
        $template = SLC_DIR . DIRECTORY_SEPARATOR . 'examples' . DIRECTORY_SEPARATOR . 'contacts.php';
        $content = @file_get_contents($template);
        if (!is_string($content) || trim($content) === '') {
            throw new ApiError(Lang::t('Не найден шаблон contacts.php.'), 500);
        }
        Syntax::check($rel, $content);
        Library::create($rel, $content);
        return self::load();
    }

    public static function setSource(string $file): array
    {
        $rel = self::normalizeSource($file);
        $first = explode('/', $rel)[0] ?? '';
        $cmsName = basename(str_replace('\\', '/', Kernel::$cms));
        if ($first !== '' && strcasecmp($first, $cmsName) === 0) {
            throw new ApiError(Lang::t('Недопустимый путь.'), 400);
        }
        $abs = self::absPath($rel);
        if (!is_file($abs)) {
            throw new ApiError(Lang::t('Файл {path} не найден.', ['path' => $rel]), 404);
        }
        try {
            self::readConfig($abs);
        } catch (\Throwable $e) {
            throw new ApiError(Lang::t('Не удалось прочитать {file}: {message}', ['file' => $rel, 'message' => $e->getMessage()]), 422);
        }
        Vault::store('passport', ['file' => $rel]);
        return self::load();
    }

    private static function source(): string
    {
        $saved = Vault::load('passport', []);
        $file = isset($saved['file']) && is_string($saved['file']) ? trim($saved['file']) : '';
        if ($file === '') {
            return self::DEFAULT_SOURCE;
        }
        try {
            return self::normalizeSource($file);
        } catch (\Throwable $e) {
            return self::DEFAULT_SOURCE;
        }
    }

    private static function normalizeSource(string $file): string
    {
        $rel = Library::normalize(str_replace('\\', '/', $file));
        if ($rel === '') {
            throw new ApiError(Lang::t('Укажите путь к файлу данных.'), 422);
        }
        if (strtolower((string) pathinfo($rel, PATHINFO_EXTENSION)) !== 'php') {
            throw new ApiError(Lang::t('Файл данных должен быть PHP-файлом.'), 422);
        }
        return $rel;
    }

    private static function readConfig(string $path): array
    {
        $data = (static function (string $file) {
            return require $file;
        })($path);
        if (!is_array($data)) {
            throw new \RuntimeException(Lang::t('Файл данных должен возвращать массив.'));
        }
        return $data;
    }

    private static function keyFor(array $config, string $logical): ?string
    {
        $aliases = self::FIELDS[$logical]['aliases'] ?? [$logical];
        foreach ($aliases as $key) {
            if (array_key_exists($key, $config)) {
                return $key;
            }
        }
        return null;
    }

    private static function validate(string $logical, array $def, mixed $raw): string
    {
        $label = self::LABELS[$logical] ?? $logical;
        if (!is_scalar($raw) && $raw !== null) {
            throw new ApiError(Lang::t('Поле «{field}» заполнено неверно.', ['field' => $label]), 422);
        }
        $value = str_replace(["\r\n", "\r"], "\n", (string) $raw);
        if (str_contains($value, "\0")) {
            throw new ApiError(Lang::t('Поле «{field}» содержит недопустимые символы.', ['field' => $label]), 422);
        }
        $value = trim($value);
        if (($def['type'] ?? 'text') === 'text') {
            $value = trim((string) preg_replace('/[ \t]+/u', ' ', $value));
        }
        if (!empty($def['required']) && $value === '') {
            throw new ApiError(Lang::t('Поле «{field}» не должно быть пустым.', ['field' => $label]), 422);
        }
        $type = $def['type'] ?? 'text';
        if ($type === 'email' && $value !== '' && filter_var($value, FILTER_VALIDATE_EMAIL) === false) {
            throw new ApiError(Lang::t('Поле «{field}»: укажите корректный email.', ['field' => $label]), 422);
        }
        if ($type === 'emails') {
            $parts = array_values(array_filter(array_map('trim', preg_split('/[,;]+/', $value) ?: []), static fn($x) => $x !== ''));
            if (!$parts) {
                throw new ApiError(Lang::t('Поле «{field}»: укажите хотя бы один email.', ['field' => $label]), 422);
            }
            foreach ($parts as $part) {
                if (filter_var($part, FILTER_VALIDATE_EMAIL) === false) {
                    throw new ApiError(Lang::t('Поле «{field}»: укажите корректный email.', ['field' => $label]), 422);
                }
            }
            $value = implode(', ', $parts);
        }
        if ($type === 'url' && $value !== '') {
            if (filter_var($value, FILTER_VALIDATE_URL) === false || !preg_match('~^https?://~i', $value)) {
                throw new ApiError(Lang::t('Поле «{field}»: укажите корректный URL (http:// или https://).', ['field' => $label]), 422);
            }
        }
        if ($type === 'phone' && $value !== '') {
            if (!preg_match('/^[0-9+()\-\s]{5,30}$/u', $value)) {
                throw new ApiError(Lang::t('Поле «{field}»: укажите корректный номер телефона.', ['field' => $label]), 422);
            }
        }
        if ($type === 'digits' && $value !== '' && !preg_match('/^\d+$/', $value)) {
            throw new ApiError(Lang::t('Поле «{field}»: допустимы только цифры.', ['field' => $label]), 422);
        }
        if ($type === 'int') {
            if ($value === '' || !preg_match('/^\d+$/', $value)) {
                throw new ApiError(Lang::t('Поле «{field}»: укажите целое число.', ['field' => $label]), 422);
            }
            $min = (int) ($def['min'] ?? 0);
            if ((int) $value < $min) {
                throw new ApiError(Lang::t('Поле «{field}»: минимальное значение — {min}.', ['field' => $label, 'min' => $min]), 422);
            }
            $value = (string) ((int) $value);
        }
        return $value;
    }

    private static function replaceScalar(string $content, string $key, int|string $value): ?string
    {
        $encoded = var_export($value, true);
        $pattern = '/^([ \t]*([\'"])' . preg_quote($key, '/') . '\2\s*=>\s*)(?:\'(?:\\\\.|[^\'\\\\])*\'|"(?:\\\\.|[^"\\\\])*"|[^,\r\n]+)/m';
        $count = 0;
        $result = preg_replace_callback($pattern, static function (array $m) use ($encoded): string {
            return $m[1] . $encoded;
        }, $content, 1, $count);
        if ($result === null || $count !== 1) {
            return null;
        }
        return $result;
    }

    private static function readSnippet(string $rel): array
    {
        $path = self::absPath($rel);
        if (!is_file($path)) {
            return ['exists' => false, 'snippet' => '', 'hash' => null, 'path' => $rel];
        }
        $raw = @file_get_contents($path);
        if ($raw === false) {
            $raw = '';
        }
        $snippet = $raw;
        if (preg_match('/^\s*<\?php[\s\S]*?\?>\s*/', $raw, $m)) {
            $snippet = substr($raw, strlen($m[0]));
        }
        return [
            'exists' => true,
            'snippet' => $snippet,
            'hash' => hash('sha256', $raw),
            'path' => $rel,
        ];
    }

    private static function composeSnippet(string $rel, string $snippet): string
    {
        $snippet = str_replace(["\r\n", "\r"], "\n", rtrim($snippet));
        $path = self::absPath($rel);
        $raw = is_file($path) ? (string) @file_get_contents($path) : '';
        $defaultPrefix = "<?php\n/**\n * Код счётчиков подключается через metrics.php и assets/js/metrics.js без пересборки.\n */\n?>\n";
        $prefix = $defaultPrefix;
        if ($raw !== '') {
            if (preg_match('/^\s*<\?php[\s\S]*?\?>\s*/', $raw, $m)) {
                $prefix = rtrim($m[0]) . "\n";
            } elseif (str_contains($raw, '<?php')) {
                $prefix = '';
            } else {
                $prefix = '';
            }
        }
        if (trim($snippet) === '') {
            return $prefix;
        }
        return $prefix . $snippet . "\n";
    }

    private static function syncStaticContacts(array $config): void
    {
        if (!is_file(Kernel::$root . DIRECTORY_SEPARATOR . 'contacts.php')) {
            return;
        }
        $public = self::publicContacts($config);
        $root = realpath(Kernel::$root) ?: Kernel::$root;
        $cms = str_replace('\\', '/', realpath(Kernel::$cms) ?: Kernel::$cms);
        $cmsPrefix = rtrim($cms, '/') . '/';
        try {
            $directory = new \RecursiveDirectoryIterator($root, \FilesystemIterator::SKIP_DOTS);
            $filter = new \RecursiveCallbackFilterIterator($directory, static function (\SplFileInfo $item) use ($cms, $cmsPrefix): bool {
                $path = str_replace('\\', '/', $item->getPathname());
                if ($item->isLink()) {
                    return false;
                }
                return $path !== $cms && strpos($path . '/', $cmsPrefix) !== 0;
            });
            foreach (new \RecursiveIteratorIterator($filter) as $file) {
                if (!$file->isFile() || strtolower($file->getExtension()) !== 'html') {
                    continue;
                }
                $path = $file->getPathname();
                $real = realpath($path);
                if ($real === false || is_link($path) || !self::withinDir($real, $root) || self::withinDir($real, Kernel::$cms)) {
                    continue;
                }
                $raw = @file_get_contents($real);
                if ($raw === false || $raw === '' || stripos($raw, 'data-contact-fallback') === false) {
                    continue;
                }
                $updated = self::syncHtmlContacts($raw, $public);
                if ($updated !== null && $updated !== $raw) {
                    @file_put_contents($real, $updated, LOCK_EX);
                }
            }
        } catch (\Throwable $e) {
            Kernel::log($e);
        }
    }

    private static function syncStoredBlocks(array $oldConfig, array $newConfig): void
    {
        if (!Vault::exists('blocks')) {
            return;
        }
        $old = self::publicContacts($oldConfig);
        $new = self::publicContacts($newConfig);
        $changes = [];
        foreach (['name', 'phone', 'email', 'hours', 'hours_short'] as $key) {
            self::addContactChange($changes, $old[$key] ?? null, $new[$key] ?? null);
        }
        $oldReq = is_string($old['requisites'] ?? null) ? trim($old['requisites']) : '';
        $newReq = is_string($new['requisites'] ?? null) ? trim($new['requisites']) : '';
        if ($oldReq !== '' && $oldReq !== 'Администрация сайта.' && $newReq !== '' && $oldReq !== $newReq) {
            $changes[] = ['from' => $oldReq, 'to' => $newReq];
        }
        $oldHref = is_string($old['phone_href'] ?? null) ? trim($old['phone_href']) : '';
        $newHref = is_string($new['phone_href'] ?? null) ? trim($new['phone_href']) : '';
        self::addContactChange($changes, $oldHref, $newHref);
        $oldDigits = preg_replace('/[^0-9+]/', '', (string) ($old['phone'] ?? ''));
        $newDigits = preg_replace('/[^0-9+]/', '', (string) ($new['phone'] ?? ''));
        if ($oldDigits !== null && $newDigits !== null && strlen((string) preg_replace('/\D/', '', $oldDigits)) >= 10) {
            self::addContactChange($changes, $oldDigits, $newDigits);
        }
        if (!$changes) {
            return;
        }
        usort($changes, static fn(array $a, array $b): int => strlen($b['from']) <=> strlen($a['from']));
        try {
            Vault::update('blocks', static function (array $data) use ($changes): array {
                if (!is_array($data['blocks'] ?? null)) {
                    return $data;
                }
                foreach ($data['blocks'] as &$block) {
                    if (!is_array($block) || !is_string($block['template'] ?? null)) {
                        continue;
                    }
                    // Contact text may also be part of a placeholder name.
                    $parts = preg_split('/(\{\{\s*[a-z0-9_]+\s*\}\})/i', $block['template'], -1, PREG_SPLIT_DELIM_CAPTURE);
                    if ($parts === false) {
                        continue;
                    }
                    for ($i = 0; $i < count($parts); $i += 2) {
                        foreach ($changes as $change) {
                            $parts[$i] = str_replace($change['from'], $change['to'], $parts[$i]);
                        }
                    }
                    $block['template'] = implode('', $parts);
                }
                unset($block);
                return $data;
            }, ['blocks' => []]);
        } catch (\Throwable $e) {
            Kernel::log($e);
        }
    }

    private static function withinDir(string $path, string $dir): bool
    {
        $path = str_replace('\\', '/', $path);
        $dir = rtrim(str_replace('\\', '/', realpath($dir) ?: $dir), '/');
        $path = rtrim($path, '/');
        if (DIRECTORY_SEPARATOR === '\\') {
            return strncasecmp($path . '/', $dir . '/', strlen($dir) + 1) === 0;
        }
        return strncmp($path . '/', $dir . '/', strlen($dir) + 1) === 0;
    }

    private static function publicContacts(array $config): array
    {
        $phone = trim((string) ($config['phone'] ?? ''));
        $telSource = $phone !== '' ? $phone : trim((string) ($config['tel'] ?? ''));
        $digits = preg_replace('/[^0-9+]/', '', $telSource);
        $phoneHref = ($digits !== null && $digits !== '') ? 'tel:' . $digits : '';
        $email = trim((string) ($config['email'] ?? ''));
        $hours = (string) ($config['hours'] ?? '');
        $hoursShort = (string) ($config['hours_short'] ?? $hours);

        $requisites = [];
        if (!empty($config['inn'])) {
            $requisites[] = 'ИНН ' . $config['inn'];
        }
        if (!empty($config['ogrn'])) {
            $requisites[] = 'ОГРН ' . $config['ogrn'];
        }
        if (!empty($config['address'])) {
            $requisites[] = $config['address'];
        }

        return [
            'name' => (string) ($config['name'] ?? ''),
            'phone' => $phone,
            'phone_href' => $phoneHref,
            'email' => $email,
            'hours' => $hours,
            'hours_short' => $hoursShort,
            'requisites' => $requisites ? implode('. ', $requisites) . '.' : 'Администрация сайта.',
            'inn' => (string) ($config['inn'] ?? ''),
            'ogrn' => (string) ($config['ogrn'] ?? ''),
            'address' => (string) ($config['address'] ?? ''),
            'city' => (string) ($config['city'] ?? ''),
            'region' => (string) ($config['region'] ?? ''),
        ];
    }

    private static function syncHtmlContacts(string $html, array $new): ?string
    {
        if (!preg_match('~(<script\b[^>]*\bdata-contact-fallback\b[^>]*>)([\s\S]*?)(</script>)~i', $html, $m, PREG_OFFSET_CAPTURE)) {
            return null;
        }
        $old = json_decode(trim($m[2][0]), true);
        if (!is_array($old)) {
            return null;
        }

        $changes = [];
        foreach (['name', 'phone', 'email', 'hours', 'hours_short'] as $key) {
            self::addContactChange($changes, $old[$key] ?? null, $new[$key] ?? null);
        }
        $oldRequisites = is_string($old['requisites'] ?? null) ? trim($old['requisites']) : '';
        $newRequisites = is_string($new['requisites'] ?? null) ? trim($new['requisites']) : '';
        if ($oldRequisites !== '' && $oldRequisites !== 'Администрация сайта.' && $newRequisites !== '' && $oldRequisites !== $newRequisites) {
            $changes[] = ['from' => $oldRequisites, 'to' => $newRequisites];
        }

        $oldPhone = is_string($old['phone'] ?? null) ? trim($old['phone']) : '';
        $oldHref = is_string($old['phone_href'] ?? null) ? trim($old['phone_href']) : '';
        if ($oldHref === '' && $oldPhone !== '') {
            $derived = preg_replace('/[^0-9+]/', '', $oldPhone);
            if ($derived !== null && $derived !== '') {
                $oldHref = 'tel:' . $derived;
            }
        }
        $newHref = is_string($new['phone_href'] ?? null) ? trim($new['phone_href']) : '';
        self::addContactChange($changes, $oldHref, $newHref);

        $oldDigits = preg_replace('/[^0-9+]/', '', $oldPhone !== '' ? $oldPhone : $oldHref);
        $newDigits = preg_replace('/[^0-9+]/', '', ($new['phone'] ?? '') !== '' ? (string) $new['phone'] : $newHref);
        if ($oldDigits !== null && $newDigits !== null && strlen((string) preg_replace('/\D/', '', $oldDigits)) >= 10) {
            self::addContactChange($changes, $oldDigits, $newDigits);
        }

        usort($changes, static fn(array $a, array $b): int => strlen($b['from']) <=> strlen($a['from']));

        $fallback = $old;
        foreach (['name', 'phone', 'phone_href', 'email', 'hours', 'hours_short', 'requisites', 'inn', 'ogrn', 'address', 'city', 'region'] as $key) {
            if (array_key_exists($key, $fallback) && array_key_exists($key, $new)) {
                $fallback[$key] = (string) $new[$key];
            }
        }
        $json = json_encode($fallback, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($json === false) {
            return null;
        }

        $before = substr($html, 0, $m[0][1]);
        $after = substr($html, $m[0][1] + strlen($m[0][0]));
        if ($changes) {
            $replace = static function (string $text) use ($changes): string {
                foreach ($changes as $change) {
                    if (strpos($text, $change['from']) !== false) {
                        $text = str_replace($change['from'], $change['to'], $text);
                    }
                }
                return $text;
            };
            $before = $replace($before);
            $after = $replace($after);
        }

        $out = $before . $m[1][0] . $json . $m[3][0] . $after;
        return $out === $html ? null : $out;
    }

    private static function addContactChange(array &$changes, mixed $from, mixed $to): void
    {
        if (!is_string($from) || !is_string($to)) {
            return;
        }
        $from = trim($from);
        $to = trim($to);
        if ($from !== '' && $to !== '' && $from !== $to) {
            $changes[] = ['from' => $from, 'to' => $to];
        }
    }

    private static function absPath(string $rel): string
    {
        return Kernel::$root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, ltrim($rel, '/'));
    }
}
