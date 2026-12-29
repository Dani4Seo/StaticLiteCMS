<?php
declare(strict_types=1);

/**
 * Публичные контакты и реквизиты из config.php в JSON.
 * Можно использовать на статическом сайте вместе с contacts.js, чтобы правки
 * config.php подтягивались без пересборки HTML-страниц.
 * Служебные поля (form_email, form_from) сюда не попадают.
 */

$config = require __DIR__ . '/config.php';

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

$data = [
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

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');

echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
