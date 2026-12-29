<?php
declare(strict_types=1);

/**
 * Шаблон конфигурации сайта для StaticLiteCMS.
 * Скопируйте файл в корень сайта как config.php и заполните значения.
 * Служебные поля (form_email, form_from, ключи капчи) не попадают
 * в публичный JSON contacts.php.
 */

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

    // Получатели и отправитель заявок
    'form_email' => '',
    'form_from' => '',
    'form_min_seconds' => 3,
    'rate_limit_max' => 5,
    'rate_limit_window' => 600,

    // При необходимости добавьте ключи капчи и подключите проверку в своём send.php
    // 'captcha_sitekey' => '',
    // 'captcha_secret' => '',
];
