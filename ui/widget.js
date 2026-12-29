(function () {
    'use strict';

    if (window.top !== window.self) {
        return;
    }
    if (window.location.protocol === 'file:' || typeof window.fetch !== 'function') {
        return;
    }

    var script = document.currentScript;
    if (!script || !/\/ui\/widget\.js(\?[^#]*)?$/.test(script.src || '')) {
        var scripts = document.getElementsByTagName('script');
        for (var i = scripts.length - 1; i >= 0; i--) {
            if (/\/ui\/widget\.js(\?[^#]*)?$/.test(scripts[i].src || '')) {
                script = scripts[i];
                break;
            }
        }
    }
    if (!script || !script.src) {
        return;
    }

    try {
        if (localStorage.getItem('slc.authed') !== '1') {
            return;
        }
    } catch (err) {
        return;
    }

    var adminBase;
    try {
        adminBase = new URL('../', script.src).href;
        var adminPath = new URL(adminBase).pathname;
        if (window.location.pathname.indexOf(adminPath) === 0 || window.location.pathname === adminPath.replace(/\/$/, '')) {
            return;
        }
    } catch (err) {
        return;
    }

    var apiUrl;
    try {
        apiUrl = new URL(adminBase);
        apiUrl.searchParams.set('api', 'widget');
        apiUrl.searchParams.set('url', window.location.pathname);
    } catch (err) {
        return;
    }

    function widgetTitle() {
        var lang = String(document.documentElement.lang || '').toLowerCase();
        if (lang.indexOf('en') === 0) return 'Show StaticLiteCMS panel';
        if (lang.indexOf('es') === 0) return 'Mostrar el panel de StaticLiteCMS';
        if (lang.indexOf('zh') === 0) return '显示 StaticLiteCMS 面板';
        return 'Показать панель StaticLiteCMS';
    }

    function mount(page) {
        if (document.getElementById('slc-admin-widget')) {
            return;
        }
        var hash = page
            ? '#/site/' + String(page).split('/').map(encodeURIComponent).join('/')
            : '#/overview';
        var host = document.createElement('div');
        host.id = 'slc-admin-widget';
        var root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
        var title = widgetTitle();
        root.innerHTML =
            '<style>' +
                ':host{all:initial;position:fixed;top:10px;right:12px;z-index:2147483000;}' +
                'a{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;box-sizing:border-box;background:rgba(23,26,31,.82);color:#fff;border:1px solid rgba(255,255,255,.22);border-radius:4px;box-shadow:0 2px 10px rgba(0,0,0,.22);text-decoration:none;transition:background-color .15s ease;}' +
                'a:hover{background:rgba(23,26,31,.94);}' +
                'a:focus-visible{outline:2px solid #7ad7cf;outline-offset:2px;}' +
                'svg{display:block;}' +
            '</style>' +
            '<a href="' + adminBase + hash + '" aria-label="' + title + '" title="' + title + '">' +
                '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
                    '<path d="M6 9l6 6 6-6"/>' +
                '</svg>' +
            '</a>';
        (document.body || document.documentElement).appendChild(host);
    }

    fetch(apiUrl.href, { credentials: 'same-origin', cache: 'no-store' })
        .then(function (response) {
            return response && response.ok ? response.json() : null;
        })
        .then(function (data) {
            if (!data || data.authed !== true) {
                try { localStorage.removeItem('slc.authed'); } catch (err) { /* ignore */ }
                return;
            }
            mount(data.page || null);
        })
        .catch(function () {});
})();
