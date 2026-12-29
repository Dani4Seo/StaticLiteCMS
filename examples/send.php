<?php
declare(strict_types=1);

/**
 * Простой пример обработчика формы заявки для статического сайта.
 * Скопируйте файл в корень сайта как send.php и подключите свою форму к нему.
 * Требует config.php с хотя бы одним адресом в form_email.
 * Защита: honeypot-поле website, задержка отправки, ограничение частоты по IP.
 */

$config = require __DIR__ . '/config.php';
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function slc_reply(int $code, string $message): never
{
    $json = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');
    http_response_code($code);
    if ($json) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $code === 200, 'message' => $message], JSON_UNESCAPED_UNICODE);
    } else {
        header('Content-Type: text/html; charset=utf-8');
        echo '<!doctype html><html lang="ru"><meta charset="utf-8"><title>Заявка</title><p>'
            . htmlspecialchars($message, ENT_QUOTES, 'UTF-8') . '</p><p><a href="/">На главную</a></p></html>';
    }
    exit;
}

function slc_field(string $name): string
{
    $value = $_POST[$name] ?? '';
    return is_string($value) && preg_match('//u', $value) ? trim($value) : '';
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    slc_reply(405, 'Откройте форму на сайте, чтобы оставить заявку.');
}
if (slc_field('website') !== '') {
    slc_reply(200, 'Заявка отправлена.');
}

$now = time();
$minSeconds = max(0, (int) ($config['form_min_seconds'] ?? 3));
$ts = slc_field('ts');
if ($minSeconds > 0 && $ts !== '' && (!ctype_digit($ts) || abs(microtime(true) - ((int) $ts) / 1000) < $minSeconds)) {
    slc_reply(422, 'Проверьте данные и повторите отправку через несколько секунд.');
}

$name = slc_field('name');
$phone = slc_field('phone');
$email = slc_field('email');
$message = slc_field('message');
if ($name === '' || mb_strlen($name) > 120
    || !preg_match('/^[+0-9(). \-]{10,32}$/D', $phone)
    || !preg_match('/^\d{10,15}$/D', (string) preg_replace('/\D/', '', $phone))
    || ($email !== '' && (mb_strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)))
    || mb_strlen($message) > 8000
    || slc_field('consent') !== '1') {
    slc_reply(422, 'Проверьте имя, телефон, электронную почту и согласие.');
}

$recipients = array_values(array_filter(array_map('trim', preg_split('/[,;]+/', (string) ($config['form_email'] ?? '')) ?: []), static fn(string $e): bool => $e !== '' && filter_var($e, FILTER_VALIDATE_EMAIL)));
if (!$recipients) {
    slc_reply(503, 'Форма временно недоступна.');
}

$limit = max(1, (int) ($config['rate_limit_max'] ?? 5));
$window = max(1, (int) ($config['rate_limit_window'] ?? 600));
$dir = rtrim(sys_get_temp_dir(), '/\\') . DIRECTORY_SEPARATOR . 'slc-form-rate';
if (!is_dir($dir) && !@mkdir($dir, 0700) && !is_dir($dir)) {
    slc_reply(503, 'Форма временно недоступна.');
}
$rateFile = $dir . DIRECTORY_SEPARATOR . hash('sha256', (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown')) . '.json';
$hits = [];
if (is_file($rateFile)) {
    $decoded = json_decode((string) @file_get_contents($rateFile), true);
    if (is_array($decoded)) {
        $hits = array_values(array_filter($decoded, static fn($t): bool => is_int($t) && $now - $t < $window));
    }
}
if (count($hits) >= $limit) {
    slc_reply(429, 'Слишком много заявок. Повторите позже.');
}
$hits[] = $now;
@file_put_contents($rateFile, json_encode($hits), LOCK_EX);

$safeName = str_replace(["\r", "\n"], ' ', $name);
$body = "Имя: {$safeName}\nТелефон: {$phone}\nEmail: " . ($email !== '' ? $email : '—')
    . "\n\nСообщение:\n" . ($message !== '' ? $message : '—') . "\n";
$host = (string) preg_replace('/^www\./i', '', (string) ($_SERVER['HTTP_HOST'] ?? 'localhost'));
$from = trim((string) ($config['form_from'] ?? ''));
if ($from === '' || !filter_var($from, FILTER_VALIDATE_EMAIL)) {
    $from = 'no-reply@' . $host;
}
$headers = [
    'From: =?UTF-8?B?' . base64_encode((string) ($config['name'] ?? 'Сайт')) . '?= <' . $from . '>',
    'Content-Type: text/plain; charset=UTF-8',
    'MIME-Version: 1.0',
];
if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $headers[] = 'Reply-To: ' . $email;
}
$subject = '=?UTF-8?B?' . base64_encode('Заявка с сайта ' . $host) . '?=';
$ok = @mail(implode(', ', $recipients), $subject, $body, implode("\r\n", $headers));
if (!$ok) {
    slc_reply(503, 'Не удалось отправить заявку. Попробуйте позже.');
}
slc_reply(200, 'Заявка отправлена.');
