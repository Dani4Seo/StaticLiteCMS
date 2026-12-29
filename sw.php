<?php
declare(strict_types=1);

$script = str_replace('\\', '/', (string) ($_SERVER['SCRIPT_NAME'] ?? '/StaticLiteCMS/sw.php'));
$cmsDir = rtrim(dirname($script), '/');
$siteBase = str_replace('\\', '/', dirname($cmsDir === '' ? '/' : $cmsDir));
$siteBase = rtrim($siteBase, '/') . '/';
if ($siteBase === '//') {
    $siteBase = '/';
}
$cmsBase = ($cmsDir === '' ? '' : $cmsDir) . '/';

header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('Service-Worker-Allowed: ' . $siteBase);
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow, noarchive');

$config = json_encode(['cms' => $cmsBase, 'scope' => $siteBase], JSON_UNESCAPED_SLASHES);
?>
'use strict';

const SLC = <?= $config ?>;
const WIDGET_PATH = SLC.cms + 'ui/widget.js';
const WIDGET_TAG = '<script src="' + WIDGET_PATH + '" defer><\/script>';

self.addEventListener('install', function () {
    self.skipWaiting();
});

self.addEventListener('activate', function (event) {
    event.waitUntil(self.clients.claim());
});

function cleanHeaders(headers) {
    var out = new Headers(headers);
    ['content-length', 'content-encoding', 'etag', 'last-modified', 'transfer-encoding'].forEach(function (name) {
        out.delete(name);
    });
    return out;
}

self.addEventListener('fetch', function (event) {
    var request = event.request;
    if (request.method !== 'GET' || request.mode !== 'navigate') {
        return;
    }
    var url;
    try {
        url = new URL(request.url);
    } catch (err) {
        return;
    }
    if (url.origin !== self.location.origin) {
        return;
    }
    if (url.pathname.indexOf(SLC.cms) === 0 || url.pathname === SLC.cms.slice(0, -1)) {
        return;
    }
    event.respondWith((async function () {
        var response = await fetch(request);
        var type = response.headers.get('content-type') || '';
        if (!/text\/html/i.test(type)) {
            return response;
        }
        try {
            if (response.url && new URL(response.url).origin !== self.location.origin) {
                return response;
            }
        } catch (err) {
            /* ignore */
        }
        var text = await response.text();
        var headers = cleanHeaders(response.headers);
        if (text.indexOf(WIDGET_PATH) !== -1) {
            return new Response(text, { status: response.status, statusText: response.statusText, headers: headers });
        }
        var lower = text.toLowerCase();
        var index = lower.lastIndexOf('</body>');
        var out = index === -1 ? text + WIDGET_TAG : text.slice(0, index) + WIDGET_TAG + text.slice(index);
        return new Response(out, { status: response.status, statusText: response.statusText, headers: headers });
    })().catch(function () {
        return fetch(request);
    }));
});
