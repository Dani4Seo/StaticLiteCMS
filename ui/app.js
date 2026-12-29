/* StaticLiteCMS — shell application */
(function () {
  'use strict';

  const BOOT = JSON.parse(document.getElementById('slc-boot').textContent);
  const app = document.getElementById('app');

  /* ---------- roots ---------- */

  function ensureRoots() {
    if (!document.getElementById('modal-root')) {
      const m = document.createElement('div');
      m.id = 'modal-root';
      document.body.appendChild(m);
    }
    if (!document.getElementById('toast-root')) {
      const t = document.createElement('div');
      t.id = 'toast-root';
      t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
  }

  /* ---------- helpers ---------- */

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    filePlus: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 12v6M9 15h6"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    folderPlus: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v6M9 14h6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h7M15 18h5"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="13" cy="18" r="2"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5z"/>',
    logout: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
    upload: '<path d="M12 16V5M7 10l5-5 5 5M4 19h16"/>',
    chevronRight: '<path d="M9 6l6 6-6 6"/>',
    chevronUp: '<path d="M6 15l6-6 6 6"/>',
    chevronDown: '<path d="M6 9l6 6 6-6"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h7V3M8 21v-7h8v7"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>',
    eyeOff: '<path d="M3 3l18 18M10.6 6.2A9.8 9.8 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.5 7.6A16.6 16.6 0 0 0 2 12s3.5 6 10 6c1.7 0 3.2-.4 4.5-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    more: '<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.2v.1"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-8 8"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18.5h2"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M17 6l2 2M14 9l2 2"/>',
    shield: '<path d="M12 3l7 3v6c0 4.2-2.8 7.4-7 9-4.2-1.6-7-4.8-7-9V6z"/><path d="M9 12l2.2 2.2L15 10.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.1"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.7 2.7 0 1 1 4 2.3c-.9.5-1.4 1-1.4 1.9M12 17.2v.1"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 6.5l3 3"/>',
    rename: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h7M7 14h4"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    redirect: '<path d="M4 18v-6a4 4 0 0 1 4-4h12"/><path d="M16 4l4 4-4 4"/>',
    code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
    gallery: '<rect x="3" y="3" width="18" height="18" rx="1.5"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 16l-5-5-8 8"/>',
    replace: '<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/>',
    imagePlus: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-8 8M17 4v5M14.5 6.5h5"/>',
    passport: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.7-1.5 1.8-2 3-2s2.3.5 3 2M14 10h5M14 14h4"/>',
    audit: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    meta: '<path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.2"/>'
  };

  function icon(name, size) {
    const s = size || 18;
    const body = ICONS[name] || ICONS.file;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  function markSvg(size) {
    const s = size || 28;
    return '<svg class="mark" viewBox="0 0 32 32" width="' + s + '" height="' + s + '" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="5" fill="currentColor"/><path class="mark-line" d="M10 9.3h7.3L21.6 13.1v9.6H10z"/><path class="mark-line" d="M17.3 9.3v3.8h4.3"/><path class="mark-line mark-caret" d="M13.2 16.4l2.1 1.8-2.1 1.8"/></svg>';
  }

  /* ---------- i18n ---------- */

  const LANG_DEFS = (window.SLC_LANGS && window.SLC_LANGS.length) ? window.SLC_LANGS : [{ code: 'ru', label: 'Русский' }];
  const LANG_CODES = LANG_DEFS.map((l) => l.code);

  function currentLang() {
    return state && state.lang ? state.lang : 'ru';
  }

  function locale() {
    const l = currentLang();
    return l === 'en' ? 'en-US' : l === 'es' ? 'es-ES' : l === 'zh' ? 'zh-CN' : 'ru-RU';
  }

  function t(key, vars) {
    const lang = currentLang();
    const table = window.SLC_I18N && window.SLC_I18N[lang];
    let out = (table && typeof table[key] === 'string') ? table[key] : key;
    if (vars) {
      for (const k of Object.keys(vars)) {
        out = out.split('{' + k + '}').join(String(vars[k]));
      }
    }
    return out;
  }

  const TN_RULES = {
    ru: ['one', 'few', 'many'],
    en: ['one', 'other'],
    es: ['one', 'other'],
    zh: ['other']
  };

  function pluralIndex(n, lang) {
    const a = Math.abs(n) % 100;
    const b = a % 10;
    if (lang === 'ru') {
      if (a > 10 && a < 20) return 2;
      if (b > 1 && b < 5) return 1;
      if (b === 1) return 0;
      return 2;
    }
    if (lang === 'zh') return 0;
    return n === 1 ? 0 : 1;
  }

  function tn(n, unit) {
    const defs = (window.SLC_UNITS && window.SLC_UNITS[unit]) || null;
    const lang = currentLang();
    if (!defs) return String(n);
    const forms = defs[lang] || defs.ru || [];
    const idx = pluralIndex(Number(n), lang);
    return String(n) + ' ' + (forms[idx] || forms[0] || '');
  }

  function localizeString(str) {
    if (str == null) return '';
    const s = String(str);
    const table = window.SLC_I18N && window.SLC_I18N[currentLang()];
    if (!table) return s;
    if (typeof table[s] === 'string') return table[s];
    return s;
  }

  const i18nTextOrig = new WeakMap();
  const i18nAttrOrig = new WeakMap();

  function localizeTree(root) {
    if (!root) return;
    const table = window.SLC_I18N && window.SLC_I18N[currentLang()];
    const skipSel = '[data-raw], script, style, noscript, textarea, code, .codebox, iframe, svg, .siteframe';
    try {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const p = node.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          if (p.closest(skipSel)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      const nodes = [];
      let node;
      while ((node = walker.nextNode())) nodes.push(node);
      for (const nd of nodes) {
        let orig = i18nTextOrig.get(nd);
        if (!orig) {
          const val = nd.nodeValue || '';
          const m = val.match(/^(\s*)([\s\S]*?)(\s*)$/);
          orig = { lead: m ? m[1] : '', core: m ? m[2] : val, trail: m ? m[3] : '' };
          i18nTextOrig.set(nd, orig);
        }
        const translated = (currentLang() !== 'ru' && table && typeof table[orig.core] === 'string') ? table[orig.core] : orig.core;
        const next = orig.lead + translated + orig.trail;
        if (nd.nodeValue !== next) nd.nodeValue = next;
      }
    } catch (e) { /* ignore */ }
    const els = Array.from(root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[aria-label]') : []);
    for (const el of els) {
      if (el.closest(skipSel)) continue;
      let store = i18nAttrOrig.get(el);
      if (!store) { store = {}; i18nAttrOrig.set(el, store); }
      for (const attr of ['placeholder', 'title', 'aria-label']) {
        if (!el.hasAttribute(attr)) continue;
        if (store[attr] === undefined) store[attr] = el.getAttribute(attr);
        const orig = store[attr];
        const translated = (currentLang() !== 'ru' && table && typeof table[orig] === 'string') ? table[orig] : orig;
        if (el.getAttribute(attr) !== translated) el.setAttribute(attr, translated);
      }
    }
  }

  function langSelectHTML(cls, labelKey) {
    return '<select class="select lang-select js-lang-select' + (cls ? ' ' + cls : '') + '" aria-label="' + esc(labelKey || 'Язык интерфейса') + '">' +
      LANG_DEFS.map((l) => '<option value="' + esc(l.code) + '"' + (currentLang() === l.code ? ' selected' : '') + '>' + esc(l.label) + '</option>').join('') +
      '</select>';
  }

  const numFmtCache = {};
  function numFmt(kind) {
    const key = currentLang() + ':' + kind;
    if (!numFmtCache[key]) {
      numFmtCache[key] = kind === 'int' ? new Intl.NumberFormat(locale()) : new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 });
    }
    return numFmtCache[key];
  }

  function fmtBytes(n) {
    n = Number(n) || 0;
    const units = currentLang() === 'ru' ? ['Б', 'КБ', 'МБ'] : ['B', 'KB', 'MB'];
    if (n < 1024) return n + ' ' + units[0];
    if (n < 1048576) {
      const k = n / 1024;
      return (k < 10 ? numFmt('dec').format(k) : numFmt('int').format(Math.round(k))) + ' ' + units[1];
    }
    return numFmt('dec').format(n / 1048576) + ' ' + units[2];
  }

  function fmtWhen(ts) {
    if (!ts) return '—';
    const d = new Date(ts * 1000);
    const now = new Date();
    const loc = locale();
    const hm = d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
    const sameDay = d.toDateString() === now.toDateString();
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff >= 0 && diff < 60) return t('только что');
    if (diff >= 0 && diff < 3600 && sameDay) return t('{n} мин назад', { n: Math.floor(diff / 60) });
    if (sameDay) return t('сегодня, {t}', { t: hm });
    if (d.toDateString() === yest.toDateString()) return t('вчера, {t}', { t: hm });
    return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined, hour: '2-digit', minute: '2-digit' }).format(d);
  }

  function fmtFull(ts) {
    if (!ts) return '—';
    const d = new Date(ts * 1000);
    return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
  }

  const TRANSLIT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'j', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };

  function translit(str) {
    let out = '';
    for (const ch of String(str || '').toLowerCase()) {
      if (TRANSLIT[ch] !== undefined) out += TRANSLIT[ch];
      else if (/[a-z0-9]/.test(ch)) out += ch;
      else out += '-';
    }
    return out.replace(/-+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);
  }

  const EDITABLE_EXT = ['html', 'htm', 'php', 'css', 'js', 'mjs', 'json', 'xml', 'txt', 'md', 'svg', 'csv', 'map', 'webmanifest', 'ini'];
  const SERVICE_FILES = ['.htaccess', '.user.ini'];

  function baseName(path) {
    const parts = String(path || '').split('/');
    return parts[parts.length - 1] || '';
  }

  function dirName(path) {
    const parts = String(path || '').split('/');
    parts.pop();
    return parts.join('/');
  }

  function extOf(name) {
    const n = String(name || '');
    const i = n.lastIndexOf('.');
    if (i <= 0 || i === n.length - 1) return '';
    return n.slice(i + 1).toLowerCase();
  }

  function isEditablePath(path) {
    const b = baseName(path);
    if (SERVICE_FILES.indexOf(b) !== -1) return true;
    if (b.startsWith('.')) return false;
    return EDITABLE_EXT.indexOf(extOf(b)) !== -1;
  }

  function kindFromName(name) {
    const e = extOf(name);
    if (e === '' && SERVICE_FILES.indexOf(name) !== -1) return 'config';
    if (e === 'html' || e === 'htm' || e === 'shtml' || e === 'shtm') return 'html';
    if (e === 'php' || e === 'phtml' || e === 'inc') return 'php';
    if (e === 'css') return 'css';
    if (e === 'js' || e === 'mjs' || e === 'cjs') return 'js';
    if (e === 'json') return 'json';
    if (e === 'xml') return 'xml';
    if (e === 'svg') return 'svg';
    if (e === 'txt') return 'txt';
    if (e === 'md') return 'md';
    if (e === 'csv') return 'csv';
    if (e === 'webmanifest') return 'manifest';
    if (e === 'htaccess' || e === 'ini') return 'config';
    if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'ico', 'avif'].indexOf(e) !== -1) return 'image';
    if (['woff', 'woff2', 'ttf', 'otf', 'eot'].indexOf(e) !== -1) return 'font';
    if (e === 'pdf') return 'pdf';
    if (['mp4', 'webm', 'mp3', 'ogg'].indexOf(e) !== -1) return 'media';
    return 'other';
  }

  const KIND_LABELS = {
    html: 'HTML-страница', php: 'PHP-файл', css: 'Таблица стилей', js: 'Скрипт', json: 'JSON', xml: 'XML', svg: 'SVG',
    txt: 'Текстовый файл', md: 'Markdown', csv: 'CSV', manifest: 'Манифест сайта', config: 'Служебный файл',
    image: 'Изображение', font: 'Шрифт', pdf: 'PDF', media: 'Медиафайл', other: 'Файл', dir: 'Папка'
  };

  const BADGE_TEXT = { html: 'HTML', php: 'PHP', css: 'CSS', js: 'JS', json: 'JSON', xml: 'XML', svg: 'SVG', txt: 'TXT', md: 'MD', csv: 'CSV', manifest: 'WEB', config: 'CFG', pdf: 'PDF' };

  function badgeHTML(item) {
    const kind = item.kind || kindFromName(item.name || item.path || '');
    if (kind === 'dir') return '<span class="fbadge fbadge--dir">' + icon('folder', 18) + '</span>';
    if (kind === 'image') return '<span class="fbadge fbadge--image">' + icon('image', 17) + '</span>';
    if (kind === 'font') return '<span class="fbadge fbadge--font">Aa</span>';
    if (kind === 'media') return '<span class="fbadge fbadge--media">AV</span>';
    const label = BADGE_TEXT[kind] || (extOf(item.name || item.path || '') || 'file').slice(0, 4).toUpperCase();
    return '<span class="fbadge fbadge--' + esc(kind) + '">' + esc(label) + '</span>';
  }

  function baseUrl() {
    return state.site.base || '/';
  }

  function fileUrl(path) {
    return baseUrl() + String(path).split('/').map(encodeURIComponent).join('/');
  }

  function dirUrlOfFile(path) {
    const parts = String(path).split('/');
    parts.pop();
    return baseUrl() + (parts.length ? parts.map(encodeURIComponent).join('/') + '/' : '');
  }

  function publicUrlForPage(path) {
    let rel = String(path || 'index.html').replace(/^\/+/, '');
    if (rel === 'index.html') rel = '';
    else if (/\/index\.html$/i.test(rel)) rel = rel.replace(/index\.html$/i, '');
    return baseUrl() + rel.split('/').map(encodeURIComponent).join('/');
  }

  let widgetSwPromise = null;
  function registerWidgetServiceWorker() {
    if (!('serviceWorker' in navigator)) return Promise.resolve(null);
    if (widgetSwPromise) return widgetSwPromise;
    try {
      const swUrl = new URL('sw.php', new URL('./', location.href)).href;
      widgetSwPromise = navigator.serviceWorker.register(swUrl, { scope: baseUrl() }).catch(() => null);
    } catch (e) {
      widgetSwPromise = Promise.resolve(null);
    }
    return widgetSwPromise;
  }

  async function waitWidgetServiceWorker() {
    const reg = await registerWidgetServiceWorker();
    if (!reg || !('serviceWorker' in navigator)) return;
    await Promise.race([
      navigator.serviceWorker.ready.catch(() => null),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  }

  async function unregisterWidgetServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const reg of regs) {
        const worker = reg.active || reg.waiting || reg.installing;
        if (worker && String(worker.scriptURL || '').indexOf('sw.php') !== -1) {
          await reg.unregister();
        }
      }
    } catch (e) { /* ignore */ }
  }

  function hashForFiles(dir) {
    dir = String(dir || '').replace(/^\/+|\/+$/g, '');
    return dir ? '#/files/' + dir.split('/').map(encodeURIComponent).join('/') : '#/files';
  }

  function hashForEdit(path, line) {
    const base = '#/edit/' + String(path).split('/').map(encodeURIComponent).join('/');
    return line ? base + '?line=' + encodeURIComponent(String(line)) : base;
  }

  function hashForSite(path) {
    return path ? '#/site/' + String(path).split('/').map(encodeURIComponent).join('/') : '#/site';
  }

  function hashForCollection(type) {
    return '#/collection/' + encodeURIComponent(type || 'all');
  }

  function apiUrl(action, params) {
    const u = new URL('index.php', location.href);
    u.searchParams.set('api', action);
    if (params) {
      for (const k of Object.keys(params)) {
        if (params[k] !== undefined && params[k] !== null) u.searchParams.set(k, String(params[k]));
      }
    }
    return u.toString();
  }

  function downloadUrl(path) {
    return apiUrl('download', { path: path });
  }

  function downloadFile(path) {
    const a = document.createElement('a');
    a.href = downloadUrl(path);
    a.download = baseName(path);
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function downloadZipFolder(path) {
    if (!path) return;
    const a = document.createElement('a');
    a.href = apiUrl('download-zip', { path: path });
    a.download = baseName(path) + '.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  /* ---------- state ---------- */

  let initLang = 'en';
  try {
    const savedLang = localStorage.getItem('slc.lang');
    if (savedLang && LANG_CODES.indexOf(savedLang) !== -1) initLang = savedLang;
    else if (BOOT.lang && LANG_CODES.indexOf(BOOT.lang) !== -1) initLang = BOOT.lang;
  } catch (e) { /* ignore */ }
  if (LANG_CODES.indexOf(initLang) === -1) initLang = 'en';
  document.documentElement.lang = initLang;
  try { document.cookie = 'slc_lang=' + initLang + '; path=/; max-age=31536000; SameSite=Lax'; } catch (e) { /* ignore */ }

  const state = {
    setup: !!BOOT.setup,
    authed: !!BOOT.authed,
    csrf: BOOT.csrf || null,
    lang: initLang,
    site: BOOT.site || { name: 'site', base: '/', php: '', maxUpload: '', version: '' },
    version: BOOT.version || '1.2.0',
    prefs: BOOT.prefs || null,
    route: null,
    viewToken: null,
    currentHash: '#/overview',
    menuOpen: false,
    shellMounted: false,
    overview: null,
    files: { dir: '', data: null, query: '', results: null, searching: false, searchError: null, loading: false, selected: {} },
    collection: { type: null, data: null, selected: {} },
    passport: { data: null, loading: false, saving: false, error: null },
    audit: { result: null, loading: false, error: null, filter: 'all' },
    replace: { query: '', replacement: '', regex: false, caseSensitive: false, types: { html: true, php: true, css: true, js: true, other: true }, result: null, lastSearch: null, loading: false, replacing: false, error: null, conflictFiles: [], selected: {}, notice: '', seq: 0 },
    editor: null,
    siteEdit: null,
    trash: null,
    trashCount: null,
    redirects: { data: null },
    blocks: { data: null, loading: false, error: null, job: null, scanBusy: false, jobTimer: null },
    blockDefsCache: null,
    links: { result: null, loading: false, error: null, filter: 'all', hideRedirected: false },
    journal: { items: null, loading: false, error: null, filter: 'all', tab: 'actions', errors: null },
    dirsCache: null,
    previewOn: false,
    modalEsc: null,
    sessionDead: false
  };
  try { state.previewOn = localStorage.getItem('slc.preview') === '1'; } catch (e) { /* ignore */ }

  /* ---------- api ---------- */

  class ApiErr extends Error {
    constructor(message, status, data) {
      super(message);
      this.status = status || 0;
      this.data = data || null;
    }
  }

  async function api(action, opts) {
    opts = opts || {};
    const method = opts.method || 'GET';
    const init = { method: method, credentials: 'same-origin', headers: {} };
    init.headers['X-SLC-Lang'] = state.lang || 'ru';
    if (state.csrf) init.headers['X-SLC-Token'] = state.csrf;
    if (opts.form) {
      init.body = opts.form;
    } else if (opts.data !== undefined && opts.data !== null) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.data);
    }
    let resp;
    try {
      resp = await fetch(apiUrl(action, opts.params), init);
    } catch (e) {
      throw new ApiErr(t('Нет связи с сервером. Проверьте подключение и повторите попытку.'), 0);
    }
    let json = null;
    try { json = await resp.json(); } catch (e) { json = null; }
    if (resp.status === 401 && action !== 'login' && action !== 'setup' && action !== 'session') {
      handleSessionExpired();
      throw new ApiErr((json && json.error) || 'Сессия истекла. Войдите снова.', 401);
    }
    if (!resp.ok) {
      throw new ApiErr((json && json.error) || t('Ошибка запроса ({code}).', { code: resp.status }), resp.status, json);
    }
    return json || {};
  }

  function handleSessionExpired() {
    if (state.sessionDead) return;
    state.sessionDead = true;
    state.authed = false;
    try { localStorage.removeItem('slc.authed'); } catch (e) { /* ignore */ }
    unregisterWidgetServiceWorker();
    state.csrf = null;
    state.editor = null;
    state.overview = null;
    state.files.data = null;
    state.files.results = null;
    state.trash = null;
    closeModal();
    closePopover();
    renderAuth('login', t('Сессия истекла. Войдите снова.'));
    setTimeout(() => { state.sessionDead = false; }, 1000);
  }

  /* ---------- toast ---------- */

  function toast(message, type, ms) {
    ensureRoots();
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = 'toast toast--' + (type || 'info');
    const ic = type === 'success' ? 'check' : type === 'error' ? 'alert' : 'info';
    el.innerHTML = icon(ic, 16) + '<span data-raw>' + esc(localizeString(message)) + '</span>';
    root.appendChild(el);
    while (root.children.length > 4) root.removeChild(root.firstChild);
    setTimeout(() => {
      el.classList.add('is-out');
      setTimeout(() => el.remove(), 220);
    }, ms || (type === 'error' ? 5200 : 3600));
  }

  /* ---------- modal ---------- */

  function modalFocusables(modal) {
    if (!modal) return [];
    return Array.from(modal.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      .filter((el) => !el.hidden && el.getClientRects().length > 0 && el.getAttribute('aria-hidden') !== 'true');
  }

  function openModal(opts) {
    ensureRoots();
    closePopover();
    const root = document.getElementById('modal-root');
    const active = document.activeElement;
    if (active && !root.contains(active)) state.modalPrevFocus = active;
    state.modalEsc = null;
    const sizeCls = opts.size ? ' modal--' + opts.size : '';
    root.innerHTML =
      '<div class="overlay" data-overlay>' +
        '<div class="modal' + sizeCls + '" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
          '<div class="modal__head">' +
            '<div><h2 class="modal__title">' + esc(opts.title) + '</h2>' +
              (opts.subtitle ? '<div class="modal__sub">' + esc(opts.subtitle) + '</div>' : '') +
            '</div>' +
            '<button class="btn btn--icon btn--quiet modal__close" type="button" data-modal-close aria-label="Закрыть">' + icon('x', 18) + '</button>' +
          '</div>' +
          '<div class="modal__body">' + (opts.body || '') + '</div>' +
          (opts.foot !== undefined ? '<div class="modal__foot">' + opts.foot + '</div>' : '') +
        '</div>' +
      '</div>';
    document.body.classList.add('modal-open');
    const overlay = root.querySelector('[data-overlay]');
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) dismissModal(); });
    root.querySelectorAll('[data-modal-close]').forEach((b) => b.addEventListener('click', dismissModal));
    const modal = root.querySelector('.modal');
    if (typeof opts.onMount === 'function') opts.onMount(modal, closeModal);
    localizeTree(root);
    requestAnimationFrame(() => {
      if (!root.firstChild) return;
      const f = root.querySelector('[autofocus]')
        || root.querySelector('.modal__body input:not([type=radio]):not([type=file]):not([type=checkbox]), .modal__body select, .modal__body textarea')
        || root.querySelector('.modal__foot .btn--primary')
        || root.querySelector('.modal__foot .btn--danger')
        || root.querySelector('.modal__foot .btn')
        || root.querySelector('.modal button:not([disabled]), .modal a[href]');
      if (f) f.focus();
      else if (modal) {
        modal.setAttribute('tabindex', '-1');
        modal.focus();
      }
    });
    return modal;
  }

  function dismissModal() {
    if (state.modalEsc) state.modalEsc();
    else closeModal();
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = '';
    document.body.classList.remove('modal-open');
    state.modalEsc = null;
    const prev = state.modalPrevFocus;
    state.modalPrevFocus = null;
    if (prev && prev.isConnected && typeof prev.focus === 'function') {
      try { prev.focus({ preventScroll: true }); } catch (e) { try { prev.focus(); } catch (e2) { /* ignore */ } }
    }
  }

  function openConfirm(opts) {
    const danger = !!opts.danger;
    openModal({
      title: opts.title,
      size: 'confirm',
      body: '<p class="modal__text">' + opts.text + '</p>',
      foot:
        '<button class="btn btn--ghost" type="button" data-modal-close>' + esc(opts.cancelLabel || 'Отмена') + '</button>' +
        '<button class="btn ' + (danger ? 'btn--danger' : 'btn--primary') + '" type="button" id="confirm-go">' + esc(opts.confirmLabel || 'Подтвердить') + '</button>',
      onMount(modal) {
        const btn = modal.querySelector('#confirm-go');
        btn.addEventListener('click', async () => {
          if (btn.disabled) return;
          btn.disabled = true;
          btn.classList.add('is-busy');
          try {
            await opts.onConfirm();
            if (btn.isConnected) closeModal();
          } catch (err) {
            toast(err.message || t('Не удалось выполнить действие.'), 'error');
            btn.disabled = false;
            btn.classList.remove('is-busy');
          }
        });
      }
    });
  }

  /* ---------- popover ---------- */

  let popoverEl = null;

  function closePopover() {
    if (popoverEl) {
      popoverEl.remove();
      popoverEl = null;
    }
  }

  function openPopover(anchor, items, header, key) {
    const wasSame = popoverEl && popoverEl.dataset.key === key;
    closePopover();
    if (wasSame) return;
    const el = document.createElement('div');
    el.className = 'menu-pop';
    el.dataset.key = key || '';
    el.innerHTML =
      (header ? '<div class="menu-pop__file" data-raw>' + esc(header) + '</div>' : '') +
      items.map((it, i) => {
        if (it === 'sep') return '<div class="menu-pop__sep"></div>';
        return '<button type="button" class="menu-pop__item' + (it.danger ? ' menu-pop__item--danger' : '') + '" data-mi="' + i + '">' + icon(it.icon || 'file', 16) + '<span>' + esc(it.label) + '</span></button>';
      }).join('');
    document.body.appendChild(el);
    popoverEl = el;
    localizeTree(el);
    const r = anchor.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    let left = Math.min(r.right - w, window.innerWidth - w - 8);
    left = Math.max(8, left);
    let top = r.bottom + 5;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 5);
    el.style.left = left + 'px';
    el.style.top = top + 'px';
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mi]');
      if (!btn) return;
      const it = items[Number(btn.dataset.mi)];
      closePopover();
      if (it && typeof it.onClick === 'function') it.onClick();
    });
  }

  document.addEventListener('click', (e) => {
    if (!popoverEl) return;
    if (popoverEl.contains(e.target)) return;
    if (e.target.closest('[data-menu-btn]')) return;
    closePopover();
  });

  /* ---------- theme ---------- */

  function currentTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function updateThemeButtons() {
    const dark = currentTheme() === 'dark';
    const label = t(dark ? 'Светлая тема' : 'Тёмная тема');
    $$('.js-theme-btn').forEach((btn) => {
      if (btn.dataset.compact === '1') {
        btn.innerHTML = dark ? icon('sun', 18) : icon('moon', 18);
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
      } else {
        btn.innerHTML = (dark ? icon('sun', 17) : icon('moon', 17)) + '<span>' + esc(label) + '</span>';
      }
    });
    $$('[data-theme-set]').forEach((b) => b.classList.toggle('is-active', b.dataset.themeSet === currentTheme()));
  }

  function setTheme(theme) {
    const el = document.documentElement;
    const next = theme === 'dark' ? 'dark' : 'light';
    el.dataset.theme = next;
    try { localStorage.setItem('slc.theme', next); } catch (e) { /* ignore */ }
    updateThemeButtons();
  }

  function toggleTheme() {
    setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
  }

  function setLanguage(code) {
    if (LANG_CODES.indexOf(code) === -1) code = 'en';
    state.lang = code;
    try { localStorage.setItem('slc.lang', code); } catch (e) { /* ignore */ }
    try { document.cookie = 'slc_lang=' + code + '; path=/; max-age=31536000; SameSite=Lax'; } catch (e) { /* ignore */ }
    document.documentElement.lang = code;
    if (!state.authed) {
      const pwd = document.getElementById('auth-password');
      const cfm = document.getElementById('auth-confirm');
      const pwdV = pwd ? pwd.value : '';
      const cfmV = cfm ? cfm.value : '';
      renderAuth(state.setup ? 'setup' : 'login');
      const p2 = document.getElementById('auth-password');
      const c2 = document.getElementById('auth-confirm');
      if (p2 && pwdV) p2.value = pwdV;
      if (c2 && cfmV) c2.value = cfmV;
      $$('.js-lang-select').forEach((sel) => { sel.value = code; });
      return;
    }
    $$('.js-lang-select').forEach((sel) => { sel.value = code; });
    localizeTree(document.body);
    updateThemeButtons();
    const verEl = document.querySelector('.sidebar__ver');
    if (verEl) verEl.textContent = t('StaticLiteCMS {v} · бесплатно', { v: state.version });
    if (state.editor) refreshEditorLocale(state.editor);
    if (state.siteEdit) renderSiteChrome(state.siteEdit);
    if (state.shellMounted && state.route) {
      const rn = state.route.name;
      if (rn !== 'editor' && rn !== 'site') {
        renderRoute(state.currentHash);
      }
    }
  }

  /* ---------- auth ---------- */

  function renderAuth(mode, message) {
    ensureRoots();
    closeModal();
    closePopover();
    state.shellMounted = false;
    state.route = null;
    state.editor = null;
    state.siteEdit = null;
    state.menuOpen = false;
    const setup = mode === 'setup';
    app.className = '';
    app.innerHTML =
      '<div class="auth">' +
        '<aside class="auth__aside">' +
          '<div class="auth__brand"><div class="brand">' + markSvg(30) + '<span class="brand__name" style="color:var(--side-ink);font-size:17px">StaticLite</span><span class="brand__tag">CMS</span></div></div>' +
          '<div class="auth__hero">' +
            '<h1>Порядок в файлах сайта.</h1>' +
            '<p>Редактор статических сайтов: страницы, стили и PHP под рукой. Файлы остаются обычными файлами на вашем сервере.</p>' +
            '<ul class="auth__points">' +
              '<li>' + icon('code', 18) + '<span><b>Страницы, стили и PHP под рукой</b>Редактируйте HTML, PHP, CSS и JS прямо в браузере.</span></li>' +
              '<li>' + icon('clock', 18) + '<span><b>История версий при каждом сохранении</b>Прошлую версию файла можно вернуть в пару кликов.</span></li>' +
              '<li>' + icon('shield', 18) + '<span><b>Без установки и базы данных</b>Загрузите папку на сервер и сразу откройте панель.</span></li>' +
            '</ul>' +
          '</div>' +
          '<div class="auth__foot">' + esc(t('StaticLiteCMS {v} · бесплатная CMS для статических сайтов', { v: state.version })) + '</div>' +
        '</aside>' +
        '<section class="auth__panel">' +
          '<div class="auth__tools">' +
            langSelectHTML('lang-select--compact', 'Язык интерфейса') +
            '<button class="btn btn--icon btn--ghost js-theme-btn" type="button" data-action="toggle-theme" data-compact="1" aria-label="Сменить тему"></button>' +
          '</div>' +
          '<div class="auth__form">' +
            '<h2>' + (setup ? 'Первый запуск' : 'Вход в панель') + '</h2>' +
            '<p>' + (setup ? 'Задайте пароль администратора. Установка не нужна: панель сразу готова к работе.' : 'Введите пароль, чтобы открыть файлы сайта.') + '</p>' +
            '<div id="auth-msg" class="alert" hidden></div>' +
            '<form id="auth-form" novalidate>' +
              '<div class="field">' +
                '<label for="auth-password">Пароль</label>' +
                '<div class="input-wrap">' +
                  '<input id="auth-password" name="password" class="input" type="password" required autocomplete="' + (setup ? 'new-password' : 'current-password') + '" autofocus>' +
                  '<button type="button" class="input-wrap__btn js-pw-toggle" data-target="auth-password" aria-label="Показать пароль">' + icon('eye', 17) + '</button>' +
                '</div>' +
                (setup ? '<div class="field__hint">Минимум 8 символов.</div>' : '') +
              '</div>' +
              (setup
                ? '<div class="field">' +
                    '<label for="auth-confirm">Повторите пароль</label>' +
                    '<div class="input-wrap">' +
                      '<input id="auth-confirm" name="confirm" class="input" type="password" required autocomplete="new-password">' +
                      '<button type="button" class="input-wrap__btn js-pw-toggle" data-target="auth-confirm" aria-label="Показать пароль">' + icon('eye', 17) + '</button>' +
                    '</div>' +
                  '</div>'
                : '') +
              '<button class="btn btn--primary btn--lg btn--block" id="auth-submit" type="submit">' + (setup ? 'Начать работу' : 'Войти') + '</button>' +
            '</form>' +
            '<p class="auth__note">' + (setup
              ? 'Пароль хранится на сервере в виде необратимого хеша. Восстановить его по почте нельзя, сохраните в надёжном месте.'
              : 'Панель работает поверх ваших файлов и не меняет вёрстку сайта. Пароль можно сменить в настройках.') + '</p>' +
          '</div>' +
        '</section>' +
      '</div>';

    updateThemeButtons();
    localizeTree(app);

    const msg = $('#auth-msg');
    if (message) {
      msg.hidden = false;
      msg.innerHTML = icon('info', 16) + '<span>' + esc(localizeString(message)) + '</span>';
    }

    $$('.js-pw-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.target);
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = show ? icon('eyeOff', 17) : icon('eye', 17);
        btn.setAttribute('aria-label', t(show ? 'Скрыть пароль' : 'Показать пароль'));
        input.focus();
      });
    });

    const form = $('#auth-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pwd = form.querySelector('[name=password]').value;
      const confirmEl = form.querySelector('[name=confirm]');
      const confirm = confirmEl ? confirmEl.value : '';
      const showErr = (text) => {
        msg.hidden = false;
        msg.innerHTML = icon('alert', 16) + '<span>' + esc(localizeString(text)) + '</span>';
        msg.scrollIntoView({ block: 'nearest' });
      };
      if (setup) {
        if (pwd.length < 8) { showErr('Пароль должен быть не короче 8 символов.'); form.querySelector('[name=password]').focus(); return; }
        if (pwd !== confirm) { showErr('Пароли не совпадают.'); if (confirmEl) confirmEl.focus(); return; }
      } else if (!pwd) {
        showErr('Введите пароль.');
        return;
      }
      const btn = $('#auth-submit');
      const label = btn.textContent;
      btn.disabled = true;
      btn.classList.add('is-busy');
      btn.textContent = t(setup ? 'Создаём…' : 'Проверяем…');
      try {
        const r = await api(setup ? 'setup' : 'login', { method: 'POST', data: setup ? { password: pwd, confirm: confirm } : { password: pwd } });
        state.setup = !!r.setup;
        state.authed = !!r.authed;
        state.csrf = r.csrf || null;
        if (r.site) state.site = r.site;
        if (r.version) state.version = r.version;
        if (r.prefs) state.prefs = r.prefs;
        enterApp();
      } catch (err) {
        showErr(err.message || t('Не удалось войти.'));
        btn.disabled = false;
        btn.classList.remove('is-busy');
        btn.textContent = label;
        const pi = form.querySelector('[name=password]');
        if (pi) { pi.focus(); pi.select(); }
      }
    });
  }

  /* ---------- shell ---------- */

  function mountShell() {
    ensureRoots();
    closeModal();
    closePopover();
    state.shellMounted = true;
    state.menuOpen = false;
    app.className = '';
    app.innerHTML =
      '<div class="shell" id="shell">' +
        '<div class="scrim" data-action="close-menu"></div>' +
        '<aside class="sidebar" aria-label="Навигация">' +
          '<div class="sidebar__brand"><div class="brand">' + markSvg(28) + '<span class="brand__name">StaticLite</span><span class="brand__tag">CMS</span></div></div>' +
          '<a class="sitechip sitechip--link" href="' + esc(publicUrlForPage('index.html')) + '" target="_blank" rel="noopener" title="' + esc(t('Открыть сайт')) + '" aria-label="' + esc(state.site.name + ': ' + t('Открыть сайт')) + '">' +
            '<span class="sitechip__icon">' + icon('folder', 16) + '</span>' +
            '<span class="sitechip__text"><span class="sitechip__name" title="' + esc(state.site.name) + '">' + esc(state.site.name) + '</span><span class="sitechip__sub">корень сайта</span></span>' +
            '<span class="sitechip__go">' + icon('external', 14) + '</span>' +
          '</a>' +
          '<nav class="nav">' +
            '<a class="nav__item" data-nav="overview" href="#/overview">' + icon('grid', 18) + '<span>Обзор</span></a>' +
            '<a class="nav__item" href="#/site" data-action="open-site">' + icon('monitor', 18) + '<span>Визуальный редактор</span></a>' +
            '<a class="nav__item" data-nav="files" href="#/files">' + icon('file', 18) + '<span>Файлы</span></a>' +
            '<a class="nav__item" data-nav="passport" href="#/passport">' + icon('passport', 18) + '<span>Паспорт сайта</span></a>' +
            '<button class="nav__item" type="button" data-action="new-page">' + icon('plus', 18) + '<span>Новая страница</span></button>' +
            '<a class="nav__item" data-nav="replace" href="#/replace">' + icon('replace', 18) + '<span>Поиск и замена</span></a>' +
            '<a class="nav__item" data-nav="blocks" href="#/blocks">' + icon('copy', 18) + '<span>Общие блоки</span></a>' +
            '<a class="nav__item" data-nav="links" href="#/links">' + icon('link', 18) + '<span>Битые ссылки</span></a>' +
            '<a class="nav__item" data-nav="audit" href="#/audit">' + icon('audit', 18) + '<span>Аудит страниц</span></a>' +
            '<a class="nav__item" data-nav="redirects" href="#/redirects">' + icon('redirect', 18) + '<span>Редиректы</span></a>' +
            '<a class="nav__item" data-nav="journal" href="#/journal">' + icon('list', 18) + '<span>Журнал</span></a>' +
            '<a class="nav__item" data-nav="trash" href="#/trash">' + icon('trash', 18) + '<span>Корзина</span><span class="nav__badge" id="nav-trash-count"></span></a>' +
            '<a class="nav__item" data-nav="settings" href="#/settings">' + icon('sliders', 18) + '<span>Настройки</span></a>' +
            '<a class="nav__item" data-nav="help" href="#/help">' + icon('help', 18) + '<span>Справка</span></a>' +
            '<a class="nav__item" data-nav="about" href="#/about">' + icon('info', 18) + '<span>О проекте</span></a>' +
          '</nav>' +
          '<div class="sidebar__spacer"></div>' +
          '<div class="sidebar__foot">' +
            '<div class="side-lang"><span class="side-lang__ic">' + icon('globe', 17) + '</span>' + langSelectHTML('lang-select--side', 'Язык интерфейса') + '</div>' +
            '<button class="side-btn js-theme-btn" type="button" data-action="toggle-theme"></button>' +
            '<button class="side-btn" type="button" data-action="logout">' + icon('logout', 17) + '<span>Выйти</span></button>' +
            '<div class="sidebar__ver">' + esc(t('StaticLiteCMS {v} · бесплатно', { v: state.version })) + '</div>' +
          '</div>' +
        '</aside>' +
        '<div class="work">' +
          '<header class="mobilebar">' +
            '<button class="btn btn--icon btn--quiet" type="button" data-action="open-menu" aria-label="Открыть меню">' + icon('menu', 20) + '</button>' +
            '<div class="brand">' + markSvg(24) + '<span class="brand__name">StaticLite</span><span class="brand__tag">CMS</span></div>' +
            '<span style="width:34px"></span>' +
          '</header>' +
          '<main class="main" id="main"></main>' +
        '</div>' +
      '</div>';
    updateThemeButtons();
    if (state.trashCount !== null) setTrashCount(state.trashCount);
    localizeTree(app);
  }

  function openMenu() {
    state.menuOpen = true;
    const sh = document.getElementById('shell');
    if (sh) sh.classList.add('is-menu-open');
  }

  function closeMenu() {
    state.menuOpen = false;
    const sh = document.getElementById('shell');
    if (sh) sh.classList.remove('is-menu-open');
  }

  function setTrashCount(n) {
    state.trashCount = n;
    const el = document.getElementById('nav-trash-count');
    if (el) el.textContent = n > 0 ? String(n) : '';
  }

  async function refreshTrashCount() {
    try {
      const r = await api('trash');
      setTrashCount((r.items || []).length);
    } catch (e) { /* ignore */ }
  }

  /* ---------- routing ---------- */

  function parseRoute(hash) {
    const withoutPrefix = String(hash || '').replace(/^#\/?/, '');
    const qPos = withoutPrefix.indexOf('?');
    const raw = qPos >= 0 ? withoutPrefix.slice(0, qPos) : withoutPrefix;
    const query = qPos >= 0 ? withoutPrefix.slice(qPos + 1) : '';
    const parts = raw.split('/').filter(Boolean).map((s) => {
      try { return decodeURIComponent(s); } catch (e) { return s; }
    });
    if (!parts.length) return { name: 'overview' };
    if (parts[0] === 'overview') return { name: 'overview' };
    if (parts[0] === 'files') return { name: 'files', dir: parts.slice(1).join('/') };
    if (parts[0] === 'edit') {
      let line = 0;
      try { line = parseInt(new URLSearchParams(query).get('line') || '0', 10) || 0; } catch (e) { line = 0; }
      return { name: 'editor', path: parts.slice(1).join('/'), line: line };
    }
    if (parts[0] === 'site') return { name: 'site', path: parts.slice(1).join('/') };
    if (parts[0] === 'collection') return { name: 'collection', type: parts[1] || 'pages' };
    if (parts[0] === 'replace') return { name: 'replace' };
    if (parts[0] === 'links') return { name: 'links' };
    if (parts[0] === 'audit') return { name: 'audit' };
    if (parts[0] === 'passport') return { name: 'passport' };
    if (parts[0] === 'redirects') return { name: 'redirects' };
    if (parts[0] === 'blocks') return { name: 'blocks', id: parts.slice(1).join('/') };
    if (parts[0] === 'journal') return { name: 'journal', tab: parts[1] === 'errors' ? 'errors' : 'actions' };
    if (parts[0] === 'trash') return { name: 'trash' };
    if (parts[0] === 'settings') return { name: 'settings' };
    if (parts[0] === 'help') return { name: 'help' };
    if (parts[0] === 'about') return { name: 'about' };
    return { name: 'overview' };
  }

  function navigate(hash) {
    if (location.hash === hash) {
      renderRoute(hash);
    } else {
      location.hash = hash;
    }
  }

  function updateNav(route) {
    let key = route.name;
    if (key === 'editor') key = 'files';
    if (key === 'collection' || key === 'site') key = 'overview';
    $$('.nav__item[data-nav]').forEach((a) => {
      a.classList.toggle('is-active', a.dataset.nav === key);
    });
  }

  function renderRoute(hash) {
    const route = parseRoute(hash);
    if (route.name !== 'blocks') stopBlocksJob();
    closePopover();
    closeModal();
    closeMenu();
    state.route = route;
    state.currentHash = hash;
    const token = state.viewToken = Symbol('view');
    if (route.name === 'editor' && state.editor && state.editor.path === route.path && state.editor.ui) {
      updateNav(route);
      if (route.line) gotoEditorLine(state.editor, route.line);
      return;
    }
    if (!(route.name === 'editor' && state.editor && state.editor.path === route.path)) {
      state.editor = null;
    }
    if (route.name !== 'site') {
      state.siteEdit = null;
    }
    if (route.name === 'site') {
      renderSiteRoute(route, token);
      return;
    }
    if (!state.shellMounted) {
      mountShell();
    }
    updateNav(route);
    const main = document.getElementById('main');
    if (!main) return;
    main.className = 'main';
    main.scrollTop = 0;
    if (route.name === 'overview') loadOverview(token);
    else if (route.name === 'files') loadFiles(route.dir, token);
    else if (route.name === 'passport') loadPassport(token);
    else if (route.name === 'editor') loadEditor(route.path, token, route.line || 0);
    else if (route.name === 'collection') loadCollection(route.type, token);
    else if (route.name === 'replace') renderReplacePage();
    else if (route.name === 'links') loadLinks(token);
    else if (route.name === 'audit') loadAudit(token);
    else if (route.name === 'redirects') loadRedirects(token);
    else if (route.name === 'blocks') loadBlocks(route.id || '', token);
    else if (route.name === 'journal') loadJournal(route.tab || 'actions', token);
    else if (route.name === 'trash') loadTrash(token);
    else if (route.name === 'settings') renderSettings();
    else if (route.name === 'help') renderHelpPage();
    else if (route.name === 'about') renderAboutPage();
  }

  function enterApp() {
    try { localStorage.setItem('slc.authed', '1'); } catch (e) { /* ignore */ }
    registerWidgetServiceWorker();
    state.currentHash = (location.hash && location.hash.indexOf('#/') === 0) ? location.hash : '#/overview';
    if (!location.hash || location.hash.indexOf('#/') !== 0) {
      try { history.replaceState(null, '', state.currentHash); } catch (e) { /* ignore */ }
    }
    renderRoute(state.currentHash);
    refreshTrashCount();
  }

  async function doLogout(redirectUrl) {
    stopBlocksJob();
    try { await api('logout', { method: 'POST', data: {} }); } catch (e) { /* ignore */ }
    clearAllDrafts();
    state.authed = false;
    try { localStorage.removeItem('slc.authed'); } catch (e) { /* ignore */ }
    await unregisterWidgetServiceWorker();
    state.csrf = null;
    state.editor = null;
    state.siteEdit = null;
    state.overview = null;
    state.collection = { type: null, data: null, selected: {} };
    state.files.data = null;
    state.files.results = null;
    state.files.query = '';
    state.files.selected = {};
    state.passport = { data: null, loading: false, saving: false, error: null };
    state.audit = { result: null, loading: false, error: null, filter: 'all' };
    state.trash = null;
    state.trashCount = null;
    state.prefs = null;
    state.blockDefsCache = null;
    state.blocks = { data: null, loading: false, error: null, job: null, scanBusy: false, jobTimer: null };
    state.menuOpen = false;
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (redirectUrl) {
      window.location.replace(redirectUrl);
      return;
    }
    renderAuth('login');
  }

  async function askLeaveChanges() {
    return new Promise((resolve) => {
      const ed = state.editor;
      const se = state.siteEdit;
      const name = ed ? ed.name : (se ? se.name : '');
      let done = false;
      const finish = (v) => {
        if (done) return;
        done = true;
        closeModal();
        resolve(v);
      };
      openModal({
        title: 'Несохранённые изменения',
        size: 'confirm',
        body: '<p class="modal__text">' + t('В файле {name} есть несохранённые изменения. Сохранить их перед переходом?', { name: '<code data-raw>' + esc(name) + '</code>' }) + '</p>',
        foot:
          '<button class="btn btn--danger-quiet" type="button" id="lv-discard">' + esc(t('Не сохранять')) + '</button>' +
          '<button class="btn btn--ghost" type="button" id="lv-cancel">' + esc(t('Отмена')) + '</button>' +
          '<button class="btn btn--primary" type="button" id="lv-save">' + esc(t('Сохранить')) + '</button>',
        onMount(modal) {
          modal.querySelector('#lv-discard').addEventListener('click', () => finish('discard'));
          modal.querySelector('#lv-cancel').addEventListener('click', () => finish('cancel'));
          modal.querySelector('#lv-save').addEventListener('click', () => finish('save'));
        }
      });
      state.modalEsc = () => finish('cancel');
    });
  }

  function blocksEditorDirty() {
    const route = state.route;
    const editing = state.blocks && state.blocks.editing;
    if (!route || route.name !== 'blocks' || !route.id || !editing || editing.id !== route.id) return false;
    const nameEl = document.getElementById('block-name');
    const tplEl = document.getElementById('block-template');
    if (!nameEl || !tplEl) return false;
    return nameEl.value !== editing.name || tplEl.value !== editing.template;
  }

  function passportFormDirty() {
    const route = state.route;
    const form = document.getElementById('passport-form');
    const data = state.passport && state.passport.data;
    if (!route || route.name !== 'passport' || !form || !data) return false;
    const present = data.present || {};
    for (const sec of PASSPORT_SECTIONS) {
      for (const f of sec.fields) {
        if (!present[f.key]) continue;
        const el = form.querySelector('[name="' + f.key + '"]');
        if (el && el.value !== el.defaultValue) return true;
      }
    }
    for (const key of ['metrics_header', 'metrics_footer']) {
      const el = form.querySelector('[name="' + key + '"]');
      if (el && el.value !== el.defaultValue) return true;
    }
    const rows = Array.from(form.querySelectorAll('.passport-var'));
    const original = Object.entries(data.variables || {});
    if (rows.length !== original.length) return true;
    return rows.some((row, i) => {
      const name = row.querySelector('[data-var-name]');
      const value = row.querySelector('[data-var-value]');
      return (name ? name.value.trim() : '') !== original[i][0] || (value ? value.value : '') !== original[i][1];
    });
  }

  function askDiscardUnsaved(name) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        closeModal();
        resolve(ok);
      };
      openModal({
        title: 'Несохранённые изменения',
        size: 'confirm',
        body: '<p class="modal__text">' + t('В разделе «{name}» есть несохранённые изменения. Перейти без сохранения?', { name: esc(name) }) + '</p>',
        foot:
          '<button class="btn btn--ghost" type="button" data-modal-close>' + esc(t('Отмена')) + '</button>' +
          '<button class="btn btn--danger-quiet" type="button" id="unsaved-discard">' + esc(t('Не сохранять')) + '</button>',
        onMount(modal) {
          modal.querySelector('#unsaved-discard').addEventListener('click', () => finish(true));
        }
      });
      state.modalEsc = () => finish(false);
    });
  }

  async function guardUnsaved(target) {
    const tr = parseRoute(target);
    if (state.siteEdit && state.siteEdit.dirty) {
      const same = tr.name === 'site' && tr.path === state.siteEdit.path;
      if (!same) {
        const choice = await askLeaveChanges();
        if (choice === 'cancel') return false;
        if (choice === 'save') {
          const ok = await saveSiteEdit();
          if (!ok) return false;
        } else if (choice === 'discard') {
          clearDraft(state.siteEdit.path);
          if (state.siteEdit.draftTimer) { clearTimeout(state.siteEdit.draftTimer); state.siteEdit.draftTimer = null; }
        }
      }
      return true;
    }
    if (state.editor && state.editor.dirty) {
      const sameFile = tr.name === 'editor' && state.editor.path === tr.path;
      if (!sameFile) {
        const choice = await askLeaveChanges();
        if (choice === 'cancel') return false;
        if (choice === 'save') {
          const ok = await saveEditor();
          if (!ok) return false;
        } else if (choice === 'discard') {
          clearDraft(state.editor.path);
          if (state.editor.draftTimer) { clearTimeout(state.editor.draftTimer); state.editor.draftTimer = null; }
        }
      }
    }
    if (state.route && state.route.name === 'blocks' && state.route.id) {
      const same = tr.name === 'blocks' && tr.id === state.route.id;
      if (!same && blocksEditorDirty()) {
        const ok = await askDiscardUnsaved(t('Общие блоки'));
        if (!ok) return false;
      }
    }
    if (state.route && state.route.name === 'passport') {
      if (tr.name !== 'passport' && passportFormDirty()) {
        const ok = await askDiscardUnsaved(t('Паспорт сайта'));
        if (!ok) return false;
      }
    }
    return true;
  }

  window.addEventListener('hashchange', async () => {
    if (!state.authed) return;
    const target = location.hash || '#/overview';
    if (target === state.currentHash) return;
    const ok = await guardUnsaved(target);
    if (!ok) {
      try { history.replaceState(null, '', state.currentHash); } catch (e) { /* ignore */ }
      if (state.siteEdit && state.siteEdit.ui && state.siteEdit.ui.pageSelect) {
        state.siteEdit.ui.pageSelect.value = state.siteEdit.path;
      }
      return;
    }
    renderRoute(target);
  });

  window.addEventListener('beforeunload', (e) => {
    if (state.authed && ((state.editor && state.editor.dirty) || (state.siteEdit && state.siteEdit.dirty) || blocksEditorDirty() || passportFormDirty())) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  /* ---------- global events ---------- */

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    if (action === 'new-page') {
      e.preventDefault();
      closeMenu();
      openCreateModal();
    } else if (action === 'toggle-theme') {
      e.preventDefault();
      toggleTheme();
    } else if (action === 'logout') {
      e.preventDefault();
      doLogout();
    } else if (action === 'open-menu') {
      e.preventDefault();
      openMenu();
    } else if (action === 'close-menu') {
      e.preventDefault();
      closeMenu();
    } else if (action === 'goto-files') {
      e.preventDefault();
      navigate(hashForFiles(el.dataset.dir || ''));
    } else if (action === 'goto-overview') {
      e.preventDefault();
      navigate('#/overview');
    } else if (action === 'open-site') {
      e.preventDefault();
      closeMenu();
      navigate(hashForSite(''));
    } else if (action === 'set-theme') {
      e.preventDefault();
      setTheme(el.dataset.themeSet || 'light');
    } else if (action === 'site-back') {
      e.preventDefault();
      navigate('#/overview');
    } else if (action === 'site-code') {
      e.preventDefault();
      if (state.siteEdit) navigate(hashForEdit(state.siteEdit.path));
    }
  });

  document.addEventListener('change', (e) => {
    const sel = e.target.closest('.js-lang-select');
    if (sel) setLanguage(sel.value);
  });

  window.addEventListener('keydown', (e) => {
    const mroot = document.getElementById('modal-root');
    const modalOpen = !!(mroot && mroot.children.length);
    if (e.key === 'Tab' && modalOpen) {
      const modal = mroot.querySelector('.modal');
      const list = modalFocusables(modal);
      if (modal && list.length) {
        const first = list[0];
        const last = list[list.length - 1];
        const active = document.activeElement;
        if (!modal.contains(active)) {
          e.preventDefault();
          first.focus();
          return;
        }
        if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
          return;
        }
        if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
          return;
        }
      } else if (modal) {
        e.preventDefault();
        modal.focus();
        return;
      }
    }
    if (e.key === 'Escape') {
      if (modalOpen) {
        dismissModal();
        e.preventDefault();
        return;
      }
      if (popoverEl) { closePopover(); e.preventDefault(); return; }
      const fb = document.getElementById('findbar');
      if (fb && !fb.hidden) { closeFind(); e.preventDefault(); return; }
      if (state.menuOpen) { closeMenu(); e.preventDefault(); return; }
      const searchEl = document.getElementById('file-search');
      if (searchEl && document.activeElement === searchEl && searchEl.value) {
        searchEl.value = '';
        searchEl.dispatchEvent(new Event('input', { bubbles: true }));
        e.preventDefault();
      }
      return;
    }
    const mod = e.ctrlKey || e.metaKey;
    if (!mod || !state.authed) return;
    const key = String(e.key || '').toLowerCase();
    if (modalOpen) return;
    if (key === 's') {
      if (state.editor) {
        e.preventDefault();
        saveEditor();
      } else if (state.siteEdit) {
        e.preventDefault();
        saveSiteEdit();
      }
    } else if (key === 'f') {
      if (state.editor) {
        const ae = document.activeElement;
        const tag = ae ? ae.tagName : '';
        const inField = (tag === 'INPUT' || tag === 'TEXTAREA') && !(ae && ae.classList && ae.classList.contains('codebox__input'));
        if (!inField) {
          e.preventDefault();
          openFind();
        }
      }
    } else if (key === 'g') {
      if (state.editor && state.editor.ui) {
        e.preventDefault();
        openGotoLineModal(state.editor);
      }
    }
  });

  /* ---------- shared loaders ---------- */

  function mainLoading(text) {
    const main = document.getElementById('main');
    if (!main) return;
    main.innerHTML = '<div class="editor-loading">' + esc(localizeString(text || 'Загрузка…')) + '</div>';
  }

  function renderLoadError(title, err, retry) {
    const main = document.getElementById('main');
    if (!main) return;
    main.innerHTML =
      '<div class="page"><div class="edfail" style="min-height:50vh">' +
        '<div class="edfail__box">' +
          '<div class="edfail__icon">' + icon('alert', 22) + '</div>' +
          '<div class="edfail__title">' + esc(title) + '</div>' +
          '<div class="edfail__text">' + esc((err && err.message) || 'Неизвестная ошибка.') + '</div>' +
          '<button class="btn btn--primary" type="button" id="load-retry">' + icon('rotate', 15) + '<span>Повторить</span></button>' +
        '</div>' +
      '</div></div>';
    const b = $('#load-retry', main);
    if (b) b.addEventListener('click', () => { if (typeof retry === 'function') retry(); });
    localizeTree(main);
  }

  function readLastFile() {
    try { return localStorage.getItem('slc.lastFile') || ''; } catch (e) { return ''; }
  }

  function rememberLastFile(path) {
    if (!path) return;
    try { localStorage.setItem('slc.lastFile', path); } catch (e) { /* ignore */ }
  }

  function scrollStorageKey(path) {
    return 'slc.scroll:' + String(path || '');
  }

  function readSavedScroll(path) {
    try {
      const raw = localStorage.getItem(scrollStorageKey(path));
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || typeof d.top !== 'number') return null;
      return { top: Math.max(0, d.top), left: Math.max(0, Number(d.left) || 0) };
    } catch (e) {
      return null;
    }
  }

  function saveScrollPos(path, top, left) {
    if (!path) return;
    try {
      localStorage.setItem(scrollStorageKey(path), JSON.stringify({ top: Math.round(top || 0), left: Math.round(left || 0), at: Date.now() }));
    } catch (e) { /* ignore */ }
  }

  function openStoredFile(path) {
    if (!path) return;
    if (isEditablePath(path)) navigate(hashForEdit(path));
    else if (kindFromName(baseName(path)) === 'image') window.open(fileUrl(path), '_blank', 'noopener');
    else navigate(hashForFiles(dirName(path)));
  }

  /* ---------- overview ---------- */

  const ACTION_META = {
    save: { label: 'Файл сохранён', icon: 'save', tone: '' },
    create: { label: 'Создан файл', icon: 'filePlus', tone: 'accent' },
    delete: { label: 'Удалён в корзину', icon: 'trash', tone: 'danger' },
    'restore-trash': { label: 'Восстановлен из корзины', icon: 'rotate', tone: 'good' },
    'restore-version': { label: 'Восстановлена версия', icon: 'clock', tone: 'good' },
    rename: { label: 'Файл переименован', icon: 'rename', tone: '' },
    duplicate: { label: 'Создана копия', icon: 'copy', tone: '' },
    'duplicate-folder': { label: 'Папка скопирована', icon: 'copy', tone: '' },
    'rename-folder': { label: 'Папка переименована', icon: 'rename', tone: '' },
    replace: { label: 'Массовая замена', icon: 'replace', tone: 'accent' },
    upload: { label: 'Загружен файл', icon: 'upload', tone: 'accent' },
    mkdir: { label: 'Создана папка', icon: 'folderPlus', tone: 'accent' },
    login: { label: 'Вход выполнен', icon: 'lock', tone: '' },
    'login-fail': { label: 'Неудачная попытка входа', icon: 'shield', tone: 'danger' },
    setup: { label: 'Панель настроена', icon: 'shield', tone: 'good' },
    password: { label: 'Пароль изменён', icon: 'key', tone: '' },
    prefs: { label: 'Изменены настройки', icon: 'sliders', tone: '' },
    'purge-trash': { label: 'Удаление из корзины', icon: 'trash', tone: 'danger' },
    'clear-trash': { label: 'Корзина очищена', icon: 'trash', tone: 'danger' },
    'delete-folder': { label: 'Папка удалена в корзину', icon: 'trash', tone: 'danger' },
    move: { label: 'Файл перемещён', icon: 'folder', tone: '' },
    'move-folder': { label: 'Папка перемещена', icon: 'folder', tone: '' },
    'download-zip': { label: 'Папка скачана ZIP', icon: 'download', tone: 'accent' },
    redirects: { label: 'Изменены редиректы', icon: 'redirect', tone: 'accent' },
    'clear-log': { label: 'Журнал ошибок очищен', icon: 'trash', tone: 'danger' },
    'blocks-create': { label: 'Добавлены общие блоки', icon: 'copy', tone: 'accent' },
    'blocks-mark': { label: 'Общие блоки размечены', icon: 'copy', tone: '' },
    'blocks-save': { label: 'Общий блок сохранён', icon: 'save', tone: '' },
    'blocks-apply': { label: 'Общий блок применён', icon: 'copy', tone: 'accent' },
    'blocks-delete': { label: 'Общий блок удалён', icon: 'trash', tone: 'danger' }
  };

  const PATH_ACTIONS = new Set([
    'save', 'replace', 'create', 'mkdir', 'rename', 'move', 'rename-folder', 'move-folder',
    'duplicate', 'duplicate-folder', 'delete', 'delete-folder', 'restore-trash',
    'restore-version', 'upload'
  ]);

  function openActivityPath(act, path) {
    if (!path) return;
    if (act === 'delete' || act === 'delete-folder' || act === 'purge-trash' || act === 'upload') {
      navigate(hashForFiles(dirName(path)));
    } else if (act === 'mkdir' || act === 'duplicate-folder' || act === 'move-folder') {
      navigate(hashForFiles(path));
    } else if (isEditablePath(path)) {
      navigate(hashForEdit(path));
    } else {
      navigate(hashForFiles(dirName(path)));
    }
  }

  async function loadOverview(token) {
    mainLoading('Загружаем обзор…');
    try {
      const data = await api('overview');
      if (state.viewToken !== token) return;
      state.overview = data;
      setTrashCount(data.trashCount || 0);
      renderOverviewPage();
    } catch (err) {
      if (state.viewToken !== token) return;
      renderLoadError('Не удалось загрузить обзор', err, () => loadOverview(state.viewToken));
    }
  }

  function renderOverviewPage() {
    const main = document.getElementById('main');
    const data = state.overview;
    if (!main || !data) return;
    const s = data.stats;
    const recent = data.recent || [];
    const quick = data.quick || [];
    const folders = data.folders || [];

    const statCards =
      '<div class="stats">' +
        '<button type="button" class="stat" data-stat="pages"><span class="stat__top"><span>Страницы</span>' + icon('file', 17) + '</span><span class="stat__num">' + numFmt('int').format(s.pages) + '</span><span class="stat__sub">HTML-страницы сайта</span></button>' +
        '<button type="button" class="stat" data-stat="php"><span class="stat__top"><span>PHP</span>' + icon('code', 17) + '</span><span class="stat__num">' + numFmt('int').format(s.php) + '</span><span class="stat__sub">Скрипты и шаблоны</span></button>' +
        '<button type="button" class="stat" data-stat="media"><span class="stat__top"><span>Медиа</span>' + icon('image', 17) + '</span><span class="stat__num">' + numFmt('int').format(s.media) + '</span><span class="stat__sub">Изображения, шрифты, видео</span></button>' +
        '<button type="button" class="stat" data-stat="all"><span class="stat__top"><span>Всего файлов</span>' + icon('folder', 17) + '</span><span class="stat__num">' + numFmt('int').format(s.files) + '</span><span class="stat__sub">' + esc(t('{size} на диске', { size: fmtBytes(s.bytes) })) + '</span></button>' +
      '</div>';

    let activityHTML;
    if (!recent.length) {
      activityHTML = '<div class="empty"><div class="empty__icon">' + icon('clock', 20) + '</div><div class="empty__title">Изменений пока нет</div><div class="empty__text">Здесь появится история правок: сохранения, создание страниц, загрузки и восстановления.</div></div>';
    } else {
      activityHTML = recent.map((ev) => {
        const meta = ACTION_META[ev.action] || { label: 'Изменение', icon: 'file', tone: '' };
        const hasPath = !!ev.path;
        const title = hasPath ? ev.path : meta.label;
        const sub = hasPath ? meta.label : '';
        const toneCls = meta.tone ? ' activity__icon--' + meta.tone : '';
        const tag = hasPath ? 'button' : 'div';
        const attrs = hasPath ? ' type="button" data-ov-act="' + esc(ev.action) + '" data-ov-path="' + esc(ev.path) + '"' : '';
        return '<' + tag + ' class="activity__row"' + attrs + ' title="' + esc(title) + '">' +
          '<span class="activity__icon' + toneCls + '">' + icon(meta.icon, 15) + '</span>' +
          '<span class="activity__text"><span class="activity__title"' + (hasPath ? ' data-raw' : '') + '>' + esc(title) + '</span>' + (sub ? '<span class="activity__label">' + esc(sub) + '</span>' : '') + '</span>' +
          '<span class="activity__time">' + esc(fmtWhen(ev.at)) + '</span>' +
        '</' + tag + '>';
      }).join('');
    }

    let quickHTML;
    if (!quick.length) {
      quickHTML = '<div class="empty" style="padding:22px 16px"><div class="empty__text">Ключевых файлов пока нет. Создайте первую страницу, и она появится здесь.</div></div>';
    } else {
      quickHTML = quick.map((f) =>
        '<button type="button" class="quickrow" data-ov-file="' + esc(f.path) + '" title="' + esc(f.path) + '">' +
          badgeHTML(f) +
          '<span style="min-width:0"><span class="quickrow__name" style="display:block" data-raw>' + esc(f.name) + '</span><span class="quickrow__path" style="display:block">' + esc(KIND_LABELS[f.kind] || 'Файл') + '</span></span>' +
          '<span class="quickrow__meta">' + fmtBytes(f.size) + '</span>' +
        '</button>'
      ).join('');
    }

    let foldersHTML;
    if (!folders.length) {
      foldersHTML = '<div class="empty" style="padding:22px 16px"><div class="empty__text">Папок пока нет: все страницы лежат в корне сайта.</div></div>';
    } else {
      foldersHTML = folders.map((f) =>
        '<button type="button" class="quickrow" data-ov-dir="' + esc(f.path) + '">' +
          '<span class="fbadge fbadge--dir">' + icon('folder', 18) + '</span>' +
          '<span style="min-width:0"><span class="quickrow__name" style="display:block" data-raw>' + esc(f.name) + '</span><span class="quickrow__path" style="display:block" data-raw>' + esc(f.path) + '/</span></span>' +
          '<span class="quickrow__meta">' + esc(tn(f.count, 'files')) + '</span>' +
        '</button>'
      ).join('');
    }

    main.innerHTML =
      '<div class="page">' +
        '<div class="page__head">' +
          '<div>' +
            '<h1 class="page__title">Обзор сайта</h1>' +
            '<p class="page__sub">' + esc(state.site.name) + ' · ' + esc(tn(s.files, 'files')) + ' · ' + fmtBytes(s.bytes) + '</p>' +
          '</div>' +
          '<div class="page__actions">' +
            (readLastFile() ? '<button class="btn btn--ghost" type="button" data-continue-file="' + esc(readLastFile()) + '" title="' + esc(readLastFile()) + '">' + icon('edit', 15) + '<span>' + esc(t('Продолжить: {name}', { name: baseName(readLastFile()) })) + '</span></button>' : '') +
            '<a class="btn btn--ghost" href="#/site" data-action="open-site">' + icon('monitor', 16) + '<span>Визуальный редактор</span></a>' +
            '<a class="btn btn--ghost" href="' + esc(publicUrlForPage('index.html')) + '" target="_blank" rel="noopener">' + icon('external', 16) + '<span>Открыть сайт</span></a>' +
            '<button class="btn btn--primary" type="button" data-action="new-page">' + icon('plus', 16) + '<span>Новая страница</span></button>' +
          '</div>' +
        '</div>' +
        statCards +
        '<div class="dash-grid">' +
          '<section class="panel panel--sections">' +
            '<div class="panel__head"><h2 class="panel__title">Разделы сайта</h2>' + (folders.length ? '<a class="panel__link" href="#/files">Открыть</a>' : '') + '</div>' +
            '<div class="panel__body">' + foldersHTML + '</div>' +
          '</section>' +
          '<section class="panel panel--quick">' +
            '<div class="panel__head"><h2 class="panel__title">Быстрый доступ</h2></div>' +
            '<div class="panel__body">' + quickHTML + '</div>' +
          '</section>' +
          '<section class="panel panel--recent">' +
            '<div class="panel__head"><h2 class="panel__title">Недавние изменения</h2><a class="panel__link" href="#/journal">Весь журнал</a></div>' +
            '<div class="panel__body" id="ov-activity">' + activityHTML + '</div>' +
          '</section>' +
        '</div>' +
      '</div>';

    const pageEl = main.querySelector('.page');
    pageEl.addEventListener('click', (e) => {
      const st = e.target.closest('[data-stat]');
      if (st) { navigate(hashForCollection(st.dataset.stat)); return; }
      const cont = e.target.closest('[data-continue-file]');
      if (cont) { openStoredFile(cont.dataset.continueFile); return; }
      const q = e.target.closest('[data-ov-file]');
      if (q) { openStoredFile(q.dataset.ovFile); return; }
      const d = e.target.closest('[data-ov-dir]');
      if (d) { navigate(hashForFiles(d.dataset.ovDir)); return; }
      const a = e.target.closest('[data-ov-act]');
      if (a) openActivityPath(a.dataset.ovAct, a.dataset.ovPath);
    });
    localizeTree(main);
  }

  /* ---------- broken links ---------- */

  const LINK_FILTERS = [
    { id: 'all', label: 'Все' },
    { id: 'links', label: 'Ссылки' },
    { id: 'assets', label: 'Ресурсы' },
    { id: 'anchors', label: 'Якоря' }
  ];

  const LINK_KIND_LABELS = {
    link: 'ссылка',
    form: 'форма',
    image: 'изображение',
    script: 'скрипт',
    style: 'стиль',
    media: 'медиа',
    frame: 'фрейм',
    css: 'CSS',
    anchor: 'якорь'
  };

  function linkIssueGroup(issue) {
    if (issue.reason === 'anchor') return 'anchors';
    if (issue.kind === 'link' || issue.kind === 'form') return 'links';
    return 'assets';
  }

  async function loadLinks(token) {
    const main = document.getElementById('main');
    if (!main) return;
    state.links.loading = true;
    state.links.error = null;
    main.innerHTML = '<div class="editor-loading">' + esc(t('Проверяем ссылки на сайте…')) + '</div>';
    try {
      const res = await api('links-scan');
      if (state.viewToken !== token) return;
      state.links.loading = false;
      state.links.result = res;
      renderLinksPage();
    } catch (err) {
      if (state.viewToken !== token) return;
      state.links.loading = false;
      state.links.error = err;
      renderLoadError('Не удалось проверить ссылки', err, () => loadLinks(state.viewToken));
    }
  }

  function renderLinksPage() {
    const main = document.getElementById('main');
    if (!main) return;
    const res = state.links.result;
    if (!res) return;
    const issues = res.issues || [];
    const summary = res.summary || {};
    const filter = state.links.filter || 'all';
    const hideRedirected = !!state.links.hideRedirected;
    const redirectedCount = issues.filter((it) => !!it.redirected).length;
    const visibleIssues = hideRedirected ? issues.filter((it) => !it.redirected) : issues;
    const counts = { all: visibleIssues.length, links: 0, assets: 0, anchors: 0 };
    visibleIssues.forEach((it) => { counts[linkIssueGroup(it)]++; });
    const filtered = filter === 'all' ? visibleIssues : visibleIssues.filter((it) => linkIssueGroup(it) === filter);
    const groups = [];
    const groupMap = new Map();
    filtered.forEach((it) => {
      let g = groupMap.get(it.source);
      if (!g) {
        g = { source: it.source, items: [] };
        groupMap.set(it.source, g);
        groups.push(g);
      }
      g.items.push(it);
    });

    const tabs = LINK_FILTERS.map((f) =>
      '<button type="button" class="seg__btn' + (filter === f.id ? ' is-active' : '') + '" data-links-filter="' + f.id + '">' +
        esc(t(f.label)) + ' <span class="lcheck-tabcount">' + counts[f.id] + '</span>' +
      '</button>'
    ).join('');

    const hideToggle = redirectedCount > 0
      ? '<label class="check lcheck-hide"><input type="checkbox" id="links-hide-redir"' + (hideRedirected ? ' checked' : '') + '><span>' + esc(t('Скрыть с редиректом ({n})', { n: redirectedCount })) + '</span></label>'
      : '';

    const stat = (label, num, sub, bad) =>
      '<div class="stat lstat' + (bad ? ' lstat--bad' : '') + '">' +
        '<span class="stat__top"><span>' + esc(t(label)) + '</span>' + icon(bad ? 'alert' : 'check', 17) + '</span>' +
        '<span class="stat__num">' + numFmt('int').format(num || 0) + '</span>' +
        '<span class="stat__sub">' + esc(t(sub)) + '</span>' +
      '</div>';

    const groupsHTML = groups.length
      ? groups.map((g) =>
          '<section class="panel lcheck-group">' +
            '<div class="panel__head">' +
              '<div class="lcheck-file"><span class="lcheck-file__name" data-raw>' + esc(g.source) + '</span><span class="lcheck-file__count">' + esc(tn(g.items.length, 'items')) + '</span></div>' +
              '<a class="btn btn--ghost btn--sm" href="' + hashForEdit(g.source) + '">' + icon('edit', 14) + '<span>' + esc(t('Открыть')) + '</span></a>' +
            '</div>' +
            '<div class="panel__body lcheck-list">' + g.items.map((it) => {
              const isAnchor = it.reason === 'anchor';
              const isRedirected = !!it.redirected;
              const kindLabel = t(LINK_KIND_LABELS[it.kind] || 'ссылка');
              const hint = !isAnchor && it.expected ? ' · ' + t('Ожидается: {path}', { path: it.expected }) : '';
              const kindCls = isRedirected ? 'lcheck-kind--redirected' : (isAnchor ? 'lcheck-kind--anchor' : 'lcheck-kind--missing');
              const redirNote = isRedirected
                ? ' · <span class="lcheck-redir-to">' + esc(t('Редирект')) + ' → <span data-raw>' + esc(it.redirect_to || '') + '</span></span>'
                : '';
              const redirLabel = isRedirected ? t('Изменить редирект') : t('Назначить редирект');
              return '<div class="lcheck-row' + (isRedirected ? ' lcheck-row--redirected' : '') + '">' +
                '<span class="lcheck-kind ' + kindCls + '">' + esc(kindLabel) + '</span>' +
                '<div class="lcheck-main">' +
                  '<code class="lcheck-val" data-raw>' + esc(it.value) + '</code>' +
                  '<div class="lcheck-meta">' + esc(t('Строка {n}', { n: it.line })) + ' → <span data-raw>' + esc(it.target || '') + '</span>' + esc(hint) + redirNote + '</div>' +
                '</div>' +
                (!isAnchor && it.target
                  ? '<button type="button" class="btn btn--ghost btn--sm lcheck-redir" data-links-redir="' + esc(it.target) + '" title="' + esc(redirLabel) + '">' + icon('redirect', 14) + '<span>' + esc(redirLabel) + '</span></button>'
                  : '') +
              '</div>';
            }).join('') + '</div>' +
          '</section>'
        ).join('')
      : '<div class="panel"><div class="empty">' +
          '<div class="empty__icon">' + icon('check', 22) + '</div>' +
          '<div class="empty__title">' + esc(t(filter === 'all' && !(hideRedirected && redirectedCount > 0) ? 'Битых ссылок не найдено' : 'В этой категории проблем нет')) + '</div>' +
          '<div class="empty__text">' + esc(t('Проверка охватывает ссылки, изображения, скрипты, стили, медиа, формы и якоря на HTML-страницах, а также url() в CSS.')) + '</div>' +
        '</div></div>';

    main.innerHTML =
      '<div class="page">' +
        '<div class="page__head">' +
          '<div>' +
            '<h1 class="page__title">Битые ссылки</h1>' +
            '<p class="page__sub">' + esc(t('Проверка внутренних ссылок и ресурсов на страницах сайта.')) + '</p>' +
          '</div>' +
          '<div class="page__actions">' +
            '<button class="btn btn--ghost" type="button" id="links-rescan">' + icon('refresh', 15) + '<span>' + esc(t('Проверить снова')) + '</span></button>' +
          '</div>' +
        '</div>' +
        (summary.truncated ? '<div class="alert" style="margin-bottom:14px">' + icon('alert', 16) + '<span>' + esc(t('Сайт слишком большой: проверена только часть файлов.')) + '</span></div>' : '') +
        '<div class="stats">' +
          stat('Страниц проверено', summary.pages, 'HTML-страниц', false) +
          stat('Ссылок проверено', summary.refs, 'ссылки и ресурсы', false) +
          stat('Не найдено', summary.missing, 'битые ссылки и ресурсы', (summary.missing || 0) > 0) +
          stat('Якоря', summary.anchors, 'несуществующие якоря', (summary.anchors || 0) > 0) +
        '</div>' +
        '<div class="lcheck-toolbar">' +
          '<div class="seg" role="group" aria-label="' + esc(t('Фильтр')) + '">' + tabs + '</div>' +
          '<div class="lcheck-tools">' + hideToggle + '<span class="lcheck-total">' + esc(t('Найдено: {n}', { n: visibleIssues.length })) + '</span></div>' +
        '</div>' +
        '<div class="lcheck-groups">' + groupsHTML + '</div>' +
      '</div>';

    const rescan = $('#links-rescan', main);
    if (rescan) rescan.addEventListener('click', () => loadLinks(state.viewToken));
    $$('[data-links-filter]', main).forEach((b) => b.addEventListener('click', () => {
      state.links.filter = b.dataset.linksFilter || 'all';
      renderLinksPage();
    }));
    const hideChk = $('#links-hide-redir', main);
    if (hideChk) hideChk.addEventListener('change', () => {
      state.links.hideRedirected = hideChk.checked;
      renderLinksPage();
    });
    $$('[data-links-redir]', main).forEach((b) => b.addEventListener('click', () => {
      openAssignRedirectModal(b.dataset.linksRedir || '');
    }));
    localizeTree(main);
  }

  async function openAssignRedirectModal(from) {
    if (!from) return;
    try {
      let data = state.redirects.data;
      if (!data) {
        data = await api('redirects');
        state.redirects.data = data;
      }
      const rules = data.rules || [];
      const norm = (p) => String(p || '').replace(/\/+$/, '');
      const idx = rules.findIndex((r) => norm(r.from) === norm(from));
      openRedirectModal(idx, {
        from: from,
        onSaved: () => {
          if (state.links && state.links.result) loadLinks(state.viewToken);
        }
      });
    } catch (err) {
      toast(err.message || t('Не удалось загрузить редиректы.'), 'error');
    }
  }

  /* ---------- journal & php error log ---------- */

  function journalActionGroup(action) {
    if (['login', 'login-fail', 'setup', 'password', 'prefs', 'clear-log'].indexOf(action) !== -1) return 'auth';
    if (['delete', 'delete-folder', 'purge-trash', 'clear-trash', 'blocks-delete'].indexOf(action) !== -1) return 'delete';
    if (['create', 'mkdir', 'upload', 'duplicate', 'duplicate-folder', 'blocks-create', 'blocks-mark', 'blocks-apply'].indexOf(action) !== -1) return 'create';
    return 'edit';
  }

  async function loadJournal(tab, token) {
    tab = tab === 'errors' ? 'errors' : 'actions';
    state.journal.tab = tab;
    const main = document.getElementById('main');
    if (!main) return;
    main.innerHTML = '<div class="editor-loading">' + esc(t(tab === 'errors' ? 'Загружаем журнал ошибок…' : 'Загружаем журнал…')) + '</div>';
    try {
      if (tab === 'errors') {
        const res = await api('error-log');
        if (state.viewToken !== token) return;
        state.journal.errors = res;
      } else {
        const res = await api('journal');
        if (state.viewToken !== token) return;
        state.journal.items = res.items || [];
      }
      renderJournalPage();
    } catch (err) {
      if (state.viewToken !== token) return;
      renderLoadError(tab === 'errors' ? 'Не удалось загрузить журнал ошибок' : 'Не удалось загрузить журнал', err, () => loadJournal(tab, state.viewToken));
    }
  }

  function renderJournalPage() {
    const main = document.getElementById('main');
    if (!main) return;
    const tab = state.journal.tab === 'errors' ? 'errors' : 'actions';
    const tabs =
      '<div class="seg" role="group" aria-label="' + esc(t('Разделы журнала')) + '">' +
        '<button type="button" class="seg__btn' + (tab === 'actions' ? ' is-active' : '') + '" data-jtab="actions">' + esc(t('Действия')) + '</button>' +
        '<button type="button" class="seg__btn' + (tab === 'errors' ? ' is-active' : '') + '" data-jtab="errors">' + esc(t('Ошибки PHP')) + '</button>' +
      '</div>';

    let bodyHTML = '';
    if (tab === 'errors') {
      const err = state.journal.errors || { exists: false, size: 0, mtime: 0, content: '', truncated: false };
      const content = String(err.content || '');
      const hasContent = err.exists && content.trim() !== '';
      const meta = err.exists ? fmtBytes(err.size) + ' · ' + fmtFull(err.mtime) : '';
      bodyHTML =
        '<section class="panel">' +
          '<div class="panel__head">' +
            '<div class="jpanel-title"><h2 class="panel__title">' + esc(t('Ошибки PHP')) + '</h2>' + (meta ? '<span class="jpanel-meta">' + esc(meta) + '</span>' : '') + '</div>' +
            '<div class="jpanel-actions">' +
              '<button class="btn btn--ghost btn--sm" type="button" id="journal-refresh">' + icon('refresh', 14) + '<span>' + esc(t('Обновить')) + '</span></button>' +
              (err.exists ? '<button class="btn btn--danger-quiet btn--sm" type="button" id="journal-clear">' + icon('trash', 14) + '<span>' + esc(t('Очистить')) + '</span></button>' : '') +
            '</div>' +
          '</div>' +
          (err.truncated ? '<div class="panel__note">' + esc(t('Показаны последние 256 КБ файла ошибок.')) + '</div>' : '') +
          (hasContent
            ? '<pre class="logview" data-raw>' + esc(content) + '</pre>'
            : '<div class="empty">' +
                '<div class="empty__icon">' + icon('terminal', 22) + '</div>' +
                '<div class="empty__title">' + esc(err.exists ? t('Ошибок нет') : t('Файл ошибок пока не создан')) + '</div>' +
                '<div class="empty__text">' + esc(t('Сюда попадают ошибки PHP панели из storage/php-error.log.')) + '</div>' +
              '</div>') +
        '</section>';
      main.innerHTML =
        '<div class="page page--narrow">' +
          '<div class="page__head">' +
            '<div>' +
              '<h1 class="page__title">Журнал</h1>' +
              '<p class="page__sub">' + esc(t('Действия в панели и ошибки PHP.')) + '</p>' +
            '</div>' +
            '<div class="page__actions">' + tabs + '</div>' +
          '</div>' +
          bodyHTML +
        '</div>';
      const refresh = $('#journal-refresh', main);
      if (refresh) refresh.addEventListener('click', () => loadJournal('errors', state.viewToken));
      const clear = $('#journal-clear', main);
      if (clear) clear.addEventListener('click', () => openConfirm({
        title: 'Очистить журнал ошибок?',
        text: esc(t('Файл storage/php-error.log будет удалён. Это действие нельзя отменить.')),
        confirmLabel: 'Очистить',
        danger: true,
        onConfirm: async () => {
          await api('error-log-clear', { method: 'POST', data: {} });
          toast('Журнал ошибок очищен', 'success');
          state.journal.errors = null;
          renderJournalPage();
        }
      }));
      $$('[data-jtab]', main).forEach((b) => b.addEventListener('click', () => {
        navigate(b.dataset.jtab === 'errors' ? '#/journal/errors' : '#/journal');
      }));
      localizeTree(main);
      return;
    }

    const items = state.journal.items || [];
    const filter = state.journal.filter || 'all';
    const filterDefs = [
      { id: 'all', label: 'Все действия' },
      { id: 'edit', label: 'Изменения' },
      { id: 'create', label: 'Создание и загрузка' },
      { id: 'delete', label: 'Удаление' },
      { id: 'auth', label: 'Вход и настройки' }
    ];
    const counts = { all: items.length, edit: 0, create: 0, delete: 0, auth: 0 };
    items.forEach((ev) => { counts[journalActionGroup(ev.action)]++; });
    const filtered = filter === 'all' ? items : items.filter((ev) => journalActionGroup(ev.action) === filter);

    const filterOpts = filterDefs.map((f) =>
      '<option value="' + f.id + '"' + (filter === f.id ? ' selected' : '') + '>' + esc(t(f.label)) + ' (' + counts[f.id] + ')</option>'
    ).join('');

    const rows = filtered.length
      ? '<div class="vlist">' + filtered.map((ev) => {
          const meta = ACTION_META[ev.action] || { label: 'Изменение', icon: 'file', tone: '' };
          const hasPath = PATH_ACTIONS.has(ev.action) && !!ev.path;
          const title = hasPath ? ev.path : meta.label;
          const sub = hasPath ? meta.label : '';
          const inner =
            '<span class="vrow__icon">' + icon(meta.icon, 15) + '</span>' +
            '<span class="vrow__text jrow__text"><span class="vrow__title"' + (hasPath ? ' data-raw' : '') + '>' + esc(title) + '</span>' +
              (sub ? '<span class="vrow__sub">' + esc(sub) + '</span>' : '') +
            '</span>' +
            '<span class="vrow__right"><span class="jrow__time" title="' + esc(fmtWhen(ev.at)) + '">' + esc(fmtFull(ev.at)) + '</span></span>';
          return hasPath
            ? '<button type="button" class="vrow jrow-btn" data-jopen="1" data-jact="' + esc(ev.action) + '" data-jpath="' + esc(ev.path) + '">' + inner + '</button>'
            : '<div class="vrow">' + inner + '</div>';
        }).join('') + '</div>'
      : '<div class="empty">' +
          '<div class="empty__icon">' + icon('list', 22) + '</div>' +
          '<div class="empty__title">' + esc(t(filter === 'all' ? 'Журнал пока пуст' : 'В этой категории записей нет')) + '</div>' +
          '<div class="empty__text">' + esc(t('Здесь появятся действия в панели: сохранения, создание файлов, загрузки, удаления и входы.')) + '</div>' +
        '</div>';

    bodyHTML =
      '<section class="panel">' +
        '<div class="panel__head">' +
          '<div class="jpanel-title"><h2 class="panel__title">' + esc(t('Действия')) + '</h2><span class="jpanel-meta">' + esc(t('Показано {n} из {m}', { n: filtered.length, m: items.length })) + '</span></div>' +
          '<div class="jpanel-actions">' +
            '<select id="journal-filter" class="select jrow-filter" aria-label="' + esc(t('Фильтр')) + '">' + filterOpts + '</select>' +
            '<button class="btn btn--ghost btn--sm" type="button" id="journal-refresh">' + icon('refresh', 14) + '<span>' + esc(t('Обновить')) + '</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="panel__body">' + rows + '</div>' +
      '</section>';

    main.innerHTML =
      '<div class="page page--narrow">' +
        '<div class="page__head">' +
          '<div>' +
            '<h1 class="page__title">Журнал</h1>' +
            '<p class="page__sub">' + esc(t('Действия в панели и ошибки PHP.')) + '</p>' +
          '</div>' +
          '<div class="page__actions">' + tabs + '</div>' +
        '</div>' +
        bodyHTML +
      '</div>';

    const refresh = $('#journal-refresh', main);
    if (refresh) refresh.addEventListener('click', () => loadJournal('actions', state.viewToken));
    const filterSel = $('#journal-filter', main);
    if (filterSel) filterSel.addEventListener('change', () => {
      state.journal.filter = filterSel.value || 'all';
      renderJournalPage();
    });
    $$('[data-jopen]', main).forEach((b) => b.addEventListener('click', () => openActivityPath(b.dataset.jact, b.dataset.jpath)));
    $$('[data-jtab]', main).forEach((b) => b.addEventListener('click', () => {
      navigate(b.dataset.jtab === 'errors' ? '#/journal/errors' : '#/journal');
    }));
    localizeTree(main);
  }

  /* ---------- passport ---------- */

  const PASSPORT_SECTIONS = [
    {
      id: 'site', title: 'Сайт', fields: [
        { key: 'name', label: 'Название сайта', required: true },
        { key: 'domain', label: 'Домен' },
        { key: 'base_url', label: 'Базовый URL', placeholder: 'https://example.ru' },
        { key: 'city', label: 'Город' },
        { key: 'region', label: 'Регион' },
        { key: 'price_from', label: 'Цена от' }
      ]
    },
    {
      id: 'contacts', title: 'Контакты', fields: [
        { key: 'phone', label: 'Телефон', required: true, mono: true },
        { key: 'email', label: 'Email' },
        { key: 'hours', label: 'Часы работы', full: true, placeholder: 'Пн–Пт: 9:00–18:00, Сб–Вс: выходной' },
        { key: 'hours_short', label: 'Часы работы (кратко)', placeholder: 'Пн–Пт 9:00–18:00' }
      ]
    },
    {
      id: 'requisites', title: 'Реквизиты', fields: [
        { key: 'inn', label: 'ИНН', mono: true },
        { key: 'ogrn', label: 'ОГРН', mono: true },
        { key: 'address', label: 'Адрес' }
      ]
    },
    {
      id: 'form', title: 'Заявки с формы', fields: [
        { key: 'form_email', label: 'Получатели заявок', hint: 'Один или несколько email через запятую или точку с запятой.' },
        { key: 'form_from', label: 'Отправитель писем' },
        { key: 'form_min_seconds', label: 'Мин. время заполнения, сек', type: 'number' },
        { key: 'rate_limit_max', label: 'Лимит заявок за окно', type: 'number' },
        { key: 'rate_limit_window', label: 'Окно лимита, сек', type: 'number' }
      ]
    }
  ];

  async function loadPassport(token) {
    const main = document.getElementById('main');
    if (!main) return;
    state.passport.loading = true;
    state.passport.error = null;
    main.innerHTML = '<div class="editor-loading">' + esc(t('Загружаем паспорт сайта…')) + '</div>';
    try {
      const data = await api('passport');
      if (state.viewToken !== token) return;
      state.passport.loading = false;
      state.passport.data = data;
      renderPassportPage();
    } catch (err) {
      if (state.viewToken !== token) return;
      state.passport.loading = false;
      state.passport.error = err;
      renderLoadError('Не удалось загрузить паспорт сайта', err, () => loadPassport(state.viewToken));
    }
  }

  function passportFieldHTML(f, value) {
    const typeAttr = f.type === 'number' ? 'number' : 'text';
    const cls = 'input' + (f.mono ? ' input--mono' : '');
    return '<div class="field passport__field' + (f.full ? ' passport__field--full' : '') + '">' +
      '<label for="pp-' + f.key + '">' + esc(t(f.label)) + (f.required ? ' <span class="passport__req">*</span>' : '') +
        ' <code class="passport__var" title="' + esc(t('Переменная для общих блоков')) + '">{{' + esc(f.key) + '}}</code>' +
      '</label>' +
      '<input id="pp-' + f.key + '" name="' + esc(f.key) + '" class="' + cls + '" type="' + typeAttr + '"' +
        (f.type === 'number' ? ' min="0" step="1"' : '') +
        ' value="' + esc(value == null ? '' : String(value)) + '"' +
        (f.placeholder ? ' placeholder="' + esc(t(f.placeholder)) + '"' : '') +
        ' autocomplete="off" spellcheck="false">' +
      (f.hint ? '<div class="field__hint">' + esc(t(f.hint)) + '</div>' : '') +
    '</div>';
  }

  function passportSourceHTML(data) {
    const source = (data && data.source) || 'config.php';
    return '<section class="panel passport-panel passport__source-panel">' +
        '<div class="panel__head"><h2 class="panel__title">' + esc(t('Файл данных')) + '</h2></div>' +
        '<div class="panel__body passport__pad">' +
          '<div class="passport__source-row">' +
            '<div class="field passport__field passport__source-field">' +
              '<label for="pp-source">' + esc(t('Файл данных (PHP-массив)')) + '</label>' +
              '<input id="pp-source" class="input input--mono" type="text" value="' + esc(source) + '" placeholder="config.php" autocomplete="off" spellcheck="false">' +
            '</div>' +
            '<button class="btn btn--ghost" type="button" id="passport-source-apply">' + icon('refresh', 15) + '<span>' + esc(t('Применить')) + '</span></button>' +
          '</div>' +
          '<div class="field__hint passport__source-hint">' + esc(t('Относительно корня сайта. Файл должен быть PHP и возвращать массив, например config.php или includes/config.php.')) + '</div>' +
        '</div>' +
      '</section>';
  }

  function bindPassportSource() {
    const input = document.getElementById('pp-source');
    const btn = document.getElementById('passport-source-apply');
    if (btn) btn.addEventListener('click', applyPassportSource);
    if (input) input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyPassportSource();
      }
    });
  }

  async function applyPassportSource() {
    const input = document.getElementById('pp-source');
    const btn = document.getElementById('passport-source-apply');
    if (!input || !btn) return;
    const file = input.value.trim();
    if (!file) {
      toast(t('Укажите путь к файлу данных.'), 'error');
      input.focus();
      return;
    }
    btn.disabled = true;
    btn.classList.add('is-busy');
    try {
      const data = await api('passport-source', { method: 'POST', data: { file: file } });
      state.passport.data = data;
      renderPassportPage();
      toast(t('Файл данных: {file}', { file: data.source || file }), 'success');
    } catch (err) {
      btn.disabled = false;
      btn.classList.remove('is-busy');
      toast((err && err.message) || t('Не удалось применить файл данных.'), 'error');
    }
  }

  function bindPassportCreateContacts() {
    const btn = document.getElementById('passport-create-contacts');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      if (btn.disabled) return;
      btn.disabled = true;
      try {
        const res = await api('passport-create-contacts', { method: 'POST', data: {} });
        if (res && res.passport) state.passport.data = res.passport;
        renderPassportPage();
        toast(t('contacts.php создан'), 'success');
      } catch (err) {
        btn.disabled = false;
        toast((err && err.message) || t('Не удалось создать contacts.php.'), 'error');
      }
    });
  }

  function passportVariableRow(name, value) {
    return '<div class="passport-var">' +
      '<label class="field"><span>' + esc(t('Имя переменной')) + '</span>' +
        '<input class="input input--mono" data-var-name maxlength="64" value="' + esc(name) + '" placeholder="promo_text" spellcheck="false" autocomplete="off"></label>' +
      '<label class="field"><span>' + esc(t('Значение')) + '</span>' +
        '<textarea class="input" data-var-value rows="1">' + esc(value) + '</textarea></label>' +
      '<button class="btn btn--icon btn--danger-quiet" type="button" data-var-remove title="' + esc(t('Удалить переменную')) + '" aria-label="' + esc(t('Удалить переменную')) + '">' + icon('trash', 16) + '</button>' +
    '</div>';
  }

  function passportVariablesHTML(data) {
    return '<section class="panel passport-panel" id="passport-vars">' +
      '<div class="panel__head"><h2 class="panel__title">' + esc(t('Свои переменные')) + '</h2></div>' +
      '<div class="panel__body passport__pad">' +
        '<p class="passport__note">' + esc(t('Введите имя без скобок, например promo_text. После сохранения вставьте {{promo_text}} в общий блок и нажмите «Сохранить и применить».')) + '</p>' +
        '<div id="pp-vars">' + Object.entries(data.variables || {}).map(([name, value]) => passportVariableRow(name, value)).join('') + '</div>' +
        '<div class="passport-var-actions">' +
          '<button class="btn btn--ghost btn--sm" type="button" id="pp-add-var">' + icon('plus', 15) + '<span>' + esc(t('Добавить переменную')) + '</span></button>' +
          '<button class="btn btn--primary btn--sm" type="submit">' + esc(t('Сохранить')) + '</button>' +
        '</div>' +
      '</div></section>';
  }

  function bindPassportVariables(form) {
    const rows = form.querySelector('#pp-vars');
    const add = form.querySelector('#pp-add-var');
    add.addEventListener('click', () => {
      rows.insertAdjacentHTML('beforeend', passportVariableRow('', ''));
      rows.lastElementChild.querySelector('[data-var-name]').focus();
    });
    rows.addEventListener('click', (e) => {
      const remove = e.target.closest('[data-var-remove]');
      if (!remove) return;
      const row = remove.closest('.passport-var');
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      (next ? next.querySelector('[data-var-name]') : add).focus();
    });
  }

  function renderPassportPage() {
    const main = document.getElementById('main');
    const data = state.passport.data;
    if (!main || !data) return;
    const source = data.source || 'config.php';
    const present = data.present || {};
    const values = data.values || {};
    let sectionsHTML = '';
    PASSPORT_SECTIONS.forEach((sec) => {
      const fields = sec.fields.filter((f) => present[f.key]);
      if (!fields.length) return;
      sectionsHTML +=
        '<section class="panel passport-panel">' +
          '<div class="panel__head"><h2 class="panel__title">' + esc(t(sec.title)) + '</h2></div>' +
          '<div class="panel__body passport__pad"><div class="passport__grid">' +
            fields.map((f) => passportFieldHTML(f, values[f.key])).join('') +
          '</div></div>' +
        '</section>';
    });

    let metricsHTML = '';
    if (data.metrics && (data.metrics.header || data.metrics.footer)) {
      const block = (key, title, placeholder) => {
        const m = data.metrics[key];
        if (!m) return '';
        if (!m.exists) {
          return '<div class="field passport__metric"><label>' + esc(t(title)) + '</label><div class="field__hint">' + esc(t('Файл не найден: {path}', { path: m.path || '' })) + '</div></div>';
        }
        return '<div class="field passport__metric">' +
          '<div class="passport__metric-head"><label for="pp-metric-' + key + '">' + esc(t(title)) + '</label><span class="passport__path" data-raw>' + esc(m.path || '') + '</span></div>' +
          '<textarea id="pp-metric-' + key + '" name="metrics_' + key + '" class="input passport__code" rows="6" spellcheck="false" placeholder="' + esc(t(placeholder)) + '">' + esc(m.snippet || '') + '</textarea>' +
        '</div>';
      };
      metricsHTML =
        '<section class="panel passport-panel">' +
          '<div class="panel__head"><h2 class="panel__title">' + esc(t('Счётчики и метрика')) + '</h2></div>' +
          '<div class="panel__body passport__pad">' +
            '<p class="passport__note">' + esc(t('Код вставляется на все страницы через metrics.php и assets/js/metrics.js — пересборка не нужна.')) + '</p>' +
            block('header', 'Код в <head> (Яндекс.Метрика, Google Tag, подтверждения)', '<!-- Код счётчика или meta-подтверждения -->') +
            block('footer', 'Код перед </body> (пиксели, чаты, noscript)', '<!-- Код перед </body> -->') +
          '</div>' +
        '</section>';
    }

    const missingNotice = !data.exists
      ? '<div class="alert" style="margin-bottom:14px">' + icon('alert', 16) + '<span>' + esc(t('Файл данных {file} не найден. Он будет создан при сохранении.', { file: source })) + '</span></div>'
      : '';
    const contactsNotice = !(data.integrations && data.integrations.contacts)
      ? '<div class="alert" style="margin-bottom:14px">' + icon('alert', 16) +
          '<span>' + esc(t('contacts.php не найден — необязательный файл для динамической подстановки контактов на сайте.')) + '</span>' +
          ' <button class="btn btn--ghost btn--sm" type="button" id="passport-create-contacts">' + esc(t('Создать contacts.php')) + '</button></div>'
      : '';
    const integrationFiles = [];
    if (data.integrations && data.integrations.contacts) integrationFiles.push('contacts.php');
    if (data.integrations && data.integrations.send) integrationFiles.push('send.php');
    const integrationNotice = integrationFiles.length
      ? '<div class="alert alert--good" style="margin-bottom:14px">' + icon('check', 16) + '<span>' + esc(t('Изменения сразу подтягиваются на сайт через {file}.', { file: integrationFiles[0] })) + '</span></div>'
      : '';
    const saveLabel = data.exists ? t('Сохранить') : t('Создать и сохранить');

    main.innerHTML =
      '<div class="page">' +
        '<div class="page__head">' +
          '<div>' +
            '<h1 class="page__title">Паспорт сайта</h1>' +
            '<p class="page__sub">' + esc(data.exists
              ? t('Контакты, реквизиты и настройки без правки кода. Показаны поля, которые есть в {file} этого сайта.', { file: source })
              : t('Контакты, реквизиты и настройки без правки кода. Файл {file} ещё не создан.', { file: source })) + '</p>' +
          '</div>' +
          '<div class="page__actions">' +
            (data.exists ? '<a class="btn btn--ghost" href="' + hashForEdit(source) + '">' + icon('code', 15) + '<span>' + esc(t('Открыть {file}', { file: source })) + '</span></a>' : '') +
            '<button class="btn btn--primary" type="submit" form="passport-form" id="passport-save">' + icon('save', 15) + '<span>' + esc(saveLabel) + '</span></button>' +
          '</div>' +
        '</div>' +
        passportSourceHTML(data) +
        missingNotice +
        (data.error ? '<div class="alert" style="margin-bottom:14px">' + icon('alert', 16) + '<span>' + esc(data.error) + '</span></div>' : '') +
        contactsNotice +
        integrationNotice +
        '<form id="passport-form" novalidate>' +
          '<div class="passport__sections">' + sectionsHTML + passportVariablesHTML(data) + metricsHTML + '</div>' +
        '</form>' +
      '</div>';

    const form = $('#passport-form', main);
    bindPassportVariables(form);
    if (form) form.addEventListener('submit', (e) => {
      e.preventDefault();
      savePassport();
    });
    localizeTree(main);
    bindPassportSource();
    bindPassportCreateContacts();
  }

  async function savePassport() {
    const data = state.passport.data;
    const form = document.getElementById('passport-form');
    if (!data || !form || state.passport.saving) return;
    const present = data.present || {};
    const fields = {};
    PASSPORT_SECTIONS.forEach((sec) => {
      sec.fields.forEach((f) => {
        if (!present[f.key]) return;
        const el = form.querySelector('[name="' + f.key + '"]');
        if (el) fields[f.key] = el.value;
      });
    });
    const metrics = {};
    const mh = form.querySelector('[name="metrics_header"]');
    const mf = form.querySelector('[name="metrics_footer"]');
    if (mh) metrics.header = mh.value;
    if (mf) metrics.footer = mf.value;

    const variables = Array.from(form.querySelectorAll('.passport-var'), (row) => ({
      name: row.querySelector('[data-var-name]').value.trim(),
      value: row.querySelector('[data-var-value]').value
    }));
    const original = Object.entries(data.variables || {});
    const varsChanged = variables.length !== original.length || variables.some((v, i) =>
      v.name !== original[i][0] || v.value !== original[i][1]
    );
    const payload = { hashes: data.hashes || {} };
    if (varsChanged) payload.variables = variables;
    // Do not create a PHP config or rewrite contacts when only variables change.
    const fieldsChanged = Array.from(form.querySelectorAll('[name]')).some((el) => el.value !== el.defaultValue);
    if (fieldsChanged || (!varsChanged && data.exists)) {
      payload.fields = fields;
      payload.metrics = metrics;
    } else if (!varsChanged) {
      toast(t('Изменений нет.'), 'info');
      return;
    }

    state.passport.saving = true;
    const btn = document.getElementById('passport-save');
    const varsSave = form.querySelector('#passport-vars [type=submit]');
    varsSave.disabled = true;
    const label = btn ? btn.querySelector('span') : null;
    if (btn) { btn.disabled = true; btn.classList.add('is-busy'); }
    if (label) label.textContent = t('Сохраняю…');
    try {
      const res = await api('passport-save', { method: 'POST', data: payload });
      state.passport.saving = false;
      if (res && res.passport) state.passport.data = res.passport;
      const saved = (res && res.saved) || [];
      renderPassportPage();
      if (saved.length) toast(t('Паспорт сайта сохранён: {files}', { files: saved.join(', ') }), 'success');
      else toast(t('Изменений нет.'), 'info');
    } catch (err) {
      state.passport.saving = false;
      if (btn) { btn.disabled = false; btn.classList.remove('is-busy'); }
      varsSave.disabled = false;
      if (label) label.textContent = data.exists ? t('Сохранить') : t('Создать и сохранить');
      toast(err.message || t('Не удалось сохранить паспорт сайта.'), 'error');
    }
  }

  /* ---------- page audit ---------- */

  const AUDIT_GROUPS = [
    { id: 'all', label: 'Все' },
    { id: 'meta', label: 'Метаданные' },
    { id: 'content', label: 'Контент' },
    { id: 'indexing', label: 'Индексация' },
    { id: 'sitemap', label: 'Sitemap' },
    { id: 'anchors', label: 'Якоря' }
  ];

  const AUDIT_KIND_LABELS = {
    title_missing: 'нет title',
    description_missing: 'нет description',
    h1_missing: 'нет H1',
    h1_multiple: 'несколько H1',
    alt_missing: 'нет alt',
    duplicate_title: 'дубль title',
    noindex: 'noindex',
    canonical_missing: 'нет canonical',
    og_missing: 'нет OG',
    not_in_sitemap: 'вне sitemap',
    sitemap_missing: 'sitemap.xml',
    anchor: 'битый якорь'
  };

  function auditGroup(kind) {
    if (['title_missing', 'description_missing', 'canonical_missing', 'og_missing', 'duplicate_title'].indexOf(kind) !== -1) return 'meta';
    if (['h1_missing', 'h1_multiple', 'alt_missing'].indexOf(kind) !== -1) return 'content';
    if (kind === 'noindex') return 'indexing';
    if (kind === 'not_in_sitemap' || kind === 'sitemap_missing') return 'sitemap';
    return 'anchors';
  }

  async function loadAudit(token) {
    const main = document.getElementById('main');
    if (!main) return;
    state.audit.loading = true;
    state.audit.error = null;
    main.innerHTML = '<div class="editor-loading">' + esc(t('Проверяем страницы сайта…')) + '</div>';
    try {
      const res = await api('audit-scan');
      if (state.viewToken !== token) return;
      state.audit.loading = false;
      state.audit.result = res;
      renderAuditPage();
    } catch (err) {
      if (state.viewToken !== token) return;
      state.audit.loading = false;
      state.audit.error = err;
      renderLoadError('Не удалось проверить страницы', err, () => loadAudit(state.viewToken));
    }
  }

  function auditIssueBody(it) {
    switch (it.kind) {
      case 'title_missing':
        return '<div class="audit-msg">' + esc(t('На странице нет тега <title> или он пустой.')) + '</div>';
      case 'description_missing':
        return '<div class="audit-msg">' + esc(t('На странице нет meta description или он пустой.')) + '</div>';
      case 'h1_missing':
        return '<div class="audit-msg">' + esc(t('На странице нет заголовка H1.')) + '</div>';
      case 'h1_multiple':
        return '<code class="lcheck-val" data-raw>' + esc(t('H1 на странице: {n}', { n: it.value })) + '</code>';
      case 'alt_missing':
        return '<code class="lcheck-val" data-raw>' + esc(t('Изображений без alt: {n}', { n: it.value })) + '</code>' +
          (it.detail ? '<div class="lcheck-meta" data-raw>' + esc(it.detail) + '</div>' : '');
      case 'duplicate_title':
        return '<code class="lcheck-val" data-raw>' + esc(it.value) + '</code>' +
          ((it.related && it.related.length) ? '<div class="lcheck-meta">' + esc(t('Также на страницах: {list}', { list: it.related.join(', ') })) + '</div>' : '');
      case 'noindex':
        return '<code class="lcheck-val" data-raw>meta robots: ' + esc(it.value) + '</code>';
      case 'canonical_missing':
        return '<div class="audit-msg">' + esc(t('На странице нет link rel="canonical".')) + '</div>';
      case 'og_missing':
        return '<code class="lcheck-val" data-raw>' + esc(t('Не хватает: {list}', { list: it.value })) + '</code>';
      case 'not_in_sitemap':
        return '<code class="lcheck-val" data-raw>' + esc(it.value) + '</code>';
      case 'sitemap_missing':
        return '<div class="audit-msg">' + esc(t('Файл sitemap.xml не найден или пуст.')) + '</div>';
      case 'anchor':
        return '<code class="lcheck-val" data-raw>' + esc(it.value) + '</code>' +
          (it.detail ? '<div class="lcheck-meta" data-raw>→ ' + esc(it.detail) + '</div>' : '');
      default:
        return '<code class="lcheck-val" data-raw>' + esc(it.value || it.kind) + '</code>';
    }
  }

  function renderAuditPage() {
    const main = document.getElementById('main');
    const res = state.audit.result;
    if (!main || !res) return;
    const issues = res.issues || [];
    const summary = res.summary || {};
    const filter = state.audit.filter || 'all';
    const counts = { all: issues.length, meta: 0, content: 0, indexing: 0, sitemap: 0, anchors: 0 };
    issues.forEach((it) => { counts[auditGroup(it.kind)]++; });
    const filtered = filter === 'all' ? issues : issues.filter((it) => auditGroup(it.kind) === filter);
    const groups = [];
    const map = new Map();
    filtered.forEach((it) => {
      let g = map.get(it.source);
      if (!g) { g = { source: it.source, items: [] }; map.set(it.source, g); groups.push(g); }
      g.items.push(it);
    });

    const tabs = AUDIT_GROUPS.map((g) =>
      '<button type="button" class="seg__btn' + (filter === g.id ? ' is-active' : '') + '" data-audit-filter="' + g.id + '">' +
        esc(t(g.label)) + ' <span class="lcheck-tabcount">' + counts[g.id] + '</span>' +
      '</button>'
    ).join('');

    const stat = (label, num, sub, bad) =>
      '<div class="stat lstat' + (bad ? ' lstat--bad' : '') + '">' +
        '<span class="stat__top"><span>' + esc(t(label)) + '</span>' + icon(bad ? 'alert' : 'check', 17) + '</span>' +
        '<span class="stat__num">' + numFmt('int').format(num || 0) + '</span>' +
        '<span class="stat__sub">' + esc(t(sub)) + '</span>' +
      '</div>';

    const groupsHTML = groups.length
      ? groups.map((g) =>
          '<section class="panel lcheck-group">' +
            '<div class="panel__head">' +
              '<div class="lcheck-file"><span class="lcheck-file__name" data-raw>' + esc(g.source) + '</span><span class="lcheck-file__count">' + esc(tn(g.items.length, 'items')) + '</span></div>' +
            '</div>' +
            '<div class="panel__body lcheck-list">' + g.items.map((it) => {
              const kindLabel = t(AUDIT_KIND_LABELS[it.kind] || it.kind);
              const grp = auditGroup(it.kind);
              const cls = grp === 'sitemap' ? 'lcheck-kind--missing' : 'lcheck-kind--anchor';
              const canOpen = it.kind !== 'sitemap_missing' && it.source && it.source !== 'sitemap.xml';
              return '<div class="lcheck-row">' +
                '<span class="lcheck-kind ' + cls + '">' + esc(kindLabel) + '</span>' +
                '<div class="lcheck-main">' + auditIssueBody(it) +
                  '<div class="lcheck-meta">' + (it.kind === 'sitemap_missing' ? '' : esc(t('Строка {n}', { n: it.line }))) + '</div>' +
                '</div>' +
                (canOpen ? '<a class="btn btn--ghost btn--sm lcheck-redir" href="' + hashForEdit(it.source, it.line) + '" title="' + esc(t('Открыть в коде')) + '">' + icon('code', 14) + '<span>' + esc(t('В коде')) + '</span></a>' : '') +
              '</div>';
            }).join('') + '</div>' +
          '</section>'
        ).join('')
      : '<div class="panel"><div class="empty">' +
          '<div class="empty__icon">' + icon('check', 22) + '</div>' +
          '<div class="empty__title">' + esc(t(filter === 'all' ? 'Замечаний не найдено' : 'В этой категории замечаний нет')) + '</div>' +
          '<div class="empty__text">' + esc(t('Проверяются title, description, H1, alt изображений, дубли title, noindex, canonical, OG, sitemap.xml и якоря.')) + '</div>' +
        '</div></div>';

    main.innerHTML =
      '<div class="page">' +
        '<div class="page__head">' +
          '<div>' +
            '<h1 class="page__title">Аудит страниц</h1>' +
            '<p class="page__sub">' + esc(t('Проверка SEO и качества HTML-страниц без правки метатегов.')) + '</p>' +
          '</div>' +
          '<div class="page__actions">' +
            '<button class="btn btn--ghost" type="button" id="audit-rescan">' + icon('refresh', 15) + '<span>' + esc(t('Проверить снова')) + '</span></button>' +
          '</div>' +
        '</div>' +
        (summary.truncated ? '<div class="alert" style="margin-bottom:14px">' + icon('alert', 16) + '<span>' + esc(t('Сайт слишком большой: проверена только часть файлов.')) + '</span></div>' : '') +
        (summary.sitemapExists === false ? '<div class="alert" style="margin-bottom:14px">' + icon('alert', 16) + '<span>' + esc(t('sitemap.xml не найден или пуст — проверка страниц вне sitemap пропущена.')) + '</span></div>' : '') +
        '<div class="stats">' +
          stat('Страниц проверено', summary.pages, 'HTML-страниц', false) +
          stat('Замечаний', summary.issues, 'всего найдено', (summary.issues || 0) > 0) +
          stat('Страниц с замечаниями', summary.pagesWithIssues, 'требуют внимания', (summary.pagesWithIssues || 0) > 0) +
          stat('Вне sitemap', summary.sitemap, summary.sitemapExists === false ? 'sitemap.xml не найден' : 'страницы вне sitemap.xml', (summary.sitemap || 0) > 0 || summary.sitemapExists === false) +
        '</div>' +
        '<div class="lcheck-toolbar">' +
          '<div class="seg" role="group" aria-label="' + esc(t('Фильтр')) + '">' + tabs + '</div>' +
          '<span class="lcheck-total">' + esc(t('Найдено: {n}', { n: issues.length })) + '</span>' +
        '</div>' +
        '<div class="lcheck-groups">' + groupsHTML + '</div>' +
      '</div>';

    const rescan = $('#audit-rescan', main);
    if (rescan) rescan.addEventListener('click', () => loadAudit(state.viewToken));
    $$('[data-audit-filter]', main).forEach((b) => b.addEventListener('click', () => {
      state.audit.filter = b.dataset.auditFilter || 'all';
      renderAuditPage();
    }));
    localizeTree(main);
  }

  /* ---------- files ---------- */

  async function loadFiles(dir, token) {
    token = token || state.viewToken;
    const main = document.getElementById('main');
    if (!main) return;
    dir = String(dir || '').replace(/^\/+|\/+$/g, '');
    state.files.dir = dir;
    state.files.selected = {};
    state.files.query = '';
    state.files.results = null;
    state.files.searching = false;
    state.files.searchError = null;
    state.files.loading = true;
    main.innerHTML = '<div class="editor-loading">' + esc(t('Открываем папку…')) + '</div>';
    try {
      const data = await api('list', { params: { dir: dir } });
      if (state.viewToken !== token) return;
      state.files.data = data;
      state.files.loading = false;
      renderFilesPage();
    } catch (err) {
      if (state.viewToken !== token) return;
      state.files.loading = false;
      if (err.status === 404) {
        toast('Папка не найдена. Открыт корень сайта.', 'info');
        navigate('#/files');
        return;
      }
      renderLoadError('Не удалось открыть папку', err, () => loadFiles(dir, state.viewToken));
    }
  }

  function fileSiteButtonHTML(path) {
    return '<button type="button" class="btn btn--icon btn--sm btn--quiet frow__site" data-site-open data-path="' + esc(path) + '" title="' + esc(t('Открыть на сайте')) + '" aria-label="' + esc(t('Открыть на сайте')) + '">' + icon('monitor', 16) + '</button>';
  }

  function fileRowHTML(it) {
    const checked = state.files.selected && state.files.selected[it.path];
    const check = '<label class="frow__check" title="' + esc(t('Выбрать')) + '"><input type="checkbox" data-file-sel="' + esc(it.path) + '"' + (checked ? ' checked' : '') + ' aria-label="' + esc(t('Выбрать')) + '"></label>';
    if (it.kind === 'dir') {
      return '<div class="frow" tabindex="0" role="button" data-path="' + esc(it.path) + '" data-kind="dir" data-editable="0">' +
        check +
        '<div class="frow__main">' + badgeHTML(it) + '<div class="frow__text"><div class="frow__name" data-raw>' + esc(it.name) + '</div></div></div>' +
        '<div class="frow__size"></div><div class="frow__time"></div>' +
        '<div class="frow__menu"><button type="button" class="btn btn--icon btn--sm btn--quiet" data-menu-btn data-path="' + esc(it.path) + '" aria-label="Действия с папкой">' + icon('more', 17) + '</button></div>' +
      '</div>';
    }
    const sub = it.title ? it.title : (KIND_LABELS[it.kind] || 'Файл');
    return '<div class="frow" tabindex="0" role="button" data-path="' + esc(it.path) + '" data-kind="' + esc(it.kind) + '" data-editable="' + (it.editable ? 1 : 0) + '">' +
      check +
      '<div class="frow__main">' + badgeHTML(it) + '<div class="frow__text"><div class="frow__name" data-raw>' + esc(it.name) + '</div><div class="frow__sub"' + (it.title ? ' data-raw' : '') + '>' + esc(sub) + '</div></div></div>' +
      '<div class="frow__size">' + fmtBytes(it.size) + '</div>' +
      '<div class="frow__time">' + fmtWhen(it.mtime) + '</div>' +
      '<div class="frow__menu">' + (it.kind === 'html' ? fileSiteButtonHTML(it.path) : '') + '<button type="button" class="btn btn--icon btn--sm btn--quiet" data-menu-btn data-path="' + esc(it.path) + '" aria-label="Действия с файлом">' + icon('more', 17) + '</button></div>' +
    '</div>';
  }

  function skeletonRows(n) {
    let out = '';
    for (let i = 0; i < n; i++) out += '<div class="skeleton-row"><span class="skeleton s1"></span><span class="skeleton s2"></span></div>';
    return out;
  }

  function renderFilesPage() {
    const main = document.getElementById('main');
    const data = state.files.data;
    if (!main || !data) return;
    const dir = data.dir || '';
    const segs = dir ? dir.split('/') : [];
    const crumbs = ['<button type="button" data-crumb="">Сайт</button>'];
    segs.forEach((seg, i) => {
      const target = segs.slice(0, i + 1).join('/');
      crumbs.push(icon('chevronRight', 13));
      if (i === segs.length - 1) crumbs.push('<span class="crumbs__cur">' + esc(seg) + '</span>');
      else crumbs.push('<button type="button" data-crumb="' + esc(target) + '">' + esc(seg) + '</button>');
    });
    const title = dir ? segs[segs.length - 1] : 'Файлы сайта';
    const count = (data.items || []).length;
    const sub = dir ? t('Раздел сайта · {dir}/', { dir: dir }) : t('{site} · {items} в корне', { site: state.site.name, items: tn(count, 'items') });

    main.innerHTML =
      '<div class="page">' +
        '<div class="page__head">' +
          '<div>' +
            '<div class="crumbs">' + crumbs.join('') + '</div>' +
            '<h1 class="page__title">' + esc(title) + '</h1>' +
            '<p class="page__sub">' + esc(sub) + '</p>' +
          '</div>' +
          '<div class="page__actions">' +
            '<button class="btn btn--ghost" type="button" id="btn-upload">' + icon('upload', 16) + '<span>Загрузить</span></button>' +
            '<button class="btn btn--ghost" type="button" id="btn-mkdir">' + icon('folderPlus', 16) + '<span>Папка</span></button>' +
            '<button class="btn btn--primary" type="button" data-action="new-page">' + icon('plus', 16) + '<span>Новая страница</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="toolbar">' +
          '<div class="search">' + icon('search', 16) +
            '<input id="file-search" class="input" type="search" placeholder="Поиск по имени и тексту файлов…" autocomplete="off" spellcheck="false" aria-label="Поиск по файлам">' +
          '</div>' +
        '</div>' +
        '<div class="bulkbar" id="files-bulk" hidden></div>' +
        '<div class="filepanel">' +
          '<div class="filepanel__head" id="file-head"><label class="frow__check"><input type="checkbox" id="file-select-all" aria-label="' + esc(t('Выбрать все')) + '"></label><span>Имя</span><span>Размер</span><span>Изменён</span><span></span></div>' +
          '<div id="file-host"></div>' +
          '<div class="listfoot" id="file-foot"></div>' +
        '</div>' +
      '</div>';

    $$('[data-crumb]', main).forEach((b) => b.addEventListener('click', () => navigate(hashForFiles(b.dataset.crumb))));
    $('#btn-upload', main).addEventListener('click', openUploadModal);
    $('#btn-mkdir', main).addEventListener('click', openMkdirModal);

    const host = $('#file-host', main);
    host.addEventListener('click', handleFileHostClick);
    host.addEventListener('keydown', handleFileHostKey);
    host.addEventListener('change', (e) => {
      const cb = e.target.closest('input[data-file-sel]');
      if (!cb) return;
      if (cb.checked) state.files.selected[cb.dataset.fileSel] = true;
      else delete state.files.selected[cb.dataset.fileSel];
      updateFilesBulkBar();
      syncFileSelectAll();
    });
    const allCb = $('#file-select-all', main);
    if (allCb) allCb.addEventListener('change', () => {
      const items = (state.files.data && state.files.data.items) || [];
      state.files.selected = {};
      if (allCb.checked) items.forEach((it) => { state.files.selected[it.path] = true; });
      renderFileHost();
    });
    const bar = $('#files-bulk', main);
    if (bar) bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-bulk-act]');
      if (!b) return;
      const paths = filesSelectedPaths();
      if (!paths.length) return;
      if (b.dataset.bulkAct === 'clear') {
        state.files.selected = {};
        renderFileHost();
      } else if (b.dataset.bulkAct === 'move') {
        openBulkMoveModal(paths);
      } else if (b.dataset.bulkAct === 'delete') {
        confirmBulkDelete(paths);
      }
    });

    bindSearch();
    renderFileHost();
    localizeTree(main);
  }

  function filesSelectedPaths() {
    return Object.keys(state.files.selected || {}).filter((p) => state.files.selected[p]);
  }

  function collectionSelectedPaths() {
    return Object.keys(state.collection.selected || {}).filter((p) => state.collection.selected[p]);
  }

  function syncFileSelectAll() {
    const cb = document.getElementById('file-select-all');
    if (!cb) return;
    const items = (state.files.data && state.files.data.items) || [];
    const sel = items.filter((it) => state.files.selected && state.files.selected[it.path]).length;
    cb.checked = items.length > 0 && sel === items.length;
    cb.indeterminate = sel > 0 && sel < items.length;
  }

  function updateFilesBulkBar() {
    const bar = document.getElementById('files-bulk');
    if (!bar) return;
    const q = state.files.query.trim();
    const selected = q.length >= 2 ? [] : filesSelectedPaths();
    if (!selected.length) {
      bar.hidden = true;
      bar.innerHTML = '';
      return;
    }
    bar.hidden = false;
    bar.innerHTML =
      '<span class="bulkbar__count">' + esc(t('Выбрано: {n}', { n: selected.length })) + '</span>' +
      '<div class="bulkbar__actions">' +
        '<button type="button" class="btn btn--ghost btn--sm" data-bulk-act="move">' + icon('folder', 14) + '<span>' + esc(t('Переместить')) + '</span></button>' +
        '<button type="button" class="btn btn--danger-quiet btn--sm" data-bulk-act="delete">' + icon('trash', 14) + '<span>' + esc(t('Удалить в корзину')) + '</span></button>' +
        '<button type="button" class="btn btn--ghost btn--sm" data-bulk-act="clear">' + icon('x', 14) + '<span>' + esc(t('Снять выделение')) + '</span></button>' +
      '</div>';
    localizeTree(bar);
  }

  function syncCollectionSelectAll() {
    const cb = document.getElementById('coll-select-all');
    if (!cb) return;
    const items = (state.collection.data && state.collection.data.items) || [];
    const sel = items.filter((it) => state.collection.selected && state.collection.selected[it.path]).length;
    cb.checked = items.length > 0 && sel === items.length;
    cb.indeterminate = sel > 0 && sel < items.length;
  }

  function updateCollectionBulkBar() {
    const bar = document.getElementById('collection-bulk');
    if (!bar) return;
    const selected = collectionSelectedPaths();
    if (!selected.length) {
      bar.hidden = true;
      bar.innerHTML = '';
      return;
    }
    bar.hidden = false;
    bar.innerHTML =
      '<span class="bulkbar__count">' + esc(t('Выбрано: {n}', { n: selected.length })) + '</span>' +
      '<div class="bulkbar__actions">' +
        '<button type="button" class="btn btn--ghost btn--sm" data-bulk-act="move">' + icon('folder', 14) + '<span>' + esc(t('Переместить')) + '</span></button>' +
        '<button type="button" class="btn btn--danger-quiet btn--sm" data-bulk-act="delete">' + icon('trash', 14) + '<span>' + esc(t('Удалить в корзину')) + '</span></button>' +
        '<button type="button" class="btn btn--ghost btn--sm" data-bulk-act="clear">' + icon('x', 14) + '<span>' + esc(t('Снять выделение')) + '</span></button>' +
      '</div>';
    localizeTree(bar);
  }

  function itemForPath(path) {
    const fromList = (state.files.data && state.files.data.items || []).find((i) => i.path === path);
    if (fromList) return fromList;
    const fromSearch = (state.files.results || []).find((r) => r.path === path);
    if (fromSearch) {
      return Object.assign({ editable: true, size: 0, mtime: 0, title: null }, fromSearch);
    }
    const fromColl = (state.collection.data && state.collection.data.items || []).find((i) => i.path === path);
    if (fromColl) return fromColl;
    return { path: path, name: baseName(path), kind: kindFromName(baseName(path)), editable: isEditablePath(path), size: 0, mtime: 0, title: null };
  }

  function handleFileHostClick(e) {
    if (e.target.closest('.frow__check')) return;
    const siteBtn = e.target.closest('[data-site-open]');
    if (siteBtn) {
      e.stopPropagation();
      e.preventDefault();
      navigate(hashForSite(siteBtn.dataset.path));
      return;
    }
    const menuBtn = e.target.closest('[data-menu-btn]');
    if (menuBtn) {
      e.stopPropagation();
      e.preventDefault();
      const item = itemForPath(menuBtn.dataset.path);
      openFileMenu(menuBtn, item);
      return;
    }
    const row = e.target.closest('.frow[data-path]');
    if (row) activateFileItem(itemForPath(row.dataset.path));
  }

  function handleFileHostKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const row = e.target.closest('.frow[data-path]');
    if (!row || e.target.closest('[data-menu-btn]') || e.target.closest('[data-site-open]')) return;
    e.preventDefault();
    activateFileItem(itemForPath(row.dataset.path));
  }

  function activateFileItem(item) {
    if (!item) return;
    if (item.kind === 'dir') {
      navigate(hashForFiles(item.path));
    } else if (item.editable) {
      navigate(hashForEdit(item.path));
    } else {
      window.open(fileUrl(item.path), '_blank', 'noopener');
    }
  }

  function openFileMenu(btn, item) {
    const items = [];
    if (item.kind === 'dir') {
      items.push({ label: t('Открыть папку'), icon: 'folder', onClick: () => navigate(hashForFiles(item.path)) });
      items.push({ label: t('Новая страница здесь'), icon: 'filePlus', onClick: () => openCreateModal('html', item.path) });
      items.push({ label: t('Переименовать папку'), icon: 'rename', onClick: () => openRenameFolderModal(item) });
      items.push({ label: t('Копировать папку'), icon: 'copy', onClick: () => duplicateFolderItem(item) });
      items.push({ label: t('Скачать папку ZIP'), icon: 'download', onClick: () => downloadZipFolder(item.path) });
      items.push('sep');
      items.push({ label: t('Удалить папку'), icon: 'trash', danger: true, onClick: () => confirmDeleteItem(item) });
      openPopover(btn, items, item.path + '/', 'file:' + item.path);
      return;
    }
    if (item.editable) {
      items.push({ label: t('Редактировать'), icon: 'edit', onClick: () => navigate(hashForEdit(item.path)) });
    }
    if (item.kind !== 'config' && SERVICE_FILES.indexOf(baseName(item.path)) === -1) {
      if (item.kind === 'html') {
        items.push({ label: t('Открыть на сайте'), icon: 'monitor', onClick: () => navigate(hashForSite(item.path)) });
      } else {
        items.push({ label: t('Открыть на сайте'), icon: 'external', onClick: () => window.open(fileUrl(item.path), '_blank', 'noopener') });
      }
    }
    items.push({ label: t('Скачать'), icon: 'download', onClick: () => downloadFile(item.path) });
    items.push({ label: t('Переименовать'), icon: 'rename', onClick: () => openRenameModal(item) });
    items.push({ label: t('Переместить в папку…'), icon: 'folder', onClick: () => openMoveModal(item) });
    items.push({ label: item.kind === 'html' ? t('Копировать страницу') : t('Копировать файл'), icon: 'copy', onClick: () => duplicateItem(item) });
    items.push('sep');
    items.push({ label: t('Удалить'), icon: 'trash', danger: true, onClick: () => confirmDeleteItem(item) });
    openPopover(btn, items, item.path, 'file:' + item.path);
  }

  async function duplicateFolderItem(item) {
    try {
      const res = await api('duplicate-folder', { method: 'POST', data: { path: item.path } });
      toast(t('Папка скопирована: {path}', { path: res.path }), 'success');
      await refreshFilesAfterMutation();
    } catch (err) {
      toast(err.message || t('Не удалось создать копию.'), 'error');
    }
  }

  async function duplicateItem(item) {
    try {
      const res = await api('duplicate', { method: 'POST', data: { path: item.path } });
      toast(t(item.kind === 'html' ? 'Страница скопирована: {path}' : 'Создана копия: {path}', { path: res.path }), 'success');
      await refreshFilesAfterMutation();
    } catch (err) {
      toast(err.message || t('Не удалось создать копию.'), 'error');
    }
  }

  function confirmDeleteItem(item) {
    const isDir = item.kind === 'dir';
    openConfirm({
      title: isDir ? 'Удалить папку?' : 'Удалить файл?',
      text: isDir
        ? t('Папка {path} со всем содержимым будет перемещена в корзину. Её можно будет восстановить.', { path: '<code data-raw>' + esc(item.path) + '</code>' })
        : t('Файл {path} будет перемещён в корзину. Его можно будет восстановить.', { path: '<code data-raw>' + esc(item.path) + '</code>' }),
      confirmLabel: 'Удалить в корзину',
      danger: true,
      onConfirm: async () => {
        await api(isDir ? 'delete-folder' : 'delete', { method: 'POST', data: { path: item.path } });
        setTrashCount((state.trashCount || 0) + 1);
        toast(isDir ? 'Папка перемещена в корзину' : 'Файл перемещён в корзину', 'success');
        await refreshFilesAfterMutation();
      }
    });
  }

  async function refreshFilesAfterMutation() {
    if (!state.route) return;
    if (state.route.name === 'collection') {
      await loadCollection(state.collection.type, state.viewToken, true);
      return;
    }
    if (state.route.name !== 'files') return;
    const q = state.files.query.trim();
    if (q.length >= 2) {
      await runSearch(q);
    } else {
      await reloadFiles();
    }
  }

  async function reloadFiles() {
    const token = state.viewToken;
    const dir = state.files.dir;
    try {
      const data = await api('list', { params: { dir: dir } });
      if (state.viewToken !== token) return;
      state.files.data = data;
      const keep = {};
      (data.items || []).forEach((it) => { if (state.files.selected && state.files.selected[it.path]) keep[it.path] = true; });
      state.files.selected = keep;
      renderFileHost();
    } catch (err) {
      if (state.viewToken !== token) return;
      toast(err.message || t('Не удалось обновить список файлов.'), 'error');
    }
  }

  function searchMeta(text) {
    return '<div class="search-results__meta"><span>' + esc(text) + '</span></div>';
  }

  function renderFileHost() {
    const host = document.getElementById('file-host');
    if (!host) return;
    const head = document.getElementById('file-head');
    const foot = document.getElementById('file-foot');
    const q = state.files.query.trim();

    if (q.length >= 2) {
      if (head) head.style.display = 'none';
      if (state.files.searching) {
        host.innerHTML = searchMeta(t('Ищем по файлам сайта…')) + skeletonRows(3);
        if (foot) foot.textContent = t('Идёт поиск…');
        localizeTree(host); localizeTree(foot);
        return;
      }
      if (state.files.searchError) {
        host.innerHTML = searchMeta(t('Поиск не удался')) + '<div class="empty"><div class="empty__title">Ошибка поиска</div><div class="empty__text">' + esc(state.files.searchError) + '</div></div>';
        if (foot) foot.textContent = '';
        localizeTree(host);
        return;
      }
      const results = state.files.results || [];
      const meta = '<div class="search-results__meta"><span>' + esc(t('Найдено: {n}', { n: results.length })) + '</span><span>' + esc(t('по запросу «{q}»', { q: q })) + '</span></div>';
      if (!results.length) {
        host.innerHTML = meta + '<div class="empty"><div class="empty__icon">' + icon('search', 20) + '</div><div class="empty__title">Ничего не найдено</div><div class="empty__text">Поиск идёт по именам и тексту HTML, PHP, CSS, JS и других текстовых файлов. Попробуйте другой запрос.</div></div>';
        if (foot) foot.textContent = '';
        localizeTree(host);
        return;
      }
      host.innerHTML = meta + results.map((r) => {
        const sub = r.snippet ? '<div class="frow__sub" data-raw>' + esc(r.snippet) + '</div>' : '<div class="frow__sub" data-raw>' + esc(dirName(r.path) || t('корень сайта')) + '</div>';
        return '<div class="frow search-results__row" tabindex="0" role="button" data-path="' + esc(r.path) + '" data-kind="' + esc(r.kind) + '" data-editable="1">' +
          '<span class="frow__check"></span>' +
          '<div class="frow__main">' + badgeHTML(r) + '<div class="frow__text"><div class="frow__name" data-raw>' + esc(r.name) + '<span class="search-path">' + esc(dirName(r.path) ? dirName(r.path) + '/' : t('корень сайта')) + '</span></div>' + sub + '</div></div>' +
          '<div class="frow__size"></div><div class="frow__time"></div>' +
          '<div class="frow__menu">' + (r.kind === 'html' ? fileSiteButtonHTML(r.path) : '') + '<button type="button" class="btn btn--icon btn--sm btn--quiet" data-menu-btn data-path="' + esc(r.path) + '" aria-label="Действия с файлом">' + icon('more', 17) + '</button></div>' +
        '</div>';
      }).join('');
      if (foot) foot.textContent = t('Показано до 80 результатов · Enter открывает файл');
      updateFilesBulkBar();
      localizeTree(host); localizeTree(foot);
      return;
    }

    if (head) head.style.display = '';
    const data = state.files.data;
    if (!data) {
      host.innerHTML = '';
      if (foot) foot.textContent = '';
      return;
    }
    const items = data.items || [];
    if (!items.length) {
      host.innerHTML =
        '<div class="empty">' +
          '<div class="empty__icon">' + icon('folder', 20) + '</div>' +
          '<div class="empty__title">В этой папке пока нет файлов</div>' +
          '<div class="empty__text">Создайте страницу, загрузите изображения или добавьте новую папку.</div>' +
          '<div class="empty__actions">' +
            '<button class="btn btn--primary btn--sm" type="button" data-action="new-page">' + icon('plus', 14) + '<span>Новая страница</span></button>' +
            '<button class="btn btn--ghost btn--sm" type="button" id="empty-upload">' + icon('upload', 14) + '<span>Загрузить файл</span></button>' +
          '</div>' +
        '</div>';
      if (foot) foot.textContent = '';
      const eu = $('#empty-upload', host);
      if (eu) eu.addEventListener('click', openUploadModal);
      updateFilesBulkBar();
      syncFileSelectAll();
      localizeTree(host);
      return;
    }
    host.innerHTML = items.map(fileRowHTML).join('');
    const dirs = items.filter((i) => i.kind === 'dir').length;
    const files = items.length - dirs;
    if (foot) foot.textContent = (dirs ? t('Папок: {n}', { n: dirs }) + ' · ' : '') + t('Файлов: {n}', { n: files });
    updateFilesBulkBar();
    syncFileSelectAll();
    localizeTree(host);
    localizeTree(foot);
  }

  let searchTimer = null;
  let searchSeq = 0;

  function bindSearch() {
    const input = document.getElementById('file-search');
    if (!input) return;
    input.value = state.files.query || '';
    input.addEventListener('input', () => {
      state.files.query = input.value;
      clearTimeout(searchTimer);
      const q = input.value.trim();
      state.files.searchError = null;
      if (q.length < 2) {
        searchSeq++;
        state.files.results = null;
        state.files.searching = false;
        renderFileHost();
        return;
      }
      state.files.searching = true;
      renderFileHost();
      searchTimer = setTimeout(() => runSearch(q), 280);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && input.value) {
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
  }

  async function runSearch(q) {
    const seq = ++searchSeq;
    try {
      const r = await api('search', { params: { q: q } });
      if (seq !== searchSeq || state.files.query.trim() !== q) return;
      state.files.results = r.results || [];
      state.files.searching = false;
      state.files.searchError = null;
      if (state.route && state.route.name === 'files') renderFileHost();
    } catch (err) {
      if (seq !== searchSeq) return;
      state.files.searching = false;
      state.files.searchError = err.message || 'Ошибка поиска.';
      if (state.route && state.route.name === 'files') renderFileHost();
    }
  }

  /* ---------- collection (pages / php / media / all) ---------- */

  const COLL_TYPES = ['pages', 'php', 'media', 'all'];

  function collTitle(type) {
    if (type === 'php') return 'PHP-файлы';
    if (type === 'media') return 'Медиа';
    if (type === 'all') return 'Все файлы';
    return 'Страницы';
  }

  async function loadCollection(type, token, silent) {
    if (COLL_TYPES.indexOf(type) === -1) type = 'pages';
    token = token || state.viewToken;
    state.collection.type = type;
    const main = document.getElementById('main');
    if (!main) return;
    if (!silent) {
      main.innerHTML = '<div class="editor-loading">' + esc(t('Загрузка…')) + '</div>';
    }
    try {
      const data = await api('collection', { params: { type: type } });
      if (state.viewToken !== token) return;
      state.collection.data = data;
      if (!silent) {
        state.collection.selected = {};
      } else {
        const keep = {};
        (data.items || []).forEach((it) => { if (state.collection.selected[it.path]) keep[it.path] = true; });
        state.collection.selected = keep;
      }
      renderCollectionPage();
    } catch (err) {
      if (state.viewToken !== token) return;
      if (silent) {
        toast(err.message || t('Не удалось обновить список.'), 'error');
        return;
      }
      renderLoadError(t('Не удалось загрузить список'), err, () => loadCollection(type, state.viewToken));
    }
  }

  function collectionRowHTML(it) {
    const title = it.title ? it.title : (KIND_LABELS[it.kind] || 'Файл');
    const dir = it.dir ? it.dir + '/' : '';
    const checked = state.collection.selected && state.collection.selected[it.path];
    const check = '<label class="frow__check" title="' + esc(t('Выбрать')) + '"><input type="checkbox" data-coll-sel="' + esc(it.path) + '"' + (checked ? ' checked' : '') + ' aria-label="' + esc(t('Выбрать')) + '"></label>';
    return '<div class="frow" tabindex="0" role="button" data-cpath="' + esc(it.path) + '" data-kind="' + esc(it.kind) + '" data-editable="' + (it.editable ? 1 : 0) + '">' +
      check +
      '<div class="frow__main">' + badgeHTML(it) + '<div class="frow__text"><div class="frow__name" data-raw>' + esc(it.name) + (dir ? '<span class="search-path">' + esc(dir) + '</span>' : '') + '</div><div class="frow__sub"' + (it.title ? ' data-raw' : '') + '>' + esc(title) + '</div></div></div>' +
      '<div class="frow__size">' + fmtBytes(it.size) + '</div>' +
      '<div class="frow__time">' + fmtWhen(it.mtime) + '</div>' +
      '<div class="frow__menu">' + (it.kind === 'html' ? fileSiteButtonHTML(it.path) : '') + '<button type="button" class="btn btn--icon btn--sm btn--quiet" data-menu-btn data-path="' + esc(it.path) + '" aria-label="Действия с файлом">' + icon('more', 17) + '</button></div>' +
    '</div>';
  }

  function galleryCardHTML(it) {
    let thumb;
    if (it.isImage) {
      thumb = '<img src="' + esc(fileUrl(it.path)) + '" alt="" loading="lazy">';
    } else {
      thumb = '<span class="gcard__file">' + badgeHTML(it) + '</span>';
    }
    const dims = (it.isImage && it.w) ? esc(it.w + '×' + it.h) + ' · ' : '';
    const checked = state.collection.selected && state.collection.selected[it.path];
    return '<div class="gcard" data-cpath="' + esc(it.path) + '">' +
      '<label class="gcard__check" title="' + esc(t('Выбрать')) + '"><input type="checkbox" data-coll-sel="' + esc(it.path) + '"' + (checked ? ' checked' : '') + ' aria-label="' + esc(t('Выбрать')) + '"></label>' +
      '<a class="gcard__thumb" href="' + esc(fileUrl(it.path)) + '" target="_blank" rel="noopener" title="' + esc(it.path) + '">' + thumb + '</a>' +
      '<div class="gcard__meta">' +
        '<div class="gcard__text"><div class="gcard__name" data-raw title="' + esc(it.path) + '">' + esc(it.name) + '</div><div class="gcard__sub">' + dims + fmtBytes(it.size) + '</div></div>' +
        '<button type="button" class="btn btn--icon btn--sm btn--quiet" data-menu-btn data-path="' + esc(it.path) + '" aria-label="Действия с файлом">' + icon('more', 17) + '</button>' +
      '</div>' +
    '</div>';
  }

  function renderCollectionPage() {
    const main = document.getElementById('main');
    const data = state.collection.data;
    if (!main || !data) return;
    const type = data.type || state.collection.type || 'pages';
    const items = data.items || [];
    state.collection.type = type;
    const tabs = COLL_TYPES.map((tp) =>
      '<a class="colltab' + (tp === type ? ' is-active' : '') + '" href="' + hashForCollection(tp) + '">' + esc(t(collTitle(tp))) + '</a>'
    ).join('');
    const sub = esc(tn(data.count || 0, 'files')) + ' · ' + fmtBytes(data.bytes || 0);

    let contentHTML;
    if (!items.length) {
      const texts = {
        pages: ['HTML-страниц пока нет', 'Создайте первую страницу, и она появится в этом списке.'],
        php: ['PHP-файлов пока нет', 'PHP-файлы сайта появятся здесь.'],
        media: ['Медиафайлов пока нет', 'Загрузите изображения, шрифты или видео, и они появятся в галерее.'],
        all: ['Файлов пока нет', 'Загрузите или создайте файлы, и они появятся в этом списке.']
      };
      const msg = texts[type] || texts.all;
      contentHTML = '<div class="panel"><div class="empty"><div class="empty__icon">' + icon(type === 'media' ? 'gallery' : 'file') + '</div><div class="empty__title">' + esc(t(msg[0])) + '</div><div class="empty__text">' + esc(t(msg[1])) + '</div>' +
        ((type === 'pages' || type === 'all') ? '<div class="empty__actions"><button class="btn btn--primary btn--sm" type="button" data-action="new-page">' + icon('plus', 14) + '<span>Новая страница</span></button></div>' : '') +
        '</div></div>';
    } else if (type === 'media') {
      contentHTML = '<div class="gallery">' + items.map(galleryCardHTML).join('') + '</div>';
    } else {
      contentHTML = '<div class="filepanel">' +
        '<div class="filepanel__head"><span class="frow__check"></span><span>Имя</span><span>Размер</span><span>Изменён</span><span></span></div>' +
        '<div id="collection-host">' + items.map(collectionRowHTML).join('') + '</div>' +
        '<div class="listfoot">' + esc(t('Файлов: {n}', { n: items.length })) + '</div>' +
      '</div>';
    }

    main.innerHTML =
      '<div class="page">' +
        '<div class="page__head">' +
          '<div>' +
            '<div class="crumbs"><a href="#/overview">' + esc(t('Обзор')) + '</a>' + icon('chevronRight', 13) + '<span class="crumbs__cur">' + esc(t(collTitle(type))) + '</span></div>' +
            '<h1 class="page__title">' + esc(t(collTitle(type))) + '</h1>' +
            '<p class="page__sub">' + sub + '</p>' +
          '</div>' +
          '<div class="page__actions">' +
            '<a class="btn btn--ghost" href="#/overview">' + icon('arrowLeft', 15) + '<span>В обзор</span></a>' +
            ((type === 'pages' || type === 'all') ? '<button class="btn btn--primary" type="button" data-action="new-page">' + icon('plus', 15) + '<span>Новая страница</span></button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="colltabs" role="tablist">' + tabs + '</div>' +
        (items.length ? '<div class="coll-tools"><label class="check"><input type="checkbox" id="coll-select-all"><span>' + esc(t('Выбрать все')) + '</span></label></div>' : '') +
        '<div class="bulkbar" id="collection-bulk" hidden></div>' +
        contentHTML +
      '</div>';

    const onCollSelChange = (e) => {
      const cb = e.target.closest('input[data-coll-sel]');
      if (!cb) return;
      if (cb.checked) state.collection.selected[cb.dataset.collSel] = true;
      else delete state.collection.selected[cb.dataset.collSel];
      updateCollectionBulkBar();
      syncCollectionSelectAll();
    };
    const host = $('#collection-host', main);
    if (host) {
      const openFromRow = (row) => {
        const item = itemForPath(row.dataset.cpath);
        if (item) activateFileItem(item);
      };
      host.addEventListener('click', (e) => {
        if (e.target.closest('.frow__check')) return;
        const siteBtn = e.target.closest('[data-site-open]');
        if (siteBtn) {
          e.stopPropagation();
          e.preventDefault();
          navigate(hashForSite(siteBtn.dataset.path));
          return;
        }
        const mb = e.target.closest('[data-menu-btn]');
        if (mb) {
          e.stopPropagation();
          e.preventDefault();
          openFileMenu(mb, itemForPath(mb.dataset.path));
          return;
        }
        const row = e.target.closest('.frow[data-cpath]');
        if (row) openFromRow(row);
      });
      host.addEventListener('change', onCollSelChange);
      host.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const row = e.target.closest('.frow[data-cpath]');
        if (!row || e.target.closest('[data-menu-btn]') || e.target.closest('[data-site-open]') || e.target.closest('.frow__check')) return;
        e.preventDefault();
        openFromRow(row);
      });
    }
    const gal = main.querySelector('.gallery');
    if (gal) {
      gal.addEventListener('change', onCollSelChange);
      gal.addEventListener('click', (e) => {
        if (e.target.closest('.gcard__check')) return;
        const mb = e.target.closest('[data-menu-btn]');
        if (!mb) return;
        e.preventDefault();
        e.stopPropagation();
        openFileMenu(mb, itemForPath(mb.dataset.path));
      });
    }
    const allCb = $('#coll-select-all', main);
    if (allCb) allCb.addEventListener('change', () => {
      const list = (state.collection.data && state.collection.data.items) || [];
      state.collection.selected = {};
      if (allCb.checked) list.forEach((it) => { state.collection.selected[it.path] = true; });
      renderCollectionPage();
    });
    const bar = $('#collection-bulk', main);
    if (bar) bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-bulk-act]');
      if (!b) return;
      const paths = collectionSelectedPaths();
      if (!paths.length) return;
      if (b.dataset.bulkAct === 'clear') {
        state.collection.selected = {};
        renderCollectionPage();
      } else if (b.dataset.bulkAct === 'move') {
        openBulkMoveModal(paths);
      } else if (b.dataset.bulkAct === 'delete') {
        confirmBulkDelete(paths);
      }
    });
    syncCollectionSelectAll();
    updateCollectionBulkBar();
    localizeTree(main);
  }

  /* ---------- site-wide search & replace ---------- */

  const REP_TYPES = [
    { id: 'html', label: 'HTML-файлы' },
    { id: 'php', label: 'PHP-файлы' },
    { id: 'css', label: 'CSS-файлы' },
    { id: 'js', label: 'JS-файлы' },
    { id: 'other', label: 'Другие текстовые' }
  ];

  function renderReplacePage() {
    const main = document.getElementById('main');
    if (!main) return;
    const R = state.replace;
    const typeChecks = REP_TYPES.map((tp) =>
      '<label class="check"><input type="checkbox" id="rep-type-' + tp.id + '" data-rep-type="' + tp.id + '"' + (R.types[tp.id] ? ' checked' : '') + '><span>' + esc(t(tp.label)) + '</span></label>'
    ).join('');
    main.innerHTML =
      '<div class="page">' +
        '<div class="page__head">' +
          '<div>' +
            '<h1 class="page__title">Поиск и замена</h1>' +
            '<p class="page__sub">Поиск по всем текстовым файлам сайта с заменой и поддержкой регулярных выражений.</p>' +
          '</div>' +
        '</div>' +
        '<section class="panel rep-panel">' +
          '<div class="panel__pad">' +
            '<form id="rep-form" novalidate>' +
              '<div class="field-row">' +
                '<div class="field"><label for="rep-q">Что найти</label><input id="rep-q" class="input input--mono" value="' + esc(R.query) + '" placeholder="' + esc(t('Текст или шаблон')) + '" autocomplete="off" spellcheck="false"></div>' +
                '<div class="field"><label for="rep-r">Заменить на</label><input id="rep-r" class="input input--mono" value="' + esc(R.replacement) + '" placeholder="' + esc(t('Новое значение, можно пустое')) + '" autocomplete="off" spellcheck="false"></div>' +
              '</div>' +
              '<div class="field">' +
                '<span class="field__label">Где искать</span>' +
                '<div class="checks" id="rep-types">' + typeChecks + '</div>' +
              '</div>' +
              '<div class="field">' +
                '<span class="field__label">Параметры</span>' +
                '<div class="checks">' +
                  '<label class="check"><input type="checkbox" id="rep-regex"' + (R.regex ? ' checked' : '') + '><span>Регулярное выражение</span></label>' +
                  '<label class="check"><input type="checkbox" id="rep-case"' + (R.caseSensitive ? ' checked' : '') + '><span>Учитывать регистр</span></label>' +
                '</div>' +
                '<div class="field__hint" id="rep-regex-hint"' + (R.regex ? '' : ' hidden') + '>Шаблон PCRE без слешей, например: &lt;h1[^&gt;]*&gt;.*?&lt;/h1&gt; или [0-9]{2,}. В замене можно использовать $1, $2.</div>' +
              '</div>' +
              '<div class="rep-actions">' +
                '<button class="btn btn--primary" type="submit" id="rep-search-btn">' + icon('search', 15) + '<span>Найти</span></button>' +
                '<button class="btn btn--ghost" type="button" id="rep-reset">Сбросить</button>' +
              '</div>' +
            '</form>' +
          '</div>' +
        '</section>' +
        '<div id="rep-results"></div>' +
      '</div>';

    const qInput = $('#rep-q', main);
    const rInput = $('#rep-r', main);
    const regexInput = $('#rep-regex', main);
    const caseInput = $('#rep-case', main);
    const hintEl = $('#rep-regex-hint', main);
    qInput.addEventListener('input', () => { R.query = qInput.value; });
    rInput.addEventListener('input', () => { R.replacement = rInput.value; });
    regexInput.addEventListener('change', () => { R.regex = regexInput.checked; hintEl.hidden = !R.regex; });
    caseInput.addEventListener('change', () => { R.caseSensitive = caseInput.checked; });
    $$('[data-rep-type]', main).forEach((cb) => cb.addEventListener('change', () => {
      R.types[cb.dataset.repType] = cb.checked;
    }));
    $('#rep-reset', main).addEventListener('click', () => {
      R.query = '';
      R.replacement = '';
      R.regex = false;
      R.caseSensitive = false;
      R.types = { html: true, php: true, css: true, js: true, other: true };
      R.result = null;
      R.lastSearch = null;
      R.loading = false;
      R.replacing = false;
      R.error = null;
      R.conflictFiles = [];
      R.selected = {};
      R.notice = '';
      R.seq++;
      renderReplacePage();
    });
    $('#rep-form', main).addEventListener('submit', (e) => {
      e.preventDefault();
      R.query = qInput.value;
      R.replacement = rInput.value;
      R.regex = regexInput.checked;
      R.caseSensitive = caseInput.checked;
      R.error = null;
      R.notice = '';
      const types = REP_TYPES.filter((tp) => R.types[tp.id]).map((tp) => tp.id);
      if (R.query === '') {
        R.error = 'Введите строку для поиска.';
        R.result = null;
        R.lastSearch = null;
        renderReplaceResults();
        return;
      }
      if (!types.length) {
        R.error = 'Выберите хотя бы один тип файлов.';
        R.result = null;
        R.lastSearch = null;
        renderReplaceResults();
        return;
      }
      runReplaceSearch({ query: R.query, regex: R.regex, caseSensitive: R.caseSensitive, types: types });
    });
    renderReplaceResults();
    localizeTree(main);
  }

  async function runReplaceSearch(params) {
    const R = state.replace;
    R.loading = true;
    R.replacing = false;
    R.result = null;
    R.error = null;
    R.conflictFiles = [];
    R.lastSearch = params;
    R.selected = {};
    const seq = ++R.seq;
    if (state.route && state.route.name === 'replace') renderReplaceResults();
    try {
      const res = await api('find', {
        method: 'POST',
        data: { query: params.query, regex: params.regex, case_sensitive: params.caseSensitive, types: params.types }
      });
      if (seq !== R.seq) return;
      R.loading = false;
      R.result = res;
      const sel = {};
      (res.files || []).forEach((f) => { sel[f.path] = true; });
      R.selected = sel;
    } catch (err) {
      if (seq !== R.seq) return;
      R.loading = false;
      R.error = err.message || 'Поиск не удался';
    }
    if (state.route && state.route.name === 'replace') renderReplaceResults();
  }

  function renderReplaceResults() {
    const host = document.getElementById('rep-results');
    if (!host) return;
    const R = state.replace;
    if (R.loading) {
      host.innerHTML = '<div class="panel"><div class="editor-loading" style="min-height:160px">' + esc(t('Ищем по файлам сайта…')) + '</div></div>';
      return;
    }
    if (R.error) {
      const conflictList = Array.isArray(R.conflictFiles) && R.conflictFiles.length > 1
        ? '<div class="rep-conflicts"><div class="rep-conflicts__title">' + esc(t('Изменившиеся или недоступные файлы:')) + '</div><ul>' +
            R.conflictFiles.map((p) => '<li><code data-raw>' + esc(p) + '</code></li>').join('') +
          '</ul></div>'
        : '';
      host.innerHTML = '<div class="alert">' + icon('alert', 16) + '<div><span>' + esc(localizeString(R.error)) + '</span>' + conflictList + '</div></div>';
      localizeTree(host);
      return;
    }
    if (!R.result) {
      host.innerHTML = '';
      return;
    }
    const res = R.result;
    const files = res.files || [];
    const noticeHTML = '<div class="alert alert--good" id="rep-notice"' + (R.notice ? '' : ' hidden') + '>' + icon('check', 16) + '<span>' + esc(R.notice || '') + '</span></div>';
    if (!files.length) {
      host.innerHTML = noticeHTML +
        '<div class="panel"><div class="empty"><div class="empty__icon">' + icon('search', 20) + '</div>' +
        '<div class="empty__title">' + esc(t('Ничего не найдено')) + '</div>' +
        '<div class="empty__text">' + esc(t('Попробуйте изменить запрос, флаги или набор типов файлов.')) + '</div></div></div>';
      localizeTree(host);
      return;
    }
    const selectedPaths = files.filter((f) => R.selected[f.path]).map((f) => f.path);
    const allSelected = selectedPaths.length === files.length;
    const rows = files.map((f) => {
      const checked = !!R.selected[f.path];
      const samples = (f.samples || []).map((sm) =>
        '<div class="rep-line">' +
          '<span class="rep-ln">' + esc(sm.line) + '</span>' +
          '<code class="rep-code" data-raw><span>' + esc(sm.before || '') + '</span><mark>' + esc(sm.match === '' ? '∅' : sm.match) + '</mark><span>' + esc(sm.after || '') + '</span></code>' +
        '</div>'
      ).join('');
      const moreCount = f.count - (f.samples || []).length;
      const more = moreCount > 0 ? '<div class="rep-more">' + esc(t('и ещё {n}', { n: moreCount })) + '</div>' : '';
      return '<div class="rep-file' + (checked ? '' : ' is-off') + '" data-rpath="' + esc(f.path) + '">' +
        '<div class="rep-file__head">' +
          '<label class="check rep-file__check"><input type="checkbox" class="rep-check" data-path="' + esc(f.path) + '"' + (checked ? ' checked' : '') + '><span class="sr-only">' + esc(t('Выбрать файл')) + '</span></label>' +
          badgeHTML(f) +
          '<div class="rep-file__text"><div class="rep-file__name" data-raw>' + esc(f.name) + '<span class="search-path">' + esc(dirName(f.path) ? dirName(f.path) + '/' : t('корень сайта')) + '</span></div>' +
          '<div class="rep-file__sub">' + esc(t('Совпадений: {n}', { n: f.count })) + '</div></div>' +
          '<a class="btn btn--icon btn--sm btn--quiet" href="' + hashForEdit(f.path) + '" title="' + esc(t('Открыть файл')) + '" aria-label="' + esc(t('Открыть файл')) + '">' + icon('edit', 15) + '</a>' +
        '</div>' +
        (checked && samples ? '<div class="rep-samples">' + samples + more + '</div>' : '') +
      '</div>';
    }).join('');
    host.innerHTML = noticeHTML +
      '<div class="panel">' +
        '<div class="rep-toolbar">' +
          '<label class="check"><input type="checkbox" id="rep-all"' + (allSelected ? ' checked' : '') + '><span>' + esc(t('Выбрать все')) + '</span></label>' +
          '<span class="rep-sum">' + esc(t('Найдено совпадений: {matches} · файлов: {files}', { matches: res.total_matches, files: files.length })) + '</span>' +
          '<span class="rep-spacer"></span>' +
          '<span class="rep-selcount">' + esc(t('Выбрано файлов: {n}', { n: selectedPaths.length })) + '</span>' +
          '<button class="btn btn--primary btn--sm" type="button" id="rep-do"' + (selectedPaths.length && !R.replacing ? '' : ' disabled') + '>' + icon('replace', 15) + '<span>' + esc(t('Заменить в выбранных')) + '</span></button>' +
        '</div>' +
        '<div class="rep-files">' + rows + '</div>' +
      '</div>';
    localizeTree(host);
    const allCb = host.querySelector('#rep-all');
    if (allCb) {
      allCb.indeterminate = selectedPaths.length > 0 && !allSelected;
      allCb.addEventListener('change', () => {
        R.selected = {};
        if (allCb.checked) files.forEach((f) => { R.selected[f.path] = true; });
        renderReplaceResults();
      });
    }
    host.querySelectorAll('.rep-check').forEach((cb) => cb.addEventListener('change', () => {
      const path = cb.dataset.path;
      if (cb.checked) R.selected[path] = true;
      else delete R.selected[path];
      renderReplaceResults();
    }));
    const doBtn = host.querySelector('#rep-do');
    if (doBtn) doBtn.addEventListener('click', () => confirmReplaceSelected());
  }

  function confirmReplaceSelected() {
    const R = state.replace;
    const res = R.result;
    const search = R.lastSearch;
    if (!res || !search || R.replacing) return;
    const repInput = document.getElementById('rep-r');
    if (repInput) R.replacement = repInput.value;
    const files = res.files || [];
    const selected = files.filter((f) => R.selected[f.path]);
    const paths = selected.map((f) => f.path);
    const hashes = Object.fromEntries(selected.map((f) => [f.path, f.hash]));
    if (!paths.length) {
      toast(t('Не выбраны файлы для замены.'), 'info');
      return;
    }
    const repl = R.replacement;
    const replDisp = repl === '' ? t('пустая строка') : repl;

    const runReplace = async (ignoreSyntax) => {
      try {
        const payload = { query: search.query, replacement: repl, regex: search.regex, case_sensitive: search.caseSensitive, paths, hashes };
        if (ignoreSyntax) payload.ignore_syntax = true;
        const r = await api('replace', { method: 'POST', data: payload });
        R.replacing = false;
        R.conflictFiles = [];
        R.notice = t('Заменено вхождений: {n} в файлах: {m}', { n: r.replacements, m: r.changed });
        if (Array.isArray(r.syntax_ignored) && r.syntax_ignored.length) {
          R.notice += ' ' + t('Файлы с ошибками синтаксиса записаны: {n}.', { n: r.syntax_ignored.length });
        }
        toast(R.notice, 'success');
        if (state.route && state.route.name === 'replace') {
          await runReplaceSearch(search);
        }
        return { ok: true };
      } catch (err) {
        R.replacing = false;
        if (err.status === 409) {
          R.result = null;
          R.error = err.message;
          R.conflictFiles = (err.data && Array.isArray(err.data.files)) ? err.data.files : [];
          if (state.route && state.route.name === 'replace') renderReplaceResults();
          toast(err.message, 'error');
          return { ok: false, handled: true };
        }
        if (err.status === 422) {
          return { ok: false, syntax: err };
        }
        if (state.route && state.route.name === 'replace') renderReplaceResults();
        throw err;
      }
    };

    openConfirm({
      title: 'Заменить в выбранных файлах?',
      text:
        t('Найти: {q}', { q: '<code data-raw>' + esc(search.query) + '</code>' }) + '<br>' +
        t('Заменить на: {r}', { r: '<code data-raw>' + esc(replDisp) + '</code>' }) + '<br><br>' +
        esc(t('Файлов: {n}. Перед изменением каждого файла версия сохранится в истории.', { n: paths.length })),
      confirmLabel: 'Заменить',
      onConfirm: async () => {
        R.replacing = true;
        const first = await runReplace(false);
        if (first && first.syntax) {
          const err = first.syntax;
          const list = (err.data && Array.isArray(err.data.syntax)) ? err.data.syntax : [];
          const accepted = await askSyntaxWarning(err.message, { list, title: 'Ошибка синтаксиса при замене' });
          if (!accepted) return;
          R.replacing = true;
          const forced = await runReplace(true);
          if (forced && forced.syntax) toast(forced.syntax.message, 'error');
        }
      }
    });
  }

  /* ---------- rename / mkdir / upload modals ---------- */

  function openRenameModal(item, onRenamed) {
    openModal({
      title: 'Переименовать файл',
      subtitle: item.path,
      body:
        '<form id="rename-form" novalidate>' +
          '<div class="field">' +
            '<label for="rename-name">Новое имя</label>' +
            '<input id="rename-name" class="input input--mono" value="' + esc(item.name) + '" autocomplete="off" spellcheck="false">' +
            '<div class="field__hint">Имя без пробелов. Расширение можно оставить или изменить. После переименования проверьте ссылки на файл.</div>' +
            '<div class="field__error" id="rename-err" hidden></div>' +
          '</div>' +
        '</form>',
      foot: '<button class="btn btn--ghost" type="button" data-modal-close>Отмена</button><button class="btn btn--primary" type="submit" form="rename-form" id="rename-go">Переименовать</button>',
      onMount(modal) {
        const form = modal.querySelector('#rename-form');
        const input = modal.querySelector('#rename-name');
        const err = modal.querySelector('#rename-err');
        const btn = modal.querySelector('#rename-go');
        const dot = input.value.lastIndexOf('.');
        setTimeout(() => {
          input.focus();
          if (dot > 0) input.setSelectionRange(0, dot);
          else input.select();
        }, 30);
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const name = input.value.trim();
          if (!name) {
            err.hidden = false;
            err.textContent = t('Введите имя файла.');
            input.focus();
            return;
          }
          btn.disabled = true;
          btn.classList.add('is-busy');
          try {
            const res = await api('rename', { method: 'POST', data: { path: item.path, name: name } });
            closeModal();
            if (res.unchanged) toast('Имя не изменилось.', 'info');
            else toast(t('Файл переименован: {path}', { path: res.path }), 'success');
            if (typeof onRenamed === 'function') onRenamed(res);
            else await refreshFilesAfterMutation();
          } catch (ex) {
            err.hidden = false;
            err.textContent = ex.message || t('Не удалось переименовать файл.');
            btn.disabled = false;
            btn.classList.remove('is-busy');
            input.focus();
          }
        });
      }
    });
  }

  function openRenameFolderModal(item) {
    openModal({
      title: 'Переименовать папку',
      subtitle: item.path + '/',
      body:
        '<form id="rfolder-form" novalidate>' +
          '<div class="field">' +
            '<label for="rfolder-name">Новое имя</label>' +
            '<input id="rfolder-name" class="input input--mono" value="' + esc(item.name) + '" autocomplete="off" spellcheck="false">' +
            '<div class="field__hint">Имя папки без пробелов и точек. После переименования проверьте ссылки на страницы внутри папки.</div>' +
            '<div class="field__error" id="rfolder-err" hidden></div>' +
          '</div>' +
        '</form>',
      foot: '<button class="btn btn--ghost" type="button" data-modal-close>Отмена</button><button class="btn btn--primary" type="submit" form="rfolder-form" id="rfolder-go">Переименовать</button>',
      onMount(modal) {
        const form = modal.querySelector('#rfolder-form');
        const input = modal.querySelector('#rfolder-name');
        const err = modal.querySelector('#rfolder-err');
        const btn = modal.querySelector('#rfolder-go');
        setTimeout(() => { input.focus(); input.select(); }, 30);
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const name = input.value.trim();
          if (!name) {
            err.hidden = false;
            err.textContent = t('Введите имя папки.');
            input.focus();
            return;
          }
          btn.disabled = true;
          btn.classList.add('is-busy');
          try {
            const res = await api('rename-folder', { method: 'POST', data: { path: item.path, name: name } });
            closeModal();
            if (res.unchanged) toast('Имя не изменилось.', 'info');
            else toast(t('Папка переименована: {path}', { path: res.path }), 'success');
            await refreshFilesAfterMutation();
          } catch (ex) {
            err.hidden = false;
            err.textContent = ex.message || t('Не удалось переименовать папку.');
            btn.disabled = false;
            btn.classList.remove('is-busy');
            input.focus();
          }
        });
      }
    });
  }

  async function openMoveModal(item, onMoved) {
    if (!item || item.kind === 'dir') return;
    let dirs = [];
    try {
      const r = await api('dirs');
      dirs = r.dirs || [];
    } catch (err) {
      toast(err.message || t('Не удалось загрузить список папок.'), 'error');
      return;
    }
    const curDir = dirName(item.path) || '';
    const all = [''].concat(dirs.filter((d) => typeof d === 'string' && d));
    const unique = Array.from(new Set(all));
    const available = unique.filter((d) => d !== curDir);
    if (!available.length) {
      toast(t('На сайте нет других папок для перемещения. Создайте папку в разделе «Файлы».'), 'info');
      return;
    }
    const preselect = available[0];
    openModal({
      title: 'Переместить файл',
      subtitle: item.path,
      body:
        '<form id="move-form" novalidate>' +
          '<div class="field">' +
            '<label for="move-dir">Папка назначения</label>' +
            '<select id="move-dir" class="select">' +
              unique.map((d) => {
                const label = d === '' ? t('Корень сайта') : d + '/';
                return '<option value="' + esc(d) + '"' + (d === preselect ? ' selected' : '') + (d === curDir ? ' disabled' : '') + '>' + esc(label) + '</option>';
              }).join('') +
            '</select>' +
            '<div class="field__hint">' + esc(t('Файл сохранит имя. После перемещения проверьте ссылки на него.')) + '</div>' +
            '<div class="field__error" id="move-err" hidden></div>' +
          '</div>' +
        '</form>',
      foot: '<button class="btn btn--ghost" type="button" data-modal-close>Отмена</button><button class="btn btn--primary" type="submit" form="move-form" id="move-go">Переместить</button>',
      onMount(modal) {
        const form = modal.querySelector('#move-form');
        const sel = modal.querySelector('#move-dir');
        const err = modal.querySelector('#move-err');
        const btn = modal.querySelector('#move-go');
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const dir = sel.value;
          if (dir === curDir) {
            err.hidden = false;
            err.textContent = t('Выберите другую папку.');
            return;
          }
          btn.disabled = true;
          btn.classList.add('is-busy');
          try {
            const res = await api('move', { method: 'POST', data: { path: item.path, dir: dir } });
            closeModal();
            if (res.unchanged) {
              toast('Файл уже находится в этой папке.', 'info');
              return;
            }
            toast(t('Файл перемещён: {path}', { path: res.path }), 'success');
            if (typeof onMoved === 'function') onMoved(res);
            else await refreshFilesAfterMutation();
          } catch (ex) {
            err.hidden = false;
            err.textContent = ex.message || t('Не удалось переместить файл.');
            btn.disabled = false;
            btn.classList.remove('is-busy');
          }
        });
      }
    });
  }

  async function openBulkMoveModal(paths) {
    if (!paths || !paths.length) return;
    let dirs = [];
    try {
      const r = await api('dirs');
      dirs = r.dirs || [];
    } catch (err) {
      toast(err.message || t('Не удалось загрузить список папок.'), 'error');
      return;
    }
    const unique = Array.from(new Set([''].concat(dirs.filter((d) => typeof d === 'string' && d))));
    let defaultDir = '';
    if (state.route && state.route.name === 'files' && state.files.dir && unique.indexOf(state.files.dir) !== -1) {
      defaultDir = unique.find((d) => d !== state.files.dir) || '';
    }
    openModal({
      title: 'Переместить выбранное',
      subtitle: t('Выбрано: {n}', { n: paths.length }),
      body:
        '<form id="bulk-move-form" novalidate>' +
          '<div class="field">' +
            '<label for="bulk-move-dir">' + esc(t('Папка назначения')) + '</label>' +
            '<select id="bulk-move-dir" class="select">' +
              unique.map((d) => {
                const label = d === '' ? t('Корень сайта') : d + '/';
                return '<option value="' + esc(d) + '"' + (d === defaultDir ? ' selected' : '') + '>' + esc(label) + '</option>';
              }).join('') +
            '</select>' +
            '<div class="field__hint">' + esc(t('Файлы и папки сохранят имена. После перемещения проверьте ссылки на них.')) + '</div>' +
            '<div class="field__error" id="bulk-move-err" hidden></div>' +
          '</div>' +
        '</form>',
      foot: '<button class="btn btn--ghost" type="button" data-modal-close>' + esc(t('Отмена')) + '</button><button class="btn btn--primary" type="submit" form="bulk-move-form" id="bulk-move-go">' + esc(t('Переместить')) + '</button>',
      onMount(modal) {
        const form = modal.querySelector('#bulk-move-form');
        const sel = modal.querySelector('#bulk-move-dir');
        const err = modal.querySelector('#bulk-move-err');
        const btn = modal.querySelector('#bulk-move-go');
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const dir = sel.value;
          err.hidden = true;
          btn.disabled = true;
          btn.classList.add('is-busy');
          try {
            const res = await api('bulk-move', { method: 'POST', data: { paths: paths, dir: dir } });
            closeModal();
            state.files.selected = {};
            state.collection.selected = {};
            await refreshFilesAfterMutation();
            const ok = (res.moved || 0) + (res.unchanged || 0);
            if (res.failed) {
              const first = res.errors && res.errors[0] ? ' — ' + res.errors[0].path + ': ' + res.errors[0].error : '';
              toast(t('Перемещено: {ok}, ошибок: {fail}', { ok: ok, fail: res.failed }) + first, 'error');
            } else if (res.moved) {
              toast(t('Перемещено: {n}', { n: res.moved }), 'success');
            } else {
              toast(t('Файлы уже находятся в этой папке.'), 'info');
            }
          } catch (ex) {
            err.hidden = false;
            err.textContent = ex.message || t('Не удалось переместить выбранное.');
            btn.disabled = false;
            btn.classList.remove('is-busy');
          }
        });
      }
    });
  }

  function confirmBulkDelete(paths) {
    if (!paths || !paths.length) return;
    openConfirm({
      title: 'Удалить выбранное в корзину?',
      text: t('Выбранные файлы и папки ({n}) будут перемещены в корзину. Их можно будет восстановить.', { n: paths.length }),
      confirmLabel: 'Удалить в корзину',
      danger: true,
      onConfirm: async () => {
        const res = await api('bulk-delete', { method: 'POST', data: { paths: paths } });
        setTrashCount(res.trashCount !== undefined ? res.trashCount : (state.trashCount || 0) + (res.deleted || 0));
        state.files.selected = {};
        state.collection.selected = {};
        await refreshFilesAfterMutation();
        if (res.failed) {
          const first = res.errors && res.errors[0] ? ' — ' + res.errors[0].path + ': ' + res.errors[0].error : '';
          toast(t('Удалено: {ok}, ошибок: {fail}', { ok: res.deleted || 0, fail: res.failed }) + first, 'error');
        } else {
          toast(t('Удалено в корзину: {n}', { n: res.deleted || 0 }), 'success');
        }
      }
    });
  }

  function openMkdirModal() {
    const dir = state.files.dir || '';
    openModal({
      title: 'Новая папка',
      subtitle: dir ? t('Будет создана в разделе {dir}/', { dir: dir }) : t('Будет создана в корне сайта'),
      body:
        '<form id="mkdir-form" novalidate>' +
          '<div class="field">' +
            '<label for="mkdir-name">Имя папки</label>' +
            '<input id="mkdir-name" class="input input--mono" placeholder="novyj-razdel" autocomplete="off" spellcheck="false">' +
            '<div class="field__hint">Латинские буквы, цифры, дефис или подчёркивание, без пробелов и точек.</div>' +
            '<div class="field__error" id="mkdir-err" hidden></div>' +
          '</div>' +
        '</form>',
      foot: '<button class="btn btn--ghost" type="button" data-modal-close>Отмена</button><button class="btn btn--primary" type="submit" form="mkdir-form" id="mkdir-go">Создать папку</button>',
      onMount(modal) {
        const form = modal.querySelector('#mkdir-form');
        const input = modal.querySelector('#mkdir-name');
        const err = modal.querySelector('#mkdir-err');
        const btn = modal.querySelector('#mkdir-go');
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const name = input.value.trim();
          if (!name) {
            err.hidden = false;
            err.textContent = t('Введите имя папки.');
            input.focus();
            return;
          }
          btn.disabled = true;
          btn.classList.add('is-busy');
          try {
            const res = await api('mkdir', { method: 'POST', data: { dir: dir, name: name } });
            closeModal();
            toast(t('Папка создана: {path}', { path: res.path }), 'success');
            await reloadFiles();
          } catch (ex) {
            err.hidden = false;
            err.textContent = ex.message || t('Не удалось создать папку.');
            btn.disabled = false;
            btn.classList.remove('is-busy');
            input.focus();
          }
        });
      }
    });
  }

  function openUploadModal() {
    const dir = state.files.dir || '';
    const token = state.viewToken;
    const list = [];
    let seq = 0;
    let uploading = false;
    const modal = openModal({
      title: 'Загрузить файлы',
      subtitle: t('Папка: {dir}', { dir: dir ? dir + '/' : t('корень сайта') }),
      body:
        '<label class="dropzone" id="dropzone" for="upload-input">' +
          '<input class="sr-only" type="file" id="upload-input" multiple accept=".jpg,.jpeg,.png,.webp,.gif,.svg,.ico,.avif,.pdf,.woff,.woff2,.ttf,.otf,.mp4,.webm,.mp3,.webmanifest">' +
          '<div class="dropzone__icon">' + icon('upload', 20) + '</div>' +
          '<div class="dropzone__title">Перетащите файлы сюда или нажмите для выбора</div>' +
          '<div class="dropzone__text">' + esc(t('Изображения, SVG, шрифты, PDF, аудио и видео · до {size}', { size: fmtBytes(state.site.maxUploadBytes || 0) })) + '</div>' +
        '</label>' +
        '<div class="uploads" id="upload-list"></div>' +
        '<div class="field__error" id="upload-err" hidden></div>',
      foot: '<button class="btn btn--ghost" type="button" data-modal-close>Закрыть</button><button class="btn btn--primary" type="button" id="upload-go" disabled>' + icon('upload', 15) + '<span>Загрузить</span></button>',
      onMount(modal) {
        const input = modal.querySelector('#upload-input');
        const zone = modal.querySelector('#dropzone');
        const ulist = modal.querySelector('#upload-list');
        const errBox = modal.querySelector('#upload-err');
        const go = modal.querySelector('#upload-go');
        const goLabel = go.querySelector('span');

        function renderQueue() {
          ulist.innerHTML = list.map((q) => {
            let stateText = t('Ожидает');
            let cls = '';
            if (q.state === 'busy') { stateText = t('Загружаю…'); }
            else if (q.state === 'ok') { stateText = t('Готово'); cls = ' is-ok'; }
            else if (q.state === 'err') { stateText = q.message || t('Ошибка'); cls = ' is-err'; }
            return '<div class="upload-row"><span class="upload-row__name" data-raw title="' + esc(q.name) + '">' + esc(q.name) + '</span>' +
              '<span class="upload-row__size">' + fmtBytes(q.size) + '</span>' +
              '<span class="upload-row__state' + cls + '" data-raw>' + esc(stateText) + '</span></div>';
          }).join('');
          const pending = list.filter((q) => q.state !== 'ok').length;
          go.disabled = uploading || !list.length || pending === 0;
          if (!uploading) {
            const hadErr = list.some((q) => q.state === 'err');
            goLabel.textContent = t(hadErr ? 'Повторить' : 'Загрузить');
          }
        }

        function addFiles(files) {
          if (uploading) return;
          const arr = Array.from(files || []);
          if (!arr.length) return;
          list.length = 0;
          arr.forEach((f) => list.push({ id: ++seq, file: f, name: f.name, size: f.size, state: 'wait', message: '' }));
          errBox.hidden = true;
          renderQueue();
        }

        input.addEventListener('change', () => {
          addFiles(input.files);
          input.value = '';
        });
        ['dragenter', 'dragover'].forEach((ev) => zone.addEventListener(ev, (e) => {
          e.preventDefault();
          zone.classList.add('is-drag');
        }));
        ['dragleave', 'drop'].forEach((ev) => zone.addEventListener(ev, (e) => {
          e.preventDefault();
          zone.classList.remove('is-drag');
        }));
        zone.addEventListener('drop', (e) => {
          if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
        });

        go.addEventListener('click', async () => {
          if (uploading) return;
          const pending = list.filter((q) => q.state !== 'ok');
          if (!pending.length) return;
          uploading = true;
          go.disabled = true;
          goLabel.textContent = t('Загружаем…');
          let okCount = 0;
          let hadError = false;
          for (const q of pending) {
            q.state = 'busy';
            q.message = '';
            renderQueue();
            const fd = new FormData();
            fd.append('file', q.file);
            fd.append('dir', dir);
            try {
              await api('upload', { method: 'POST', form: fd });
              q.state = 'ok';
              q.message = t('Готово');
              okCount++;
            } catch (ex) {
              q.state = 'err';
              q.message = ex.message || 'Ошибка загрузки';
              hadError = true;
            }
            renderQueue();
          }
          uploading = false;
          if (okCount > 0) {
            try {
              const data = await api('list', { params: { dir: dir } });
              if (state.viewToken === token && state.files.dir === dir && state.route && state.route.name === 'files') {
                state.files.data = data;
                renderFileHost();
              }
            } catch (e) { /* ignore refresh errors */ }
          }
          if (!hadError && okCount > 0) {
            closeModal();
            toast(t('Загружено: {files}', { files: tn(okCount, 'files') }), 'success');
            return;
          }
          if (okCount === 0 && !hadError) renderQueue();
          else renderQueue();
        });
      }
    });
    return modal;
  }

  /* ---------- create / new page ---------- */

  const CREATE_TYPES = [
    { id: 'html', name: 'HTML-страница', hint: '.html', icon: 'file' },
    { id: 'php', name: 'PHP-файл', hint: '.php', icon: 'code' },
    { id: 'css', name: 'CSS-стили', hint: '.css', icon: 'sliders' },
    { id: 'js', name: 'JS-скрипт', hint: '.js', icon: 'code' },
    { id: 'other', name: 'Другой файл', hint: 'своё расширение', icon: 'filePlus', wide: true }
  ];
  const TYPE_SUFFIX = { html: '.html', php: '.php', css: '.css', js: '.js', other: '' };

  function blankHtmlClient(title) {
    const t = esc(title && title.trim() ? title.trim() : 'Новая страница');
    return '<!doctype html>\n<html lang="ru">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>' + t + '</title>\n  <meta name="description" content="">\n</head>\n<body>\n  <main>\n    <h1>' + t + '</h1>\n  </main>\n</body>\n</html>\n';
  }

  async function openCreateModal(presetType, presetDir) {
    let dirsRes;
    let pagesRes;
    try {
      [dirsRes, pagesRes] = await Promise.all([api('dirs'), api('pages')]);
    } catch (err) {
      toast(err.message || t('Не удалось подготовить форму создания.'), 'error');
      return;
    }
    const dirs = dirsRes.dirs || [];
    const pages = pagesRes.pages || [];
    state.dirsCache = dirs;
    const defaultType = presetType && TYPE_SUFFIX[presetType] !== undefined ? presetType : 'html';
    let defaultDir = '';
    if (typeof presetDir === 'string') defaultDir = presetDir;
    else if (state.route && state.route.name === 'files') defaultDir = state.files.dir || '';
    else if (state.route && state.route.name === 'editor' && state.editor) defaultDir = dirName(state.editor.path);
    if (dirs.indexOf(defaultDir) === -1) defaultDir = '';

    const typeCards = CREATE_TYPES.map((t) =>
      '<label class="typecard' + (t.wide ? ' typecard--wide' : '') + '">' +
        '<input type="radio" name="ctype" value="' + t.id + '"' + (t.id === defaultType ? ' checked' : '') + '>' +
        '<span class="typecard__icon">' + icon(t.icon, 17) + '</span>' +
        '<span><span class="typecard__name">' + esc(t.name) + '</span><span class="typecard__hint" style="display:block">' + esc(t.hint) + '</span></span>' +
      '</label>'
    ).join('');

    const dirOptions = ['<option value="">Корень сайта</option>'].concat(dirs.map((d) =>
      '<option value="' + esc(d) + '"' + (d === defaultDir ? ' selected' : '') + '>' + esc(d) + '</option>'
    ), ['<option value="__new__">' + esc('+ ' + t('Новая папка') + '…') + '</option>']).join('');

    function pickSourceForDir(dir) {
      const inDir = pages.filter((p) => dirName(p.path) === dir);
      if (!inDir.length) return null;
      const idx = inDir.find((p) => p.name === 'index.html');
      return (idx || inDir[0]).path;
    }
    const defaultSource = pickSourceForDir(defaultDir) || (pages.some((p) => p.path === 'index.html') ? 'index.html' : (pages.length ? pages[0].path : ''));
    const pageOptions = pages.map((p) =>
      '<option value="' + esc(p.path) + '"' + (p.path === defaultSource ? ' selected' : '') + '>' + esc(p.path) + (p.title ? ' — ' + esc(p.title) : '') + '</option>'
    ).join('');

    openModal({
      title: 'Новая страница или файл',
      subtitle: 'Файл появится в папке сайта и сразу откроется в редакторе.',
      size: 'wide',
      body:
        '<form id="create-form" novalidate>' +
          '<div class="typecards" role="radiogroup" aria-label="Тип файла">' + typeCards + '</div>' +
          '<div class="field" id="title-field">' +
            '<label for="new-title">Название страницы</label>' +
            '<input id="new-title" class="input" placeholder="Например, Грузоперевозки в Димитровграде" autocomplete="off">' +
            '<div class="field__hint">Попадёт в &lt;title&gt; и &lt;h1&gt; пустой страницы, а также поможет подобрать имя файла.</div>' +
          '</div>' +
          '<div class="field" id="template-field">' +
            '<label for="new-template">Шаблон</label>' +
            '<select id="new-template" class="select">' +
              '<option value="blank">Чистая HTML5-страница</option>' +
              '<option value="copy"' + (pages.length ? '' : ' disabled') + '>Копия существующей страницы</option>' +
            '</select>' +
          '</div>' +
          '<div class="field" id="empty-field" hidden>' +
            '<label class="check"><input type="checkbox" id="new-empty"><span>' + esc(t('Создать пустой файл (без шаблона)')) + '</span></label>' +
            '<div class="field__hint">Для JSON, XML, SVG и webmanifest панель обычно подставляет минимальную валидную заготовку. Отметьте, чтобы создать файл без содержимого.</div>' +
          '</div>' +
          '<div class="field" id="source-field" hidden>' +
            '<label for="new-source">Страница-образец</label>' +
            '<select id="new-source" class="select" data-raw>' + pageOptions + '</select>' +
            '<div class="field__hint">Новая страница получит ту же вёрстку и структуру. Текст и метатеги отредактируете после создания.</div>' +
            '<div class="field__warn" id="source-warn" hidden></div>' +
          '</div>' +
          '<div class="field-row">' +
            '<div class="field">' +
              '<label for="new-dir">Папка</label>' +
              '<div class="field__control-row">' +
                '<select id="new-dir" class="select">' + dirOptions + '</select>' +
                '<button type="button" class="btn btn--ghost" id="new-dir-toggle" title="' + esc(t('Новая папка')) + '">' + icon('folderPlus', 15) + '<span>' + esc(t('Новая папка')) + '</span></button>' +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<label for="new-name">Имя файла</label>' +
              '<div class="input-addon">' +
                '<input id="new-name" class="input" placeholder="novaya-stranica" autocomplete="off" spellcheck="false">' +
                '<span class="input-addon__suffix" id="new-ext">.html</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="field" id="new-dir-field" hidden>' +
            '<label for="new-dir-name">Название новой папки</label>' +
            '<input id="new-dir-name" class="input input--mono" placeholder="novyj-razdel" autocomplete="off" spellcheck="false">' +
            '<div class="field__hint" id="new-dir-hint"></div>' +
          '</div>' +
          '<div class="pathpreview" id="new-path"></div>' +
          '<div class="field__error" id="create-err" hidden></div>' +
        '</form>',
      foot: '<button class="btn btn--ghost" type="button" data-modal-close>Отмена</button><button class="btn btn--primary" type="submit" form="create-form" id="create-go">' + icon('plus', 15) + '<span>Создать и открыть</span></button>',
      onMount(modal) {
        const form = modal.querySelector('#create-form');
        const titleField = modal.querySelector('#title-field');
        const titleInput = modal.querySelector('#new-title');
        const tplField = modal.querySelector('#template-field');
        const tplSel = modal.querySelector('#new-template');
        const srcField = modal.querySelector('#source-field');
        const srcSel = modal.querySelector('#new-source');
        const srcWarn = modal.querySelector('#source-warn');
        const emptyField = modal.querySelector('#empty-field');
        const emptyCb = modal.querySelector('#new-empty');
        const dirSel = modal.querySelector('#new-dir');
        const newDirToggle = modal.querySelector('#new-dir-toggle');
        const newDirField = modal.querySelector('#new-dir-field');
        const newDirName = modal.querySelector('#new-dir-name');
        const newDirHint = modal.querySelector('#new-dir-hint');
        const nameInput = modal.querySelector('#new-name');
        const extEl = modal.querySelector('#new-ext');
        const pathEl = modal.querySelector('#new-path');
        const errEl = modal.querySelector('#create-err');
        const go = modal.querySelector('#create-go');
        let type = defaultType;
        let nameTouched = false;
        let newDirParent = defaultDir;

        function baseNameFromInput(v) {
          return String(v || '').replace(/\.(html?|php|css|js)$/i, '');
        }
        function finalName() {
          const raw = nameInput.value.trim();
          if (!raw) return '';
          if (type === 'other') return raw;
          return baseNameFromInput(raw) + TYPE_SUFFIX[type];
        }
        function targetDir() {
          if (dirSel.value === '__new__') {
            const folder = newDirName ? newDirName.value.trim() : '';
            if (!folder) return newDirParent || '';
            return (newDirParent ? newDirParent + '/' : '') + folder;
          }
          return dirSel.value;
        }
        function syncPath() {
          const fname = finalName();
          const dir = targetDir();
          const placeholder = type === 'other' ? t('имя-файла.txt') : t('имя-файла') + TYPE_SUFFIX[type];
        const p = (dir ? dir + '/' : '') + (fname || placeholder);
        pathEl.innerHTML = '<span>' + esc(t('Путь:')) + '</span> ' + esc(p);
        }
        function syncSourceWarn() {
          if (!srcWarn) return;
          if (type === 'html' && tplSel.value === 'copy' && srcSel.value) {
            const mismatch = dirName(srcSel.value) !== targetDir();
            srcWarn.hidden = !mismatch;
            srcWarn.textContent = mismatch
              ? t('Страница-образец лежит в другой папке: относительные ссылки в копии могут не работать. Выберите страницу из целевой папки или поправьте пути после создания.')
              : '';
          } else {
            srcWarn.hidden = true;
          }
        }
        function applyType(next) {
          const prevSuffix = TYPE_SUFFIX[type];
          type = next;
          let v = nameInput.value;
          if (prevSuffix && v.toLowerCase().endsWith(prevSuffix)) v = v.slice(0, -prevSuffix.length);
          if (type === 'other') {
            nameInput.value = v;
            extEl.hidden = true;
            nameInput.placeholder = 'file.txt';
          } else {
            nameInput.value = v;
            extEl.hidden = false;
            extEl.textContent = TYPE_SUFFIX[type];
            nameInput.placeholder = type === 'html' ? 'novaya-stranica' : (type === 'php' ? 'script' : (type === 'css' ? 'style' : 'main'));
          }
          if (!nameTouched) {
            const s = translit(titleInput.value);
            if (s) nameInput.value = s;
          }
          titleField.hidden = type !== 'html';
          tplField.hidden = type !== 'html';
          srcField.hidden = !(type === 'html' && tplSel.value === 'copy');
          emptyField.hidden = type !== 'other';
          errEl.hidden = true;
          syncPath();
          syncSourceWarn();
        }

        form.querySelectorAll('input[name=ctype]').forEach((r) => r.addEventListener('change', () => {
          if (r.checked) applyType(r.value);
        }));
        titleInput.addEventListener('input', () => {
          if (!nameTouched) {
            const s = translit(titleInput.value);
            if (s) nameInput.value = s;
            else if (!titleInput.value.trim()) nameInput.value = '';
            syncPath();
          }
        });
        nameInput.addEventListener('input', () => {
          nameTouched = true;
          errEl.hidden = true;
          syncPath();
        });
        tplSel.addEventListener('change', () => {
          srcField.hidden = !(type === 'html' && tplSel.value === 'copy');
          syncSourceWarn();
        });
        srcSel.addEventListener('change', syncSourceWarn);
        dirSel.addEventListener('change', () => {
          if (dirSel.value === '__new__') {
            if (newDirField) newDirField.hidden = false;
            if (newDirHint) {
              newDirHint.textContent = newDirParent
                ? t('Будет создана в разделе {dir}/', { dir: newDirParent })
                : t('Будет создана в корне сайта');
            }
            if (newDirName) newDirName.focus();
          } else {
            newDirParent = dirSel.value;
            if (newDirField) newDirField.hidden = true;
            if (newDirName) newDirName.value = '';
            if (type === 'html' && tplSel.value === 'copy' && pages.length) {
              const pick = pickSourceForDir(dirSel.value);
              if (pick) srcSel.value = pick;
            }
          }
          syncPath();
          syncSourceWarn();
        });
        if (newDirToggle) newDirToggle.addEventListener('click', () => {
          if (dirSel.value !== '__new__') newDirParent = dirSel.value;
          dirSel.value = '__new__';
          if (newDirField) newDirField.hidden = false;
          if (newDirHint) {
            newDirHint.textContent = newDirParent
              ? t('Будет создана в разделе {dir}/', { dir: newDirParent })
              : t('Будет создана в корне сайта');
          }
          if (newDirName) newDirName.focus();
          errEl.hidden = true;
          syncPath();
          syncSourceWarn();
        });
        if (newDirName) newDirName.addEventListener('input', () => {
          errEl.hidden = true;
          syncPath();
          syncSourceWarn();
        });

        applyType(defaultType);
        setTimeout(() => {
          const focusEl = type === 'html' ? titleInput : nameInput;
          if (focusEl) focusEl.focus();
        }, 30);

        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const showErr = (msg) => {
            errEl.hidden = false;
            errEl.textContent = localizeString(msg);
            errEl.scrollIntoView({ block: 'nearest' });
          };
          const title = titleInput.value.trim();
          let raw = nameInput.value.trim().replace(/\s+/g, '-');
          if (!raw && type === 'html' && !nameTouched) raw = translit(title);
          if (!raw) {
            showErr(type === 'html' ? 'Укажите название страницы или имя файла.' : 'Укажите имя файла.');
            (type === 'html' && !nameTouched ? titleInput : nameInput).focus();
            return;
          }
          const fname = type === 'other' ? raw : baseNameFromInput(raw) + TYPE_SUFFIX[type];
          if (!/^[\p{L}\p{N}][\p{L}\p{N}._-]*$/u.test(fname) || fname.indexOf('..') !== -1 || /\.$/.test(fname)) {
            showErr('Имя может содержать буквы, цифры, точку, дефис и подчёркивание, без пробелов и спецсимволов.');
            nameInput.focus();
            return;
          }
          const rawDir = dirSel.value;
          const newFolderName = rawDir === '__new__' ? (newDirName ? newDirName.value.trim() : '') : '';
          if (rawDir === '__new__' && !newFolderName) {
            showErr('Укажите название новой папки.');
            if (newDirName) newDirName.focus();
            return;
          }
          go.disabled = true;
          go.classList.add('is-busy');
          const label = go.querySelector('span');
          if (label) label.textContent = t('Создаём…');
          try {
            let dir = rawDir;
            if (dir === '__new__') {
              const mk = await api('mkdir', { method: 'POST', data: { dir: newDirParent, name: newFolderName } });
              dir = mk.path;
              if (!Array.from(dirSel.options).some((o) => o.value === dir)) dirSel.add(new Option(dir, dir));
              dirSel.value = dir;
              newDirParent = dir;
              if (newDirField) newDirField.hidden = true;
              if (newDirName) newDirName.value = '';
            }
            const path = (dir ? dir + '/' : '') + fname;
            let content = '';
            if (type === 'html') {
              if (tplSel.value === 'copy') {
                const src = srcSel.value;
                if (!src) throw new ApiErr('Выберите страницу-образец.', 400);
                const r = await api('read', { params: { path: src } });
                content = r.content;
              } else {
                content = blankHtmlClient(title);
              }
            } else if (type === 'php') {
              content = '<?php\ndeclare(strict_types=1);\n\n';
            }
            if (type === 'other' && !(emptyCb && emptyCb.checked)) {
              const templates = {
                json: '{}\n',
                webmanifest: '{}\n',
                xml: '<?xml version="1.0" encoding="UTF-8"?>\n<root/>\n',
                svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"></svg>\n'
              };
              const ext = fname.split('.').pop().toLowerCase();
              if (Object.hasOwn(templates, ext)) content = templates[ext];
            }
            const res = await api('create', { method: 'POST', data: { path: path, content: content } });
            closeModal();
            toast(t(res.kind === 'html' ? 'Страница создана: {path}' : 'Файл создан: {path}', { path: res.path }), 'success');
            state.files.data = null;
            navigate(hashForEdit(res.path));
          } catch (ex) {
            showErr(ex.message || 'Не удалось создать файл.');
            go.disabled = false;
            go.classList.remove('is-busy');
            if (label) label.textContent = t('Создать и открыть');
          }
        });
      }
    });
  }

  /* ---------- trash ---------- */

  async function loadTrash(token) {
    mainLoading('Открываем корзину…');
    try {
      const r = await api('trash');
      if (state.viewToken !== token) return;
      state.trash = r.items || [];
      setTrashCount(state.trash.length);
      renderTrashPage();
    } catch (err) {
      if (state.viewToken !== token) return;
      renderLoadError('Не удалось открыть корзину', err, () => loadTrash(state.viewToken));
    }
  }

  function renderTrashPage() {
    const main = document.getElementById('main');
    if (!main) return;
    const items = state.trash || [];
    const listHTML = items.length
      ? items.map((it) => {
          const isDir = it.kind === 'folder';
          const bname = baseName(it.path);
          const kind = isDir ? 'dir' : kindFromName(bname);
          const meta = (isDir ? tn(it.count || 0, 'files') + ' · ' : '') + fmtBytes(it.size) + ' · ' + t('удалён {time}', { time: fmtWhen(it.at) });
          return '<div class="itemrow" data-tid="' + esc(it.id) + '">' +
            badgeHTML({ kind: kind, name: bname }) +
            '<div class="itemrow__text">' +
              '<div class="itemrow__name" data-raw>' + esc(bname) + (isDir ? '/' : '') + '</div>' +
              '<div class="itemrow__sub" data-raw title="' + esc(it.path) + '">' + esc(it.path + (isDir ? '/' : '')) + ' · ' + esc(meta) + '</div>' +
            '</div>' +
            '<div class="itemrow__actions">' +
              '<button class="btn btn--ghost btn--sm" type="button" data-trestore="' + esc(it.id) + '">' + icon('rotate', 14) + '<span>Вернуть</span></button>' +
              '<button class="btn btn--icon btn--sm btn--danger-quiet" type="button" data-tpurge="' + esc(it.id) + '" title="Удалить навсегда" aria-label="Удалить навсегда">' + icon('trash', 15) + '</button>' +
            '</div>' +
          '</div>';
        }).join('')
      : '<div class="empty"><div class="empty__icon">' + icon('trash', 20) + '</div><div class="empty__title">Корзина пуста</div><div class="empty__text">Удалённые файлы и папки будут появляться здесь. Их можно вернуть на прежнее место или удалить навсегда.</div></div>';

    main.innerHTML =
      '<div class="page page--narrow">' +
        '<div class="page__head">' +
          '<div>' +
            '<h1 class="page__title">Корзина</h1>' +
            '<p class="page__sub">Удалённые файлы хранятся здесь, пока вы не вернёте их на место или не очистите корзину.</p>' +
          '</div>' +
          '<div class="page__actions">' +
            (items.length ? '<button class="btn btn--danger-quiet" type="button" id="trash-clear">' + icon('trash', 15) + '<span>Очистить корзину</span></button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="panel"><div class="panel__body">' + listHTML + '</div></div>' +
      '</div>';

    const clearBtn = $('#trash-clear', main);
    if (clearBtn) clearBtn.addEventListener('click', () => {
      openConfirm({
        title: 'Очистить корзину?',
        text: t('Все файлы и папки из корзины ({n}) будут удалены безвозвратно. Восстановить их будет нельзя.', { n: items.length }),
        confirmLabel: 'Очистить корзину',
        danger: true,
        onConfirm: async () => {
          await api('clear-trash', { method: 'POST', data: {} });
          state.trash = [];
          setTrashCount(0);
          renderTrashPage();
          toast('Корзина очищена', 'success');
        }
      });
    });

    $$('[data-trestore]', main).forEach((btn) => btn.addEventListener('click', async () => {
      if (btn.disabled) return;
      btn.disabled = true;
      btn.classList.add('is-busy');
      try {
        const res = await api('restore-trash', { method: 'POST', data: { id: btn.dataset.trestore } });
        const id = btn.dataset.trestore;
        state.trash = (state.trash || []).filter((x) => x.id !== id);
        setTrashCount(state.trash.length);
        renderTrashPage();
        toast(t(res.kind === 'dir' ? 'Папка восстановлена: {path}' : 'Файл восстановлен: {path}', { path: res.path }), 'success');
      } catch (err) {
        toast(err.message || t('Не удалось восстановить файл.'), 'error');
        btn.disabled = false;
        btn.classList.remove('is-busy');
      }
    }));

    $$('[data-tpurge]', main).forEach((btn) => btn.addEventListener('click', () => {
      const id = btn.dataset.tpurge;
      const item = (state.trash || []).find((x) => x.id === id);
      if (!item) return;
      const isDir = item.kind === 'folder';
      openConfirm({
        title: isDir ? 'Удалить папку навсегда?' : 'Удалить навсегда?',
        text: isDir
          ? t('Папка {path} будет удалена из корзины без возможности восстановления.', { path: '<code data-raw>' + esc(item.path) + '</code>' })
          : t('Файл {path} будет удалён из корзины без возможности восстановления.', { path: '<code data-raw>' + esc(item.path) + '</code>' }),
        confirmLabel: isDir ? 'Удалить папку навсегда' : 'Удалить навсегда',
        danger: true,
        onConfirm: async () => {
          await api('purge-trash', { method: 'POST', data: { id: id } });
          state.trash = (state.trash || []).filter((x) => x.id !== id);
          setTrashCount(state.trash.length);
          renderTrashPage();
          toast(isDir ? 'Папка удалена из корзины' : 'Файл удалён из корзины', 'success');
        }
      });
    }));
    localizeTree(main);
  }

  /* ---------- settings ---------- */

  /* ---------- redirects ---------- */

  async function loadRedirects(token) {
    mainLoading('Загружаем редиректы…');
    try {
      const data = await api('redirects');
      if (state.viewToken !== token) return;
      state.redirects.data = data;
      renderRedirectsPage();
    } catch (err) {
      if (state.viewToken !== token) return;
      renderLoadError('Не удалось загрузить редиректы', err, () => loadRedirects(state.viewToken));
    }
  }

  function renderRedirectsPage() {
    const main = document.getElementById('main');
    const data = state.redirects.data;
    if (!main || !data) return;
    const rules = data.rules || [];
    const warnings = data.warnings || [];
    const rows = rules.map((r, idx) =>
      '<div class="redir" data-idx="' + idx + '">' +
        '<span class="redir__code redir__code--' + (r.code === 301 ? 'perm' : 'temp') + '" data-raw>' + esc(r.code) + '</span>' +
        '<div class="redir__paths">' +
          '<div class="redir__from" data-raw>' + esc(r.from) + '</div>' +
          '<div class="redir__to" data-raw><span class="redir__arrow" aria-hidden="true">→</span>' + esc(r.to) + '</div>' +
        '</div>' +
        '<div class="redir__actions">' +
          '<button type="button" class="btn btn--icon btn--sm btn--quiet" data-redir-edit="' + idx + '" title="' + esc(t('Изменить')) + '" aria-label="' + esc(t('Изменить')) + '">' + icon('edit', 16) + '</button>' +
          '<button type="button" class="btn btn--icon btn--sm btn--quiet" data-redir-del="' + idx + '" title="' + esc(t('Удалить')) + '" aria-label="' + esc(t('Удалить')) + '">' + icon('trash', 16) + '</button>' +
        '</div>' +
      '</div>'
    ).join('');
    main.innerHTML =
      '<div class="page">' +
        '<div class="page__head">' +
          '<div>' +
            '<h1 class="page__title">Редиректы</h1>' +
            '<p class="page__sub">Постоянные и временные перенаправления страниц сайта.</p>' +
          '</div>' +
          '<div class="page__actions">' +
            '<button type="button" class="btn btn--primary" id="redir-add">' + icon('plus', 15) + '<span>Добавить редирект</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="alert alert--info">' + icon('info', 16) + '<span>Правила записываются в управляемый блок в .htaccess в корне сайта и работают на Apache. Для Nginx пропишите редиректы в конфигурации сайта. Ручные правила в .htaccess вне этого блока сохраняются.</span></div>' +
        warnings.map((w) => '<div class="alert">' + icon('alert', 16) + '<span>' + esc(w) + '</span></div>').join('') +
        (rules.length
          ? '<section class="panel redir-panel"><div class="redir-list">' + rows + '</div></section>'
          : '<div class="empty"><div class="empty__icon">' + icon('redirect', 22) + '</div><div class="empty__title">Редиректов пока нет</div><div class="empty__text">Добавьте правило, чтобы старые адреса страниц перенаправлялись на новые.</div><button type="button" class="btn btn--primary" id="redir-add-empty" style="margin-top:14px">' + icon('plus', 15) + '<span>Добавить редирект</span></button></div>') +
      '</div>';
    localizeTree(main);
    const add = () => openRedirectModal(-1);
    const addBtn = document.getElementById('redir-add');
    if (addBtn) addBtn.addEventListener('click', add);
    const addEmpty = document.getElementById('redir-add-empty');
    if (addEmpty) addEmpty.addEventListener('click', add);
    main.querySelectorAll('[data-redir-edit]').forEach((btn) => {
      btn.addEventListener('click', () => openRedirectModal(Number(btn.dataset.redirEdit)));
    });
    main.querySelectorAll('[data-redir-del]').forEach((btn) => {
      btn.addEventListener('click', () => confirmDeleteRedirect(Number(btn.dataset.redirDel)));
    });
  }

  function openRedirectModal(idx, opts) {
    opts = opts || {};
    const data = state.redirects.data || { rules: [] };
    const rules = (data.rules || []).slice();
    const editing = idx >= 0 && idx < rules.length ? rules[idx] : null;
    const prefillFrom = !editing && opts.from ? String(opts.from) : '';
    openModal({
      title: editing ? 'Изменить редирект' : (prefillFrom ? 'Назначить редирект' : 'Добавить редирект'),
      subtitle: editing ? editing.from + ' → ' + editing.to : '',
      body:
        '<form id="redir-form" novalidate>' +
          '<div class="field">' +
            '<label for="redir-from">Откуда</label>' +
            '<input id="redir-from" class="input input--mono" value="' + esc(editing ? editing.from : prefillFrom) + '" placeholder="/old-page.html" autocomplete="off" spellcheck="false"' + (prefillFrom ? '' : ' autofocus') + '>' +
            '<div class="field__hint">Путь от корня сайта, например /old-page.html или /old/.</div>' +
          '</div>' +
          '<div class="field">' +
            '<label for="redir-to">Куда</label>' +
            '<input id="redir-to" class="input input--mono" value="' + esc(editing ? editing.to : '') + '" placeholder="/new-page/ или https://example.com/new" autocomplete="off" spellcheck="false"' + (prefillFrom ? ' autofocus' : '') + '>' +
            '<div class="field__hint">Путь от корня сайта или полный адрес с http(s)://.</div>' +
          '</div>' +
          '<div class="field">' +
            '<label for="redir-code">Тип редиректа</label>' +
            '<select id="redir-code" class="select" style="max-width:260px">' +
              '<option value="301"' + (!editing || editing.code === 301 ? ' selected' : '') + '>301 — постоянный</option>' +
              '<option value="302"' + (editing && editing.code === 302 ? ' selected' : '') + '>302 — временный</option>' +
              (editing && editing.code !== 301 && editing.code !== 302 ? '<option value="' + esc(editing.code) + '" selected>' + esc(editing.code) + '</option>' : '') +
            '</select>' +
          '</div>' +
          '<div class="field__error" id="redir-err" hidden></div>' +
        '</form>',
      foot: '<button class="btn btn--ghost" type="button" data-modal-close>Отмена</button><button class="btn btn--primary" type="submit" form="redir-form" id="redir-go">' + esc(t(editing ? 'Сохранить' : 'Добавить')) + '</button>',
      onMount(modal) {
        const form = modal.querySelector('#redir-form');
        const fromInput = modal.querySelector('#redir-from');
        const toInput = modal.querySelector('#redir-to');
        const codeSel = modal.querySelector('#redir-code');
        const err = modal.querySelector('#redir-err');
        const btn = modal.querySelector('#redir-go');
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const from = fromInput.value.trim();
          const to = toInput.value.trim();
          if (!from) {
            err.hidden = false;
            err.textContent = t('Укажите путь, с которого перенаправлять.');
            fromInput.focus();
            return;
          }
          if (!to) {
            err.hidden = false;
            err.textContent = t('Укажите адрес, куда перенаправлять.');
            toInput.focus();
            return;
          }
          const next = rules.slice();
          const rule = { from: from, to: to, code: parseInt(codeSel.value, 10) || 301 };
          if (editing) next[idx] = rule;
          else next.push(rule);
          btn.disabled = true;
          btn.classList.add('is-busy');
          try {
            const res = await api('redirects-save', { method: 'POST', data: { rules: next } });
            state.redirects.data = res;
            closeModal();
            if (typeof opts.onSaved === 'function') opts.onSaved(res);
            else renderRedirectsPage();
            toast(t(editing ? 'Редирект обновлён.' : 'Редирект добавлен.'), 'success');
          } catch (ex) {
            err.hidden = false;
            err.textContent = ex.message || t('Не удалось сохранить редирект.');
            btn.disabled = false;
            btn.classList.remove('is-busy');
          }
        });
      }
    });
  }

  function confirmDeleteRedirect(idx) {
    const data = state.redirects.data;
    const rule = data && data.rules ? data.rules[idx] : null;
    if (!rule) return;
    openConfirm({
      title: 'Удалить редирект?',
      text: t('Правило {from} → {to} будет удалено из .htaccess.', {
        from: '<code data-raw>' + esc(rule.from) + '</code>',
        to: '<code data-raw>' + esc(rule.to) + '</code>'
      }),
      confirmLabel: 'Удалить',
      danger: true,
      onConfirm: async () => {
        const next = (data.rules || []).slice();
        next.splice(idx, 1);
        const res = await api('redirects-save', { method: 'POST', data: { rules: next } });
        state.redirects.data = res;
        renderRedirectsPage();
        toast('Редирект удалён.', 'success');
      }
    });
  }

  /* ---------- help ---------- */

  function renderHelpPage() {
    const main = document.getElementById('main');
    if (!main) return;
    main.innerHTML =
      '<div class="page page--narrow">' +
        '<div class="page__head">' +
          '<div>' +
            '<h1 class="page__title">Справка</h1>' +
            '<p class="page__sub">Краткое руководство по разделам панели и работе с файлами сайта.</p>' +
          '</div>' +
        '</div>' +
        '<div class="settings-grid">' +
          '<div class="dash-col">' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">Начало работы</h2></div>' +
              '<div class="panel__pad"><ul class="about-list">' +
                '<li>Панель редактирует обычные файлы сайта в его корне - база данных и сборка не нужны.</li>' +
                '<li>Раздел «Обзор» показывает состояние файлов сайта и быстрые действия.</li>' +
                '<li>Визуальный редактор позволяет менять текст прямо на странице сайта.</li>' +
                '<li>Перед каждым сохранением предыдущая версия файла попадает в историю.</li>' +
              '</ul></div>' +
            '</section>' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">Файлы и редактор</h2></div>' +
              '<div class="panel__pad"><ul class="about-list">' +
                '<li>В разделе «Файлы» можно создавать, загружать, переименовывать, перемещать и копировать файлы и папки.</li>' +
                '<li>Удалённые файлы и папки попадают в «Корзину», откуда их можно восстановить.</li>' +
                '<li>Редактор кода поддерживает подсветку синтаксиса, поиск и переход к строке.</li>' +
                '<li>Перед сохранением изменённый файл проверяется на синтаксические ошибки.</li>' +
                '<li>Черновик несохранённых изменений сохраняется автоматически.</li>' +
                '<li><code>Ctrl+S</code> - сохранить файл, <code>Ctrl+G</code> - перейти к строке.</li>' +
              '</ul></div>' +
            '</section>' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">Паспорт сайта и переменные</h2></div>' +
              '<div class="panel__pad"><ul class="about-list">' +
                '<li>«Паспорт сайта» хранит контакты, реквизиты и настройки в файле данных <code>config.php</code>.</li>' +
                '<li>Рядом с названием поля показана его переменная, например <code>{{name}}</code>, <code>{{phone}}</code>, <code>{{email}}</code>.</li>' +
                '<li>Эти переменные можно вставлять в HTML общих блоков - значения подставляются при применении блока.</li>' +
                '<li>Свои переменные (кнопка «Добавить переменную») вставляются в шаблоны как <code>{{promo_text}}</code>.</li>' +
                '<li>Изменения паспорта сразу подтягиваются на сайт через <code>contacts.php</code> и <code>send.php</code>.</li>' +
              '</ul></div>' +
            '</section>' +
          '</div>' +
          '<div class="dash-col">' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">Общие блоки</h2></div>' +
              '<div class="panel__pad"><ul class="about-list">' +
                '<li>Повторяющиеся элементы сайта - шапку, подвал, баннер - можно вынести в общий блок.</li>' +
                '<li>«Найти общие блоки» сканирует страницы и находит одинаковые фрагменты.</li>' +
                '<li>Блок хранится в одном месте и размечается в HTML страниц невидимыми маркерами.</li>' +
                '<li>«Сохранить и применить» обновляет все размеченные страницы и подставляет переменные паспорта.</li>' +
              '</ul></div>' +
            '</section>' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">Проверки и порядок</h2></div>' +
              '<div class="panel__pad"><ul class="about-list">' +
                '<li>«Битые ссылки» ищут нерабочие ссылки и якоря по всем страницам.</li>' +
                '<li>«Аудит страниц» проверяет title, description, H1, alt, canonical, Open Graph, sitemap и якоря.</li>' +
                '<li>«Редиректы» управляют правилами 301/302 в <code>.htaccess</code>.</li>' +
                '<li>«Журнал» показывает действия пользователя и ошибки PHP.</li>' +
                '<li>«Поиск и замена» меняет текст сразу по всем текстовым файлам сайта.</li>' +
              '</ul></div>' +
            '</section>' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">Настройки и доступ</h2></div>' +
              '<div class="panel__pad"><ul class="about-list">' +
                '<li>В «Настройках» меняются пароль, язык интерфейса и тема оформления.</li>' +
                '<li>История версий хранит от 3 до 50 копий каждого файла.</li>' +
                '<li>Вход в панель действует 4 часа без активности, после смены пароля сессия обновляется.</li>' +
              '</ul>' +
              '<div class="about-actions" style="margin-top:14px">' +
                '<a class="btn btn--ghost btn--sm" href="#/passport">' + icon('passport', 15) + '<span>Паспорт сайта</span></a>' +
                '<a class="btn btn--ghost btn--sm" href="#/blocks">' + icon('copy', 15) + '<span>Общие блоки</span></a>' +
                '<a class="btn btn--ghost btn--sm" href="#/settings">' + icon('sliders', 15) + '<span>Настройки</span></a>' +
              '</div>' +
              '</div>' +
            '</section>' +
          '</div>' +
        '</div>' +
      '</div>';
    localizeTree(main);
  }

  /* ---------- about ---------- */

  function renderAboutPage() {
    const main = document.getElementById('main');
    if (!main) return;
    main.innerHTML =
      '<div class="page page--narrow">' +
        '<div class="page__head">' +
          '<div>' +
            '<h1 class="page__title">О проекте</h1>' +
            '<p class="page__sub">Лёгкая CMS для статических сайтов: страницы, стили, скрипты и PHP в браузере.</p>' +
          '</div>' +
        '</div>' +
        '<div class="settings-grid">' +
          '<div class="dash-col">' +
            '<section class="panel about-hero">' +
              '<div class="about-hero__mark">' + markSvg(38) + '</div>' +
              '<div class="about-hero__text">' +
                '<div class="about-hero__title">StaticLiteCMS <span class="about-hero__ver">' + esc(state.version) + '</span></div>' +
                '<p>Редактируйте файлы сайта прямо в браузере. Без базы данных, Composer и сборки — панель просто лежит рядом с файлами сайта.</p>' +
              '</div>' +
            '</section>' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">Возможности</h2></div>' +
              '<div class="panel__pad"><ul class="about-list">' +
                '<li>Редактор кода с подсветкой, поиском и предпросмотром</li>' +
                '<li>Визуальный редактор текста с панелью форматирования</li>' +
                '<li>Поиск и замена по всем текстовым файлам сайта</li>' +
                '<li>Проверка битых ссылок и якорей</li>' +
                '<li>Журнал действий и ошибок PHP</li>' +
                '<li>Автосохранение черновика и проверка синтаксиса</li>' +
                '<li>История версий, корзина и восстановление файлов и папок</li>' +
                '<li>Редиректы 301/302 через .htaccess</li>' +
                '<li>Четыре языка интерфейса и светлая/тёмная темы</li>' +
              '</ul></div>' +
            '</section>' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">Безопасность</h2></div>' +
              '<div class="panel__pad"><ul class="about-list">' +
                '<li>Один администратор; пароль хранится только в виде хеша</li>' +
                '<li>Защита от подбора пароля, CSRF-токены и безопасные сессии</li>' +
                '<li>Служебные каталоги закрыты от прямого доступа</li>' +
                '<li>Рекомендуется работать по HTTPS и делать резервные копии</li>' +
              '</ul></div>' +
            '</section>' +
          '</div>' +
          '<div class="dash-col">' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">О панели</h2></div>' +
              '<div>' +
                '<div class="info-row"><span class="info-row__k">Панель</span><span class="info-row__v is-mono">StaticLiteCMS ' + esc(state.version) + '</span></div>' +
                '<div class="info-row"><span class="info-row__k">PHP</span><span class="info-row__v is-mono">' + esc(state.site.php) + '</span></div>' +
                '<div class="info-row"><span class="info-row__k">Сайт</span><span class="info-row__v">' + esc(state.site.name) + '</span></div>' +
                '<div class="info-row"><span class="info-row__k">Базовый путь</span><span class="info-row__v is-mono">' + esc(state.site.base) + '</span></div>' +
                '<div class="info-row"><span class="info-row__k">Лимит загрузки</span><span class="info-row__v">' + esc(fmtBytes(state.site.maxUploadBytes || 0)) + '</span></div>' +
              '</div>' +
              '<div class="free-note">' + icon('shield', 17) + '<span><b>Полностью бесплатно.</b> StaticLiteCMS распространяется бесплатно под свободной лицензией MIT — без подписок и ограничений.</span></div>' +
            '</section>' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">Документация</h2></div>' +
              '<div class="panel__pad">' +
                '<p class="about-text">Подробное описание установки, возможностей и настроек сервера — в файле README.md в папке панели.</p>' +
                '<div class="about-actions">' +
                  '<a class="btn btn--ghost btn--sm" href="#/help">' + icon('help', 15) + '<span>Справка</span></a>' +
                  '<a class="btn btn--ghost btn--sm" href="#/settings">' + icon('sliders', 15) + '<span>Настройки</span></a>' +
                  '<a class="btn btn--ghost btn--sm" href="#/files">' + icon('file', 15) + '<span>Файлы сайта</span></a>' +
                '</div>' +
              '</div>' +
            '</section>' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">Автор</h2></div>' +
              '<div class="panel__pad">' +
                '<div class="about-author__name">Даниил Ломов</div>' +
                '<div class="about-author__nick" data-raw>@Dani4Seo</div>' +
              '</div>' +
            '</section>' +
          '</div>' +
        '</div>' +
      '</div>';
    localizeTree(main);
  }

  function renderSettings() {
    const main = document.getElementById('main');
    if (!main) return;
    const limit = (state.prefs && state.prefs.history_limit) || 10;
    main.innerHTML =
      '<div class="page page--narrow">' +
        '<div class="page__head">' +
          '<div>' +
            '<h1 class="page__title">Настройки</h1>' +
            '<p class="page__sub">Пароль, история версий и сведения о панели.</p>' +
          '</div>' +
        '</div>' +
        '<div class="settings-grid">' +
          '<div class="dash-col">' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">Пароль</h2></div>' +
              '<div class="panel__pad">' +
                '<form id="pwd-form" novalidate>' +
                  '<div class="field"><label for="pwd-current">Текущий пароль</label><input id="pwd-current" class="input" type="password" autocomplete="current-password"></div>' +
                  '<div class="field-row">' +
                    '<div class="field"><label for="pwd-new">Новый пароль</label><input id="pwd-new" class="input" type="password" autocomplete="new-password"><div class="field__hint">Минимум 8 символов.</div></div>' +
                    '<div class="field"><label for="pwd-confirm">Повторите новый</label><input id="pwd-confirm" class="input" type="password" autocomplete="new-password"></div>' +
                  '</div>' +
                  '<div class="field__error" id="pwd-err" hidden style="margin-bottom:12px"></div>' +
                  '<button class="btn btn--primary" type="submit" id="pwd-go">' + icon('key', 15) + '<span>Изменить пароль</span></button>' +
                '</form>' +
              '</div>' +
            '</section>' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">История версий</h2></div>' +
              '<div class="panel__pad">' +
                '<form id="prefs-form" novalidate>' +
                  '<div class="field">' +
                    '<label for="prefs-limit">Хранить версий для каждого файла</label>' +
                    '<input id="prefs-limit" class="input" type="number" min="3" max="50" step="1" value="' + esc(limit) + '" style="max-width:120px">' +
                    '<div class="field__hint">От 3 до 50. Перед каждым сохранением панель копирует предыдущую версию файла; самые старые версии удаляются автоматически.</div>' +
                    '<div class="field__error" id="prefs-err" hidden></div>' +
                  '</div>' +
                  '<button class="btn btn--primary" type="submit" id="prefs-go">' + icon('save', 15) + '<span>Сохранить</span></button>' +
                '</form>' +
              '</div>' +
            '</section>' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">Сессия</h2></div>' +
              '<div class="panel__pad">' +
                '<p class="modal__text" style="font-size:13px">Вход действует 4 часа без активности. После смены пароля сессия обновляется автоматически.</p>' +
                '<button class="btn btn--ghost" type="button" data-action="logout">' + icon('logout', 15) + '<span>Выйти из панели</span></button>' +
              '</div>' +
            '</section>' +
          '</div>' +
          '<div class="dash-col">' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">Интерфейс</h2></div>' +
              '<div class="panel__pad">' +
                '<div class="field"><label for="settings-lang">Язык интерфейса</label>' + langSelectHTML('', 'Язык интерфейса').replace('class="select ', 'id="settings-lang" class="select ') + '</div>' +
                '<div class="field" style="margin-bottom:0"><label>Тема оформления</label>' +
                  '<div class="seg" role="group" aria-label="Тема оформления">' +
                    '<button type="button" class="seg__btn" data-action="set-theme" data-theme-set="light">' + icon('sun', 14) + '<span>Светлая</span></button>' +
                    '<button type="button" class="seg__btn" data-action="set-theme" data-theme-set="dark">' + icon('moon', 14) + '<span>Тёмная</span></button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</section>' +
            '<section class="panel">' +
              '<div class="panel__head"><h2 class="panel__title">О панели</h2></div>' +
              '<div>' +
                '<div class="info-row"><span class="info-row__k">Панель</span><span class="info-row__v is-mono">StaticLiteCMS ' + esc(state.version) + '</span></div>' +
                '<div class="info-row"><span class="info-row__k">PHP</span><span class="info-row__v is-mono">' + esc(state.site.php) + '</span></div>' +
                '<div class="info-row"><span class="info-row__k">Сайт</span><span class="info-row__v">' + esc(state.site.name) + '</span></div>' +
                '<div class="info-row"><span class="info-row__k">Базовый путь</span><span class="info-row__v is-mono">' + esc(state.site.base) + '</span></div>' +
                '<div class="info-row"><span class="info-row__k">Лимит загрузки</span><span class="info-row__v">' + esc(fmtBytes(state.site.maxUploadBytes || 0)) + '</span></div>' +
              '</div>' +
              '<div class="free-note">' + icon('shield', 17) + '<span><b>Полностью бесплатно.</b> StaticLiteCMS распространяется бесплатно под свободной лицензией MIT — без подписок и ограничений.</span></div>' +
            '</section>' +
          '</div>' +
        '</div>' +
      '</div>';

    const pwdForm = $('#pwd-form', main);
    const pwdErr = $('#pwd-err', main);
    // strings inside the form are localized by localizeTree below
    pwdForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const cur = $('#pwd-current', main).value;
      const nw = $('#pwd-new', main).value;
      const cf = $('#pwd-confirm', main).value;
      const show = (msg) => { pwdErr.hidden = false; pwdErr.textContent = msg; };
      if (!cur) { show(t('Введите текущий пароль.')); $('#pwd-current', main).focus(); return; }
      if (nw.length < 8) { show(t('Новый пароль должен быть не короче 8 символов.')); $('#pwd-new', main).focus(); return; }
      if (nw !== cf) { show(t('Новый пароль и повтор не совпадают.')); $('#pwd-confirm', main).focus(); return; }
      const btn = $('#pwd-go', main);
      btn.disabled = true;
      btn.classList.add('is-busy');
      try {
        const r = await api('password', { method: 'POST', data: { current: cur, new: nw, confirm: cf } });
        state.csrf = r.csrf || state.csrf;
        pwdErr.hidden = true;
        pwdForm.reset();
        toast('Пароль изменён', 'success');
      } catch (ex) {
        show(ex.message || t('Не удалось изменить пароль.'));
      } finally {
        btn.disabled = false;
        btn.classList.remove('is-busy');
      }
    });

    const prefsForm = $('#prefs-form', main);
    const prefsErr = $('#prefs-err', main);
    prefsForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = $('#prefs-limit', main);
      const val = parseInt(inp.value, 10);
      if (!Number.isFinite(val) || val < 3 || val > 50) {
        prefsErr.hidden = false;
        prefsErr.textContent = t('Укажите число от 3 до 50.');
        inp.focus();
        return;
      }
      const btn = $('#prefs-go', main);
      btn.disabled = true;
      btn.classList.add('is-busy');
      try {
        const r = await api('prefs', { method: 'POST', data: { history_limit: val } });
        state.prefs = r.prefs || { history_limit: val };
        inp.value = state.prefs.history_limit;
        prefsErr.hidden = true;
        toast('Настройки сохранены', 'success');
      } catch (ex) {
        prefsErr.hidden = false;
        prefsErr.textContent = ex.message || t('Не удалось сохранить настройки.');
      } finally {
        btn.disabled = false;
        btn.classList.remove('is-busy');
      }
    });
    updateThemeButtons();
    localizeTree(main);
  }

  /* ---------- syntax highlighter ---------- */

  function hlLex(src, re, classes) {
    re.lastIndex = 0;
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(src)) !== null) {
      if (m.index > last) out += esc(src.slice(last, m.index));
      let cls = null;
      for (let i = 1; i < m.length; i++) {
        if (m[i] !== undefined) { cls = classes[i - 1]; break; }
      }
      out += cls ? '<span class="t-' + cls + '">' + esc(m[0]) + '</span>' : esc(m[0]);
      last = re.lastIndex;
      if (m[0] === '') re.lastIndex++;
      if (last > src.length + 5) break;
    }
    if (last < src.length) out += esc(src.slice(last));
    return out;
  }

  function hlTag(tag) {
    const re = /(<!--[\s\S]*?-->)|("[^"]*"|'[^']*')|([A-Za-z_:][\w:.-]*)(?=\s*=)|(=)|(<\/?|\/?>)|([A-Za-z][\w:-]*)/g;
    return hlLex(tag, re, ['com', 'str', 'attr', 'punct', 'punct', 'tag']);
  }

  function hlJs(src) {
    const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\[\s\S]|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(function|return|if|else|for|while|do|switch|case|break|continue|const|let|var|new|class|extends|import|export|from|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|this|null|undefined|true|false|void|delete|yield|static|get|set)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_$][\w$]*)(?=\s*\()/g;
    return hlLex(src, re, ['com', 'str', 'kw', 'num', 'fn']);
  }

  function hlCss(src) {
    const re = /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(@[\w-]+)|(#[0-9a-fA-F]{3,8}\b)|(\b\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|vmin|vmax|s|ms|deg|fr|pt|ch|ex)?\b)|([A-Za-z-]+)(?=\s*:)|([{}:;(),])/g;
    return hlLex(src, re, ['com', 'str', 'kw', 'num', 'num', 'attr', 'punct']);
  }

  function hlJson(src) {
    const re = /("(?:\\.|[^"\\])*")(?=\s*:)|("(?:\\.|[^"\\])*")|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([{}\[\],:])/g;
    return hlLex(src, re, ['key', 'str', 'kw', 'num', 'punct']);
  }

  function hlPhpCode(block) {
    const re = /(<\?php|<\?=|\?>)|(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\[\s\S]|[^'\\])*'|"(?:\\[\s\S]|[^"\\])*")|(\$[A-Za-z_]\w*)|\b(function|return|if|else|elseif|endif|foreach|endforeach|for|while|do|switch|case|default|break|continue|class|final|abstract|public|private|protected|static|const|new|clone|echo|print|isset|empty|unset|array|list|true|false|null|require|require_once|include|include_once|use|namespace|try|catch|finally|throw|match|fn|declare|as|and|or|xor|instanceof|extends|implements|interface|trait|global|callable|string|int|float|bool|void|mixed|never|self|parent)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_]\w*)(?=\s*\()|([{}()\[\];,.:=+\-*\/%!<>?&|@])/g;
    return hlLex(block, re, ['kw', 'com', 'str', 'var', 'kw', 'num', 'fn', 'punct']);
  }

  function hlHtml(src) {
    const re = /(<!--[\s\S]*?-->)|(<!DOCTYPE[^>]*>)|(<script\b[^>]*>)([\s\S]*?)(<\/script\s*>)|(<style\b[^>]*>)([\s\S]*?)(<\/style\s*>)|(<\?[\s\S]*?\?>)|(<\/?[A-Za-z][^>]*>)/gi;
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(src)) !== null) {
      if (m.index > last) out += esc(src.slice(last, m.index));
      if (m[1] !== undefined) out += '<span class="t-com">' + esc(m[1]) + '</span>';
      else if (m[2] !== undefined) out += '<span class="t-kw">' + esc(m[2]) + '</span>';
      else if (m[3] !== undefined) out += hlTag(m[3]) + hlJs(m[4]) + hlTag(m[5]);
      else if (m[6] !== undefined) out += hlTag(m[6]) + hlCss(m[7]) + hlTag(m[8]);
      else if (m[9] !== undefined) out += '<span class="t-kw">' + esc(m[9]) + '</span>';
      else if (m[10] !== undefined) out += hlTag(m[10]);
      else out += esc(m[0]);
      last = re.lastIndex;
      if (m[0] === '') re.lastIndex++;
    }
    if (last < src.length) out += esc(src.slice(last));
    return out;
  }

  function hlPhpMixed(src) {
    const re = /<\?php[\s\S]*?(?:\?>|$)|<\?=[\s\S]*?(?:\?>|$)/gi;
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(src)) !== null) {
      if (m.index > last) out += hlHtml(src.slice(last, m.index));
      if (m[0].toLowerCase().indexOf('<?xml') === 0) out += hlHtml(m[0]);
      else out += hlPhpCode(m[0]);
      last = re.lastIndex;
      if (m[0] === '') re.lastIndex++;
    }
    if (last < src.length) out += hlHtml(src.slice(last));
    return out;
  }

  function hlMd(src) {
    const re = /(^#{1,6}[^\n]*$)|(^```[\s\S]*?^```|`[^`\n]+`)|(\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^)\n]+\))/gm;
    return hlLex(src, re, ['kw', 'str', 'kw']);
  }

  function hlGeneric(src) {
    const re = /(^[ \t]*#[^\n]*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/gm;
    return hlLex(src, re, ['com', 'str']);
  }

  function highlight(code, lang) {
    try {
      if (lang === 'php') return hlPhpMixed(code);
      if (lang === 'html' || lang === 'svg') return hlPhpMixed(code);
      if (lang === 'xml' || lang === 'manifest') return hlHtml(code);
      if (lang === 'css') return hlCss(code);
      if (lang === 'js') return hlJs(code);
      if (lang === 'json') return hlJson(code);
      if (lang === 'md') return hlMd(code);
      return hlGeneric(code);
    } catch (e) {
      return esc(code);
    }
  }

  function langFor(ed) {
    switch (ed.kind) {
      case 'html': return 'html';
      case 'php': return 'php';
      case 'css': return 'css';
      case 'js': return 'js';
      case 'json': return 'json';
      case 'manifest': return 'json';
      case 'xml':
      case 'svg': return 'xml';
      case 'md': return 'md';
      default: return 'text';
    }
  }

  const LANG_LABELS = { html: 'HTML', php: 'PHP', css: 'CSS', js: 'JavaScript', json: 'JSON', xml: 'XML', svg: 'SVG', md: 'Markdown', text: 'Текст' };

  function langLabel(ed) {
    if (ed.kind === 'config') return 'INI';
    if (ed.kind === 'manifest') return 'JSON';
    if (ed.kind === 'txt' || ed.kind === 'csv' || ed.kind === 'map' || ed.kind === 'other') return 'Текст';
    if (ed.kind === 'html') return 'HTML';
    if (ed.kind === 'php') return 'PHP';
    if (ed.kind === 'css') return 'CSS';
    if (ed.kind === 'js') return 'JavaScript';
    if (ed.kind === 'json') return 'JSON';
    if (ed.kind === 'xml') return 'XML';
    if (ed.kind === 'svg') return 'SVG';
    if (ed.kind === 'md') return 'Markdown';
    return (ed.kind || '').toUpperCase();
  }

  /* ---------- visual site view ---------- */

  const SITE_EDIT_CSS = [
    '[data-slc-edit]{transition:outline-color .12s ease, background-color .12s ease;}',
    'html[data-slc-editing] [data-slc-edit]:hover{outline:1px dashed rgba(15,111,107,.65);outline-offset:3px;cursor:text;}',
    'html[data-slc-editing] [data-slc-edit]:focus{outline:2px solid #0f6f6b;outline-offset:3px;background:rgba(15,111,107,.06);}',
    'html[data-slc-editing] a,html[data-slc-editing] a *{cursor:text;}',
    'img[data-slc-img]{cursor:default;}',
    'html[data-slc-editing] img[data-slc-img]{cursor:pointer;outline:2px dashed transparent;outline-offset:-3px;}',
    'html[data-slc-editing] img[data-slc-img]:hover{outline-color:#0f6f6b;}',
    'html[data-slc-editing] [data-slc-block]{cursor:default;}',
    'html[data-slc-editing] [data-slc-block]:hover{outline:2px dashed rgba(196,124,26,.7);outline-offset:-2px;}',
    '[data-slc-preview-hidden]{display:none!important;}',
    '.slc-link-tip{position:fixed;z-index:2147483647;left:0;top:0;padding:5px 8px;border:1px solid rgba(255,255,255,.18);border-radius:3px;background:rgba(23,26,31,.92);color:#fff;font:12px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;white-space:nowrap;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.25);opacity:0;transition:opacity .1s ease;}',
    '.slc-link-tip.is-on{opacity:1;}'
  ].join('\n');

  function siteFmtIcon(kind) {
    const paths = {
      left: '<path d="M4 6h16M4 10h10M4 14h16M4 18h8"/>',
      center: '<path d="M4 6h16M7 10h10M4 14h16M8 18h8"/>',
      right: '<path d="M4 6h16M10 10h10M4 14h16M12 18h8"/>'
    };
    return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">' + (paths[kind] || '') + '</svg>';
  }

  function siteFmtHTML(se) {
    const sizeOpts = ['12', '14', '16', '18', '20', '24', '32', '48'].map((px) =>
      '<option value="' + px + '">' + px + ' px</option>'
    ).join('');
    return '<div class="sitefmt" id="site-fmt" role="toolbar" aria-label="' + esc(t('Форматирование текста')) + '"' + (se.editMode ? '' : ' hidden') + '>' +
        '<div class="sitefmt__group">' +
          '<label class="sitefmt__lbl" for="fmt-block">' + esc(t('Стиль абзаца')) + '</label>' +
          '<select id="fmt-block" class="sitefmt__select" aria-label="' + esc(t('Стиль абзаца')) + '">' +
            '<option value="P">' + esc(t('Обычный текст')) + '</option>' +
            '<option value="H1">' + esc(t('Заголовок 1')) + '</option>' +
            '<option value="H2">' + esc(t('Заголовок 2')) + '</option>' +
            '<option value="H3">' + esc(t('Заголовок 3')) + '</option>' +
            '<option value="BLOCKQUOTE">' + esc(t('Цитата')) + '</option>' +
          '</select>' +
        '</div>' +
        '<div class="sitefmt__group">' +
          '<label class="sitefmt__lbl" for="fmt-size">' + esc(t('Размер шрифта')) + '</label>' +
          '<select id="fmt-size" class="sitefmt__select" aria-label="' + esc(t('Размер шрифта')) + '">' +
            '<option value="">' + esc(t('По умолчанию')) + '</option>' + sizeOpts +
          '</select>' +
        '</div>' +
        '<span class="sitefmt__sep"></span>' +
        '<div class="sitefmt__group sitefmt__group--btns">' +
          '<button type="button" class="sitefmt__btn" data-fmt-cmd="bold" title="' + esc(t('Жирный')) + '" aria-label="' + esc(t('Жирный')) + '"><b>B</b></button>' +
          '<button type="button" class="sitefmt__btn" data-fmt-cmd="italic" title="' + esc(t('Курсив')) + '" aria-label="' + esc(t('Курсив')) + '"><i>I</i></button>' +
          '<button type="button" class="sitefmt__btn" data-fmt-cmd="underline" title="' + esc(t('Подчёркнутый')) + '" aria-label="' + esc(t('Подчёркнутый')) + '"><u>U</u></button>' +
          '<button type="button" class="sitefmt__btn" data-fmt-cmd="strikeThrough" title="' + esc(t('Зачёркнутый')) + '" aria-label="' + esc(t('Зачёркнутый')) + '"><s>S</s></button>' +
        '</div>' +
        '<span class="sitefmt__sep"></span>' +
        '<label class="sitefmt__color" title="' + esc(t('Цвет текста')) + '">' +
          '<span class="sitefmt__color-a" aria-hidden="true">A</span>' +
          '<input type="color" id="fmt-color" value="#111111" aria-label="' + esc(t('Цвет текста')) + '">' +
        '</label>' +
        '<span class="sitefmt__sep"></span>' +
        '<div class="sitefmt__group sitefmt__group--btns">' +
          '<button type="button" class="sitefmt__btn" data-fmt-cmd="justifyLeft" title="' + esc(t('По левому краю')) + '" aria-label="' + esc(t('По левому краю')) + '">' + siteFmtIcon('left') + '</button>' +
          '<button type="button" class="sitefmt__btn" data-fmt-cmd="justifyCenter" title="' + esc(t('По центру')) + '" aria-label="' + esc(t('По центру')) + '">' + siteFmtIcon('center') + '</button>' +
          '<button type="button" class="sitefmt__btn" data-fmt-cmd="justifyRight" title="' + esc(t('По правому краю')) + '" aria-label="' + esc(t('По правому краю')) + '">' + siteFmtIcon('right') + '</button>' +
        '</div>' +
        '<span class="sitefmt__sep"></span>' +
        '<div class="sitefmt__group sitefmt__group--btns">' +
          '<button type="button" class="sitefmt__btn" id="fmt-link" title="' + esc(t('Изменить или добавить ссылку')) + '" aria-label="' + esc(t('Ссылка')) + '">' + icon('link', 14) + '<span class="sitefmt__btn-label">' + esc(t('Ссылка')) + '</span></button>' +
          '<button type="button" class="sitefmt__btn" id="fmt-image" title="' + esc(t('Вставить изображение')) + '" aria-label="' + esc(t('Вставить изображение')) + '">' + icon('imagePlus', 14) + '<span class="sitefmt__btn-label">' + esc(t('Картинка')) + '</span></button>' +
          '<button type="button" class="sitefmt__btn" id="fmt-block-add" title="' + esc(t('Вставить блок')) + '" aria-label="' + esc(t('Вставить блок')) + '">' + icon('plus', 14) + '<span class="sitefmt__btn-label">' + esc(t('Блок')) + '</span></button>' +
        '</div>' +
        '<span class="sitefmt__sep"></span>' +
        '<button type="button" class="sitefmt__btn sitefmt__btn--clear" id="fmt-clear" title="' + esc(t('Сбросить форматирование')) + '" aria-label="' + esc(t('Сбросить форматирование')) + '">' + icon('x', 13) + '<span>' + esc(t('Сбросить формат')) + '</span></button>' +
      '</div>';
  }

  function extractCommonBlockIds(source) {
    const ids = [];
    const re = /<!--\s*slc:block:([a-z0-9-]+):start\s*-->/g;
    let m;
    while ((m = re.exec(String(source || ''))) !== null) {
      if (ids.indexOf(m[1]) === -1) ids.push(m[1]);
    }
    return ids;
  }

  async function resolveCommonBlocksFor(source) {
    const ids = extractCommonBlockIds(source);
    if (!ids.length) return [];
    if (!state.blockDefsCache) {
      try {
        const res = await api('blocks');
        rememberBlockDefs(res);
      } catch (e) {
        state.blockDefsCache = {};
      }
    }
    const map = state.blockDefsCache || {};
    return ids.filter((id) => !!map[id]).map((id) => ({ id: id, name: map[id].name }));
  }

  function showCommonBlockNotice(se, blockId) {
    const block = (se.commonBlocks || []).find((b) => b.id === blockId);
    const name = block ? block.name : blockId;
    openModal({
      title: t('Это общий блок'),
      size: 'confirm',
      body: '<p class="modal__text">' + esc(t('Блок «{name}» повторяется на других страницах. Если изменить его здесь, изменится только эта страница. Чтобы обновить блок везде, откройте раздел «Общие блоки».', { name: name })) + '</p>',
      foot:
        '<button class="btn btn--ghost" type="button" data-modal-close>' + esc(t('Понятно')) + '</button>' +
        '<a class="btn btn--primary" id="block-notice-open" href="#/blocks/' + encodeURIComponent(blockId) + '">' + icon('copy', 15) + '<span>' + esc(t('Открыть в «Общие блоки»')) + '</span></a>',
      onMount(modal) {
        const link = modal.querySelector('#block-notice-open');
        if (link) link.addEventListener('click', () => closeModal());
      }
    });
  }

  async function renderSiteRoute(route, token) {
    state.shellMounted = false;
    closePopover();
    closeModal();
    app.className = '';
    app.innerHTML = '<div class="siteview siteview--loading"><div class="editor-loading">' + esc(t('Открываем страницу…')) + '</div></div>';
    let path = route.path || '';
    try {
      const pagesRes = await api('pages');
      if (state.viewToken !== token) return;
      const pages = pagesRes.pages || [];
      if (!path) {
        path = pages.some((p) => p.path === 'index.html') ? 'index.html' : (pages.length ? pages[0].path : '');
        if (!path) {
          renderSiteMessage(t('На сайте пока нет HTML-страниц'), t('Создайте первую страницу, чтобы редактировать её прямо на сайте.'), true);
          return;
        }
        const nh = hashForSite(path);
        state.currentHash = nh;
        state.route = { name: 'site', path: path };
        try { history.replaceState(null, '', nh); } catch (e) { /* ignore */ }
      }
      const file = await api('read', { params: { path: path } });
      if (state.viewToken !== token) return;
      if (file.kind !== 'html') {
        throw new ApiErr(t('Этот файл нельзя открыть в визуальном редакторе.'), 400);
      }
      const commonBlocks = await resolveCommonBlocksFor(file.content);
      if (state.viewToken !== token) return;
      const draft = readDraft(path);
      if (draft && draft.mode === 'visual' && isDraftRelevant(draft, file)) {
        askRestoreDraft(path, draft, (choice) => {
          if (state.viewToken !== token) return;
          if (choice === 'restore') {
            openSiteView(file, pages, draft.content, commonBlocks);
          } else {
            if (choice === 'discard') clearDraft(path);
            openSiteView(file, pages, null, commonBlocks);
          }
        });
        return;
      }
      if (draft && draft.mode === 'visual') clearDraft(path);
      openSiteView(file, pages, null, commonBlocks);
    } catch (err) {
      if (state.viewToken !== token) return;
      renderSiteMessage(t('Не удалось открыть страницу'), (err && err.message) || '', false, path);
    }
  }

  function renderSiteMessage(title, text, showCreate, path) {
    app.innerHTML =
      '<div class="siteview siteview--error">' +
        '<div class="sitefail">' +
          '<div class="sitefail__icon">' + icon('alert', 22) + '</div>' +
          '<div class="sitefail__title">' + esc(title) + '</div>' +
          (text ? '<div class="sitefail__text">' + esc(text) + (path ? '<br><code>' + esc(path) + '</code>' : '') + '</div>' : '') +
          '<div class="sitefail__actions">' +
            '<a class="btn btn--ghost" href="#/overview">' + icon('arrowLeft', 15) + '<span>' + esc(t('В админку')) + '</span></a>' +
            (showCreate ? '<button class="btn btn--primary" type="button" data-action="new-page">' + icon('plus', 15) + '<span>' + esc(t('Новая страница')) + '</span></button>' : '') +
          '</div>' +
        '</div>' +
      '</div>';
    localizeTree(app);
  }

  function markCommonBlockElements(doc, se) {
    const allowed = new Set((se && Array.isArray(se.commonBlocks) ? se.commonBlocks : []).map((b) => b.id));
    if (!allowed.size) return;
    const stack = [];
    const walk = (node) => {
      const kids = Array.from(node.childNodes);
      for (const child of kids) {
        if (child.nodeType === 8) {
          const v = String(child.nodeValue || '').trim();
          let m = v.match(/^slc:block:([a-z0-9-]+):start$/);
          if (m) { stack.push(m[1]); continue; }
          m = v.match(/^slc:block:([a-z0-9-]+):end$/);
          if (m) {
            const idx = stack.lastIndexOf(m[1]);
            if (idx !== -1) stack.splice(idx, 1);
          }
          continue;
        }
        if (child.nodeType === 1) {
          const active = stack.length ? stack[stack.length - 1] : '';
          if (allowed.has(active) && !child.hasAttribute('data-slc-inject')) {
            child.setAttribute('data-slc-block', active);
          }
          walk(child);
        }
      }
    };
    if (doc.body) walk(doc.body);
  }

  function buildSiteEditDoc(se) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(se.source, 'text/html');
    markCommonBlockElements(doc, se);
    const head = doc.head || doc.documentElement.insertBefore(doc.createElement('head'), doc.body || null);
    const meta = doc.createElement('meta');
    meta.setAttribute('http-equiv', 'Content-Security-Policy');
    meta.setAttribute('content', "script-src 'none'");
    meta.setAttribute('data-slc-inject', 'csp');
    head.insertBefore(meta, head.firstChild);
    let hasBase = false;
    doc.querySelectorAll('base').forEach((b) => { if (!b.hasAttribute('data-slc-inject')) hasBase = true; });
    if (!hasBase) {
      const base = doc.createElement('base');
      base.setAttribute('href', dirUrlOfFile(se.path));
      base.setAttribute('data-slc-inject', 'base');
      head.insertBefore(base, meta.nextSibling);
    }
    const st = doc.createElement('style');
    st.setAttribute('data-slc-inject', 'style');
    st.textContent = SITE_EDIT_CSS;
    head.appendChild(st);
    return (se.docType || '<!doctype html>') + '\n' + doc.documentElement.outerHTML;
  }

  function markSiteEditable(doc) {
    const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'IMG', 'PICTURE', 'VIDEO', 'AUDIO', 'IFRAME', 'CANVAS', 'INPUT', 'TEXTAREA', 'SELECT', 'OPTION', 'OPTGROUP', 'PRE', 'CODE', 'BUTTON', 'OBJECT', 'EMBED', 'META', 'LINK', 'HEAD', 'TITLE', 'BR', 'HR', 'SOURCE', 'TRACK', 'MAP', 'AREA']);
    const BLOCK_TAGS = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'LI', 'DT', 'DD', 'BLOCKQUOTE', 'FIGCAPTION', 'TD', 'TH', 'ADDRESS', 'LABEL', 'CAPTION', 'SUMMARY']);
    const TEXTISH = new Set(['DIV', 'SPAN', 'A', 'STRONG', 'EM', 'B', 'I', 'U', 'S', 'SMALL', 'MARK', 'SUP', 'SUB', 'TIME', 'ABBR', 'CITE', 'Q']);
    const INLINE_OK = new Set(['SPAN', 'A', 'STRONG', 'EM', 'B', 'I', 'U', 'S', 'SMALL', 'MARK', 'SUP', 'SUB', 'TIME', 'ABBR', 'CITE', 'Q', 'DEL', 'INS', 'BR', 'WBR', 'BDI', 'BDO']);
    const BAD_DESC = new Set(['DIV', 'P', 'UL', 'OL', 'LI', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'NAV', 'MAIN', 'ASIDE', 'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TD', 'TH', 'FORM', 'FIELDSET', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'FIGURE', 'FIGCAPTION', 'BLOCKQUOTE', 'DL', 'DT', 'DD', 'IMG', 'PICTURE', 'SVG', 'VIDEO', 'AUDIO', 'IFRAME', 'CANVAS', 'INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'PRE', 'CODE', 'OBJECT', 'EMBED', 'HR']);

    function hasBadDesc(el) {
      const all = el.querySelectorAll('*');
      for (let i = 0; i < all.length; i++) {
        const d = all[i];
        if (d.hasAttribute('data-slc-inject')) continue;
        if (BAD_DESC.has(d.tagName)) return true;
      }
      return false;
    }
    function mark(el) {
      el.setAttribute('data-slc-edit', '1');
    }
    function visit(parent) {
      const kids = Array.from(parent.children);
      for (const el of kids) {
        if (el.hasAttribute('data-slc-inject') || el.closest('[data-slc-edit]') || el.closest('[data-slc-block]')) continue;
        const tag = el.tagName;
        if (SKIP.has(tag)) continue;
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt) { visit(el); continue; }
        if (BLOCK_TAGS.has(tag)) {
          if (!hasBadDesc(el)) { mark(el); continue; }
          visit(el);
          continue;
        }
        if (TEXTISH.has(tag)) {
          let ok = true;
          const desc = el.querySelectorAll('*');
          for (const d of desc) {
            if (d.hasAttribute && d.hasAttribute('data-slc-inject')) continue;
            if (!INLINE_OK.has(d.tagName)) { ok = false; break; }
            if (d.tagName === 'A' && d.querySelector('img,svg,picture')) { ok = false; break; }
          }
          if (ok && el.tagName === 'A' && el.querySelector('img,svg,picture')) ok = false;
          if (ok) { mark(el); continue; }
        }
        visit(el);
      }
    }
    if (doc.body) visit(doc.body);
    doc.querySelectorAll('img').forEach((img) => {
      if (!img.closest('[data-slc-inject]') && !img.closest('[data-slc-block]')) img.setAttribute('data-slc-img', '1');
    });
  }

  function openSiteView(file, pages, draftContent, commonBlocks) {
    const rawSrc = String(file.content || '');
    const hasBom = rawSrc.charCodeAt(0) === 0xFEFF;
    const src = hasBom ? rawSrc.slice(1) : rawSrc;
    const dtMatch = src.match(/^\s*(<!doctype[^>]*>)/i);
    const se = {
      path: file.path,
      name: file.name,
      kind: file.kind,
      source: src,
      hasBom: hasBom,
      docType: dtMatch ? dtMatch[1] : '<!doctype html>',
      pages: pages || [],
      commonBlocks: Array.isArray(commonBlocks) ? commonBlocks : [],
      baseHash: file.hash || null,
      draftContent: typeof draftContent === 'string' ? draftContent : null,
      draftTimer: null,
      draftWarned: false,
      dirty: false,
      saving: false,
      ready: false,
      doc: null,
      hintHidden: siteHintHidden(),
      panelHidden: false,
      savedSerialized: undefined,
      ui: {}
    };
    state.siteEdit = se;
    app.innerHTML =
      '<div class="siteview' + (se.panelHidden ? ' is-chrome-hidden' : '') + '">' +
        siteChromeHTML(se) +
        '<iframe class="siteframe" id="site-frame" title="' + esc(t('Страница сайта')) + '"></iframe>' +
        '<button class="sitepanel-show" id="site-panel-show" type="button" title="' + esc(t('Показать верхнюю панель')) + '" aria-label="' + esc(t('Показать верхнюю панель')) + '"' + (se.panelHidden ? '' : ' hidden') + '>' + icon('chevronDown', 18) + '</button>' +
      '</div>';
    const iframe = $('#site-frame', app);
    se.ui.iframe = iframe;
    se.ui.panelShow = $('#site-panel-show', app);
    bindSiteChrome(se);
    if (se.ui.panelShow) se.ui.panelShow.addEventListener('click', () => setSitePanelHidden(se, false));
    iframe.addEventListener('load', () => {
      if (state.siteEdit !== se || se.ready) return;
      initSiteEdit(se);
    });
    localizeTree(app);
    updateSiteBar(se);
    updateSiteEditButton(se);
    updateSitePanelState(se);
    iframe.srcdoc = buildSiteEditDoc(se);
  }

  function sitePanelHidden() {
    try { return localStorage.getItem('slc.sitepanel') === '0'; } catch (e) { return false; }
  }

  async function hideSitePanel(se) {
    if (!se) return;
    if (se.dirty) {
      const choice = await askLeaveChanges();
      if (choice === 'cancel') return;
      if (choice === 'save') {
        const ok = await saveSiteEdit();
        if (!ok) return;
      } else if (choice === 'discard') {
        clearDraft(se.path);
        if (se.draftTimer) { clearTimeout(se.draftTimer); se.draftTimer = null; }
        se.dirty = false;
        updateSiteBar(se);
      }
    }
    if (se.draftTimer) { clearTimeout(se.draftTimer); se.draftTimer = null; }
    await waitWidgetServiceWorker();
    window.location.href = publicUrlForPage(se.path);
  }

  function setSitePanelHidden(se, hidden) {
    if (!se) return;
    se.panelHidden = !!hidden;
    updateSitePanelState(se);
  }

  async function logoutFromSite(se) {
    if (!se) return;
    if (se.dirty) {
      const choice = await askLeaveChanges();
      if (choice === 'cancel') return;
      if (choice === 'save') {
        const ok = await saveSiteEdit();
        if (!ok) return;
      } else if (choice === 'discard') {
        clearDraft(se.path);
        if (se.draftTimer) { clearTimeout(se.draftTimer); se.draftTimer = null; }
        se.dirty = false;
        updateSiteBar(se);
      }
    }
    if (se.draftTimer) { clearTimeout(se.draftTimer); se.draftTimer = null; }
    await doLogout(publicUrlForPage(se.path));
  }

  function updateSitePanelState(se) {
    if (!se || !se.ui) return;
    const view = app.querySelector('.siteview');
    if (view) view.classList.toggle('is-chrome-hidden', !!se.panelHidden);
    if (se.ui.panelShow) {
      se.ui.panelShow.hidden = !se.panelHidden;
      se.ui.panelShow.setAttribute('title', t('Показать верхнюю панель'));
      se.ui.panelShow.setAttribute('aria-label', t('Показать верхнюю панель'));
    }
    if (se.ui.panelHide) {
      se.ui.panelHide.setAttribute('title', t('Скрыть панель и открыть страницу сайта'));
      se.ui.panelHide.setAttribute('aria-label', t('Скрыть панель и открыть страницу сайта'));
    }
  }

  function resolveSiteLink(se, rawHref) {
    const href = String(rawHref || '').trim();
    if (!href) return null;
    if (href.charAt(0) === '#') return { hash: href };
    if (/^javascript:/i.test(href)) return null;
    if (/^(mailto:|tel:)/i.test(href)) return { external: true, href: href };
    let url = null;
    let root = null;
    try {
      const base = new URL(dirUrlOfFile(se.path), location.href);
      url = new URL(href, base);
      root = new URL(baseUrl(), location.href);
    } catch (e) {
      return null;
    }
    if (url.origin !== root.origin) return { external: true, href: url.href };
    const rootPath = root.pathname.endsWith('/') ? root.pathname : root.pathname + '/';
    if (url.pathname.indexOf(rootPath) !== 0) return { external: true, href: url.href };
    let rel = url.pathname.slice(rootPath.length);
    try { rel = rel.split('/').map((s) => decodeURIComponent(s)).join('/'); } catch (e) { /* ignore */ }
    rel = rel.replace(/\/{2,}/g, '/').replace(/^\/+/, '');
    const pages = se.pages || [];
    const hasPage = (p) => pages.some((it) => it.path === p);
    const candidates = [];
    if (!rel) {
      candidates.push('index.html');
    } else if (/\.html?$/i.test(rel)) {
      candidates.push(rel);
    } else {
      const clean = rel.replace(/\/+$/, '');
      if (!clean) candidates.push('index.html');
      else if (rel.endsWith('/')) candidates.push(clean + '/index.html', clean + '.html');
      else candidates.push(clean, clean + '.html', clean + '/index.html');
    }
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (c && hasPage(c)) return { page: c, hash: url.hash || '' };
    }
    return { external: true, href: url.href };
  }

  function siteScrollToHash(se, hash) {
    if (!se || !se.doc || !hash) return;
    let id = String(hash).replace(/^#/, '');
    if (!id) return;
    try { id = decodeURIComponent(id); } catch (e) { /* ignore */ }
    let el = null;
    try {
      el = se.doc.getElementById(id) || se.doc.querySelector('[name="' + id.replace(/["\\]/g, '\\$&') + '"]');
    } catch (e) { el = null; }
    if (el && typeof el.scrollIntoView === 'function') {
      try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      catch (e) { try { el.scrollIntoView(); } catch (e2) { /* ignore */ } }
    }
  }

  function hideSiteLinkTip(se) {
    const doc = se && se.doc;
    if (!doc) return;
    const tip = doc.getElementById('slc-link-tip');
    if (tip) tip.classList.remove('is-on');
  }

  function showSiteLinkTip(se, x, y) {
    const doc = se && se.doc;
    if (!doc || !doc.body) return;
    let tip = doc.getElementById('slc-link-tip');
    if (!tip) {
      tip = doc.createElement('div');
      tip.id = 'slc-link-tip';
      tip.className = 'slc-link-tip';
      tip.setAttribute('data-slc-inject', 'tip');
      tip.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(tip);
    }
    const label = t('Alt+клик: открыть ссылку в новой вкладке');
    if (tip.textContent !== label) tip.textContent = label;
    tip.classList.add('is-on');
    const vw = doc.documentElement ? doc.documentElement.clientWidth : 0;
    const vh = doc.documentElement ? doc.documentElement.clientHeight : 0;
    const tw = tip.offsetWidth || 0;
    const th = tip.offsetHeight || 0;
    let left = x + 12;
    let top = y + 18;
    if (vw && left + tw + 8 > vw) left = Math.max(8, x - tw - 12);
    if (vh && top + th + 8 > vh) top = Math.max(8, y - th - 12);
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
  }

  function siteHintHidden() {
    try { return localStorage.getItem('slc.sitehint') === '0'; } catch (e) { return false; }
  }

  function setSiteHintHidden(v) {
    try { localStorage.setItem('slc.sitehint', v ? '0' : '1'); } catch (e) { /* ignore */ }
  }

  function updateSiteHint(se) {
    if (!se || !se.ui) return;
    if (se.ui.hint) se.ui.hint.hidden = !!se.hintHidden;
    if (se.ui.hintBtn) se.ui.hintBtn.hidden = !se.hintHidden;
  }

  function siteChromeHTML(se) {
    const editOn = !!se.editMode;
    let options = (se.pages || []).map((p) => '<option value="' + esc(p.path) + '"' + (p.path === se.path ? ' selected' : '') + '>' + esc(p.path) + '</option>').join('');
    if (se.pages.every((p) => p.path !== se.path)) {
      options += '<option value="' + esc(se.path) + '" selected>' + esc(se.path) + '</option>';
    }
    return '<header class="sitebar">' +
        '<div class="sitebar__left">' +
          '<div class="brand sitebar__brand">' + markSvg(24) + '<span class="brand__name">StaticLite</span><span class="brand__tag">CMS</span></div>' +
          '<span class="sitebar__sep"></span>' +
          '<select class="select sitebar__select" id="site-page" data-raw aria-label="' + esc(t('Страница сайта')) + '">' + options + '</select>' +
          '<span class="edstate" id="site-state"></span>' +
        '</div>' +
        '<div class="sitebar__actions">' +
          '<button class="btn btn--icon btn--sm sitebar__btn" id="site-undo" type="button" title="' + esc(t('Отменить')) + '" aria-label="' + esc(t('Отменить')) + '">' + icon('undo', 16) + '</button>' +
          '<button class="btn btn--icon btn--sm sitebar__btn" id="site-redo" type="button" title="' + esc(t('Повторить действие')) + '" aria-label="' + esc(t('Повторить действие')) + '">' + icon('redo', 16) + '</button>' +
          '<button class="btn btn--sm sitebar__btn" id="site-code" type="button" data-action="site-code" title="' + esc(t('Редактор кода')) + '">' + icon('code', 15) + '<span class="btn__label--opt">' + esc(t('Код')) + '</span></button>' +
          '<button class="btn btn--sm sitebar__btn" id="site-meta" type="button" title="' + esc(t('Метатеги страницы (title, description, canonical, Open Graph)')) + '">' + icon('meta', 15) + '<span class="btn__label--opt">' + esc(t('Метатеги')) + '</span></button>' +
          '<button class="btn btn--sm sitebar__btn" id="site-back" type="button" data-action="site-back" title="' + esc(t('В админку')) + '">' + icon('arrowLeft', 15) + '<span class="btn__label--opt">' + esc(t('В админку')) + '</span></button>' +
          '<button class="btn btn--sm btn--primary" id="site-save" type="button" title="' + esc(t('Сохранить (Ctrl+S)')) + '">' + icon('save', 15) + '<span>' + esc(t('Сохранить')) + '</span></button>' +
          '<button class="btn btn--sm sitebar__btn' + (editOn ? ' is-on' : '') + '" id="site-edit" type="button" title="' + esc(t(editOn ? 'Закрыть панель без редактирования' : 'Редактировать текст и изображения')) + '">' + icon('edit', 15) + '<span>' + esc(t(editOn ? 'Закрыть' : 'Редактировать')) + '</span></button>' +
          '<button class="btn btn--icon btn--sm sitebar__btn" id="site-hint-btn" type="button" title="' + esc(t('Показать подсказку')) + '" aria-label="' + esc(t('Показать подсказку')) + '"' + (se.hintHidden ? '' : ' hidden') + '>' + icon('info', 16) + '</button>' +
          '<a class="btn btn--icon btn--sm sitebar__btn" id="site-real" target="_blank" rel="noopener" title="' + esc(t('Открыть оригинал в новой вкладке')) + '" aria-label="' + esc(t('Открыть оригинал в новой вкладке')) + '">' + icon('external', 16) + '</a>' +
          '<button class="btn btn--icon btn--sm sitebar__btn" id="site-logout" type="button" title="' + esc(t('Выйти из панели')) + '" aria-label="' + esc(t('Выйти из панели')) + '">' + icon('logout', 16) + '</button>' +
          '<button class="btn btn--icon btn--sm sitebar__btn" id="site-panel-hide" type="button" title="' + esc(t('Скрыть панель и открыть страницу сайта')) + '" aria-label="' + esc(t('Скрыть панель и открыть страницу сайта')) + '">' + icon('chevronUp', 16) + '</button>' +
        '</div>' +
      '</header>' +
      siteFmtHTML(se) +
      '<div class="sitehint"' + (se.hintHidden ? ' hidden' : '') + '>' + icon('info', 14) + '<span>' + esc(t(editOn ? 'Нажмите на текст страницы, чтобы изменить его. Enter: новая строка, Ctrl+S: сохранить, Alt+клик по ссылке: открыть её в новой вкладке.' : 'Нажмите «Редактировать», чтобы менять текст и изображения на странице.')) + '</span><button type="button" class="sitehint__close" id="site-hint-close" title="' + esc(t('Скрыть подсказку')) + '" aria-label="' + esc(t('Скрыть подсказку')) + '">' + icon('x', 13) + '</button></div>' +
      (se.commonBlocks && se.commonBlocks.length
        ? '<div class="siteblocks" id="site-blocks">' + icon('copy', 14) +
            '<div class="siteblocks__text"><strong>' + esc(t('Общие блоки на странице:')) + '</strong> ' +
              se.commonBlocks.map((b) => '<a class="siteblocks__link" href="#/blocks/' + esc(encodeURIComponent(b.id)) + '">' + esc(b.name) + '</a>').join(' ') +
              ' <span class="siteblocks__hint">' + esc(t('правьте в разделе «Общие блоки», чтобы изменения применились ко всем страницам.')) + '</span>' +
            '</div>' +
          '</div>'
        : '');
  }

  function bindSiteChrome(se) {
    const pageSel = $('#site-page', app);
    se.ui.pageSelect = pageSel;
    se.ui.editBtn = $('#site-edit', app);
    if (se.ui.editBtn) se.ui.editBtn.addEventListener('click', () => setSiteEditMode(se, !se.editMode));
    se.ui.metaBtn = $('#site-meta', app);
    if (se.ui.metaBtn) se.ui.metaBtn.addEventListener('click', () => openSiteMetaModal(se));
    se.ui.stateEl = $('#site-state', app);
    se.ui.saveBtn = $('#site-save', app);
    se.ui.undoBtn = $('#site-undo', app);
    se.ui.redoBtn = $('#site-redo', app);
    se.ui.realLink = $('#site-real', app);
    se.ui.logoutBtn = $('#site-logout', app);
    if (se.ui.logoutBtn) se.ui.logoutBtn.addEventListener('click', () => logoutFromSite(se));
    se.ui.panelHide = $('#site-panel-hide', app);
    if (se.ui.panelHide) se.ui.panelHide.addEventListener('click', () => hideSitePanel(se));
    se.ui.hint = $('.sitehint', app);
    se.ui.hintBtn = $('#site-hint-btn', app);
    se.ui.hintClose = $('#site-hint-close', app);
    if (se.ui.hintClose) se.ui.hintClose.addEventListener('click', () => {
      se.hintHidden = true;
      setSiteHintHidden(true);
      updateSiteHint(se);
    });
    if (se.ui.hintBtn) se.ui.hintBtn.addEventListener('click', () => {
      se.hintHidden = false;
      setSiteHintHidden(false);
      updateSiteHint(se);
    });
    updateSiteHint(se);
    bindSiteFmt(se);
    pageSel.addEventListener('change', () => {
      const np = pageSel.value;
      if (!np || np === se.path) return;
      navigate(hashForSite(np));
    });
    se.ui.saveBtn.addEventListener('click', () => saveSiteEdit());
    se.ui.undoBtn.addEventListener('click', () => siteUndo(se));
    se.ui.redoBtn.addEventListener('click', () => siteRedo(se));
  }

  function bindSiteFmt(se) {
    const fmt = $('#site-fmt', app);
    if (!fmt) return;
    se.ui.fmt = fmt;
    se.ui.fmtBlock = $('#fmt-block', fmt);
    se.ui.fmtSize = $('#fmt-size', fmt);
    se.ui.fmtColor = $('#fmt-color', fmt);
    se.ui.fmtClear = $('#fmt-clear', fmt);
    se.ui.fmtLink = $('#fmt-link', fmt);
    se.ui.fmtImage = $('#fmt-image', fmt);
    se.ui.fmtBlockAdd = $('#fmt-block-add', fmt);
    const preventBlur = (e) => { e.preventDefault(); };
    fmt.querySelectorAll('[data-fmt-cmd]').forEach((btn) => {
      btn.addEventListener('mousedown', preventBlur);
      btn.addEventListener('click', () => runSiteFormat(se, btn.dataset.fmtCmd));
    });
    if (se.ui.fmtClear) {
      se.ui.fmtClear.addEventListener('mousedown', preventBlur);
      se.ui.fmtClear.addEventListener('click', () => runSiteFormat(se, 'removeFormat'));
    }
    if (se.ui.fmtLink) {
      se.ui.fmtLink.addEventListener('mousedown', preventBlur);
      se.ui.fmtLink.addEventListener('click', () => openSiteLinkModal(se));
    }
    if (se.ui.fmtImage) {
      se.ui.fmtImage.addEventListener('mousedown', preventBlur);
      se.ui.fmtImage.addEventListener('click', () => openInsertImageModal(se));
    }
    if (se.ui.fmtBlockAdd) {
      se.ui.fmtBlockAdd.addEventListener('mousedown', preventBlur);
      se.ui.fmtBlockAdd.addEventListener('click', () => openInsertBlockModal(se));
    }
    if (se.ui.fmtBlock) {
      se.ui.fmtBlock.addEventListener('change', () => {
        runSiteFormat(se, 'formatBlock', se.ui.fmtBlock.value || 'P');
      });
    }
    if (se.ui.fmtSize) {
      se.ui.fmtSize.addEventListener('change', () => {
        const px = parseInt(se.ui.fmtSize.value, 10);
        if (Number.isFinite(px) && px > 0) runSiteFormat(se, 'fontSizePx', px);
        se.ui.fmtSize.value = '';
      });
    }
    if (se.ui.fmtColor) {
      se.ui.fmtColor.addEventListener('mousedown', (e) => e.stopPropagation());
      se.ui.fmtColor.addEventListener('input', () => {
        runSiteFormat(se, 'foreColor', se.ui.fmtColor.value);
      });
    }
    updateSiteFmtState(se);
  }

  function saveSiteSelection(se) {
    if (!se || !se.doc) return;
    try {
      const win = se.ui.iframe.contentWindow;
      const sel = win && win.getSelection ? win.getSelection() : null;
      if (sel && sel.rangeCount) {
        const r = sel.getRangeAt(0);
        if (r.startContainer && se.doc.body.contains(r.startContainer)) se._range = r.cloneRange();
      }
    } catch (e) { /* ignore */ }
  }

  function restoreSiteSelection(se) {
    if (!se || !se.doc || !se._range) return false;
    try {
      const win = se.ui.iframe.contentWindow;
      if (!win) return false;
      win.focus();
      const sel = win.getSelection();
      sel.removeAllRanges();
      sel.addRange(se._range);
      return true;
    } catch (e) {
      return false;
    }
  }

  function updateSiteFmtState(se) {
    if (!se || !se.ui || !se.ui.fmt) return;
    const fmt = se.ui.fmt;
    const on = !!se.editMode && !!se.doc;
    fmt.hidden = !on;
    if (!on) return;
    const doc = se.doc;
    const active = {};
    ['bold', 'italic', 'underline', 'strikeThrough'].forEach((cmd) => {
      try { active[cmd] = !!doc.queryCommandState(cmd); } catch (e) { active[cmd] = false; }
    });
    let block = 'P';
    let align = 'left';
    try {
      let node = null;
      const win = se.ui.iframe.contentWindow;
      const sel = win && win.getSelection ? win.getSelection() : null;
      if (sel && sel.rangeCount) node = sel.anchorNode;
      if (node && node.nodeType === 3) node = node.parentElement;
      const b = node && node.closest ? node.closest('h1,h2,h3,h4,h5,h6,p,blockquote,li,div,td,th') : null;
      if (b) {
        const tag = b.tagName.toUpperCase();
        if (['H1', 'H2', 'H3', 'P', 'BLOCKQUOTE'].indexOf(tag) !== -1) block = tag;
        let ta = '';
        try { ta = String(win.getComputedStyle(b).textAlign || ''); } catch (e) { ta = ''; }
        if (/center/i.test(ta)) align = 'center';
        else if (/right/i.test(ta)) align = 'right';
      }
    } catch (e) { /* ignore */ }
    active.justifyLeft = align === 'left';
    active.justifyCenter = align === 'center';
    active.justifyRight = align === 'right';
    fmt.querySelectorAll('[data-fmt-cmd]').forEach((btn) => {
      btn.classList.toggle('is-active', !!active[btn.dataset.fmtCmd]);
    });
    if (se.ui.fmtBlock) {
      if (!se.ui.fmtBlock.querySelector('option[value="' + block + '"]')) block = 'P';
      se.ui.fmtBlock.value = block;
    }
    if (se.ui.fmtLink) {
      let inLink = false;
      try {
        const win = se.ui.iframe.contentWindow;
        const sel = win && win.getSelection ? win.getSelection() : null;
        let node = sel && sel.rangeCount ? sel.anchorNode : null;
        if (node && node.nodeType === 3) node = node.parentElement;
        inLink = !!(node && node.closest && node.closest('a[href]'));
      } catch (e) { inLink = false; }
      se.ui.fmtLink.classList.toggle('is-active', inLink);
    }
  }

  function normalizeSiteEditable(se) {
    if (!se || !se.doc) return;
    markSiteEditable(se.doc);
    if (se.editMode) {
      se.doc.querySelectorAll('[data-slc-edit]').forEach((el) => {
        if (el.getAttribute('contenteditable') !== 'true') el.setAttribute('contenteditable', 'true');
        if (el.getAttribute('spellcheck') !== 'false') el.setAttribute('spellcheck', 'false');
      });
    }
  }

  function applySiteFontSize(se, px) {
    if (!se || !se.doc || !Number.isFinite(px) || px < 8 || px > 96) return;
    const doc = se.doc;
    doc.execCommand('styleWithCSS', false, true);
    const before = new Set();
    doc.querySelectorAll('[style]').forEach((el) => {
      if (/xxx-large/i.test(String(el.style.fontSize || ''))) before.add(el);
    });
    doc.execCommand('fontSize', false, '7');
    doc.querySelectorAll('font[size="7"]').forEach((f) => {
      const span = doc.createElement('span');
      const oldStyle = f.getAttribute('style');
      span.setAttribute('style', (oldStyle ? oldStyle + ';' : '') + 'font-size:' + px + 'px');
      while (f.firstChild) span.appendChild(f.firstChild);
      f.replaceWith(span);
    });
    doc.querySelectorAll('[style]').forEach((el) => {
      if (before.has(el)) return;
      const fs = el.style && el.style.fontSize;
      if (fs && /xxx-large/i.test(fs)) el.style.fontSize = px + 'px';
    });
  }

  function runSiteFormat(se, cmd, value) {
    if (!se || !se.doc || !se.editMode) return;
    const doc = se.doc;
    siteFlushHistory(se);
    siteNavCommit(se);
    restoreSiteSelection(se);
    try {
      if (cmd === 'formatBlock') {
        const body = doc.body;
        const marks = Array.from(doc.querySelectorAll('[data-slc-edit]'));
        marks.forEach((el) => {
          el.removeAttribute('contenteditable');
          el.removeAttribute('spellcheck');
        });
        const beforeBlocks = new Set(doc.querySelectorAll('p,h1,h2,h3,h4,h5,h6,blockquote'));
        body.setAttribute('contenteditable', 'true');
        doc.execCommand('styleWithCSS', false, false);
        doc.execCommand('formatBlock', false, String(value || 'P'));
        body.removeAttribute('contenteditable');
        doc.querySelectorAll('p,h1,h2,h3,h4,h5,h6,blockquote').forEach((el) => {
          if (beforeBlocks.has(el)) return;
          if (!el.textContent.replace(/\u00a0/g, ' ').trim() && !el.querySelector('img,svg,video,audio,iframe,hr,br')) el.remove();
        });
        normalizeSiteEditable(se);
      } else if (cmd === 'fontSizePx') {
        applySiteFontSize(se, Number(value));
      } else if (cmd === 'foreColor') {
        doc.execCommand('styleWithCSS', false, true);
        doc.execCommand('foreColor', false, value);
      } else if (cmd === 'justifyLeft' || cmd === 'justifyCenter' || cmd === 'justifyRight') {
        const body = doc.body;
        const marks = Array.from(doc.querySelectorAll('[data-slc-edit]'));
        marks.forEach((el) => {
          el.removeAttribute('contenteditable');
          el.removeAttribute('spellcheck');
        });
        body.setAttribute('contenteditable', 'true');
        doc.execCommand('styleWithCSS', false, true);
        doc.execCommand(cmd, false, null);
        body.removeAttribute('contenteditable');
        normalizeSiteEditable(se);
      } else {
        doc.execCommand('styleWithCSS', false, false);
        doc.execCommand(cmd, false, null);
      }
    } catch (e) { /* ignore */ }
    if (se.doc) {
      se.doc.querySelectorAll('[style]').forEach((el) => {
        if (!String(el.getAttribute('style') || '').trim()) el.removeAttribute('style');
      });
    }
    se.dirty = true;
    updateSiteBar(se);
    saveSiteSelection(se);
    updateSiteFmtState(se);
    siteNavCommit(se);
  }

  function siteRangeInBody(se, range) {
    if (!se || !se.doc || !range) return false;
    try {
      return se.doc.body.contains(range.startContainer) && se.doc.body.contains(range.endContainer);
    } catch (e) {
      return false;
    }
  }

  function siteEditableAncestor(node) {
    if (!node) return null;
    const el = node.nodeType === 3 ? node.parentElement : node;
    return el && el.closest ? el.closest('[data-slc-edit]') : null;
  }

  function siteCurrentRange(se) {
    if (!se || !se.doc) return null;
    if (se._range && siteRangeInBody(se, se._range)) return se._range.cloneRange();
    try {
      const win = se.ui && se.ui.iframe ? se.ui.iframe.contentWindow : null;
      const sel = win && win.getSelection ? win.getSelection() : null;
      if (sel && sel.rangeCount) {
        const r = sel.getRangeAt(0);
        if (siteRangeInBody(se, r)) return r.cloneRange();
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  function siteFindLinkFromRange(se, range) {
    if (!se || !se.doc || !range) return null;
    const startEl = range.startContainer.nodeType === 3 ? range.startContainer.parentElement : range.startContainer;
    const a = startEl && startEl.closest ? startEl.closest('a[href]') : null;
    if (!a || !se.doc.body.contains(a)) return null;
    try {
      if (!a.contains(range.endContainer)) return null;
    } catch (e) {
      return null;
    }
    return a;
  }

  function sitePlaceCaretAfter(se, node) {
    if (!se || !se.doc || !node) return;
    try {
      const doc = se.doc;
      const win = se.ui.iframe.contentWindow;
      const range = doc.createRange();
      range.setStartAfter(node);
      range.collapse(true);
      if (win && win.focus) win.focus();
      const sel = win && win.getSelection ? win.getSelection() : null;
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
      se._range = range.cloneRange();
    } catch (e) {
      se._range = null;
    }
  }

  function siteSelectContents(se, node) {
    if (!se || !se.doc || !node) return;
    try {
      const doc = se.doc;
      const win = se.ui.iframe.contentWindow;
      const range = doc.createRange();
      range.selectNodeContents(node);
      if (win && win.focus) win.focus();
      const sel = win && win.getSelection ? win.getSelection() : null;
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
      se._range = range.cloneRange();
    } catch (e) {
      se._range = null;
    }
  }

  const SITE_META_FIELDS = [
    { key: 'title', kind: 'title', label: 'Title (заголовок страницы)', hint: 'Заголовок вкладки и сниппета в поиске. Рекомендуется до 60 символов.', required: true },
    { key: 'description', kind: 'meta', attr: 'name', meta: 'description', label: 'Description (описание)', multiline: true, hint: 'Описание страницы для поиска и соцсетей. Рекомендуется до 160 символов.' },
    { key: 'canonical', kind: 'canonical', label: 'Canonical URL', rawLabel: true, mono: true, placeholder: 'https://example.ru/page/', hint: 'Канонический адрес страницы: полный URL или путь от корня сайта.' },
    { key: 'robots', kind: 'meta', attr: 'name', meta: 'robots', label: 'Robots (индексация)', placeholder: 'index, follow', hint: 'Например: index, follow или noindex, nofollow.' },
    { key: 'ogType', kind: 'meta', attr: 'property', meta: 'og:type', label: 'og:type', rawLabel: true, placeholder: 'website' },
    { key: 'ogTitle', kind: 'meta', attr: 'property', meta: 'og:title', label: 'og:title', rawLabel: true },
    { key: 'ogDescription', kind: 'meta', attr: 'property', meta: 'og:description', label: 'og:description', rawLabel: true, multiline: true },
    { key: 'ogUrl', kind: 'meta', attr: 'property', meta: 'og:url', label: 'og:url', rawLabel: true, mono: true, placeholder: 'https://example.ru/page/' },
    { key: 'ogImage', kind: 'meta', attr: 'property', meta: 'og:image', label: 'og:image', rawLabel: true, mono: true, placeholder: 'https://example.ru/og-cover.jpg' },
    { key: 'twitterCard', kind: 'meta', attr: 'name', meta: 'twitter:card', label: 'twitter:card', rawLabel: true, placeholder: 'summary_large_image' },
    { key: 'twitterTitle', kind: 'meta', attr: 'name', meta: 'twitter:title', label: 'twitter:title', rawLabel: true },
    { key: 'twitterDescription', kind: 'meta', attr: 'name', meta: 'twitter:description', label: 'twitter:description', rawLabel: true, multiline: true },
    { key: 'twitterImage', kind: 'meta', attr: 'name', meta: 'twitter:image', label: 'twitter:image', rawLabel: true, mono: true, placeholder: 'https://example.ru/og-cover.jpg' }
  ];

  function siteFindMetaEl(doc, attr, key) {
    if (!doc || !doc.head) return null;
    const want = String(key || '').trim().toLowerCase();
    if (!want) return null;
    const alt = attr === 'property' ? 'name' : 'property';
    const list = doc.head.querySelectorAll('meta');
    for (let i = 0; i < list.length; i++) {
      const el = list[i];
      if (el.hasAttribute('data-slc-inject')) continue;
      if (String(el.getAttribute(attr) || '').trim().toLowerCase() === want) return el;
      if (String(el.getAttribute(alt) || '').trim().toLowerCase() === want) return el;
    }
    return null;
  }

  function siteFindCanonicalEl(doc) {
    if (!doc || !doc.head) return null;
    const list = doc.head.querySelectorAll('link[rel]');
    for (let i = 0; i < list.length; i++) {
      const el = list[i];
      if (el.hasAttribute('data-slc-inject')) continue;
      const rels = String(el.getAttribute('rel') || '').toLowerCase().split(/\s+/);
      if (rels.indexOf('canonical') !== -1) return el;
    }
    return null;
  }

  function siteReadMetaFromDoc(doc) {
    const out = {};
    if (!doc || !doc.head) return out;
    SITE_META_FIELDS.forEach((f) => {
      let el = null;
      if (f.kind === 'title') el = doc.head.querySelector('title');
      else if (f.kind === 'canonical') el = siteFindCanonicalEl(doc);
      else el = siteFindMetaEl(doc, f.attr, f.meta);
      if (!el) {
        out[f.key] = '';
        return;
      }
      out[f.key] = f.kind === 'title'
        ? String(el.textContent || '')
        : String(el.getAttribute(f.kind === 'canonical' ? 'href' : 'content') || '');
    });
    return out;
  }

  function siteWriteMetaToDoc(doc, values) {
    if (!doc) return;
    let head = doc.head;
    if (!head) {
      head = doc.createElement('head');
      doc.documentElement.insertBefore(head, doc.documentElement.firstChild || null);
    }
    SITE_META_FIELDS.forEach((f) => {
      const raw = values && values[f.key] !== undefined ? values[f.key] : '';
      if (f.kind === 'title') {
        const value = String(raw).replace(/\s+/g, ' ').trim();
        let el = head.querySelector('title');
        if (!el) {
          el = doc.createElement('title');
          head.appendChild(el);
        }
        el.textContent = value;
        return;
      }
      const value = f.kind === 'canonical' ? String(raw).trim() : String(raw).replace(/\s+/g, ' ').trim();
      if (f.kind === 'canonical') {
        let el = siteFindCanonicalEl(doc);
        if (!value) {
          if (el) el.remove();
          return;
        }
        if (!el) {
          el = doc.createElement('link');
          el.setAttribute('rel', 'canonical');
          head.appendChild(el);
        }
        el.setAttribute('href', value);
        return;
      }
      let el = siteFindMetaEl(doc, f.attr, f.meta);
      if (!value) {
        if (el) el.remove();
        return;
      }
      if (!el) {
        el = doc.createElement('meta');
        el.setAttribute(f.attr, f.meta);
        head.appendChild(el);
      }
      el.setAttribute('content', value);
    });
  }

  function siteMetaFieldsHTML(cur) {
    const groups = [
      { title: t('Основное'), keys: ['title', 'description', 'canonical', 'robots'] },
      { title: 'Open Graph', keys: ['ogType', 'ogTitle', 'ogDescription', 'ogUrl', 'ogImage'] },
      { title: 'Twitter Card', keys: ['twitterCard', 'twitterTitle', 'twitterDescription', 'twitterImage'] }
    ];
    const byKey = {};
    SITE_META_FIELDS.forEach((f) => { byKey[f.key] = f; });
    return groups.map((g) => '<div class="meta__group">' +
        '<div class="meta__group-title">' + esc(g.title) + '</div>' +
        g.keys.map((k) => {
          const f = byKey[k];
          if (!f) return '';
          const id = 'site-meta-' + f.key;
          const val = cur[f.key] || '';
          const label = f.rawLabel ? f.label : t(f.label);
          const ph = f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '';
          const control = f.multiline
            ? '<textarea id="' + id + '" name="' + f.key + '" class="input meta__textarea" rows="2" autocomplete="off" spellcheck="true"' + ph + '>' + esc(val) + '</textarea>'
            : '<input id="' + id + '" name="' + f.key + '" class="input' + (f.mono ? ' input--mono' : '') + '" type="text" value="' + esc(val) + '" autocomplete="off" spellcheck="false"' + ph + '>';
          return '<div class="field meta__field">' +
              '<label for="' + id + '">' + esc(label) + (f.required ? ' <span class="passport__req">*</span>' : '') + '</label>' +
              control +
              (f.hint ? '<div class="field__hint">' + esc(t(f.hint)) + '</div>' : '') +
            '</div>';
        }).join('') +
      '</div>').join('');
  }

  function openSiteMetaModal(se) {
    if (!se || !se.doc || !se.doc.head) return;
    const cur = siteReadMetaFromDoc(se.doc);
    if (!String(cur.twitterTitle || '').trim()) cur.twitterTitle = cur.ogTitle || cur.title || '';
    if (!String(cur.twitterDescription || '').trim()) cur.twitterDescription = cur.ogDescription || cur.description || '';
    if (!String(cur.twitterImage || '').trim()) cur.twitterImage = cur.ogImage || '';
    if (!String(cur.twitterCard || '').trim()) cur.twitterCard = String(cur.twitterImage || '').trim() ? 'summary_large_image' : 'summary';
    openModal({
      title: t('Метатеги страницы'),
      subtitle: t('Изменения применятся к странице. После закрытия окна нажмите «Сохранить».'),
      size: 'wide',
      body: '<form id="site-meta-form" novalidate>' + siteMetaFieldsHTML(cur) + '<div class="field__error" id="site-meta-err" hidden></div></form>',
      foot:
        '<button class="btn btn--ghost" type="button" data-modal-close>' + esc(t('Отмена')) + '</button>' +
        '<button class="btn btn--primary" type="submit" form="site-meta-form" id="site-meta-apply">' + esc(t('Применить')) + '</button>',
      onMount(modal) {
        const form = modal.querySelector('#site-meta-form');
        const errEl = modal.querySelector('#site-meta-err');
        const showErr = (msg, key) => {
          errEl.hidden = false;
          errEl.textContent = t(msg);
          try { errEl.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ }
          if (key) {
            const field = modal.querySelector('#site-meta-' + key);
            if (field) field.focus();
          }
        };
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const values = {};
          SITE_META_FIELDS.forEach((f) => {
            const el = form.elements[f.key];
            values[f.key] = el ? el.value : '';
          });
          if (!values.title.replace(/\s+/g, ' ').trim()) { showErr('Укажите title страницы.', 'title'); return; }
          const canon = values.canonical.trim();
          if (canon) {
            if (/\s/.test(canon)) { showErr('Canonical URL не должен содержать пробелы.', 'canonical'); return; }
            if (!/^(https?:\/\/[^\s]+|\/[^\s]*)$/i.test(canon)) {
              showErr('Укажите полный URL (https://...) или путь от корня сайта (/...).', 'canonical');
              return;
            }
          }
          const urlKeys = ['ogUrl', 'ogImage', 'twitterImage'];
          for (let i = 0; i < urlKeys.length; i++) {
            const k = urlKeys[i];
            if (values[k].trim() && /\s/.test(values[k].trim())) { showErr('URL не должен содержать пробелы.', k); return; }
          }
          siteFlushHistory(se);
          siteNavCommit(se);
          const before = serializeSiteEdit(se);
          siteWriteMetaToDoc(se.doc, values);
          const after = serializeSiteEdit(se);
          if (after === before) {
            closeModal();
            toast(t('Изменений нет.'), 'info');
            return;
          }
          se.dirty = true;
          updateSiteBar(se);
          siteNavCommit(se);
          closeModal();
          toast(t('Метатеги изменены. Не забудьте сохранить страницу.'), 'success');
        });
        const titleInput = modal.querySelector('#site-meta-title');
        if (titleInput) { titleInput.focus(); titleInput.select(); }
      }
    });
  }

  function openSiteLinkModal(se) {
    if (!se || !se.doc || !se.editMode) return;
    saveSiteSelection(se);
    const range = siteCurrentRange(se);
    const existing = siteFindLinkFromRange(se, range);
    const origText = existing ? String(existing.textContent || '').replace(/\s+/g, ' ').trim() : (range && !range.collapsed ? range.toString().replace(/\s+/g, ' ').trim() : '');
    const origHref = existing ? (existing.getAttribute('href') || '') : '';
    const origBlank = existing ? ((existing.getAttribute('target') || '').toLowerCase() === '_blank') : false;
    const hasMedia = !!(existing && existing.querySelector('img,svg,picture'));
    openModal({
      title: existing ? 'Изменить ссылку' : 'Добавить ссылку',
      body:
        '<form id="site-link-form" novalidate>' +
          '<div class="field"><label for="site-link-text">' + esc(t('Текст ссылки')) + '</label><input id="site-link-text" class="input" value="' + esc(origText) + '" placeholder="' + esc(t('Например, Оставить заявку')) + '" autocomplete="off"' + (hasMedia ? ' disabled' : '') + '></div>' +
          '<div class="field"><label for="site-link-url">' + esc(t('Адрес ссылки (URL)')) + '</label><input id="site-link-url" class="input input--mono" value="' + esc(origHref) + '" placeholder="' + esc(t('/uslugi/ или https://...')) + '" autocomplete="off" spellcheck="false"></div>' +
          '<label class="check"><input type="checkbox" id="site-link-blank"' + (origBlank ? ' checked' : '') + '><span>' + esc(t('Открыть в новой вкладке')) + '</span></label>' +
          '<div class="field__hint" style="margin-top:8px">' + esc(t('Можно указать относительный путь, страницу сайта, якорь или полный адрес. Для телефона и почты — tel: и mailto:.')) + '</div>' +
          (hasMedia ? '<div class="field__hint">' + esc(t('Ссылка содержит изображение: её текст меняется в коде. Здесь можно изменить адрес.')) + '</div>' : '') +
          '<div class="field__error" id="site-link-err" hidden style="margin-top:8px"></div>' +
        '</form>',
      foot:
        (existing ? '<button class="btn btn--danger-quiet" type="button" id="site-link-remove">' + esc(t('Убрать ссылку')) + '</button>' : '') +
        '<button class="btn btn--ghost" type="button" data-modal-close>' + esc(t('Отмена')) + '</button>' +
        '<button class="btn btn--primary" type="submit" form="site-link-form" id="site-link-apply">' + esc(t('Применить')) + '</button>',
      onMount(modal) {
        const form = modal.querySelector('#site-link-form');
        const textInput = modal.querySelector('#site-link-text');
        const urlInput = modal.querySelector('#site-link-url');
        const blankInput = modal.querySelector('#site-link-blank');
        const errEl = modal.querySelector('#site-link-err');
        const showErr = (msg) => {
          errEl.hidden = false;
          errEl.textContent = t(msg);
          errEl.scrollIntoView({ block: 'nearest' });
        };

        const applyAttrs = (a, url, blank) => {
          a.setAttribute('href', url);
          if (blank) {
            a.setAttribute('target', '_blank');
            const tokens = (a.getAttribute('rel') || '').split(/\s+/).filter(Boolean);
            if (tokens.indexOf('noopener') === -1) tokens.push('noopener');
            if (tokens.indexOf('noreferrer') === -1) tokens.push('noreferrer');
            a.setAttribute('rel', tokens.join(' '));
          } else {
            a.removeAttribute('target');
            const tokens = (a.getAttribute('rel') || '').split(/\s+/).filter((x) => x && x !== 'noopener' && x !== 'noreferrer');
            if (tokens.length) a.setAttribute('rel', tokens.join(' '));
            else a.removeAttribute('rel');
          }
        };

        const finish = (node, message) => {
          closeModal();
          normalizeSiteEditable(se);
          se.dirty = true;
          updateSiteBar(se);
          if (node) sitePlaceCaretAfter(se, node);
          siteNavCommit(se);
          updateSiteFmtState(se);
          toast(t(message), 'success');
        };

        const removeLink = () => {
          if (!existing) return;
          siteFlushHistory(se);
          siteNavCommit(se);
          const parent = existing.parentNode;
          if (parent) {
            while (existing.firstChild) parent.insertBefore(existing.firstChild, existing);
            parent.removeChild(existing);
          }
          finish(null, 'Ссылка удалена. Не забудьте сохранить страницу.');
        };

        const applyLink = () => {
          const url = urlInput.value.trim();
          const text = textInput ? textInput.value.replace(/\s+/g, ' ').trim() : '';
          if (!url) { showErr('Укажите адрес ссылки.'); urlInput.focus(); return; }
          if (/\s/.test(url)) { showErr('Адрес ссылки не должен содержать пробелы.'); urlInput.focus(); return; }
          if (/^(javascript|vbscript|data):/i.test(url)) { showErr('Недопустимый адрес ссылки.'); urlInput.focus(); return; }
          if (!hasMedia && !text) { showErr('Укажите текст ссылки.'); if (textInput) textInput.focus(); return; }

          if (existing) {
            siteFlushHistory(se);
            siteNavCommit(se);
            if (!hasMedia && text !== origText) existing.textContent = text;
            applyAttrs(existing, url, blankInput.checked);
            finish(existing, 'Ссылка изменена. Не забудьте сохранить страницу.');
            return;
          }

          if (!range || !siteRangeInBody(se, range)) {
            showErr('Поставьте курсор в текст страницы, чтобы добавить ссылку.');
            return;
          }
          const blockStart = siteEditableAncestor(range.startContainer);
          const blockEnd = siteEditableAncestor(range.endContainer);
          if (!blockStart || blockStart !== blockEnd) {
            showErr('Выделите текст внутри одного абзаца.');
            return;
          }

          siteFlushHistory(se);
          siteNavCommit(se);
          const doc = se.doc;
          const a = doc.createElement('a');
          applyAttrs(a, url, blankInput.checked);
          const selectedText = range.toString().replace(/\s+/g, ' ').trim();
          try {
            if (!range.collapsed && text === selectedText) {
              const frag = range.extractContents();
              a.appendChild(frag);
              range.insertNode(a);
            } else {
              if (!range.collapsed) range.deleteContents();
              a.textContent = text || url;
              range.insertNode(a);
            }
          } catch (e) {
            showErr('Не удалось вставить ссылку в это место.');
            return;
          }
          finish(a, 'Ссылка добавлена. Не забудьте сохранить страницу.');
        };

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          applyLink();
        });
        const removeBtn = modal.querySelector('#site-link-remove');
        if (removeBtn) removeBtn.addEventListener('click', removeLink);
        urlInput.focus();
        urlInput.select();
      }
    });
  }

  function openInsertBlockModal(se) {
    if (!se || !se.doc || !se.editMode) return;
    saveSiteSelection(se);
    const range = siteCurrentRange(se);
    openModal({
      title: 'Вставить блок',
      body:
        '<form id="site-block-form" novalidate>' +
          '<div class="field"><label for="site-block-type">' + esc(t('Тип блока')) + '</label>' +
            '<select id="site-block-type" class="select">' +
              '<option value="p">' + esc(t('Абзац')) + '</option>' +
              '<option value="h2">' + esc(t('Заголовок 2')) + '</option>' +
              '<option value="h3">' + esc(t('Заголовок 3')) + '</option>' +
              '<option value="blockquote">' + esc(t('Цитата')) + '</option>' +
              '<option value="ul">' + esc(t('Маркированный список')) + '</option>' +
              '<option value="ol">' + esc(t('Нумерованный список')) + '</option>' +
              '<option value="hr">' + esc(t('Разделитель')) + '</option>' +
            '</select>' +
          '</div>' +
          '<div class="field" id="site-block-text-field"><label for="site-block-text">' + esc(t('Текст')) + '</label><input id="site-block-text" class="input" placeholder="' + esc(t('Новый текст')) + '" autocomplete="off"></div>' +
          '<div class="field__hint">' + esc(t('Блок появится после текущего блока или в конце страницы. Затем текст можно изменить прямо на странице.')) + '</div>' +
        '</form>',
      foot:
        '<button class="btn btn--ghost" type="button" data-modal-close>' + esc(t('Отмена')) + '</button>' +
        '<button class="btn btn--primary" type="submit" form="site-block-form" id="site-block-apply">' + esc(t('Вставить')) + '</button>',
      onMount(modal) {
        const form = modal.querySelector('#site-block-form');
        const typeSel = modal.querySelector('#site-block-type');
        const textField = modal.querySelector('#site-block-text-field');
        const textInput = modal.querySelector('#site-block-text');
        const sync = () => {
          const type = typeSel.value;
          const hideText = type === 'hr';
          textField.hidden = hideText;
          textInput.placeholder = t(type === 'ul' || type === 'ol' ? 'Новый пункт' : 'Новый текст');
        };
        typeSel.addEventListener('change', sync);
        sync();
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const type = typeSel.value || 'p';
          const fallback = type === 'ul' || type === 'ol' ? t('Новый пункт') : t('Новый текст');
          const text = type === 'hr' ? '' : (textInput.value.trim() || fallback);
          closeModal();
          insertSiteBlock(se, type, text, range);
        });
        setTimeout(() => { try { textInput.focus(); } catch (e) { /* ignore */ } }, 30);
      }
    });
  }

  function insertSiteBlock(se, type, text, range) {
    if (!se || !se.doc) return;
    const doc = se.doc;
    siteFlushHistory(se);
    siteNavCommit(se);
    let block = null;
    if (range && siteRangeInBody(se, range)) {
      const startEl = range.startContainer.nodeType === 3 ? range.startContainer.parentElement : range.startContainer;
      block = startEl && startEl.closest ? startEl.closest('[data-slc-edit]') : null;
    }
    const list = block && block.tagName === 'LI' ? block.closest('ul,ol') : null;
    let node = null;
    let focusNode = null;

    const makeNode = () => {
      if (type === 'hr') return { node: doc.createElement('hr'), focus: null };
      if (type === 'ul' || type === 'ol') {
        const listEl = doc.createElement(type);
        const li = doc.createElement('li');
        li.textContent = text;
        listEl.appendChild(li);
        return { node: listEl, focus: li };
      }
      const tag = ['p', 'h2', 'h3', 'blockquote'].indexOf(type) !== -1 ? type : 'p';
      const el = doc.createElement(tag);
      el.textContent = text;
      return { node: el, focus: el };
    };

    if (block && list && (type === 'ul' || type === 'ol')) {
      const li = doc.createElement('li');
      li.textContent = text;
      block.parentNode.insertBefore(li, block.nextSibling);
      node = li;
      focusNode = li;
    } else {
      const created = makeNode();
      node = created.node;
      focusNode = created.focus;
      const after = block ? (list || block) : null;
      if (after && after.parentNode) {
        after.parentNode.insertBefore(node, after.nextSibling);
      } else if (block && block.parentNode) {
        block.parentNode.insertBefore(node, block.nextSibling);
      } else {
        const host = doc.querySelector('main') || doc.body;
        host.appendChild(node);
      }
    }

    normalizeSiteEditable(se);
    se.dirty = true;
    updateSiteBar(se);
    if (focusNode) siteSelectContents(se, focusNode);
    else se._range = null;
    siteNavCommit(se);
    updateSiteFmtState(se);
  }

  function renderSiteChrome(se) {
    const view = app.querySelector('.siteview');
    if (!view || !se || !se.ui || !se.ui.iframe) return;
    const oldBar = view.querySelector('.sitebar');
    const oldFmt = view.querySelector('.sitefmt');
    const oldHint = view.querySelector('.sitehint');
    const oldBlocks = view.querySelector('.siteblocks');
    const tmp = document.createElement('div');
    tmp.innerHTML = siteChromeHTML(se);
    const newBar = tmp.querySelector('.sitebar');
    const newFmt = tmp.querySelector('.sitefmt');
    const newHint = tmp.querySelector('.sitehint');
    const newBlocks = tmp.querySelector('.siteblocks');
    if (oldBar && newBar) oldBar.replaceWith(newBar);
    if (oldFmt && newFmt) oldFmt.replaceWith(newFmt);
    if (oldHint && newHint) oldHint.replaceWith(newHint);
    if (oldBlocks && newBlocks) oldBlocks.replaceWith(newBlocks);
    bindSiteChrome(se);
    localizeTree(view);
    updateSiteBar(se);
    updateSiteEditButton(se);
    updateSiteFmtState(se);
    updateSitePanelState(se);
    if (se.ui.iframe) se.ui.iframe.setAttribute('title', t('Страница сайта'));
  }

  function initSiteEdit(se) {
    let doc = null;
    try { doc = se.ui.iframe.contentDocument; } catch (e) { doc = null; }
    if (!doc || !doc.body) {
      toast(t('Не удалось открыть страницу в визуальном редакторе.'), 'error');
      return;
    }
    se.doc = doc;
    se.editMode = false;
    markSiteEditable(doc);
    doc.addEventListener('input', () => {
      if (!se.dirty) {
        se.dirty = true;
        updateSiteBar(se);
      }
      scheduleSiteDraft(se);
      if (se.histTimer) clearTimeout(se.histTimer);
      se.histTimer = setTimeout(() => {
        se.histTimer = null;
        if (state.siteEdit === se) siteNavCommit(se);
      }, 450);
    }, true);
    doc.addEventListener('selectionchange', () => {
      saveSiteSelection(se);
      updateSiteFmtState(se);
    });
    doc.addEventListener('click', (e) => {
      const cookieBtn = e.target && e.target.closest ? e.target.closest('[data-cookie-accept]') : null;
      if (cookieBtn) {
        const banner = cookieBtn.closest('[data-cookie]') || cookieBtn.parentElement;
        if (banner) {
          e.preventDefault();
          e.stopPropagation();
          banner.setAttribute('data-slc-preview-hidden', '1');
          return;
        }
      }
      const blockEl = e.target && e.target.closest ? e.target.closest('[data-slc-block]') : null;
      if (blockEl && se.editMode) {
        e.preventDefault();
        e.stopPropagation();
        showCommonBlockNotice(se, blockEl.getAttribute('data-slc-block'));
        return;
      }
      const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      const imgEl = e.target && e.target.closest ? e.target.closest('img[data-slc-img]') : null;
      if (imgEl && (se.editMode || !a)) {
        e.preventDefault();
        e.stopPropagation();
        if (se.editMode) openReplaceImageModal(se, imgEl);
        return;
      }
      if (a) {
        const rawHref = a.getAttribute('href') || '';
        if (e.altKey) {
          e.preventDefault();
          if (rawHref && !/^(#|javascript:)/i.test(rawHref)) {
            try { window.open(new URL(rawHref, a.baseURI || location.href).href, '_blank', 'noopener'); } catch (err) { /* ignore */ }
          }
          return;
        }
        if (se.editMode) {
          e.preventDefault();
          return;
        }
        const target = resolveSiteLink(se, rawHref);
        if (!target) {
          e.preventDefault();
          return;
        }
        if (target.hash !== undefined && !target.page && !target.external) {
          e.preventDefault();
          siteScrollToHash(se, target.hash);
          return;
        }
        if (target.page) {
          e.preventDefault();
          if (target.page === se.path) {
            if (target.hash) siteScrollToHash(se, target.hash);
            return;
          }
          navigate(hashForSite(target.page));
          return;
        }
        if (target.external) {
          e.preventDefault();
          try { window.open(target.href, '_blank', 'noopener'); } catch (err) { /* ignore */ }
        }
        return;
      }
      const btn = e.target && e.target.closest ? e.target.closest('button, input[type=submit], input[type=image]') : null;
      if (btn) e.preventDefault();
    }, true);
    doc.addEventListener('mouseover', (e) => {
      if (!se.editMode) {
        hideSiteLinkTip(se);
        return;
      }
      const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      const raw = a ? (a.getAttribute('href') || '') : '';
      if (!a || !raw || /^javascript:/i.test(raw)) {
        hideSiteLinkTip(se);
        return;
      }
      showSiteLinkTip(se, e.clientX, e.clientY);
    });
    doc.addEventListener('mousemove', (e) => {
      if (!se.editMode) return;
      const tip = doc.getElementById('slc-link-tip');
      if (tip && tip.classList.contains('is-on')) showSiteLinkTip(se, e.clientX, e.clientY);
    });
    doc.addEventListener('mouseout', (e) => {
      const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      const to = e.relatedTarget;
      if (to && typeof a.contains === 'function' && a.contains(to)) return;
      hideSiteLinkTip(se);
    });
    doc.addEventListener('scroll', () => hideSiteLinkTip(se), true);
    doc.addEventListener('submit', (e) => e.preventDefault(), true);
    doc.addEventListener('paste', (e) => {
      if (!e.clipboardData) return;
      const items = e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
      const imgItem = items.find((it) => it.kind === 'file' && /^image\//i.test(it.type || ''));
      if (imgItem) {
        e.preventDefault();
        if (!se.editMode) {
          toast(t('Включите «Редактировать», чтобы вставить изображение.'), 'info');
          return;
        }
        const file = imgItem.getAsFile();
        if (!file) return;
        saveSiteSelection(se);
        const range = siteCurrentRange(se);
        uploadImageFileForSite(se, file, range);
        return;
      }
      if (!se.editMode) return;
      const txt = e.clipboardData.getData('text/plain');
      if (txt !== undefined) {
        e.preventDefault();
        try { doc.execCommand('insertText', false, txt); } catch (err) { /* ignore */ }
      }
    });
    doc.addEventListener('dragover', (e) => {
      const types = e.dataTransfer && e.dataTransfer.types ? Array.from(e.dataTransfer.types) : [];
      if (types.indexOf('Files') === -1) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = 'copy'; } catch (err) { /* ignore */ }
      if (se.editMode && se.ui.iframe) se.ui.iframe.classList.add('is-dragover');
    });
    doc.addEventListener('dragleave', () => {
      if (se.ui.iframe) se.ui.iframe.classList.remove('is-dragover');
    });
    doc.addEventListener('drop', async (e) => {
      if (se.ui.iframe) se.ui.iframe.classList.remove('is-dragover');
      const files = e.dataTransfer && e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
      if (!files.length) return;
      e.preventDefault();
      const imgs = files.filter((f) => /^image\//i.test(f.type || '') || /\.(jpe?g|png|webp|gif|svg|avif)$/i.test(f.name || ''));
      if (!imgs.length) {
        toast(t('Можно вставить только изображение.'), 'error');
        return;
      }
      if (!se.editMode) {
        toast(t('Включите «Редактировать», чтобы вставить изображение.'), 'info');
        return;
      }
      let range = siteRangeFromPoint(se, e.clientX, e.clientY);
      if (range) se._range = range.cloneRange();
      for (const f of imgs) {
        if (state.siteEdit !== se) break;
        await uploadImageFileForSite(se, f, range);
        range = siteCurrentRange(se);
      }
    });
    try {
      const win = se.ui.iframe.contentWindow;
      if (win) {
        win.addEventListener('keydown', (e) => {
          if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
          const key = String(e.key || '').toLowerCase();
          if (key === 's') {
            e.preventDefault();
            saveSiteEdit();
            return;
          }
          if (key === 'z') {
            e.preventDefault();
            if (e.shiftKey) siteRedo(se);
            else siteUndo(se);
            return;
          }
          if (key === 'y') {
            e.preventDefault();
            siteRedo(se);
          }
        });
      }
    } catch (e) { /* ignore */ }
    se.ready = true;
    se.savedSerialized = serializeSiteEdit(se);
    se.hist = { stack: [se.savedSerialized], idx: 0 };
    const pendingDraft = se.draftContent;
    se.draftContent = null;
    setSiteEditMode(se, false);
    if (pendingDraft && pendingDraft !== se.savedSerialized) {
      siteRestoreSnapshot(se, pendingDraft);
    }
    updateSiteFmtState(se);
  }

  function siteFlushHistory(se) {
    if (!se) return;
    if (se.histTimer) {
      clearTimeout(se.histTimer);
      se.histTimer = null;
    }
  }

  function siteNavCommit(se) {
    if (!se || !se.doc || !se.hist) return;
    const snap = serializeSiteEdit(se);
    const h = se.hist;
    if (h.stack[h.idx] === snap) return;
    h.stack = h.stack.slice(0, h.idx + 1);
    h.stack.push(snap);
    if (h.stack.length > 80) h.stack.shift();
    h.idx = h.stack.length - 1;
  }

  function siteRestoreSnapshot(se, html) {
    const doc = se.doc;
    if (!doc || !doc.body) return;
    const hadFocus = document.activeElement === se.ui.iframe;
    let caret = null;
    try {
      const win = se.ui.iframe.contentWindow;
      const sel = win && win.getSelection ? win.getSelection() : null;
      if (hadFocus && sel && sel.rangeCount) {
        const r = sel.getRangeAt(0);
        const el = r.startContainer && r.startContainer.nodeType === 3 ? r.startContainer.parentElement : r.startContainer;
        const block = el && el.closest ? el.closest('[data-slc-edit]') : null;
        if (block) {
          const blocks = Array.from(doc.querySelectorAll('[data-slc-edit]'));
          const pre = doc.createRange();
          pre.selectNodeContents(block);
          pre.setEnd(r.startContainer, r.startOffset);
          caret = { idx: blocks.indexOf(block), offset: pre.toString().length };
        }
      }
    } catch (e) { /* ignore */ }
    const parsed = new DOMParser().parseFromString(String(html || '').replace(/^\uFEFF/, ''), 'text/html');
    Array.from(doc.body.attributes).forEach((a) => doc.body.removeAttribute(a.name));
    Array.from(parsed.body.attributes).forEach((a) => doc.body.setAttribute(a.name, a.value));
    doc.body.innerHTML = parsed.body.innerHTML;
    siteWriteMetaToDoc(doc, siteReadMetaFromDoc(parsed));
    markSiteEditable(doc);
    if (se.editMode) {
      const blocks = doc.querySelectorAll('[data-slc-edit]');
      blocks.forEach((el) => {
        el.setAttribute('contenteditable', 'true');
        el.setAttribute('spellcheck', 'false');
      });
      if (hadFocus && caret && blocks.length) {
        try {
          const target = blocks[Math.min(Math.max(caret.idx, 0), blocks.length - 1)];
          const walker = doc.createTreeWalker(target, NodeFilter.SHOW_TEXT);
          let node = null;
          let acc = 0;
          let last = null;
          let left = caret.offset;
          while ((node = walker.nextNode())) {
            const len = node.nodeValue.length;
            if (left <= len) {
              last = null;
              break;
            }
            left -= len;
            last = node;
          }
          const point = node ? { node: node, offset: left } : (last ? { node: last, offset: last.nodeValue.length } : { node: target, offset: 0 });
          try { target.focus({ preventScroll: true }); } catch (e) { try { target.focus(); } catch (e2) { /* ignore */ } }
          const win = se.ui.iframe.contentWindow;
          if (win && win.focus) win.focus();
          const sel = win && win.getSelection ? win.getSelection() : null;
          if (sel) {
            const range = doc.createRange();
            range.setStart(point.node, point.offset);
            range.collapse(true);
            sel.removeAllRanges();
            sel.addRange(range);
            se._range = range.cloneRange();
          }
        } catch (e) { /* ignore */ }
      }
    }
    if (!se.editMode) se._range = null;
    se.dirty = serializeSiteEdit(se) !== se.savedSerialized;
    if (!se.dirty) clearDraft(se.path);
    updateSiteBar(se);
    updateSiteFmtState(se);
  }

  function siteUndo(se) {
    if (!se || !se.doc || !se.hist) return;
    siteFlushHistory(se);
    siteNavCommit(se);
    const h = se.hist;
    if (h.idx <= 0) return;
    h.idx--;
    siteRestoreSnapshot(se, h.stack[h.idx]);
  }

  function siteRedo(se) {
    if (!se || !se.doc || !se.hist) return;
    siteFlushHistory(se);
    siteNavCommit(se);
    const h = se.hist;
    if (h.idx >= h.stack.length - 1) return;
    h.idx++;
    siteRestoreSnapshot(se, h.stack[h.idx]);
  }

  function serializeSiteEdit(se) {
    if (!se.doc) return se.source;
    const clone = se.doc.documentElement.cloneNode(true);
    clone.querySelectorAll('[data-slc-inject]').forEach((n) => n.remove());
    clone.querySelectorAll('[data-slc-edit]').forEach((el) => {
      el.removeAttribute('data-slc-edit');
      el.removeAttribute('spellcheck');
    });
    clone.querySelectorAll('[data-slc-img]').forEach((el) => el.removeAttribute('data-slc-img'));
    clone.querySelectorAll('[data-slc-block]').forEach((el) => el.removeAttribute('data-slc-block'));
    clone.querySelectorAll('[data-slc-preview-hidden]').forEach((el) => el.removeAttribute('data-slc-preview-hidden'));
    clone.querySelectorAll('[contenteditable]').forEach((el) => el.removeAttribute('contenteditable'));
    clone.querySelectorAll('[style]').forEach((el) => {
      if (String(el.getAttribute('style') || '').trim() === '') el.removeAttribute('style');
    });
    clone.removeAttribute('data-slc-mode');
    clone.removeAttribute('data-slc-editing');
    return (se.hasBom ? '\uFEFF' : '') + (se.docType || '<!doctype html>') + '\n' + clone.outerHTML;
  }

  function updateSiteBar(se) {
    if (!se || !se.ui) return;
    const ui = se.ui;
    if (ui.stateEl) {
      const dirty = !!se.dirty;
      ui.stateEl.className = 'edstate' + (dirty ? ' edstate--dirty' : '');
      ui.stateEl.title = t(dirty ? 'Есть несохранённые изменения' : 'Файл сохранён');
      ui.stateEl.innerHTML = dirty
        ? '<span class="edstate__dot"></span><span>' + esc(t('Есть изменения')) + '</span>'
        : icon('check', 13) + '<span>' + esc(t('Сохранено')) + '</span>';
    }
    if (ui.saveBtn) {
      ui.saveBtn.disabled = !se.dirty || se.saving;
      const lab = ui.saveBtn.querySelector('span');
      if (lab) lab.textContent = t(se.saving ? 'Сохраняю…' : 'Сохранить');
    }
    if (ui.realLink) {
      try { ui.realLink.href = new URL(publicUrlForPage(se.path), location.href).href; } catch (e) { /* ignore */ }
    }
    if (se.ready && se.doc && se.dirty) scheduleSiteDraft(se);
  }

  function refreshSiteBarLocale(se) {
    if (!se || !se.ui) return;
    updateSiteBar(se);
    if (se.ui.realLink) {
      se.ui.realLink.setAttribute('title', t('Открыть оригинал в новой вкладке'));
      se.ui.realLink.setAttribute('aria-label', t('Открыть оригинал в новой вкладке'));
    }
    if (se.ui.pageSelect) se.ui.pageSelect.setAttribute('aria-label', t('Страница сайта'));
  }

  function updateSiteEditButton(se) {
    if (!se || !se.ui) return;
    const on = !!se.editMode;
    const btn = se.ui.editBtn;
    if (btn) {
      btn.classList.toggle('is-on', on);
      const lab = btn.querySelector('span');
      if (lab) lab.textContent = t(on ? 'Закрыть' : 'Редактировать');
      btn.title = t(on ? 'Закрыть панель без редактирования' : 'Редактировать текст и изображения');
    }
    const view = app.querySelector('.siteview');
    const hint = view ? view.querySelector('.sitehint span') : null;
    if (hint) {
      hint.textContent = t(on
        ? 'Нажмите на текст страницы, чтобы изменить его. Enter: новая строка, Ctrl+S: сохранить, Alt+клик по ссылке: открыть её в новой вкладке.'
        : 'Нажмите «Редактировать», чтобы менять текст и изображения на странице.');
    }
  }

  function setSiteEditMode(se, on) {
    if (!se) return;
    se.editMode = !!on;
    const doc = se.doc;
    if (doc) {
      if (se.editMode) doc.documentElement.setAttribute('data-slc-editing', '1');
      else doc.documentElement.removeAttribute('data-slc-editing');
      doc.querySelectorAll('[data-slc-edit]').forEach((el) => {
        if (se.editMode) {
          el.setAttribute('contenteditable', 'true');
          el.setAttribute('spellcheck', 'false');
        } else {
          el.removeAttribute('contenteditable');
          el.removeAttribute('spellcheck');
          try { if (doc.activeElement === el) el.blur(); } catch (e) { /* ignore */ }
        }
      });
      if (!se.editMode) se._range = null;
    }
    if (!se.editMode) hideSiteLinkTip(se);
    updateSiteEditButton(se);
    updateSiteBar(se);
    updateSiteFmtState(se);
  }

  function relativePathUrl(fromDir, toPath) {
    const a = fromDir ? String(fromDir).split('/') : [];
    const b = String(toPath).split('/');
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    const parts = [];
    for (let k = i; k < a.length; k++) parts.push('..');
    for (let k = i; k < b.length; k++) parts.push(b[k]);
    return parts.map(encodeURIComponent).join('/');
  }

  function resolveSiteRelFromUrl(url, pageDir) {
    if (!url) return '';
    if (/^(https?:|data:|blob:|\/\/|#)/i.test(url)) return '';
    let clean = String(url).split('#')[0].split('?')[0];
    try { clean = decodeURIComponent(clean); } catch (e) { /* ignore */ }
    const parts = pageDir ? String(pageDir).split('/') : [];
    const out = parts.slice();
    clean.split('/').forEach((seg) => {
      if (!seg || seg === '.') return;
      if (seg === '..') out.pop();
      else out.push(seg);
    });
    return out.join('/');
  }

  function probeImageDims(targetRel) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (w, h) => {
        if (done) return;
        done = true;
        resolve({ w: w || 0, h: h || 0 });
      };
      const probe = new Image();
      probe.onload = () => finish(probe.naturalWidth, probe.naturalHeight);
      probe.onerror = () => finish(0, 0);
      setTimeout(() => finish(0, 0), 2500);
      probe.src = fileUrl(targetRel);
    });
  }

  async function applySiteImage(se, img, targetRel, altValue) {
    siteFlushHistory(se);
    siteNavCommit(se);
    const relUrl = relativePathUrl(dirName(se.path), targetRel);
    const dims = await probeImageDims(targetRel);
    img.setAttribute('src', relUrl);
    img.removeAttribute('srcset');
    img.removeAttribute('sizes');
    if (altValue !== null && altValue !== undefined) img.setAttribute('alt', String(altValue).trim());
    const pic = img.parentElement && img.parentElement.tagName === 'PICTURE' ? img.parentElement : null;
    if (pic) pic.querySelectorAll('source').forEach((srcEl) => srcEl.remove());
    if (dims.w && img.hasAttribute('width')) img.setAttribute('width', String(dims.w));
    if (dims.h && img.hasAttribute('height')) img.setAttribute('height', String(dims.h));
    se.dirty = true;
    updateSiteBar(se);
    siteNavCommit(se);
    toast(t('Изображение заменено. Не забудьте сохранить страницу.'), 'success');
  }

  function applySiteAlt(se, img, altValue) {
    if (!se || !img) return false;
    const next = String(altValue == null ? '' : altValue).trim();
    const cur = img.getAttribute('alt');
    if ((cur == null ? '' : cur) === next) return false;
    siteFlushHistory(se);
    siteNavCommit(se);
    img.setAttribute('alt', next);
    se.dirty = true;
    updateSiteBar(se);
    siteNavCommit(se);
    toast(t('Описание изображения обновлено. Не забудьте сохранить страницу.'), 'success');
    return true;
  }

  async function insertSiteImage(se, targetRel, altValue, range) {
    if (!se || !se.doc) return;
    const dims = await probeImageDims(targetRel);
    if (state.siteEdit !== se || !se.doc) return;
    const doc = se.doc;
    siteFlushHistory(se);
    siteNavCommit(se);
    const img = doc.createElement('img');
    img.setAttribute('src', relativePathUrl(dirName(se.path), targetRel));
    img.setAttribute('alt', String(altValue || '').trim());
    if (dims.w && dims.h) {
      img.setAttribute('width', String(dims.w));
      img.setAttribute('height', String(dims.h));
    }
    let inserted = false;
    const r = range && siteRangeInBody(se, range) ? range.cloneRange() : null;
    if (r) {
      const startEl = r.startContainer.nodeType === 3 ? r.startContainer.parentElement : r.startContainer;
      const block = startEl && startEl.closest ? startEl.closest('[data-slc-edit]') : null;
      if (block) {
        if (!r.collapsed) r.collapse(false);
        try {
          r.insertNode(img);
          inserted = true;
        } catch (e) {
          inserted = false;
        }
      }
    }
    if (!inserted) {
      const blocks = doc.querySelectorAll('[data-slc-edit]');
      if (blocks.length) {
        blocks[blocks.length - 1].appendChild(img);
      } else {
        const host = doc.querySelector('main') || doc.body;
        host.appendChild(img);
      }
    }
    normalizeSiteEditable(se);
    se.dirty = true;
    updateSiteBar(se);
    sitePlaceCaretAfter(se, img);
    siteNavCommit(se);
    updateSiteFmtState(se);
    toast(t('Изображение вставлено. Не забудьте сохранить страницу.'), 'success');
  }

  function openSiteImageModal(se, opts) {
    opts = opts || {};
    const isInsert = opts.mode === 'insert';
    const img = opts.img || null;
    if (isInsert) {
      saveSiteSelection(se);
      opts.range = siteCurrentRange(se);
    }
    const curSrc = img ? (img.getAttribute('src') || '') : '';
    const pageDir = dirName(se.path);
    const resolved = img ? resolveSiteRelFromUrl(curSrc, pageDir) : '';
    let defaultDir = pageDir;
    if (resolved && resolved.indexOf('/') !== -1) defaultDir = dirName(resolved);
    const altVal = img ? (img.getAttribute('alt') || '') : '';
    openModal({
      title: isInsert ? 'Вставить изображение' : 'Заменить изображение',
      subtitle: isInsert ? '' : curSrc,
      size: 'wide',
      body: '<div id="imgpick-body"><div class="editor-loading" style="min-height:140px">' + esc(t('Загрузка…')) + '</div></div>',
      foot:
        '<button class="btn btn--ghost" type="button" data-modal-close>' + esc(t(isInsert ? 'Отмена' : 'Закрыть')) + '</button>' +
        (isInsert ? '' : '<button class="btn btn--primary" type="button" id="imgpick-alt-save">' + esc(t('Сохранить описание')) + '</button>')
    });
    (async () => {
      let dirs = [];
      let items = [];
      try {
        const results = await Promise.all([api('dirs'), api('collection', { params: { type: 'media' } })]);
        dirs = results[0].dirs || [];
        items = (results[1].items || []).filter((it) => it.isImage);
      } catch (err) {
        const h = document.getElementById('imgpick-body');
        if (h) {
          h.innerHTML = '<div class="field__error">' + esc(err.message || t('Не удалось загрузить список.')) + '</div>';
          localizeTree(h);
        }
        return;
      }
      const host = document.getElementById('imgpick-body');
      if (!host) return;
      if (defaultDir && dirs.indexOf(defaultDir) === -1) defaultDir = '';
      const dirOpts = '<option value="">' + esc(t('Корень сайта')) + '</option>' + dirs.map((d) =>
        '<option value="' + esc(d) + '"' + (d === defaultDir ? ' selected' : '') + '>' + esc(d) + '</option>'
      ).join('');
      const thumbs = items.map((it) =>
        '<button type="button" class="imgpick__item' + (resolved && it.path === resolved ? ' is-current' : '') + '" data-pick="' + esc(it.path) + '" title="' + esc(it.path) + '">' +
          '<img src="' + esc(fileUrl(it.path)) + '" alt="" loading="lazy">' +
          '<span class="imgpick__name" data-raw>' + esc(it.name) + '</span>' +
        '</button>'
      ).join('');
      host.innerHTML =
        '<div class="field imgpick__alt"><label for="imgpick-alt">' + esc(t('Alt-текст (описание изображения)')) + '</label>' +
          '<input id="imgpick-alt" class="input" value="' + esc(altVal) + '" placeholder="' + esc(t('Например, офис компании')) + '" autocomplete="off">' +
          '<div class="field__hint">' + esc(t('Короткое описание картинки для поисковиков и скринридеров. Оставьте пустым, если изображение декоративное.')) + '</div>' +
        '</div>' +
        '<div class="imgpick">' +
          '<label class="dropzone imgpick__upload" for="imgpick-file">' +
            '<input class="sr-only" type="file" id="imgpick-file" accept=".jpg,.jpeg,.png,.webp,.gif,.svg,.ico,.avif">' +
            '<div class="dropzone__icon">' + icon('upload', 20) + '</div>' +
            '<div class="dropzone__title">' + esc(t('Загрузить новое изображение')) + '</div>' +
            '<div class="dropzone__text">' + esc(t('JPG, PNG, WebP, GIF, SVG, ICO или AVIF · до {size}', { size: fmtBytes(state.site.maxUploadBytes || 0) })) + '</div>' +
          '</label>' +
          '<div class="field imgpick__dir"><label for="imgpick-dir">' + esc(t('Папка для загрузки')) + '</label><select id="imgpick-dir" class="select">' + dirOpts + '</select></div>' +
          '<div class="field__error" id="imgpick-err" hidden></div>' +
        '</div>' +
        '<div class="imgpick__label">' + esc(t('Или выберите изображение сайта')) + '</div>' +
        (items.length
          ? '<div class="imgpick-grid">' + thumbs + '</div>'
          : '<div class="empty" style="padding:16px"><div class="empty__text">' + esc(t('На сайте пока нет изображений.')) + '</div></div>');
      localizeTree(host);
      const errBox = host.querySelector('#imgpick-err');
      const altInput = host.querySelector('#imgpick-alt');
      const getAlt = () => (altInput ? altInput.value : altVal);
      const uploadTitle = host.querySelector('.imgpick__upload .dropzone__title');
      const altSave = document.getElementById('imgpick-alt-save');
      if (altSave && img) {
        altSave.addEventListener('click', () => {
          const val = getAlt();
          closeModal();
          applySiteAlt(se, img, val);
        });
      }
      host.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', async () => {
        const pick = b.dataset.pick;
        const altNow = getAlt();
        closeModal();
        if (isInsert) await insertSiteImage(se, pick, altNow, opts.range);
        else await applySiteImage(se, img, pick, altNow);
      }));
      const fileInput = host.querySelector('#imgpick-file');
      fileInput.addEventListener('change', async () => {
        const f = fileInput.files && fileInput.files[0];
        if (!f) return;
        const dir = host.querySelector('#imgpick-dir').value;
        const altNow = getAlt();
        errBox.hidden = true;
        if (uploadTitle) uploadTitle.textContent = t('Загружаю…');
        try {
          const fd = new FormData();
          fd.append('file', f);
          fd.append('dir', dir);
          const res = await api('upload', { method: 'POST', form: fd });
          closeModal();
          if (isInsert) await insertSiteImage(se, res.path, altNow, opts.range);
          else await applySiteImage(se, img, res.path, altNow);
        } catch (ex) {
          if (uploadTitle) uploadTitle.textContent = t('Загрузить новое изображение');
          errBox.hidden = false;
          errBox.textContent = ex.message || t('Не удалось загрузить файл.');
          errBox.scrollIntoView({ block: 'nearest' });
          fileInput.value = '';
        }
      });
    })();
  }

  function openReplaceImageModal(se, img) {
    openSiteImageModal(se, { mode: 'replace', img: img });
  }

  function openInsertImageModal(se) {
    if (!se || !se.doc || !se.editMode) return;
    openSiteImageModal(se, { mode: 'insert' });
  }

  const IMG_MIME_EXT = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/svg+xml': 'svg',
    'image/avif': 'avif'
  };

  function siteRangeFromPoint(se, x, y) {
    if (!se || !se.doc) return null;
    try {
      let r = null;
      if (typeof se.doc.caretRangeFromPoint === 'function') {
        r = se.doc.caretRangeFromPoint(x, y);
      } else if (typeof se.doc.caretPositionFromPoint === 'function') {
        const pos = se.doc.caretPositionFromPoint(x, y);
        if (pos) {
          r = se.doc.createRange();
          r.setStart(pos.offsetNode, pos.offset);
          r.collapse(true);
        }
      }
      if (r && siteRangeInBody(se, r)) return r;
    } catch (e) { /* ignore */ }
    return null;
  }

  async function uploadImageFileForSite(se, file, range) {
    if (!se || !file) return;
    const mime = String(file.type || '').toLowerCase();
    if (!/^image\//i.test(mime)) {
      toast(t('Можно вставить только изображение.'), 'error');
      return;
    }
    let name = String(file.name || '').trim();
    const ext = IMG_MIME_EXT[mime] || (mime.split('/')[1] || 'png').replace(/[^a-z0-9]/gi, '');
    if (!/\.[a-z0-9]{2,5}$/i.test(name)) {
      name = 'image-' + Date.now() + '.' + (ext === 'jpeg' ? 'jpg' : ext);
    }
    if (file.name !== name) {
      try { file = new File([file], name, { type: mime }); } catch (e) { /* keep original */ }
    }
    let dir = dirName(se.path) || '';
    try {
      if (!state.dirsCache) state.dirsCache = (await api('dirs')).dirs || [];
      const dirs = state.dirsCache || [];
      if (dirs.indexOf('assets/img') !== -1) dir = 'assets/img';
      else if (dirs.indexOf('images') !== -1) dir = 'images';
    } catch (e) { /* use page dir */ }
    toast(t('Загружаю изображение…'), 'info');
    const fd = new FormData();
    fd.append('file', file);
    fd.append('dir', dir);
    try {
      const res = await api('upload', { method: 'POST', form: fd });
      if (state.siteEdit !== se) return;
      await insertSiteImage(se, res.path, '', range);
    } catch (err) {
      toast(err.message || t('Не удалось загрузить изображение.'), 'error');
    }
  }

  async function saveSiteEdit(force, ignoreSyntax) {
    const se = state.siteEdit;
    if (!se || se.saving) return false;
    if (!se.dirty) return true;
    const content = serializeSiteEdit(se);
    if (se.savedSerialized !== undefined && content === se.savedSerialized) {
      se.dirty = false;
      if (se.draftTimer) { clearTimeout(se.draftTimer); se.draftTimer = null; }
      clearDraft(se.path);
      updateSiteBar(se);
      return true;
    }
    se.saving = true;
    updateSiteBar(se);
    try {
      const payload = { path: se.path, content: content };
      if (se.baseHash) payload.base_hash = se.baseHash;
      if (force) payload.force = true;
      if (ignoreSyntax) payload.ignore_syntax = true;
      const res = await api('save', { method: 'POST', data: payload });
      se.saving = false;
      se.baseHash = res.hash || se.baseHash;
      if (state.siteEdit !== se) {
        if (se.draftTimer) { clearTimeout(se.draftTimer); se.draftTimer = null; }
        clearDraft(se.path);
        toast(t('Файл сохранён: {path}', { path: se.path }), 'success');
        return true;
      }
      se.savedSerialized = content;
      se.source = content;
      se.dirty = serializeSiteEdit(se) !== content;
      if (!se.dirty) {
        if (se.draftTimer) { clearTimeout(se.draftTimer); se.draftTimer = null; }
        clearDraft(se.path);
      }
      updateSiteBar(se);
      if (res.unchanged) toast(t('Изменений нет: файл не изменился.'), 'info');
      else if (res.backup) toast(t('Файл сохранён. Предыдущая версия добавлена в историю.'), 'success');
      else toast(t('Файл сохранён.'), 'success');
      return true;
    } catch (err) {
      se.saving = false;
      updateSiteBar(se);
      if (err.status === 409) {
        openSaveConflictModal('site', se);
        return false;
      }
      if (err.status === 422 && !ignoreSyntax && state.siteEdit === se) {
        const accepted = await confirmInvalidSave(err);
        return accepted && state.siteEdit === se && saveSiteEdit(force, true);
      }
      toast(err.message || t('Не удалось сохранить файл.'), 'error');
      return false;
    }
  }

  /* ---------- drafts & save conflicts ---------- */

  const DRAFT_PREFIX = 'slc.draft:';
  const DRAFT_MAX_CHARS = 2000000;

  function isDraftablePath(path) {
    const name = baseName(path);
    if (SERVICE_FILES.indexOf(name) !== -1) return false;
    return ['html', 'htm', 'css', 'js', 'mjs', 'json', 'xml', 'txt', 'md', 'svg', 'csv', 'map', 'webmanifest'].indexOf(extOf(name)) !== -1;
  }

  function draftKey(path) {
    return DRAFT_PREFIX + String(path || '');
  }

  function readDraft(path) {
    try {
      const raw = localStorage.getItem(draftKey(path));
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || typeof d.content !== 'string') return null;
      return {
        content: d.content,
        mode: d.mode === 'visual' ? 'visual' : 'code',
        baseHash: typeof d.baseHash === 'string' ? d.baseHash : null,
        at: Number(d.at) || 0
      };
    } catch (e) {
      return null;
    }
  }

  function writeDraft(path, content, mode, baseHash) {
    if (!isDraftablePath(path) || typeof content !== 'string' || content.length > DRAFT_MAX_CHARS) return false;
    try {
      localStorage.setItem(draftKey(path), JSON.stringify({
        content: content,
        mode: mode === 'visual' ? 'visual' : 'code',
        baseHash: baseHash || null,
        at: Date.now()
      }));
      return true;
    } catch (e) {
      return false;
    }
  }

  function clearDraft(path) {
    try { localStorage.removeItem(draftKey(path)); } catch (e) { /* ignore */ }
  }

  function moveDraft(oldPath, newPath) {
    try {
      const raw = localStorage.getItem(draftKey(oldPath));
      if (raw !== null) {
        localStorage.setItem(draftKey(newPath), raw);
        localStorage.removeItem(draftKey(oldPath));
      }
    } catch (e) { /* ignore */ }
  }

  function clearAllDrafts() {
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf(DRAFT_PREFIX) === 0) keys.push(k);
      }
      keys.forEach((k) => localStorage.removeItem(k));
    } catch (e) { /* ignore */ }
  }

  function isDraftRelevant(draft, file) {
    if (!draft || typeof draft.content !== 'string') return false;
    if (draft.content === String(file.content || '')) return false;
    if (draft.baseHash && file.hash && draft.baseHash === file.hash) return true;
    return (draft.at || 0) > ((file.mtime || 0) * 1000);
  }

  function askRestoreDraft(path, draft, onChoice) {
    openModal({
      title: 'Найден несохранённый черновик',
      size: 'confirm',
      body:
        '<p class="modal__text">' + t('В браузере есть несохранённый черновик файла {path}. Восстановить его или открыть версию с сервера?', { path: '<code data-raw>' + esc(path) + '</code>' }) + '</p>' +
        '<p class="modal__text" style="font-size:12px;color:var(--muted)">' + esc(t('Черновик сохранён: {date}', { date: fmtFull(Math.floor((draft.at || 0) / 1000)) })) + '</p>',
      foot:
        '<button class="btn btn--ghost" type="button" id="draft-skip">' + esc(t('Открыть без черновика')) + '</button>' +
        '<button class="btn btn--primary" type="button" id="draft-restore">' + esc(t('Восстановить черновик')) + '</button>',
      onMount(modal) {
        modal.querySelector('#draft-restore').addEventListener('click', () => { closeModal(); onChoice('restore'); });
        modal.querySelector('#draft-skip').addEventListener('click', () => { closeModal(); onChoice('discard'); });
      }
    });
    state.modalEsc = () => { closeModal(); onChoice('skip'); };
  }

  function askSyntaxWarning(message, opts) {
    opts = opts || {};
    const list = Array.isArray(opts.list) ? opts.list : [];
    const listHTML = list.length > 1
      ? '<ul class="syntax-list">' + list.map((it) => '<li><code data-raw>' + esc(it.path || '') + '</code>: ' + esc(localizeString(it.message || '')) + '</li>').join('') + '</ul>'
      : '';
    const hint = opts.hint || t('Изменения не записаны. Можно применить их всё равно — изменения будут сохранены с ошибкой синтаксиса.');
    const cancel = opts.cancel || t('Не применять');
    const confirm = opts.confirm || t('Применить всё равно');
    return new Promise((resolve) => {
      const finish = (accepted) => {
        closeModal();
        resolve(accepted);
      };
      openModal({
        title: opts.title || 'Ошибка синтаксиса',
        size: 'confirm',
        body:
          '<p class="modal__text">' + esc(localizeString(message)) + '</p>' +
          listHTML +
          '<p class="modal__text" style="font-size:13px;color:var(--muted)">' + esc(hint) + '</p>',
        foot:
          '<button class="btn btn--ghost" type="button" data-modal-close>' + esc(cancel) + '</button>' +
          '<button class="btn btn--danger" type="button" id="syntax-force">' + esc(confirm) + '</button>',
        onMount(modal) {
          modal.querySelector('#syntax-force').addEventListener('click', () => finish(true));
        }
      });
      state.modalEsc = () => finish(false);
    });
  }

  function confirmInvalidSave(err) {
    return askSyntaxWarning(err.message, {
      hint: 'Файл не сохранён. Можно сохранить всё равно — файл будет записан с ошибкой синтаксиса.',
      cancel: 'Не сохранять',
      confirm: 'Сохранить всё равно'
    });
  }

  function openSaveConflictModal(kind, target) {
    const path = target.path;
    openModal({
      title: 'Файл изменён на сервере',
      size: 'confirm',
      body: '<p class="modal__text">' + t('Файл {path} был изменён на сервере после открытия. Если перезаписать, текущая серверная версия сохранится в истории.', { path: '<code data-raw>' + esc(path) + '</code>' }) + '</p>',
      foot:
        '<button class="btn btn--ghost" type="button" data-modal-close>' + esc(t('Оставить мои правки')) + '</button>' +
        '<button class="btn btn--ghost" type="button" id="conflict-reload">' + esc(t('Загрузить с сервера')) + '</button>' +
        '<button class="btn btn--danger" type="button" id="conflict-force">' + esc(t('Перезаписать')) + '</button>',
      onMount(modal) {
        modal.querySelector('#conflict-force').addEventListener('click', () => {
          closeModal();
          if (kind === 'editor') saveEditor(true);
          else saveSiteEdit(true);
        });
        modal.querySelector('#conflict-reload').addEventListener('click', async () => {
          closeModal();
          try {
            const file = await api('read', { params: { path: path } });
            clearDraft(path);
            toast(t('Загружена версия с сервера.'), 'success');
            if (kind === 'editor') openEditorWith(file);
            else openSiteView(file, (target.pages || state.siteEdit && state.siteEdit.pages || []));
          } catch (err) {
            toast(err.message || t('Не удалось загрузить файл с сервера.'), 'error');
          }
        });
      }
    });
  }

  function scheduleEditorDraft(ed) {
    if (!ed || !ed.ui || !isDraftablePath(ed.path)) return;
    if (ed.draftTimer) clearTimeout(ed.draftTimer);
    ed.draftTimer = setTimeout(() => {
      ed.draftTimer = null;
      if (state.editor !== ed || !ed.ui) return;
      const val = ed.ui.ta.value;
      if (val === ed.original) {
        clearDraft(ed.path);
        return;
      }
      const ok = writeDraft(ed.path, val, 'code', ed.baseHash);
      if (!ok && !ed.draftWarned) {
        ed.draftWarned = true;
        toast(t('Черновик не сохранён в браузере: файл слишком большой или хранилище недоступно.'), 'info');
      }
    }, 800);
  }

  function scheduleSiteDraft(se) {
    if (!se || !se.doc || !se.ready || !isDraftablePath(se.path)) return;
    if (se.draftTimer) clearTimeout(se.draftTimer);
    se.draftTimer = setTimeout(() => {
      se.draftTimer = null;
      if (state.siteEdit !== se || !se.doc) return;
      const content = serializeSiteEdit(se);
      if (content === se.savedSerialized) {
        clearDraft(se.path);
        return;
      }
      const ok = writeDraft(se.path, content, 'visual', se.baseHash);
      if (!ok && !se.draftWarned) {
        se.draftWarned = true;
        toast(t('Черновик не сохранён в браузере: страница слишком большая или хранилище недоступно.'), 'info');
      }
    }, 900);
  }

  /* ---------- editor ---------- */

  async function loadEditor(path, token, gotoLine) {
    const main = document.getElementById('main');
    if (!main) return;
    main.className = 'main main--editor';
    main.innerHTML = '<div class="editor-loading">' + esc(t('Открываем файл…')) + '</div>';
    try {
      const file = await api('read', { params: { path: path } });
      if (state.viewToken !== token) return;
      const draft = readDraft(path);
      if (draft && isDraftRelevant(draft, file)) {
        askRestoreDraft(path, draft, (choice) => {
          if (state.viewToken !== token) return;
          if (choice === 'restore') {
            openEditorWith(file, draft.content, gotoLine);
          } else {
            if (choice === 'discard') clearDraft(path);
            openEditorWith(file, null, gotoLine);
          }
        });
        return;
      }
      if (draft) clearDraft(path);
      openEditorWith(file, null, gotoLine);
    } catch (err) {
      if (state.viewToken !== token) return;
      renderEditorError(path, err);
    }
  }

  function renderEditorError(path, err) {
    const main = document.getElementById('main');
    if (!main) return;
    main.className = 'main';
    main.innerHTML =
      '<div class="page page--narrow">' +
        '<div class="edfail" style="min-height:56vh">' +
          '<div class="edfail__box">' +
            '<div class="edfail__icon">' + icon('alert', 22) + '</div>' +
            '<div class="edfail__title">Не удалось открыть файл</div>' +
            '<div class="edfail__text">' + esc((err && err.message) || 'Неизвестная ошибка.') + '<br><code>' + esc(path) + '</code></div>' +
            '<a class="btn btn--primary" href="' + hashForFiles(dirName(path)) + '">' + icon('arrowLeft', 16) + '<span>К списку файлов</span></a>' +
          '</div>' +
        '</div>' +
      '</div>';
    localizeTree(main);
  }

  function openEditorWith(file, draftContent, gotoLine) {
    const original = String(file.content || '').replace(/\r\n?/g, '\n');
    const draftNorm = typeof draftContent === 'string' ? draftContent.replace(/\r\n?/g, '\n') : null;
    let wrapPref = false;
    try { wrapPref = localStorage.getItem('slc.wrap') === '1'; } catch (e) { wrapPref = false; }
    rememberLastFile(file.path);
    const ed = {
      path: file.path,
      name: file.name,
      kind: file.kind,
      lang: '',
      original: original,
      initialValue: draftNorm !== null ? draftNorm : original,
      initialLine: Math.max(0, parseInt(gotoLine, 10) || 0),
      wrap: wrapPref,
      scrollTimer: null,
      baseHash: file.hash || null,
      draftTimer: null,
      draftWarned: false,
      dirty: false,
      saving: false,
      previewOn: file.kind === 'html' && state.previewOn && window.matchMedia('(min-width: 1181px)').matches,
      previewDevice: 'desktop',
      pvTimer: null,
      renderRaf: 0,
      findMatches: [],
      ui: null,
      pvFrame: null
    };
    try { ed.previewDevice = localStorage.getItem('slc.previewDevice') === 'mobile' ? 'mobile' : 'desktop'; } catch (e) { /* ignore */ }
    ed.lang = langFor(ed);
    state.editor = ed;
    renderEditorView(ed);
  }

  function renderEditorView(ed) {
    const main = document.getElementById('main');
    if (!main) return;
    main.className = 'main main--editor';
    const isHtml = ed.kind === 'html';
    const previewBtn = isHtml
      ? '<button class="btn btn--sm ' + (ed.previewOn ? 'btn--soft' : 'btn--ghost') + '" id="btn-preview" type="button" title="Предпросмотр страницы">' + icon('eye', 15) + '<span class="btn__label--opt">Предпросмотр</span></button>'
      : '';
    const blockIds = isHtml ? extractCommonBlockIds(ed.original) : [];
    const blocksBanner = blockIds.length
      ? '<div class="siteblocks editorblocks">' + icon('copy', 14) +
          '<div class="siteblocks__text"><strong>' + esc(t('В файле есть общие блоки.')) + '</strong> ' +
            esc(t('Правьте их в разделе «Общие блоки», чтобы изменения применились ко всем страницам; правка здесь изменит только этот файл.')) +
            ' <a class="siteblocks__link" href="#/blocks">' + esc(t('Открыть «Общие блоки»')) + '</a>' +
          '</div>' +
        '</div>'
      : '';
    main.innerHTML =
      '<div class="editorview">' +
        '<header class="edbar">' +
          '<div class="edbar__left">' +
            '<a class="btn btn--icon btn--ghost" href="' + hashForFiles(dirName(ed.path)) + '" title="К файлам" aria-label="К файлам">' + icon('arrowLeft', 17) + '</a>' +
            '<div class="edbar__file">' +
              '<div class="edbar__nameline"><span class="edbar__name" id="ed-name">' + esc(ed.name) + '</span><span class="edstate" id="ed-state"></span></div>' +
              '<div class="edbar__path" id="ed-path">' + esc(ed.path) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="edbar__actions">' +
            previewBtn +
            '<button class="btn btn--ghost btn--sm" id="btn-history" type="button" title="История версий">' + icon('clock', 15) + '<span class="btn__label--opt">История</span></button>' +
            '<button class="btn btn--primary btn--sm" id="btn-save" type="button" title="Сохранить (Ctrl+S)">' + icon('save', 15) + '<span>Сохранить</span></button>' +
            '<button class="btn btn--icon btn--sm btn--ghost" id="btn-edmenu" type="button" data-menu-btn aria-label="Действия с файлом" title="Действия с файлом">' + icon('more', 17) + '</button>' +
          '</div>' +
        '</header>' +
        blocksBanner +
        '<div class="edbody" id="edbody">' +
          '<section class="edpane">' +
            '<div class="findbar" id="findbar" hidden>' +
              '<div class="findbar__row">' +
                '<input class="input" id="find-q" placeholder="Найти в файле" autocomplete="off" spellcheck="false" aria-label="Найти в файле">' +
                '<span class="findbar__count" id="find-count"></span>' +
                '<button type="button" class="btn btn--icon btn--sm btn--quiet findbar__btn" id="find-prev" title="Предыдущее (Shift+Enter)" aria-label="Предыдущее">' + icon('chevronUp', 15) + '</button>' +
                '<button type="button" class="btn btn--icon btn--sm btn--quiet findbar__btn" id="find-next" title="Следующее (Enter)" aria-label="Следующее">' + icon('chevronDown', 15) + '</button>' +
                '<button type="button" class="btn btn--icon btn--sm btn--quiet findbar__btn" id="find-close" title="Закрыть (Esc)" aria-label="Закрыть">' + icon('x', 15) + '</button>' +
              '</div>' +
              '<div class="findbar__row">' +
                '<input class="input" id="find-r" placeholder="Заменить на" autocomplete="off" spellcheck="false" aria-label="Заменить на">' +
                '<button type="button" class="btn btn--sm btn--ghost" id="find-replace-all">Заменить всё</button>' +
              '</div>' +
            '</div>' +
            '<div class="codebox" id="codebox">' +
              '<div class="codebox__gutter"><pre id="code-gutter" aria-hidden="true"></pre></div>' +
              '<div class="codebox__stage">' +
                '<div class="codebox__paint" aria-hidden="true"><pre id="code-paint"></pre></div>' +
                '<textarea class="codebox__input" id="code-input" wrap="off" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" aria-label="Редактор кода"></textarea>' +
              '</div>' +
            '</div>' +
          '</section>' +
          '<aside class="edpreview" id="edpreview" hidden></aside>' +
        '</div>' +
        '<footer class="edstatus">' +
          '<span class="edstatus__item" id="st-lang">' + esc(langLabel(ed)) + '</span>' +
          '<span class="edstatus__item" id="st-pos">Стр 1, стлб 1</span>' +
          '<span class="edstatus__item hide-sm" id="st-lines"></span>' +
          '<span class="edstatus__spacer"></span>' +
          '<span class="edstatus__item hide-sm">UTF-8</span>' +
          '<span class="edstatus__item" id="st-size"></span>' +
        '</footer>' +
      '</div>';

    const ta = $('#code-input', main);
    const paint = $('#code-paint', main);
    const gutter = $('#code-gutter', main);
    ed.ui = {
      ta: ta,
      paint: paint,
      gutter: gutter,
      preview: $('#edpreview', main),
      stateEl: $('#ed-state', main),
      saveBtn: $('#btn-save', main),
      previewBtn: $('#btn-preview', main),
      menuBtn: $('#btn-edmenu', main),
      stPos: $('#st-pos', main),
      stLines: $('#st-lines', main),
      stSize: $('#st-size', main),
      findbar: $('#findbar', main),
      codebox: $('#codebox', main)
    };
    ta.value = ed.initialValue !== undefined ? ed.initialValue : ed.original;
    try { ta.setSelectionRange(0, 0); } catch (e) { /* ignore */ }
    applyEditorWrap(ed);
    const savedScroll = ed.initialLine > 0 ? null : readSavedScroll(ed.path);
    ta.scrollTop = savedScroll ? savedScroll.top : 0;
    ta.scrollLeft = savedScroll ? savedScroll.left : 0;
    editorRender(ed);
    editorUpdateDirtyUI(ed);
    editorUpdateCursor(ed);
    if (savedScroll) {
      requestAnimationFrame(() => {
        if (state.editor !== ed || !ed.ui) return;
        ed.ui.ta.scrollTop = savedScroll.top;
        ed.ui.ta.scrollLeft = savedScroll.left;
        editorSyncScroll(ed);
      });
    }

    ta.addEventListener('input', () => {
      editorScheduleRender(ed);
      editorUpdateDirtyUI(ed);
      editorUpdateCursor(ed);
      scheduleEditorDraft(ed);
      if (ed.previewOn) schedulePreview(ed);
    });
    ta.addEventListener('scroll', () => {
      editorSyncScroll(ed);
      if (ed.scrollTimer) clearTimeout(ed.scrollTimer);
      ed.scrollTimer = setTimeout(() => {
        ed.scrollTimer = null;
        saveScrollPos(ed.path, ta.scrollTop, ta.scrollLeft);
      }, 180);
    }, { passive: true });
    ['click', 'keyup'].forEach((ev) => ta.addEventListener(ev, () => editorUpdateCursor(ed)));
    ta.addEventListener('keydown', (e) => {
      const fbEl = ed.ui.findbar;
      if (fbEl && !fbEl.hidden && e.key === 'Enter') {
        const qi = document.getElementById('find-q');
        if (qi && qi.value) {
          e.preventDefault();
          findStep(ed, e.shiftKey ? -1 : 1);
        }
        return;
      }
      if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        if (!e.shiftKey) {
          insertAtCursor(ta, '  ');
        } else {
          const v = ta.value;
          const start = ta.selectionStart;
          const lineStart = v.lastIndexOf('\n', start - 1) + 1;
          if (v.slice(lineStart, lineStart + 2) === '  ') {
            ta.setRangeText('', lineStart, lineStart + 2, 'preserve');
            ta.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (ta.selectionStart === ta.selectionEnd) {
          const v = ta.value;
          const start = ta.selectionStart;
          const lineStart = v.lastIndexOf('\n', start - 1) + 1;
          const line = v.slice(lineStart, start);
          const m = line.match(/^[ \t]*/);
          const indent = m ? m[0] : '';
          if (indent) {
            e.preventDefault();
            insertAtCursor(ta, '\n' + indent);
          }
        }
      }
    });

    const saveBtn = ed.ui.saveBtn;
    saveBtn.addEventListener('click', () => saveEditor());
    $('#btn-history', main).addEventListener('click', () => openHistoryModal(ed));
    if (ed.ui.previewBtn) {
      ed.ui.previewBtn.addEventListener('click', () => setPreview(ed, !ed.previewOn));
    }
    ed.ui.menuBtn.addEventListener('click', () => editorMenu(ed));

    bindFindBar(ed);

    if (ed.previewOn) setPreview(ed, true);
    localizeTree(main);
    if (window.matchMedia('(min-width: 900px)').matches) {
      try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); }
    }
    if (ed.initialLine > 0) {
      const line = ed.initialLine;
      ed.initialLine = 0;
      requestAnimationFrame(() => {
        if (state.editor === ed && ed.ui) gotoEditorLine(ed, line);
      });
    }
  }

  function insertAtCursor(ta, text) {
    ta.focus();
    let ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (e) { ok = false; }
    if (!ok) {
      const s = ta.selectionStart;
      const e = ta.selectionEnd;
      ta.setRangeText(text, s, e, 'end');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function editorRender(ed) {
    const ui = ed.ui;
    if (!ui) return;
    const value = ui.ta.value;
    ui.paint.innerHTML = highlight(value, ed.lang) + '\n';
    const n = value.split('\n').length;
    let nums = '';
    for (let i = 1; i <= n; i++) nums += i + (i === n ? '' : '\n');
    ui.gutter.textContent = nums;
    editorSyncScroll(ed);
    const bytes = (typeof TextEncoder !== 'undefined') ? new TextEncoder().encode(value).length : value.length;
    if (ui.stSize) ui.stSize.textContent = fmtBytes(bytes);
    if (ui.stLines) ui.stLines.textContent = tn(n, 'lines');
  }

  function editorSyncScroll(ed) {
    const ui = ed.ui;
    if (!ui) return;
    ui.gutter.style.transform = 'translateY(' + (-ui.ta.scrollTop) + 'px)';
    ui.paint.style.transform = 'translate(' + (-ui.ta.scrollLeft) + 'px,' + (-ui.ta.scrollTop) + 'px)';
  }

  function editorScheduleRender(ed) {
    if (ed.renderRaf) return;
    ed.renderRaf = requestAnimationFrame(() => {
      ed.renderRaf = 0;
      if (state.editor === ed) editorRender(ed);
    });
  }

  function editorUpdateDirtyUI(ed) {
    const ui = ed.ui;
    if (!ui) return;
    const dirty = ui.ta.value !== ed.original;
    ed.dirty = dirty;
    if (ui.stateEl) {
      ui.stateEl.className = 'edstate' + (dirty ? ' edstate--dirty' : '');
      ui.stateEl.title = t(dirty ? 'Есть несохранённые изменения' : 'Файл сохранён');
      ui.stateEl.setAttribute('aria-label', t(dirty ? 'Есть несохранённые изменения' : 'Файл сохранён'));
      ui.stateEl.innerHTML = dirty
        ? '<span class="edstate__dot"></span><span>' + esc(t('Есть изменения')) + '</span>'
        : icon('check', 13) + '<span>' + esc(t('Сохранено')) + '</span>';
    }
    if (ui.saveBtn) {
      ui.saveBtn.disabled = !dirty || ed.saving;
    }
  }

  function editorUpdateCursor(ed) {
    const ui = ed.ui;
    if (!ui) return;
    const pos = ui.ta.selectionStart || 0;
    const before = ui.ta.value.slice(0, pos);
    const lines = before.split('\n');
    const row = lines.length;
    const col = lines[lines.length - 1].length + 1;
    if (ui.stPos) ui.stPos.textContent = t('Стр {row}, стлб {col}', { row: row, col: col });
  }

  function applyEditorWrap(ed) {
    if (!ed || !ed.ui) return;
    const ui = ed.ui;
    if (ui.codebox) ui.codebox.classList.toggle('codebox--wrap', !!ed.wrap);
    ui.ta.setAttribute('wrap', ed.wrap ? 'soft' : 'off');
    ui.ta.classList.toggle('codebox__input--wrap', !!ed.wrap);
    editorSyncScroll(ed);
    editorUpdateCursor(ed);
  }

  function toggleEditorWrap(ed) {
    if (!ed || !ed.ui) return;
    ed.wrap = !ed.wrap;
    try { localStorage.setItem('slc.wrap', ed.wrap ? '1' : '0'); } catch (e) { /* ignore */ }
    applyEditorWrap(ed);
    toast(t(ed.wrap ? 'Перенос строк включён' : 'Перенос строк выключен'), 'info');
  }

  function gotoEditorLine(ed, line) {
    if (!ed || !ed.ui) return;
    const ta = ed.ui.ta;
    const lines = ta.value.split('\n');
    const total = lines.length;
    const n = Math.max(1, Math.min(total, parseInt(line, 10) || 1));
    let pos = 0;
    for (let i = 0; i < n - 1; i++) pos += lines[i].length + 1;
    try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); }
    try { ta.setSelectionRange(pos, pos); } catch (e) { /* ignore */ }
    const y = (n - 1) * 22;
    ta.scrollTop = Math.max(0, y - Math.floor(ta.clientHeight / 3));
    editorSyncScroll(ed);
    editorUpdateCursor(ed);
    saveScrollPos(ed.path, ta.scrollTop, ta.scrollLeft);
  }

  function openGotoLineModal(ed) {
    if (!ed || !ed.ui) return;
    const ta = ed.ui.ta;
    const total = ta.value.split('\n').length;
    const pos = ta.selectionStart || 0;
    const cur = ta.value.slice(0, pos).split('\n').length;
    openModal({
      title: 'Перейти к строке',
      size: 'confirm',
      body:
        '<form id="goto-line-form" novalidate>' +
          '<div class="field"><label for="goto-line-input">' + esc(t('Номер строки (1–{max})', { max: total })) + '</label>' +
            '<input id="goto-line-input" class="input" type="number" min="1" max="' + total + '" value="' + cur + '" autocomplete="off"></div>' +
        '</form>',
      foot:
        '<button class="btn btn--ghost" type="button" data-modal-close>' + esc(t('Отмена')) + '</button>' +
        '<button class="btn btn--primary" type="submit" form="goto-line-form" id="goto-line-go">' + esc(t('Перейти')) + '</button>',
      onMount(modal) {
        const form = modal.querySelector('#goto-line-form');
        const input = modal.querySelector('#goto-line-input');
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          let n = parseInt(input.value, 10);
          if (!Number.isFinite(n)) return;
          n = Math.max(1, Math.min(total, n));
          closeModal();
          gotoEditorLine(ed, n);
        });
        setTimeout(() => { try { input.focus(); input.select(); } catch (e) { /* ignore */ } }, 30);
      }
    });
  }

  function refreshEditorLocale(ed) {
    if (!ed || !ed.ui) return;
    const stLang = document.getElementById('st-lang');
    if (stLang) stLang.textContent = t(langLabel(ed));
    editorRender(ed);
    editorUpdateDirtyUI(ed);
    editorUpdateCursor(ed);
    const ui = ed.ui;
    if (ui.saveBtn) {
      const lab = ui.saveBtn.querySelector('span');
      if (lab) lab.textContent = t(ed.saving ? 'Сохраняю…' : 'Сохранить');
    }
  }

  async function saveEditor(force, ignoreSyntax) {
    const ed = state.editor;
    if (!ed || !ed.ui) return false;
    if (ed.saving) return false;
    const ui = ed.ui;
    const value = ui.ta.value;
    if (value === ed.original) {
      editorUpdateDirtyUI(ed);
      return true;
    }
    ed.saving = true;
    const label = ui.saveBtn ? ui.saveBtn.querySelector('span') : null;
    if (ui.saveBtn) {
      ui.saveBtn.disabled = true;
      ui.saveBtn.classList.add('is-busy');
    }
    if (label) label.textContent = t('Сохраняю…');
    try {
      const payload = { path: ed.path, content: value };
      if (ed.baseHash) payload.base_hash = ed.baseHash;
      if (force) payload.force = true;
      if (ignoreSyntax) payload.ignore_syntax = true;
      const res = await api('save', { method: 'POST', data: payload });
      ed.saving = false;
      if (ed.draftTimer) { clearTimeout(ed.draftTimer); ed.draftTimer = null; }
      clearDraft(ed.path);
      if (state.editor !== ed) {
        toast(t('Файл сохранён: {path}', { path: ed.path }), 'success');
        return true;
      }
      ed.original = value;
      ed.baseHash = res.hash || ed.baseHash;
      editorUpdateDirtyUI(ed);
      if (ui.saveBtn) ui.saveBtn.classList.remove('is-busy');
      if (label) label.textContent = t('Сохранить');
      editorRender(ed);
      if (res.unchanged) toast(t('Изменений нет: файл не изменился.'), 'info');
      else if (res.backup) toast(t('Файл сохранён. Предыдущая версия добавлена в историю.'), 'success');
      else toast(t('Файл сохранён.'), 'success');
      if (ed.previewOn) updatePreviewNow(ed);
      return true;
    } catch (err) {
      ed.saving = false;
      if (state.editor === ed) {
        editorUpdateDirtyUI(ed);
        if (ui.saveBtn) {
          ui.saveBtn.classList.remove('is-busy');
          ui.saveBtn.disabled = false;
        }
        if (label) label.textContent = t('Сохранить');
      }
      if (err.status === 409) {
        openSaveConflictModal('editor', ed);
        return false;
      }
      if (err.status === 422 && !ignoreSyntax && state.editor === ed) {
        const accepted = await confirmInvalidSave(err);
        return accepted && state.editor === ed && saveEditor(force, true);
      }
      toast(err.message || t('Не удалось сохранить файл.'), 'error');
      return false;
    }
  }

  function editorMenu(ed) {
    const items = [];
    if (ed.kind !== 'config' && SERVICE_FILES.indexOf(ed.name) === -1) {
      if (ed.kind === 'html') {
        items.push({ label: t('Открыть на сайте'), icon: 'monitor', onClick: () => navigate(hashForSite(ed.path)) });
      } else {
        items.push({ label: t('Открыть на сайте'), icon: 'external', onClick: () => window.open(fileUrl(ed.path), '_blank', 'noopener') });
      }
    }
    items.push({ label: t('Перейти к строке… (Ctrl+G)'), icon: 'chevronRight', onClick: () => openGotoLineModal(ed) });
    items.push({ label: t(ed.wrap ? 'Выключить перенос строк' : 'Включить перенос строк'), icon: 'list', onClick: () => toggleEditorWrap(ed) });
    items.push('sep');
    items.push({ label: t('История версий'), icon: 'clock', onClick: () => openHistoryModal(ed) });
    items.push({ label: t('Скачать'), icon: 'download', onClick: () => downloadFile(ed.path) });
    items.push({ label: t('Переименовать'), icon: 'rename', onClick: () => renameCurrentFile(ed) });
    items.push({ label: t('Переместить в папку…'), icon: 'folder', onClick: () => moveCurrentFile(ed) });
    items.push({ label: ed.kind === 'html' ? t('Копировать страницу') : t('Копировать файл'), icon: 'copy', onClick: () => duplicateCurrentFile(ed) });
    items.push('sep');
    items.push({ label: t('Удалить'), icon: 'trash', danger: true, onClick: () => deleteCurrentFile(ed) });
    openPopover(ed.ui.menuBtn, items, ed.path, 'editor-menu');
  }

  function renameCurrentFile(ed) {
    openRenameModal({ path: ed.path, name: ed.name }, (res) => {
      if (res.unchanged) return;
      moveDraft(ed.path, res.path);
      ed.path = res.path;
      ed.name = baseName(res.path);
      ed.kind = kindFromName(ed.name);
      if (state.route && state.route.name === 'editor') state.route.path = res.path;
      const nh = hashForEdit(res.path);
      state.currentHash = nh;
      try { history.replaceState(null, '', nh); } catch (e) { /* ignore */ }
      const n = document.getElementById('ed-name');
      if (n) n.textContent = ed.name;
      const p = document.getElementById('ed-path');
      if (p) p.textContent = ed.path;
    });
  }

  function moveCurrentFile(ed) {
    openMoveModal({ path: ed.path, name: ed.name, kind: ed.kind }, (res) => {
      if (res.unchanged) return;
      moveDraft(ed.path, res.path);
      ed.path = res.path;
      ed.name = res.name || baseName(res.path);
      ed.kind = kindFromName(ed.name);
      if (state.route && state.route.name === 'editor') state.route.path = res.path;
      const nh = hashForEdit(res.path);
      state.currentHash = nh;
      try { history.replaceState(null, '', nh); } catch (e) { /* ignore */ }
      const n = document.getElementById('ed-name');
      if (n) n.textContent = ed.name;
      const p = document.getElementById('ed-path');
      if (p) p.textContent = ed.path;
    });
  }

  async function duplicateCurrentFile(ed) {
    if (ed.dirty) {
      toast(t('Сначала сохраните изменения: копия создаётся из сохранённой на диске версии.'), 'info');
      return;
    }
    try {
      const res = await api('duplicate', { method: 'POST', data: { path: ed.path } });
      toast(t(ed.kind === 'html' ? 'Страница скопирована: {path}' : 'Создана копия: {path}', { path: res.path }), 'success');
      navigate(hashForEdit(res.path));
    } catch (err) {
      toast(err.message || t('Не удалось создать копию.'), 'error');
    }
  }

  function deleteCurrentFile(ed) {
    openConfirm({
      title: 'Удалить файл?',
      text: t('Файл {path} будет перемещён в корзину. Его можно будет восстановить.', { path: '<code data-raw>' + esc(ed.path) + '</code>' }),
      confirmLabel: 'Удалить в корзину',
      danger: true,
      onConfirm: async () => {
        await api('delete', { method: 'POST', data: { path: ed.path } });
        setTrashCount((state.trashCount || 0) + 1);
        if (ed.draftTimer) { clearTimeout(ed.draftTimer); ed.draftTimer = null; }
        clearDraft(ed.path);
        ed.dirty = false;
        state.editor = null;
        toast('Файл перемещён в корзину', 'success');
        navigate(hashForFiles(dirName(ed.path)));
      }
    });
  }

  /* ---------- preview ---------- */

  function previewDoc(ed) {
    const html = ed.ui ? ed.ui.ta.value : '';
    const base = dirUrlOfFile(ed.path);
    const tag = '<meta http-equiv="Content-Security-Policy" content="script-src \'none\'; object-src \'none\'; form-action \'none\'"><base href="' + esc(base) + '">';
    if (/<head(\s[^>]*)?>/i.test(html)) return html.replace(/<head(\s[^>]*)?>/i, (m) => m + tag);
    if (/<html(\s[^>]*)?>/i.test(html)) return html.replace(/<html(\s[^>]*)?>/i, (m) => m + '<head>' + tag + '</head>');
    return tag + html;
  }

  function updatePreviewNow(ed) {
    if (!ed || !ed.pvFrame) return;
    try { ed.pvFrame.srcdoc = previewDoc(ed); } catch (e) { /* ignore */ }
  }

  function schedulePreview(ed) {
    if (ed.pvTimer) clearTimeout(ed.pvTimer);
    ed.pvTimer = setTimeout(() => {
      ed.pvTimer = null;
      if (state.editor === ed && ed.previewOn) updatePreviewNow(ed);
    }, 450);
  }

  function setPreview(ed, on) {
    if (!ed || !ed.ui || ed.kind !== 'html') return;
    ed.previewOn = !!on;
    state.previewOn = !!on;
    try { localStorage.setItem('slc.preview', on ? '1' : '0'); } catch (e) { /* ignore */ }
    const ui = ed.ui;
    const aside = ui.preview;
    if (ui.previewBtn) {
      ui.previewBtn.classList.toggle('btn--soft', !!on);
      ui.previewBtn.classList.toggle('btn--ghost', !on);
    }
    if (on) {
      aside.hidden = false;
      const dev = ed.previewDevice === 'mobile' ? 'mobile' : 'desktop';
      aside.innerHTML =
        '<div class="edpreview__bar">' +
          '<span class="edpreview__label">' + icon('eye', 14) + ' Предпросмотр</span>' +
          '<div class="seg" role="group" aria-label="' + esc(t('Ширина предпросмотра')) + '">' +
            '<button type="button" class="seg__btn' + (dev === 'desktop' ? ' is-active' : '') + '" data-pdev="desktop" title="Десктоп" aria-label="Десктоп">' + icon('monitor', 14) + '</button>' +
            '<button type="button" class="seg__btn' + (dev === 'mobile' ? ' is-active' : '') + '" data-pdev="mobile" title="Телефон" aria-label="Телефон">' + icon('phone', 14) + '</button>' +
          '</div>' +
          '<button type="button" class="btn btn--icon btn--sm btn--quiet" id="pv-refresh" title="Обновить предпросмотр" aria-label="Обновить предпросмотр">' + icon('refresh', 15) + '</button>' +
          '<button type="button" class="btn btn--icon btn--sm btn--quiet" id="pv-close" title="Закрыть предпросмотр" aria-label="Закрыть предпросмотр">' + icon('x', 15) + '</button>' +
        '</div>' +
        '<div class="edpreview__stage">' +
          '<div class="edpreview__holder' + (dev === 'mobile' ? ' is-mobile' : '') + '" id="pv-holder">' +
            '<iframe id="pv-frame" title="' + esc(t('Предпросмотр страницы')) + '" sandbox="allow-same-origin"></iframe>' +
          '</div>' +
        '</div>';
      aside.querySelectorAll('[data-pdev]').forEach((b) => b.addEventListener('click', () => {
        ed.previewDevice = b.dataset.pdev === 'mobile' ? 'mobile' : 'desktop';
        try { localStorage.setItem('slc.previewDevice', ed.previewDevice); } catch (e) { /* ignore */ }
        aside.querySelectorAll('[data-pdev]').forEach((x) => x.classList.toggle('is-active', x === b));
        const holder = aside.querySelector('#pv-holder');
        if (holder) holder.classList.toggle('is-mobile', ed.previewDevice === 'mobile');
      }));
      const rf = aside.querySelector('#pv-refresh');
      if (rf) rf.addEventListener('click', () => updatePreviewNow(ed));
      const cl = aside.querySelector('#pv-close');
      if (cl) cl.addEventListener('click', () => setPreview(ed, false));
      ed.pvFrame = aside.querySelector('#pv-frame');
      localizeTree(aside);
      updatePreviewNow(ed);
    } else {
      if (ed.pvTimer) clearTimeout(ed.pvTimer);
      ed.pvTimer = null;
      ed.pvFrame = null;
      aside.hidden = true;
      aside.innerHTML = '';
    }
  }

  /* ---------- find & replace ---------- */

  function findMatchesOf(text, q) {
    const out = [];
    if (!q) return out;
    const hay = text.toLowerCase();
    const needle = q.toLowerCase();
    if (!needle) return out;
    let from = 0;
    while (out.length < 5000) {
      const i = hay.indexOf(needle, from);
      if (i === -1) break;
      out.push(i);
      from = i + Math.max(1, needle.length);
    }
    return out;
  }

  function bindFindBar(ed) {
    const fb = ed.ui.findbar;
    if (!fb) return;
    const qInput = $('#find-q', fb);
    const rInput = $('#find-r', fb);
    qInput.addEventListener('input', () => refreshFindCount(ed));
    qInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        findStep(ed, e.shiftKey ? -1 : 1);
      }
    });
    $('#find-prev', fb).addEventListener('click', () => findStep(ed, -1));
    $('#find-next', fb).addEventListener('click', () => findStep(ed, 1));
    $('#find-close', fb).addEventListener('click', () => closeFind());
    $('#find-replace-all', fb).addEventListener('click', () => replaceAllInEditor(ed, qInput, rInput));
  }

  function openFind() {
    const ed = state.editor;
    if (!ed || !ed.ui || !ed.ui.findbar) return;
    const fb = ed.ui.findbar;
    const qInput = $('#find-q', fb);
    const ta = ed.ui.ta;
    const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    fb.hidden = false;
    if (sel && sel.length <= 120 && sel.indexOf('\n') === -1) qInput.value = sel;
    qInput.focus();
    qInput.select();
    refreshFindCount(ed);
  }

  function closeFind() {
    const ed = state.editor;
    if (!ed || !ed.ui || !ed.ui.findbar) return;
    ed.ui.findbar.hidden = true;
    try { ed.ui.ta.focus({ preventScroll: true }); } catch (e) { ed.ui.ta.focus(); }
  }

  function refreshFindCount(ed) {
    const fb = ed.ui.findbar;
    if (!fb) return;
    const qInput = $('#find-q', fb);
    const countEl = $('#find-count', fb);
    const q = qInput.value;
    if (!q) {
      countEl.textContent = '';
      ed.findMatches = [];
      return;
    }
    const matches = findMatchesOf(ed.ui.ta.value, q);
    ed.findMatches = matches;
    if (!matches.length) {
      countEl.textContent = '0';
      return;
    }
    const cur = matches.indexOf(ed.ui.ta.selectionStart);
    countEl.textContent = cur >= 0 ? (cur + 1) + ' / ' + matches.length : String(matches.length);
  }

  function findStep(ed, dir) {
    const fb = ed.ui.findbar;
    if (!fb) return;
    const qInput = $('#find-q', fb);
    const ta = ed.ui.ta;
    const q = qInput.value;
    if (!q) return;
    const matches = findMatchesOf(ta.value, q);
    ed.findMatches = matches;
    if (!matches.length) {
      refreshFindCount(ed);
      return;
    }
    const cur = ta.selectionStart;
    let idx;
    if (dir > 0) {
      idx = matches.findIndex((m) => m > cur || (m === cur && ta.selectionEnd === cur));
      if (idx === -1 || (idx === 0 && matches[0] === cur)) {
        const after = matches.findIndex((m) => m > cur);
        idx = after === -1 ? 0 : after;
      }
    } else {
      let prev = -1;
      for (let i = 0; i < matches.length; i++) {
        if (matches[i] < cur) prev = i;
        else break;
      }
      idx = prev === -1 ? matches.length - 1 : prev;
    }
    const m = matches[idx];
    try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); }
    ta.setSelectionRange(m, m + q.length);
    const lineNo = ta.value.slice(0, m).split('\n').length - 1;
    const y = lineNo * 22 + 14;
    if (y < ta.scrollTop + 20 || y > ta.scrollTop + ta.clientHeight - 60) {
      ta.scrollTop = Math.max(0, y - Math.floor(ta.clientHeight / 3));
    }
    editorSyncScroll(ed);
    refreshFindCount(ed);
  }

  function replaceAllInEditor(ed, qInput, rInput) {
    const q = qInput.value;
    if (!q) return;
    const repl = rInput.value;
    const ta = ed.ui.ta;
    const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    let count = 0;
    const next = ta.value.replace(re, () => { count++; return repl; });
    if (!count) {
      toast('Совпадений для замены не найдено.', 'info');
      return;
    }
    if (next === ta.value) {
      toast('Текст файла не изменился.', 'info');
      return;
    }
    ta.value = next;
    editorRender(ed);
    editorUpdateDirtyUI(ed);
    editorUpdateCursor(ed);
    scheduleEditorDraft(ed);
    if (ed.previewOn) schedulePreview(ed);
    refreshFindCount(ed);
    toast(t('Заменено вхождений: {n}', { n: count }), 'success');
  }

  /* ---------- shared blocks ---------- */

  function stopBlocksJob() {
    if (state.blocks.jobTimer) {
      clearTimeout(state.blocks.jobTimer);
      state.blocks.jobTimer = null;
    }
  }

  function blocksTaskTitle(job) {
    if (!job) return '';
    if (job.type === 'apply') {
      return t('Применяем блок «{name}» ко всем страницам…', { name: job.blockName || job.blockId || '' });
    }
    if (job.type === 'unmark') {
      return t('Убираем маркеры блока «{name}» со страниц…', { name: job.blockName || job.blockId || '' });
    }
    return t('Размечаем общие блоки на страницах…');
  }

  function blocksJobHTML(job) {
    if (!job) return '';
    const total = Math.max(0, job.total || 0);
    const done = Math.min(total, job.processed || 0);
    const pct = total > 0 ? Math.round((done / total) * 100) : (job.status === 'running' ? 0 : 100);
    const running = job.status === 'running';
    const errors = Array.isArray(job.errors) ? job.errors : [];
    const title = running
      ? blocksTaskTitle(job)
      : (job.type === 'apply'
          ? (job.blockName ? t('Блок «{name}» применён', { name: job.blockName }) : t('Блок применён'))
          : (job.type === 'unmark'
              ? (job.blockName ? t('Маркеры блока «{name}» убраны', { name: job.blockName }) : t('Маркеры блока убраны'))
              : t('Разметка страниц завершена')));
    return (
      '<section class="panel blocks-job' + (running ? ' is-running' : ' is-done') + '" id="blocks-job">' +
        '<div class="panel__head">' +
          '<h2 class="panel__title">' + esc(title) + '</h2>' +
          '<span class="blocks-job__count">' + done + ' / ' + total + '</span>' +
        '</div>' +
        '<div class="panel__body blocks-job__body">' +
          '<div class="blocks-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span style="width:' + pct + '%"></span></div>' +
          '<div class="blocks-job__meta">' +
            '<span>' + esc(t('Обработано: {n}', { n: done })) + '</span>' +
            '<span>' + esc(t('Изменено файлов: {n}', { n: job.changed || 0 })) + '</span>' +
            '<span>' + esc(t('Пропущено: {n}', { n: job.skipped || 0 })) + '</span>' +
          '</div>' +
          (errors.length
            ? '<div class="blocks-job__errors"><div class="blocks-job__err-title">' + esc(t('Ошибки ({n})', { n: errors.length })) + '</div>' +
                errors.map((e) => '<div class="blocks-job__err">' + esc(e) + '</div>').join('') +
              '</div>'
            : '') +
        '</div>' +
      '</section>'
    );
  }

  function updateBlocksJobSlot() {
    const slot = document.getElementById('blocks-job-slot');
    if (!slot) return;
    slot.innerHTML = blocksJobHTML(state.blocks.job);
    localizeTree(slot);
  }

  function blockTypeLabel(block) {
    const cls = String(block.classes || '').trim();
    return '<' + block.tag + (cls ? ' class="' + cls + '"' : '') + '>';
  }

  async function loadBlocks(blockId, token) {
    stopBlocksJob();
    state.blocks.loading = true;
    state.blocks.error = null;
    const main = document.getElementById('main');
    if (main) main.innerHTML = '<div class="editor-loading">' + esc(t('Загружаем общие блоки…')) + '</div>';
    try {
      const res = await api('blocks');
      if (state.viewToken !== token) return;
      state.blocks.loading = false;
      state.blocks.data = res;
      state.blocks.job = res.job || null;
      rememberBlockDefs(res);
      renderBlocksPage(blockId || '');
      if (state.blocks.job && state.blocks.job.status === 'running') {
        runBlocksJob(token, blockId || '');
      }
    } catch (err) {
      if (state.viewToken !== token) return;
      state.blocks.loading = false;
      state.blocks.error = err;
      renderLoadError(t('Не удалось загрузить общие блоки'), err, () => loadBlocks(blockId, state.viewToken));
    }
  }

  async function refreshBlocksData(token, blockId) {
    try {
      const res = await api('blocks');
      if (state.viewToken !== token) return;
      state.blocks.data = res;
      state.blocks.job = res.job || null;
      rememberBlockDefs(res);
      renderBlocksPage(blockId || '');
      if (state.blocks.job && state.blocks.job.status === 'running') {
        runBlocksJob(token, blockId || '');
      }
    } catch (err) {
      toast(err.message || t('Не удалось обновить данные.'), 'error');
    }
  }

  function rememberBlockDefs(res) {
    if (!res || !Array.isArray(res.blocks)) return;
    const map = {};
    res.blocks.forEach((b) => { map[b.id] = { id: b.id, name: b.name }; });
    state.blockDefsCache = map;
  }

  function runBlocksJob(token, blockId) {
    stopBlocksJob();
    const step = async () => {
      const job = state.blocks.job;
      if (!job || job.status !== 'running') return;
      try {
        const res = await api('blocks-job-step', { method: 'POST', data: {} });
        if (state.viewToken !== token) return;
        state.blocks.job = res.job || null;
        updateBlocksJobSlot();
        if (res.job && res.job.status === 'running') {
          state.blocks.jobTimer = setTimeout(step, 100);
        } else {
          state.blocks.jobTimer = null;
          const doneJob = res.job || null;
          if (doneJob && doneJob.type === 'apply') toast(t('Общий блок применён'), 'success');
          else if (doneJob && doneJob.type === 'unmark') toast(t('Маркеры блока убраны'), 'success');
          else toast(t('Общие блоки размечены'), 'success');
          await refreshBlocksData(token, blockId || '');
        }
      } catch (err) {
        state.blocks.jobTimer = null;
        toast(err.message || t('Не удалось выполнить операцию.'), 'error');
        await refreshBlocksData(token, blockId || '');
      }
    };
    state.blocks.jobTimer = setTimeout(step, 60);
  }

  function renderBlocksPage(blockId) {
    const main = document.getElementById('main');
    if (!main) return;
    const data = state.blocks.data || { blocks: [], scan: { candidates: [], scanned: 0, total: 0, at: 0 }, job: null };
    if (blockId) {
      renderBlockDetailPage(main, blockId, data);
      return;
    }
    const blocks = Array.isArray(data.blocks) ? data.blocks : [];
    const scan = data.scan || { candidates: [], scanned: 0, total: 0, at: 0, };
    const candidates = Array.isArray(scan.candidates) ? scan.candidates : [];
    const jobRunning = !!(state.blocks.job && state.blocks.job.status === 'running');
    state.blocks.scanBusy = false;

    const blocksHTML = blocks.length
      ? blocks.map((b) =>
          '<div class="blocks-row">' +
            '<div class="blocks-row__icon">' + icon('copy', 18) + '</div>' +
            '<div class="blocks-row__main">' +
              '<a class="blocks-row__name" href="#/blocks/' + encodeURIComponent(b.id) + '">' + esc(b.name) + '</a>' +
              '<div class="blocks-row__meta">' +
                '<code>' + esc(blockTypeLabel(b)) + '</code>' +
                '<span>' + esc(t('страниц: {n}', { n: b.pages || 0 })) + '</span>' +
                '<span>' + esc(fmtBytes(b.size || 0)) + '</span>' +
                (b.active && b.active.elements && b.active.elements.length ? '<span>' + esc(t('активный пункт меню')) + '</span>' : '') +
              '</div>' +
            '</div>' +
            '<div class="blocks-row__actions">' +
              '<a class="btn btn--ghost btn--sm" href="#/blocks/' + encodeURIComponent(b.id) + '">' + icon('edit', 14) + '<span>' + esc(t('Открыть')) + '</span></a>' +
              '<button class="btn btn--icon btn--sm btn--danger-quiet" type="button" data-block-del="' + esc(b.id) + '" title="' + esc(t('Удалить блок')) + '" aria-label="' + esc(t('Удалить блок')) + '"' + (jobRunning ? ' disabled' : '') + '>' + icon('trash', 15) + '</button>' +
            '</div>' +
          '</div>'
        ).join('')
      : '<div class="empty">' +
          '<div class="empty__icon">' + icon('copy', 22) + '</div>' +
          '<div class="empty__title">' + esc(t('Общие блоки пока не размечены')) + '</div>' +
          '<div class="empty__text">' + esc(candidates.length
            ? t('Внизу найдены общие блоки. Отметьте нужные, задайте названия и нажмите «Разметить блоки».')
            : t('Нажмите «Разметить блоки» — панель просканирует страницы, найдёт повторяющиеся шапку, меню, подвал и другие блоки, а после подтверждения разметит их на всех страницах.')) + '</div>' +
          '<div class="blocks-empty-actions"><button class="btn btn--primary" type="button" id="blocks-empty-mark"' + (jobRunning ? ' disabled' : '') + '>' + icon('copy', 15) + '<span>' + esc(t('Разметить блоки')) + '</span></button></div>' +
        '</div>';

    let candidatesHTML = '';
    if (!scan.at) {
      candidatesHTML =
        '<div class="empty blocks-empty-scan">' +
          '<div class="empty__icon">' + icon('search', 22) + '</div>' +
          '<div class="empty__title">' + esc(t('Поиск ещё не запускался')) + '</div>' +
          '<div class="empty__text">' + esc(t('Панель проверит выборку страниц, сравнит структуру блоков и покажет повторяющиеся.')) + '</div>' +
        '</div>';
    } else if (!candidates.length) {
      candidatesHTML =
        '<div class="empty blocks-empty-scan">' +
          '<div class="empty__icon">' + icon('search', 22) + '</div>' +
          '<div class="empty__title">' + esc(t('Общие блоки не найдены')) + '</div>' +
          '<div class="empty__text">' + esc(t('Проверено страниц: {n}. Попробуйте повторить поиск после изменения структуры страниц.', { n: scan.scanned || 0 })) + '</div>' +
        '</div>';
    } else {
      const fresh = candidates.filter((c) => !c.existing);
      const rows = candidates.map((c) => {
        const meta = c.tag + (String(c.classes || '').trim() ? '.' + String(c.classes).trim().split(/\s+/).join('.') : '');
        const id = 'cand-' + c.id;
        return (
          '<div class="blocks-cand' + (c.existing ? ' is-existing' : '') + '">' +
            '<input type="checkbox" id="' + esc(id) + '" data-cand-check value="' + esc(c.id) + '"' + (c.existing ? ' disabled' : '') + '>' +
            '<div class="blocks-cand__main">' +
              '<div class="blocks-cand__top">' +
                '<label class="blocks-cand__label" for="' + esc(id) + '">' + esc(t(c.label)) + '</label>' +
                (c.existing ? '<span class="blocks-cand__badge">' + esc(t('Уже добавлен')) + '</span>' : '') +
              '</div>' +
              '<div class="blocks-cand__meta"><code>' + esc(meta) + '</code><span>' + esc(t('на {n} из {m} страниц', { n: c.pages, m: scan.scanned || 0 })) + '</span></div>' +
              (c.excerpt ? '<div class="blocks-cand__excerpt">' + esc(c.excerpt) + '</div>' : '') +
              (!c.existing
                ? '<input class="input blocks-cand__name" data-cand-name="' + esc(c.id) + '" value="' + esc(t(c.label)) + '" maxlength="80" placeholder="' + esc(t('Название блока')) + '" aria-label="' + esc(t('Название блока')) + '">'
                : '') +
            '</div>' +
          '</div>'
        );
      }).join('');
      candidatesHTML =
        '<section class="panel blocks-scan-panel" id="blocks-scan-panel">' +
          '<div class="panel__head">' +
            '<h2 class="panel__title">' + esc(t('Найденные общие блоки')) + '</h2>' +
            '<div class="blocks-scan-tools">' +
              '<label class="check blocks-cand-all"><input type="checkbox" id="blocks-cand-all"' + (!fresh.length || jobRunning ? ' disabled' : '') + '><span>' + esc(t('Выделить все')) + '</span></label>' +
              '<span class="panel__meta">' + esc(t('Проверено страниц: {n} из {m}', { n: scan.scanned || 0, m: scan.total || 0 })) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="panel__body blocks-cands">' + rows + '</div>' +
          '<div class="blocks-scan-actions">' +
            '<button class="btn btn--primary" type="button" id="blocks-add"' + (!fresh.length || jobRunning ? ' disabled' : '') + '>' + icon('copy', 15) + '<span>' + esc(t('Разметить блоки')) + '</span></button>' +
          '</div>' +
        '</section>';
    }

    main.innerHTML =
      '<div class="page">' +
        '<div class="page__head">' +
          '<div>' +
            '<h1 class="page__title">' + esc(t('Общие блоки')) + '</h1>' +
            '<p class="page__sub">' + esc(t('Повторяющиеся блоки сайта: шапка, меню, подвал, cookie-баннер и другие. Правка блока применяется ко всем страницам сразу.')) + '</p>' +
          '</div>' +
          '<div class="page__actions">' +
            '<button class="btn btn--ghost" type="button" id="blocks-scan"' + (jobRunning ? ' disabled' : '') + '>' + icon('search', 15) + '<span id="blocks-scan-label">' + esc(t('Найти общие блоки')) + '</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="blocks-job-slot" id="blocks-job-slot">' + blocksJobHTML(state.blocks.job) + '</div>' +
        '<section class="panel blocks-list-panel">' +
          '<div class="panel__head"><h2 class="panel__title">' + esc(t('Блоки сайта')) + '</h2></div>' +
          '<div class="panel__body blocks-list">' + blocksHTML + '</div>' +
        '</section>' +
        candidatesHTML +
      '</div>';
    localizeTree(main);

    const scanBtn = $('#blocks-scan', main);
    if (scanBtn) {
      scanBtn.addEventListener('click', async () => {
        if (state.blocks.scanBusy) return;
        const token = state.viewToken;
        state.blocks.scanBusy = true;
        scanBtn.disabled = true;
        const label = $('#blocks-scan-label', scanBtn);
        if (label) label.textContent = t('Сканируем страницы…');
        try {
          const res = await api('blocks-scan', { method: 'POST', data: {} });
          if (state.viewToken !== token) return;
          state.blocks.scanBusy = false;
          state.blocks.data = res;
          state.blocks.job = res.job || null;
          rememberBlockDefs(res);
          const found = (res.scan && res.scan.candidates ? res.scan.candidates.length : 0);
          renderBlocksPage('');
          toast(t('Поиск завершён. Найдено блоков: {n}', { n: found }), 'success');
        } catch (err) {
          state.blocks.scanBusy = false;
          scanBtn.disabled = false;
          if (label) label.textContent = t('Найти общие блоки');
          toast(err.message || t('Не удалось выполнить поиск.'), 'error');
        }
      });
    }

    const allCb = $('#blocks-cand-all', main);
    const candChecks = $$('[data-cand-check]', main);
    const syncCandAll = () => {
      if (!allCb) return;
      const enabled = candChecks.filter((cb) => !cb.disabled);
      const checked = enabled.filter((cb) => cb.checked).length;
      allCb.checked = enabled.length > 0 && checked === enabled.length;
      allCb.indeterminate = checked > 0 && checked < enabled.length;
    };
    if (allCb) {
      allCb.addEventListener('change', () => {
        candChecks.forEach((cb) => {
          if (!cb.disabled) cb.checked = allCb.checked;
        });
        syncCandAll();
      });
      candChecks.forEach((cb) => cb.addEventListener('change', syncCandAll));
      syncCandAll();
    }

    const emptyMarkBtn = $('#blocks-empty-mark', main);
    if (emptyMarkBtn) {
      emptyMarkBtn.addEventListener('click', () => {
        if (emptyMarkBtn.disabled) return;
        if (candidates.length) {
          const panel = $('#blocks-scan-panel', main);
          if (panel) {
            panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
            const first = panel.querySelector('[data-cand-check]:not(:disabled)');
            if (first) setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 250);
          }
        } else if (scanBtn) {
          scanBtn.click();
        }
      });
    }

    const addBtn = $('#blocks-add', main);
    if (addBtn) {
      addBtn.addEventListener('click', async () => {
        if (addBtn.disabled) return;
        const token = state.viewToken;
        const items = [];
        $$('[data-cand-check]', main).forEach((cb) => {
          if (!cb.checked || cb.disabled) return;
          const id = cb.value;
          const nameInput = main.querySelector('[data-cand-name="' + id.replace(/"/g, '\\"') + '"]');
          items.push({ id: id, name: nameInput ? nameInput.value.trim() : '' });
        });
        if (!items.length) {
          toast(t('Выберите хотя бы один блок.'), 'info');
          return;
        }
        addBtn.disabled = true;
        try {
          const res = await api('blocks-create', { method: 'POST', data: { items: items } });
          if (state.viewToken !== token) return;
          state.blocks.data = res;
          state.blocks.job = res.job || null;
          rememberBlockDefs(res);
          renderBlocksPage('');
          toast(t('Добавлено блоков: {n}', { n: items.length }), 'success');
          if (state.blocks.job && state.blocks.job.status === 'running') {
            runBlocksJob(token, '');
          }
        } catch (err) {
          addBtn.disabled = false;
          toast(err.message || t('Не удалось добавить блоки.'), 'error');
        }
      });
    }

    $$('[data-block-del]', main).forEach((btn) => btn.addEventListener('click', () => {
      const id = btn.dataset.blockDel;
      const block = blocks.find((b) => b.id === id);
      if (!block) return;
      openConfirm({
        title: t('Удалить общий блок «{name}»?', { name: block.name }),
        text: esc(t('Маркеры блока будут убраны со всех страниц, содержимое страниц не удаляется.')),
        confirmLabel: t('Удалить блок'),
        danger: true,
        onConfirm: async () => {
          const token = state.viewToken;
          const res = await api('blocks-delete', { method: 'POST', data: { id: id } });
          if (state.viewToken !== token) return;
          state.blocks.data = res;
          state.blocks.job = res.job || null;
          rememberBlockDefs(res);
          renderBlocksPage('');
          toast(t('Блок удалён'), 'success');
          if (state.blocks.job && state.blocks.job.status === 'running') {
            runBlocksJob(token, '');
          }
        }
      });
    }));
  }

  function renderBlockDetailPage(main, blockId, data) {
    const block = (data.blocks || []).find((b) => b.id === blockId);
    if (!block) {
      main.innerHTML =
        '<div class="page page--narrow">' +
          '<div class="page__head"><div><h1 class="page__title">' + esc(t('Общие блоки')) + '</h1></div></div>' +
          '<div class="panel"><div class="empty"><div class="empty__icon">' + icon('alert', 22) + '</div>' +
            '<div class="empty__title">' + esc(t('Блок не найден')) + '</div>' +
            '<div class="empty__text">' + esc(t('Возможно, он был удалён.')) + '</div>' +
            '<a class="btn btn--ghost" href="#/blocks" style="margin-top:12px">' + icon('arrowLeft', 15) + '<span>' + esc(t('К общим блокам')) + '</span></a>' +
          '</div></div>' +
        '</div>';
      localizeTree(main);
      return;
    }
    const jobRunning = !!(state.blocks.job && state.blocks.job.status === 'running');
    const activeHint = block.active && block.active.elements && block.active.elements.length
      ? t('Активный пункт меню определяется автоматически по адресу страницы.')
      : '';
    const vars = (data && data.vars && typeof data.vars === 'object') ? data.vars : {};
    const varKeys = Object.keys(vars);
    const varsHint = varKeys.length
      ? '<div class="field__hint blocks-vars">' + esc(t('Нажмите на переменную, чтобы вставить её в HTML. Значения подставятся при применении блока.')) +
          '<div class="blocks-vars__list">' + varKeys.map((k) =>
            '<button type="button" class="blocks-vars__item" data-raw data-var-key="' + esc(k) + '" title="' + esc(String(vars[k])) + '">{{' + esc(k) + '}}</button>'
          ).join('') + '</div></div>'
      : '<div class="field__hint blocks-vars"><a href="#/passport">' + esc(t('Добавить переменную в паспорт сайта')) + '</a></div>';

    main.innerHTML =
      '<div class="page page--blocks">' +
        '<div class="crumbs"><a href="#/blocks">' + esc(t('Общие блоки')) + '</a>' + icon('chevronRight', 13) + '<span class="crumbs__cur">' + esc(block.name) + '</span></div>' +
        '<div class="page__head">' +
          '<div>' +
            '<h1 class="page__title">' + esc(block.name) + '</h1>' +
            '<p class="page__sub">' + esc(t('Тег {tag} · страниц: {n} · сам блок в HTML обёрнут маркерами.', { tag: blockTypeLabel(block), n: block.pages || 0 })) + '</p>' +
          '</div>' +
          '<div class="page__actions">' +
            '<button class="btn btn--primary" type="button" id="block-apply"' + (jobRunning ? ' disabled' : '') + '>' + icon('save', 15) + '<span>' + esc(t('Сохранить и применить')) + '</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="blocks-job-slot" id="blocks-job-slot">' + blocksJobHTML(state.blocks.job) + '</div>' +
        '<section class="panel blocks-editor-panel">' +
          '<div class="panel__body blocks-editor__body">' +
            '<div class="field"><label for="block-name">' + esc(t('Название блока')) + '</label>' +
              '<input id="block-name" class="input" value="' + esc(block.name) + '" maxlength="80" autocomplete="off"></div>' +
            '<div class="field"><label for="block-template">' + esc(t('HTML блока')) + '</label>' +
              '<textarea id="block-template" class="input blocks-editor__code" wrap="soft" spellcheck="false" aria-label="' + esc(t('HTML блока')) + '">' + esc(block.template) + '</textarea>' +
              '<div class="field__hint">' + esc(t('Ссылки можно писать от корня сайта — при применении они сохранятся рабочими для страниц любой вложенности. Активный пункт меню и aria-current выставляются автоматически.')) + '</div>' +
              (activeHint ? '<div class="field__hint">' + esc(activeHint) + '</div>' : '') +
              varsHint +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>';
    localizeTree(main);

    const nameEl = $('#block-name', main);
    const tplEl = $('#block-template', main);
    state.blocks.editing = { id: block.id, name: nameEl ? nameEl.value : '', template: tplEl ? tplEl.value : '' };
    main.querySelectorAll('[data-var-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tplEl.focus();
        tplEl.setRangeText('{{' + btn.dataset.varKey + '}}', tplEl.selectionStart, tplEl.selectionEnd, 'end');
      });
    });
    const applyBtn = $('#block-apply', main);

    async function saveBlock() {
      const name = nameEl ? nameEl.value.trim() : '';
      const template = tplEl ? tplEl.value : '';
      if (!template.trim()) {
        toast(t('Шаблон блока не должен быть пустым.'), 'error');
        if (tplEl) tplEl.focus();
        return null;
      }
      const token = state.viewToken;
      try {
        const saved = await api('blocks-save', { method: 'POST', data: { id: block.id, name: name, template: template } });
        if (state.viewToken !== token) return null;
        if (state.blocks.data && Array.isArray(state.blocks.data.blocks)) {
          const idx = state.blocks.data.blocks.findIndex((b) => b.id === block.id);
          if (idx !== -1) state.blocks.data.blocks[idx] = saved;
        }
        if (state.blockDefsCache) state.blockDefsCache[saved.id] = { id: saved.id, name: saved.name };
        state.blocks.editing = { id: block.id, name: nameEl ? nameEl.value : '', template: tplEl ? tplEl.value : '' };
        return saved;
      } catch (err) {
        toast(err.message || t('Не удалось сохранить блок.'), 'error');
        return null;
      }
    }

    if (applyBtn) {
      applyBtn.addEventListener('click', async () => {
        if (applyBtn.disabled) return;
        applyBtn.disabled = true;
        const token = state.viewToken;
        const saved = await saveBlock();
        if (!saved) {
          applyBtn.disabled = false;
          return;
        }
        try {
          const res = await api('blocks-apply', { method: 'POST', data: { id: block.id } });
          if (state.viewToken !== token) return;
          state.blocks.job = res.job || null;
          updateBlocksJobSlot();
          if (state.blocks.job && state.blocks.job.status === 'running') {
            runBlocksJob(token, block.id);
            toast(t('Применяем блок ко всем страницам…'), 'info');
          } else {
            applyBtn.disabled = false;
          }
        } catch (err) {
          applyBtn.disabled = false;
          toast(err.message || t('Не удалось применить блок.'), 'error');
        }
      });
    }
  }

  /* ---------- history modal ---------- */

  function reasonLabel(r) {
    if (r === 'restore') return 'Перед восстановлением версии';
    if (r === 'delete') return 'Перед удалением';
    if (r === 'replace') return 'Перед массовой заменой';
    return 'Перед сохранением';
  }

  function openHistoryModal(ed) {
    const limit = (state.prefs && state.prefs.history_limit) || 10;
    openModal({
      title: 'История версий',
      subtitle: ed.path,
      body: '<div id="hist-body"><div class="editor-loading" style="min-height:150px">Загружаем историю…</div></div>',
      foot: '<button class="btn btn--ghost" type="button" data-modal-close>Закрыть</button>'
    });
    (async () => {
      try {
        const r = await api('history', { params: { path: ed.path } });
        const versions = r.versions || [];
        const host = document.getElementById('hist-body');
        if (!host) return;
        if (!versions.length) {
          host.innerHTML =
            '<div class="empty" style="padding:24px 10px">' +
              '<div class="empty__icon">' + icon('clock', 20) + '</div>' +
              '<div class="empty__title">' + esc(t('Версий пока нет')) + '</div>' +
              '<div class="empty__text">' + esc(t('Они появятся после первого сохранения файла. Панель хранит до {n} версий для каждого файла.', { n: limit })) + '</div>' +
            '</div>';
          return;
        }
        host.innerHTML =
          '<p class="modal__text" style="color:var(--muted);font-size:12.5px">' + esc(t('Перед сохранением панель копирует предыдущую версию файла. Хранятся последние {n}.', { n: tn(limit, 'versions') })) + '</p>' +
          '<div class="vlist">' + versions.map((v) =>
            '<div class="vrow">' +
              '<span class="vrow__icon">' + icon('clock', 15) + '</span>' +
              '<div class="vrow__text"><div class="vrow__title">' + esc(fmtFull(v.at)) + '</div><div class="vrow__sub">' + esc(t(reasonLabel(v.reason))) + '</div></div>' +
              '<div class="vrow__right"><span class="vrow__size">' + fmtBytes(v.size) + '</span><button class="btn btn--ghost btn--sm" type="button" data-vrestore="' + esc(v.id) + '">' + icon('rotate', 13) + '<span>' + esc(t('Восстановить')) + '</span></button></div>' +
            '</div>'
          ).join('') + '</div>';
        localizeTree(host);
        host.querySelectorAll('[data-vrestore]').forEach((btn) => btn.addEventListener('click', () => {
          const id = btn.dataset.vrestore;
          const v = versions.find((x) => x.id === id);
          if (!v) return;
          openConfirm({
            title: 'Восстановить версию?',
            text: t('Файл {path} вернётся к состоянию от {date} ({size}). Текущая версия сохранится в истории.', { path: '<code data-raw>' + esc(ed.path) + '</code>', date: esc(fmtFull(v.at)), size: fmtBytes(v.size) }) + (ed.dirty ? '<br><br>' + esc(t('Несохранённые изменения в редакторе будут заменены восстановленной версией.')) : ''),
            confirmLabel: 'Восстановить',
            onConfirm: async () => {
              const data = { path: ed.path, id };
              let res;
              try {
                res = await api('restore-version', { method: 'POST', data });
              } catch (err) {
                if (err.status !== 422) throw err;
                const accepted = await askSyntaxWarning(err.message, {
                  hint: 'В этой версии есть ошибка синтаксиса. При восстановлении текущая версия сохранится в истории.',
                  cancel: 'Отмена',
                  confirm: 'Восстановить всё равно'
                });
                if (!accepted || state.editor !== ed) return;
                res = await api('restore-version', { method: 'POST', data: { ...data, ignore_syntax: true } });
              }
              if (ed.draftTimer) { clearTimeout(ed.draftTimer); ed.draftTimer = null; }
              clearDraft(ed.path);
              if (state.editor === ed && ed.ui) {
                ed.ui.ta.value = res.content;
                ed.original = res.content;
                ed.baseHash = res.hash || ed.baseHash;
                ed.dirty = false;
                try { ed.ui.ta.setSelectionRange(0, 0); } catch (e) { /* ignore */ }
                ed.ui.ta.scrollTop = 0;
                ed.ui.ta.scrollLeft = 0;
                editorRender(ed);
                editorUpdateDirtyUI(ed);
                editorUpdateCursor(ed);
                if (ed.previewOn) updatePreviewNow(ed);
              }
              toast('Версия восстановлена', 'success');
            }
          });
        }));
      } catch (err) {
        const host = document.getElementById('hist-body');
        if (host) {
          host.innerHTML = '<div class="empty" style="padding:24px 10px"><div class="empty__title">Не удалось загрузить историю</div><div class="empty__text">' + esc(err.message || t('Ошибка загрузки.')) + '</div></div>';
          localizeTree(host);
        }
      }
    })();
  }

  /* ---------- boot ---------- */

  ensureRoots();
  if (!state.authed || state.setup) {
    renderAuth(state.setup ? 'setup' : 'login');
  } else {
    enterApp();
  }
})();
