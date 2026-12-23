/**
 * Dual-mode Face Recognition link for APOE games (wheel, memory, claw, quiz).
 *
 * Modes:
 *   - "auto"   : tries MICE Hub (/api/faces/present) first, falls back to standalone watcher (:8769/present).
 *   - "hub"    : MICE Hub only (http://127.0.0.1:8642/api/faces/present).
 *   - "direct" : standalone apps/faces watcher only (http://127.0.0.1:8769/present).
 *
 * Privacy / Consent-Aware: reads ONLY alias/name and participant id of consented faces;
 * never requests or stores photos. Writing the detected player name into the shop's
 * Google Sheet is controlled by a user-selectable toggle (default OFF = display-only).
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.FaceLink = factory();
    }
}(typeof globalThis !== 'undefined' ? globalThis : window, function () {
    'use strict';

    var PREFS_KEY = 'jao.face-link.prefs.v1';
    var DEFAULTS = {
        mode: 'auto',
        hubUrl: 'http://127.0.0.1:8642/api/faces/present',
        directUrl: 'http://127.0.0.1:8769/present',
        saveToSheetDefault: false
    };

    var GAME_PAGES = ['page-wheel', 'page-memory', 'page-claw', 'page-quiz'];

    function readConfig(win) {
        var cfg = (win && win.JAO_CONFIG && win.JAO_CONFIG.faceLink) || {};
        return {
            mode: cfg.mode || DEFAULTS.mode,
            hubUrl: (cfg.hubUrl || DEFAULTS.hubUrl).trim(),
            directUrl: (cfg.directUrl || DEFAULTS.directUrl).trim(),
            saveToSheetDefault: Boolean(cfg.saveToSheetDefault)
        };
    }

    function parsePresentPayload(data) {
        var people = (data && Array.isArray(data.people)) ? data.people : [];
        for (var i = 0; i < people.length; i++) {
            var p = people[i];
            if (!p || typeof p !== 'object') continue;
            if (p.known === false) continue;
            var name = String(p.who || p.name || '').trim();
            var id = String(p.id || '').trim();
            if (name || id) {
                return { name: name || id, id: id, known: true };
            }
        }
        // Nobody registered: use the codename face tracking gave this player, if any.
        var visitors = (data && Array.isArray(data.visitors)) ? data.visitors : [];
        for (var j = 0; j < visitors.length; j++) {
            var v = visitors[j] || {};
            var code = String(v.codename || '').trim();
            if (code) return { name: code, id: '', known: false };
        }
        return null;
    }

    function candidateUrls(cfg, mode) {
        var m = mode || cfg.mode || 'auto';
        if (m === 'hub') return cfg.hubUrl ? [{ mode: 'hub', url: cfg.hubUrl }] : [];
        if (m === 'direct') return cfg.directUrl ? [{ mode: 'direct', url: cfg.directUrl }] : [];
        var out = [];
        if (cfg.hubUrl) out.push({ mode: 'hub', url: cfg.hubUrl });
        if (cfg.directUrl && cfg.directUrl !== cfg.hubUrl) out.push({ mode: 'direct', url: cfg.directUrl });
        return out;
    }

    function createClient(options) {
        var opts = options || {};
        var cfg = Object.assign({}, DEFAULTS, opts.config || {});
        var fetchFn = opts.fetch || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
        var storage = opts.storage || null;

        function loadPrefs() {
            var base = { mode: cfg.mode, saveToSheet: Boolean(cfg.saveToSheetDefault) };
            if (!storage) return base;
            try {
                var raw = storage.getItem(PREFS_KEY);
                if (!raw) return base;
                var parsed = JSON.parse(raw);
                if (parsed && ['auto', 'hub', 'direct'].indexOf(parsed.mode) !== -1) base.mode = parsed.mode;
                if (parsed && typeof parsed.saveToSheet === 'boolean') base.saveToSheet = parsed.saveToSheet;
            } catch (_) { /* ignore broken prefs */ }
            return base;
        }

        function savePrefs(next) {
            if (!storage) return;
            try { storage.setItem(PREFS_KEY, JSON.stringify(next)); } catch (_) {}
        }

        var prefs = loadPrefs();
        var current = null;
        var lastSource = '';
        var lastError = '';

        async function checkNow() {
            if (!fetchFn) {
                lastError = 'เบราว์เซอร์ไม่รองรับการเชื่อมต่อ Face API';
                return { ok: false, player: null, source: '', error: lastError };
            }
            var targets = candidateUrls(cfg, prefs.mode);
            var errMsg = 'เชื่อมต่อระบบรู้จำใบหน้าไม่ได้ (ตรวจสอบว่าเปิด Hub หรือ apps/faces แล้ว)';
            for (var i = 0; i < targets.length; i++) {
                var t = targets[i];
                try {
                    // codename=1 also asks who is there by codename (MICE only, on request)
                    var url = t.url + (t.url.indexOf('?') === -1 ? '?' : '&') + 'codename=1';
                    var res = await fetchFn(url, { method: 'GET', mode: 'cors', cache: 'no-store' });
                    if (!res.ok) { errMsg = 'HTTP ' + res.status; continue; }
                    var data = await res.json();
                    current = parsePresentPayload(data);
                    lastSource = t.mode;
                    lastError = '';
                    return { ok: true, player: current, source: lastSource, error: '' };
                } catch (e) {
                    errMsg = (e && e.message) ? e.message : errMsg;
                }
            }
            current = null;
            lastSource = '';
            lastError = errMsg;
            return { ok: false, player: null, source: '', error: lastError };
        }

        return {
            checkNow: checkNow,
            getPlayer: function () { return current ? Object.assign({}, current) : null; },
            getPlayerForSheet: function () {
                return (prefs.saveToSheet && current) ? Object.assign({}, current) : null;
            },
            getPrefs: function () { return Object.assign({}, prefs); },
            setMode: function (mode) {
                if (['auto', 'hub', 'direct'].indexOf(mode) === -1) return prefs.mode;
                prefs.mode = mode;
                savePrefs(prefs);
                return prefs.mode;
            },
            setSaveToSheet: function (flag) {
                prefs.saveToSheet = Boolean(flag);
                savePrefs(prefs);
                return prefs.saveToSheet;
            },
            getStatus: function () {
                return { player: current, source: lastSource, error: lastError, prefs: Object.assign({}, prefs) };
            }
        };
    }

    function mountBrowserUI() {
        if (typeof document === 'undefined' || typeof window === 'undefined') return null;
        var client = createClient({
            config: readConfig(window),
            storage: (function () { try { return window.localStorage; } catch (_) { return null; } })()
        });

        var filledName = '';

        // Fill the quiz name from the face, but never overwrite what a person typed.
        function syncQuizField() {
            var input = document.getElementById('quiz-name');
            if (!input) return;
            var p = client.getPlayerForSheet();
            var typed = input.value.trim() && input.value !== filledName;
            if (typed) return;
            filledName = p ? p.name.slice(0, input.maxLength > 0 ? input.maxLength : 50) : '';
            input.value = filledName;
        }

        function broadcast(result) {
            document.dispatchEvent(new CustomEvent('jao:faceplayer', {
                detail: {
                    ok: result.ok,
                    player: result.player,
                    forSheet: client.getPlayerForSheet(),
                    source: result.source,
                    error: result.error
                }
            }));
            syncQuizField();
        }

        var built = false;

        function buildBar() {
            if (built) return;
            built = true;
            var bar = document.createElement('div');
            bar.id = 'apoe-face-bar';
            bar.setAttribute('role', 'region');
            bar.setAttribute('aria-label', 'Face Recognition Link');
            bar.style.cssText = 'display:flex;margin:0 0 16px;width:fit-content;max-width:100%;box-sizing:border-box;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px;border-radius:12px;background:rgba(20,16,32,0.92);color:#f8fafc;border:1px solid rgba(255,255,255,0.16);font-size:13px';

            var btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'apoe-face-check-btn';
            btn.textContent = 'เช็คหน้าผู้เล่น';
            btn.style.cssText = 'padding:6px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.25);background:#6366f1;color:#fff;font-weight:600;cursor:pointer';

            var status = document.createElement('span');
            status.id = 'apoe-face-status';
            status.setAttribute('role', 'status');
            status.textContent = 'ยังไม่เช็คใบหน้า';

            var modeSel = document.createElement('select');
            modeSel.id = 'apoe-face-mode';
            modeSel.setAttribute('aria-label', 'Face API Mode');
            modeSel.style.cssText = 'padding:4px 6px;border-radius:6px;border:1px solid rgba(255,255,255,0.2);background:#0f172a;color:#f8fafc;font-size:12px';
            [['auto', 'Auto (Hub/Direct)'], ['hub', 'Hub :8642'], ['direct', 'Direct :8769']].forEach(function (pair) {
                var opt = document.createElement('option');
                opt.value = pair[0];
                opt.textContent = pair[1];
                modeSel.appendChild(opt);
            });
            modeSel.value = client.getPrefs().mode;

            var lbl = document.createElement('label');
            lbl.style.cssText = 'display:inline-flex;align-items:center;gap:4px;cursor:pointer;font-size:12px';
            var chk = document.createElement('input');
            chk.type = 'checkbox';
            chk.id = 'apoe-face-sheet-toggle';
            chk.checked = client.getPrefs().saveToSheet;
            var lblTxt = document.createElement('span');
            lblTxt.textContent = 'บันทึกลง Sheet';
            lbl.appendChild(chk);
            lbl.appendChild(lblTxt);

            modeSel.addEventListener('change', function () { client.setMode(modeSel.value); });
            chk.addEventListener('change', function () {
                client.setSaveToSheet(chk.checked);
                syncQuizField();
            });
            btn.addEventListener('click', async function () {
                btn.disabled = true;
                status.textContent = 'กำลังตรวจใบหน้า...';
                var res = await client.checkNow();
                if (res.ok && res.player) {
                    status.textContent = 'ผู้เล่น: ' + res.player.name + ' (' + res.source + ')';
                } else if (res.ok) {
                    status.textContent = 'ไม่พบผู้ลงทะเบียนหน้ากล้อง (' + res.source + ')';
                } else {
                    status.textContent = 'เชื่อมต่อ Face API ไม่ได้';
                }
                btn.disabled = false;
                broadcast(res);
            });

            bar.appendChild(btn);
            bar.appendChild(status);
            bar.appendChild(modeSel);
            bar.appendChild(lbl);
            placeBar(bar);
            var pages = GAME_PAGES.map(function (id) { return document.getElementById(id); }).filter(Boolean);
            var watcher = new window.MutationObserver(function () { placeBar(bar); });
            pages.forEach(function (page) { watcher.observe(page, { attributes: true, attributeFilter: ['class'] }); });
        }

        // The bar sits inside the open game, under its title, so it never covers other buttons.
        function placeBar(bar) {
            var page = GAME_PAGES.map(function (id) { return document.getElementById(id); })
                .filter(function (el) { return el && el.classList.contains('active'); })[0];
            var title = page && page.querySelector('.title-row');
            if (!title) { bar.remove(); return; }
            if (title.nextElementSibling !== bar) title.parentNode.insertBefore(bar, title.nextSibling);
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', buildBar, { once: true });
        } else {
            buildBar();
        }
        return client;
    }

    var api = {
        PREFS_KEY: PREFS_KEY,
        DEFAULTS: DEFAULTS,
        parsePresentPayload: parsePresentPayload,
        candidateUrls: candidateUrls,
        createClient: createClient,
        mountBrowserUI: mountBrowserUI
    };

    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        api.instance = mountBrowserUI();
    }
    return api;
}));
