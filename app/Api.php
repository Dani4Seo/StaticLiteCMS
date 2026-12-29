<?php
declare(strict_types=1);

namespace StaticLite;

final class Api
{
    private const MAX_JSON_BODY = 8388608;

    public function handle(string $action): void
    {
        $method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
        $isPost = $method === 'POST';

        if ($action === 'widget') {
            $setup = !Auth::hasVault();
            $authed = !$setup && Auth::isAuthed();
            if (!$authed) {
                Kernel::json(['authed' => false]);
            }
            Kernel::json(['authed' => true, 'page' => $this->resolveWidgetPage()]);
        }
        if ($action === 'session') {
            Kernel::json($this->sessionPayload());
        }
        if ($action === 'setup') {
            Auth::requirePost();
            $b = $this->body();
            Auth::setup((string) ($b['password'] ?? ''), (string) ($b['confirm'] ?? ''));
            Kernel::json($this->sessionPayload());
        }
        if ($action === 'login') {
            Auth::requirePost();
            $b = $this->body();
            Auth::login((string) ($b['password'] ?? ''));
            Kernel::json($this->sessionPayload());
        }

        Auth::requireAuth();

        switch ($action) {
            case 'overview':
                Kernel::json(Library::overview());
                return;
            case 'list':
                Kernel::json(Library::listDir((string) ($_GET['dir'] ?? '')));
                return;
            case 'read':
                Kernel::json(Library::read((string) ($_GET['path'] ?? '')));
                return;
            case 'dirs':
                Kernel::json(['dirs' => Library::dirs()]);
                return;
            case 'pages':
                Kernel::json(['pages' => Library::pages()]);
                return;
            case 'collection':
                Kernel::json(Library::collection((string) ($_GET['type'] ?? 'all')));
                return;
            case 'search':
                Kernel::json(['results' => Library::search((string) ($_GET['q'] ?? ''))]);
                return;
            case 'history':
                $rel = Library::normalize((string) ($_GET['path'] ?? ''));
                if ($rel === '') {
                    throw new ApiError(Lang::t('Путь к файлу не указан.'), 400);
                }
                Kernel::json(['versions' => History::listFor($rel)]);
                return;
            case 'redirects':
                Kernel::json(Redirects::info());
                return;

            case 'blocks':
                Kernel::json(Blocks::listData());
                return;

            case 'blocks-job':
                Kernel::json(['job' => Blocks::job()]);
                return;
            case 'trash':
                Kernel::json(['items' => Trash::list()]);
                return;
            case 'journal':
                Kernel::json(['items' => Journal::all()]);
                return;
            case 'error-log':
                Kernel::json(Journal::errorLog());
                return;
            case 'links-scan':
                Kernel::json(Links::scan());
                return;
            case 'audit-scan':
                Kernel::json(Audit::scan());
                return;
            case 'passport':
                Kernel::json(Passport::load());
                return;
            case 'download':
                Library::download((string) ($_GET['path'] ?? ''));
                return;
            case 'download-zip':
                Library::downloadZip((string) ($_GET['path'] ?? ''));
                return;
        }

        if (!$isPost) {
            throw new ApiError(Lang::t('Метод не поддерживается.'), 405);
        }
        Auth::requireCsrf();
        $b = $this->body();

        switch ($action) {
            case 'save':
                $baseHash = isset($b['base_hash']) && is_string($b['base_hash']) && $b['base_hash'] !== '' ? $b['base_hash'] : null;
                $force = !empty($b['force']);
                $ignoreSyntax = !empty($b['ignore_syntax']);
                Kernel::json(Library::save((string) ($b['path'] ?? ''), (string) ($b['content'] ?? ''), 'save', $baseHash, $force, $ignoreSyntax));
                return;
            case 'redirects-save':
                Kernel::json(Redirects::save(is_array($b['rules'] ?? null) ? $b['rules'] : []));
                return;
            case 'blocks-scan':
                Kernel::json(Blocks::scan());
                return;
            case 'blocks-create':
                Kernel::json(Blocks::create(is_array($b['items'] ?? null) ? $b['items'] : []));
                return;
            case 'blocks-save':
                Kernel::json(Blocks::save(
                    (string) ($b['id'] ?? ''),
                    (string) ($b['name'] ?? ''),
                    (string) ($b['template'] ?? '')
                ));
                return;
            case 'blocks-delete':
                Kernel::json(Blocks::delete((string) ($b['id'] ?? '')));
                return;
            case 'blocks-apply':
                Kernel::json(['job' => Blocks::startApply((string) ($b['id'] ?? ''))]);
                return;
            case 'blocks-job-step':
                Kernel::json(['job' => Blocks::jobStep()]);
                return;
            case 'find':
                Kernel::json(Replacer::search(
                    (string) ($b['query'] ?? ''),
                    (bool) ($b['regex'] ?? false),
                    (bool) ($b['case_sensitive'] ?? false),
                    is_array($b['types'] ?? null) ? $b['types'] : []
                ));
                return;
            case 'replace':
                Kernel::json(Replacer::replace(
                    (string) ($b['query'] ?? ''),
                    (string) ($b['replacement'] ?? ''),
                    (bool) ($b['regex'] ?? false),
                    (bool) ($b['case_sensitive'] ?? false),
                    is_array($b['paths'] ?? null) ? $b['paths'] : [],
                    is_array($b['hashes'] ?? null) ? $b['hashes'] : [],
                    !empty($b['ignore_syntax'])
                ));
                return;
            case 'create':
                Kernel::json(Library::create((string) ($b['path'] ?? ''), (string) ($b['content'] ?? ''), !empty($b['ignore_syntax'])));
                return;
            case 'mkdir':
                Kernel::json(Library::createFolder((string) ($b['dir'] ?? ''), (string) ($b['name'] ?? '')));
                return;
            case 'rename':
                Kernel::json(Library::rename((string) ($b['path'] ?? ''), (string) ($b['name'] ?? '')));
                return;
            case 'move':
                Kernel::json(Library::moveFile((string) ($b['path'] ?? ''), (string) ($b['dir'] ?? '')));
                return;
            case 'bulk-move':
                Kernel::json(Library::bulkMove(
                    is_array($b['paths'] ?? null) ? $b['paths'] : [],
                    (string) ($b['dir'] ?? '')
                ));
                return;
            case 'bulk-delete':
                Kernel::json(Library::bulkDelete(is_array($b['paths'] ?? null) ? $b['paths'] : []));
                return;
            case 'passport-save':
                Kernel::json(Passport::save(
                    is_array($b['fields'] ?? null) ? $b['fields'] : [],
                    is_array($b['metrics'] ?? null) ? $b['metrics'] : [],
                    is_array($b['hashes'] ?? null) ? $b['hashes'] : [],
                    $b['variables'] ?? null
                ));
                return;
            case 'passport-source':
                Kernel::json(Passport::setSource((string) ($b['file'] ?? '')));
                return;
            case 'passport-create-contacts':
                Kernel::json(['passport' => Passport::createContactsTemplate()]);
                return;
            case 'rename-folder':
                Kernel::json(Library::renameFolder((string) ($b['path'] ?? ''), (string) ($b['name'] ?? '')));
                return;
            case 'duplicate':
                Kernel::json(Library::duplicate((string) ($b['path'] ?? '')));
                return;
            case 'duplicate-folder':
                Kernel::json(Library::duplicateFolder((string) ($b['path'] ?? '')));
                return;
            case 'delete':
                Kernel::json(Library::delete((string) ($b['path'] ?? '')));
                return;
            case 'delete-folder':
                Kernel::json(Library::deleteFolder((string) ($b['path'] ?? '')));
                return;
            case 'restore-trash':
                [$entry, $content] = Trash::read((string) ($b['id'] ?? ''));
                if (($entry['kind'] ?? 'file') === 'folder') {
                    $res = Library::restoreDeletedFolder($entry['path'], $content);
                } else {
                    $res = Library::restoreDeleted($entry['path'], $content);
                }
                Trash::remove($entry['id']);
                Kernel::json($res);
                return;
            case 'purge-trash':
                Trash::remove((string) ($b['id'] ?? ''));
                Journal::add('purge-trash', '');
                Kernel::json(['ok' => true]);
                return;
            case 'clear-trash':
                Trash::clear();
                Journal::add('clear-trash', '');
                Kernel::json(['ok' => true]);
                return;
            case 'error-log-clear':
                Journal::clearErrorLog();
                Journal::add('clear-log', '');
                Kernel::json(['ok' => true]);
                return;
            case 'restore-version':
                Kernel::json(Library::restoreVersion(
                    (string) ($b['path'] ?? ''),
                    (string) ($b['id'] ?? ''),
                    ($b['ignore_syntax'] ?? false) === true
                ));
                return;
            case 'upload':
                $file = $_FILES['file'] ?? null;
                if (!is_array($file)) {
                    throw new ApiError(Lang::t('Файл не выбран.'), 400);
                }
                Kernel::json(Library::upload((string) ($_POST['dir'] ?? ''), $file));
                return;
            case 'password':
                $csrf = Auth::changePassword(
                    (string) ($b['current'] ?? ''),
                    (string) ($b['new'] ?? ''),
                    (string) ($b['confirm'] ?? '')
                );
                Kernel::json(['ok' => true, 'csrf' => $csrf]);
                return;
            case 'prefs':
                $prefs = Auth::updatePrefs($b);
                Kernel::json(['ok' => true, 'prefs' => $prefs]);
                return;
            case 'logout':
                Auth::logout();
                Kernel::json(['ok' => true]);
                return;
        }

        throw new ApiError(Lang::t('Неизвестное действие.'), 404);
    }

    private function resolveWidgetPage(): ?string
    {
        $raw = (string) ($_GET['url'] ?? '');
        $path = parse_url($raw, PHP_URL_PATH);
        if (!is_string($path) || $path === '') {
            $path = '/';
        }
        $base = Kernel::$baseUrl;
        if (!str_starts_with($path, $base)) {
            return null;
        }
        $rel = trim(substr($path, strlen($base)), '/');
        if ($rel === '') {
            $candidates = ['index.html'];
        } elseif (preg_match('/\.html?$/i', $rel)) {
            $segments = array_map(static fn(string $s): string => rawurldecode($s), explode('/', $rel));
            $candidates = [implode('/', $segments)];
        } else {
            $segments = array_map(static fn(string $s): string => rawurldecode($s), explode('/', $rel));
            $decoded = implode('/', $segments);
            if (preg_match('/[\x00-\x1F\x7F]/', $decoded)) {
                return null;
            }
            $clean = rtrim($decoded, '/');
            if ($clean === '') {
                $candidates = ['index.html'];
            } elseif (str_ends_with($rel, '/')) {
                $candidates = [$clean . '/index.html', $clean . '.html'];
            } else {
                $candidates = [$clean . '.html', $clean . '/index.html'];
            }
        }
        $known = [];
        foreach (Library::pages() as $page) {
            if (isset($page['path']) && is_string($page['path'])) {
                $known[$page['path']] = true;
            }
        }
        foreach ($candidates as $candidate) {
            if ($candidate !== '' && isset($known[$candidate])) {
                return $candidate;
            }
        }
        return null;
    }

    private function sessionPayload(): array
    {
        $setup = !Auth::hasVault();
        $authed = !$setup && Auth::isAuthed();
        return [
            'setup' => $setup,
            'authed' => $authed,
            'csrf' => $authed ? Auth::csrf() : null,
            'site' => $authed ? Kernel::siteInfo() : null,
            'version' => SLC_VERSION,
            'lang' => Lang::current(),
            'prefs' => $authed ? Vault::prefs() : null,
        ];
    }

    private function body(): array
    {
        $type = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
        if (str_contains($type, 'application/json')) {
            $declared = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
            if ($declared > self::MAX_JSON_BODY) {
                throw new ApiError(Lang::t('Слишком большой запрос.'), 413);
            }
            $raw = file_get_contents('php://input', false, null, 0, self::MAX_JSON_BODY + 1);
            if ($raw === false || trim($raw) === '') {
                return [];
            }
            if (strlen($raw) > self::MAX_JSON_BODY) {
                throw new ApiError(Lang::t('Слишком большой запрос.'), 413);
            }
            $data = json_decode($raw, true);
            if (!is_array($data)) {
                throw new ApiError(Lang::t('Некорректный формат запроса.'), 400);
            }
            return $data;
        }
        return $_POST;
    }
}
