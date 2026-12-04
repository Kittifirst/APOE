'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const { JSDOM } = require('jsdom');

function fixture(t, options = {}) {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const dom = new JSDOM(html, { url: options.url || 'http://localhost:4173', runScripts: 'dangerously', pretendToBeVisual: true });
    const w = dom.window;
    t.after(() => w.close());
    const errors = [];
    w.addEventListener('error', event => { errors.push(event.error || event.message); event.preventDefault(); });
    let now = 0, counter = 0;
    const tasks = new Map();
    const schedule = (fn, delay, interval) => { const id = ++counter; tasks.set(id, { fn, at: now + Math.max(1, delay || 1), interval }); return id; };
    w.setTimeout = (fn, delay) => schedule(fn, delay, 0);
    w.setInterval = (fn, delay) => schedule(fn, delay, delay);
    w.clearTimeout = w.clearInterval = id => tasks.delete(id);
    w.requestAnimationFrame = fn => schedule(() => fn(now), 16, 0);
    w.cancelAnimationFrame = w.clearTimeout;
    w.performance.now = () => now;
    w.Date.now = () => 1800000000000 + now;
    w.Math.random = () => .23;
    w.scrollTo = () => {};
    w.HTMLElement.prototype.scrollIntoView = () => {};
    w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (target, key) => key === 'measureText' ? text => ({ width: text.length * 8 }) : () => {}, set: () => true });
    w.matchMedia = () => ({ matches: !!options.reduced, addEventListener() {} });
    w.ResizeObserver = class { observe() {} disconnect() {} };
    w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
    w.confirm = () => true;
    w.alert = () => {};
    Object.defineProperty(w.navigator, 'locks', { configurable: true, value: options.noLocks ? undefined : { request: async (_key, _options, action) => action({ name: _key }) } });
    if (options.shared) {
        w.XMLHttpRequest = class {
            open(method, url) { this.method = method; this.game = url.split('/').pop(); }
            setRequestHeader() {}
            send(body) {
                const record = options.shared[this.game];
                if (this.method === 'GET') { this.status = 200; this.responseText = JSON.stringify(record); return; }
                const proposed = JSON.parse(body);
                options.beforePut?.(this.game, options.shared);
                if (proposed.version !== record.version) { this.status = 409; this.responseText = JSON.stringify({ error: 'ข้อมูลเปลี่ยนจากเครื่องอื่น กรุณาลองอีกครั้ง' }); return; }
                options.shared[this.game] = { value: proposed.value, version: record.version + 1 };
                this.status = 200; this.responseText = JSON.stringify({ version: record.version + 1 });
            }
        };
        w.fetch = async () => ({ ok: true, json: async () => Object.fromEntries(Object.entries(options.shared).map(([key, value]) => [key, value.version])) });
    }
    if (options.setup) options.setup(w);
    for (const file of [...(options.shared ? ['app/storage/shared-store.js'] : []), 'app/motion-preference.js', 'app/site-design.js', 'app/media.js', 'games/wheel/wheel-engine.js', 'games/wheel/wheel-state.js', 'games/memory/memory-game.js', 'games/claw/claw-game.js', 'games/quiz/quiz-game.js', 'app/themes.js', 'app/branding.js', 'app/christmas-effects.js', 'app/festival-effects.js', 'app/main.js', 'app/motion.js', 'games/wheel/wheel-effects.js']) {
        const script = w.document.createElement('script'); script.textContent = fs.readFileSync(path.join(ROOT, file), 'utf8'); w.document.head.append(script);
    }
    const $ = id => w.document.getElementById(id);
    const click = id => $(id).click();
    const page = () => w.document.querySelector('.page.active').id;
    const go = id => w.switchPage(id);
    const login = () => { $('username').value = 'admin'; $('password').value = '1234'; $('login-form').dispatchEvent(new w.Event('submit', { cancelable: true })); };
    async function advance(ms) {
        const end = now + ms;
        for (let safety = 0; safety < 20000; safety++) {
            for (let tick = 0; tick < 12; tick++) await Promise.resolve();
            const next = [...tasks].filter(([,task]) => task.at <= end).sort((a,b) => a[1].at - b[1].at)[0];
            if (!next) { now = end; await Promise.resolve(); await Promise.resolve(); break; }
            now = next[1].at; tasks.delete(next[0]);
            if (next[1].interval) tasks.set(next[0], { ...next[1], at: now + next[1].interval });
            next[1].fn();
        }
    }
    t.after(() => assert.deepEqual(errors, [], 'No uncaught UI errors'));
    return { w, $, click, go, page, login, advance, errors };
}

test('all eleven pages initialize and navigate; guest admin access is blocked', t => {
    const f = fixture(t);
    assert.equal(f.page(), 'page-login');
    for (const id of ['page-admin', 'page-memory-admin', 'page-claw-admin', 'page-quiz-admin', 'page-site-admin']) { f.go(id); assert.equal(f.page(), 'page-login'); }
    f.login(); assert.equal(f.page(), 'page-admin');
    for (const section of f.w.document.querySelectorAll('.page')) { f.go(section.id); assert.equal(f.page(), section.id); }
    assert.equal(f.w.document.querySelectorAll('#page-guest [data-page^="page-"]').length > 4, true);
    assert.equal(f.w.document.querySelectorAll('.game-tabs').length, 8);
});

test('admin saves one shop theme across every game and reload; guests cannot change it', async t => {
    const f = fixture(t);
    const before = f.w.localStorage.getItem('all-jao-games.wheel.v2');
    const choose = f.w.document.querySelector('input[name="cafe-theme"][value="christmas"]');
    choose.click(); f.click('save-theme'); await f.advance(1);
    assert.equal(f.w.document.body.dataset.theme, 'halloween');
    f.login(); choose.click();
    assert.equal(f.w.document.body.dataset.theme, 'halloween', 'selection is not published before save');
    f.click('save-theme'); await f.advance(1);
    assert.equal(f.w.document.body.dataset.theme, 'christmas');
    assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.site.v1')).theme, 'christmas');
    assert.equal(f.w.localStorage.getItem('all-jao-games.wheel.v2'), before, 'appearance does not rewrite prizes or stock');
    for (const game of ['wheel', 'memory', 'claw', 'quiz']) {
        f.go('page-' + game);
        assert.equal(f.w.document.body.dataset.theme, 'christmas');
    }
    assert.match(f.w.document.title, /Christmas/);
    assert.match(f.$('result-title').textContent, /ต้นสน/);
    assert.equal(f.w.document.querySelector('.pumpkin-mark use').getAttribute('href'), '#i-christmas-tree');
    const next = fixture(t, { setup(w) { w.localStorage.setItem('all-jao-games.site.v1', JSON.stringify({ version: 1, theme: 'christmas' })); } });
    assert.equal(next.w.document.body.dataset.theme, 'christmas');
});

test('failed theme writes preserve the published theme and can be retried', async t => {
    let fail = true;
    const f = fixture(t, { setup(w) {
        w.SharedStore = { mode: 'demo', getItem: key => w.localStorage.getItem(key), setItem(key, value) {
            if (key === 'all-jao-games.site.v1' && fail) throw new Error('Offline');
            w.localStorage.setItem(key, value);
        } };
    } });
    f.login(); f.w.document.querySelector('[name="cafe-theme"][value="christmas"]').click();
    f.click('save-theme'); await f.advance(1);
    assert.equal(f.w.document.body.dataset.theme, 'halloween');
    assert.match(f.$('theme-status').textContent, /บันทึกธีมไม่ได้/);
    fail = false; f.click('save-theme'); await f.advance(1);
    assert.equal(f.w.document.body.dataset.theme, 'christmas');
    f.w.localStorage.setItem('all-jao-games.site.v1', JSON.stringify({ version: 1, theme: 'halloween' }));
    f.w.dispatchEvent(new f.w.StorageEvent('storage', { key: 'all-jao-games.site.v1' }));
    assert.equal(f.w.document.body.dataset.theme, 'halloween');
});

test('logout during a theme save still displays the exact theme committed to storage', async t => {
    let release;
    const pending = new Promise(resolve => { release = resolve; });
    const f = fixture(t, { setup(w) {
        w.SharedStore = { mode: 'demo', getItem: key => w.localStorage.getItem(key), async setItem(key, value) {
            if (key === 'all-jao-games.site.v1') await pending;
            w.localStorage.setItem(key, value);
        } };
    } });
    f.login();
    f.w.document.querySelector('[name="cafe-theme"][value="christmas"]').click();
    f.click('save-theme');
    f.w.document.querySelector('#page-admin [data-action="logout"]').click();
    assert.equal(f.page(), 'page-login');
    release(); await f.advance(1);
    assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.site.v1')).theme, 'christmas');
    assert.equal(f.w.document.body.dataset.theme, 'christmas');
    assert.equal(f.$('save-theme').disabled, true);
    f.login();
    assert.equal(f.w.document.querySelector('[name="cafe-theme"]:checked').value, 'christmas');
});

test('LAN theme retries refresh the version after a conflicting write', async t => {
    const shared = {
        wheel: { value: require('../games/wheel/wheel-state.js').create(require('../games/wheel/wheel-engine.js').DEFAULT_SETTINGS), version: 0 },
        site: { value: { version: 1, theme: 'halloween' }, version: 0 }
    };
    let conflict = true;
    const f = fixture(t, { shared, beforePut(game, records) {
        if (game === 'site' && conflict) { records.site.version += 1; conflict = false; }
    } });
    f.login();
    f.w.document.querySelector('[name="cafe-theme"][value="christmas"]').click();
    f.click('save-theme'); await f.advance(1);
    assert.match(f.$('theme-status').textContent, /บันทึกธีมไม่ได้/);
    assert.equal(f.w.document.body.dataset.theme, 'halloween');
    assert.equal(f.$('save-theme').disabled, false);
    f.click('save-theme'); await f.advance(1);
    assert.equal(shared.site.value.theme, 'christmas');
    assert.equal(f.w.document.body.dataset.theme, 'christmas');
});

async function historyChange(f, action, count = 1) {
    let changes = 0;
    const onChange = () => { changes += 1; };
    f.w.addEventListener('popstate', onChange);
    try {
        action();
        // jsdom queues history traversal on the fixture's controlled clock.
        await f.advance(10);
        assert.equal(changes, count, 'Expected history traversal events');
    } finally {
        f.w.removeEventListener('popstate', onChange);
    }
}

test('navigation records distinct pages without adding repeated or invalid destinations', t => {
    const f = fixture(t);
    assert.equal(f.w.history.length, 1);
    assert.equal(f.w.history.state.jaoNavigation.pageId, 'page-login');
    f.w.document.querySelector('.continue-guest-button').click();
    f.w.document.querySelector('#page-guest [data-page="page-memory"]').click();
    assert.equal(f.w.history.length, 3);
    assert.equal(f.w.history.state.jaoNavigation.pageId, 'page-memory');
    f.go('page-memory');
    f.go('missing-page');
    assert.equal(f.w.history.length, 3);
});

test('browser Back and Forward restore pages and stop a memory round when leaving', { timeout: 5000 }, async t => {
    const f = fixture(t);
    f.go('page-guest'); f.go('page-memory'); f.click('memory-start');
    await f.advance(500);
    const time = f.$('memory-timer').textContent;
    await historyChange(f, () => f.w.history.back());
    assert.equal(f.page(), 'page-guest');
    assert.equal(JSON.parse(f.w.sessionStorage.getItem('all-jao-games.wheel.session.v1')).page, 'page-guest');
    await f.advance(2000);
    assert.equal(f.$('memory-timer').textContent, time);
    await historyChange(f, () => f.w.history.forward());
    assert.equal(f.page(), 'page-memory');
    await historyChange(f, () => f.w.history.back());
    await historyChange(f, () => f.w.history.back());
    assert.equal(f.page(), 'page-login');
    assert.equal(f.w.history.length, 3);
});

test('each inner page has a Back button that uses the same browser history', { timeout: 5000 }, async t => {
    const f = fixture(t);
    assert.equal(f.w.document.querySelectorAll('.app-header [data-action="back"]').length, 10);
    f.go('page-guest'); f.go('page-wheel');
    const back = f.$('page-wheel').querySelector('[data-action="back"]');
    assert.equal(back.type, 'button');
    assert.match(back.textContent, /ย้อนกลับ/);
    await historyChange(f, () => back.click());
    assert.equal(f.page(), 'page-guest');
    await historyChange(f, () => f.w.history.forward());
    assert.equal(f.page(), 'page-wheel');
    assert.equal(f.w.history.length, 3);
});

test('a new shop entry shows Admin and the wheel moves while the server commits', async t => {
    const wheelState = require('../games/wheel/wheel-state.js');
    const wheel = wheelState.create(require('../games/wheel/wheel-engine.js').DEFAULT_SETTINGS);
    const prize = wheel.settings.items.find(item => item.quantity > 0 && item.weight > 0);
    let confirmDraw;
    const f = fixture(t, { setup(w) {
        w.sessionStorage.setItem('all-jao-games.wheel.session.v1', JSON.stringify({ isAdmin: false, page: 'page-wheel' }));
        w.SharedStore = {
            mode: 'sheets',
            getItem: key => key === 'all-jao-games.wheel.v2' ? JSON.stringify(wheel) : null,
            draw: () => new Promise(resolve => { confirmDraw = resolve; })
        };
    } });
    assert.equal(f.page(), 'page-login');
    f.go('page-wheel');
    f.click('spin-button');
    await f.advance(200);
    const first = f.$('game-wheel').style.transform;
    await f.advance(200);
    assert.notEqual(f.$('game-wheel').style.transform, first);
    assert.equal(f.$('result-dialog').open, false);
    const value = wheelState.award(wheel, prize.id, 'test-draw', new Date().toISOString());
    confirmDraw({ value, prize });
    await f.advance(1700);
    assert.equal(f.$('result-dialog').open, true);
});

test('a restored session has a safe in-app Back destination without leaving the site', t => {
    const f = fixture(t, { setup(w) {
        w.sessionStorage.setItem('all-jao-games.wheel.session.v1', JSON.stringify({ isAdmin: false, page: 'page-memory' }));
    } });
    assert.equal(f.page(), 'page-memory');
    assert.equal(f.w.history.length, 1);
    f.$('page-memory').querySelector('[data-action="back"]').click();
    assert.equal(f.page(), 'page-guest');
    f.$('page-guest').querySelector('[data-action="back"]').click();
    assert.equal(f.page(), 'page-login');
    assert.equal(f.w.history.length, 1);
});

test('a reload reuses the current history entry and browser Back still works', { timeout: 5000 }, async t => {
    const f = fixture(t, { setup(w) {
        w.history.replaceState({ jaoNavigation: { pageId: 'page-guest', index: 0 } }, '');
        w.history.pushState({ jaoNavigation: { pageId: 'page-memory', index: 1 } }, '');
        w.sessionStorage.setItem('all-jao-games.wheel.session.v1', JSON.stringify({ isAdmin: false, page: 'page-memory' }));
    } });
    assert.equal(f.page(), 'page-memory');
    assert.equal(f.w.history.length, 2);
    await historyChange(f, () => f.w.history.back());
    assert.equal(f.page(), 'page-guest');
});

test('browser history cannot reopen admin settings after logout', { timeout: 5000 }, async t => {
    const f = fixture(t);
    f.login(); f.go('page-memory-admin');
    f.$('page-memory-admin').querySelector('[data-action="logout"]').click();
    assert.equal(f.page(), 'page-login');
    await historyChange(f, () => f.w.history.back());
    assert.equal(f.page(), 'page-login');
    assert.equal(f.w.history.state.jaoNavigation.pageId, 'page-login');
    await historyChange(f, () => f.w.history.back());
    assert.equal(f.page(), 'page-login');
    await historyChange(f, () => f.w.history.forward());
    assert.equal(f.page(), 'page-login');
    assert.ok([...f.w.document.querySelectorAll('.admin-only')].every(button => button.hidden));
});

test('browser and in-app Back wait for a claw award without losing history', { timeout: 5000 }, async t => {
    const f = fixture(t);
    f.go('page-guest'); f.go('page-claw'); f.click('claw-drop');
    f.$('page-claw').querySelector('[data-action="back"]').click();
    assert.equal(f.page(), 'page-claw');
    await historyChange(f, () => f.w.history.back(), 2);
    assert.equal(f.page(), 'page-claw');
    assert.equal(f.w.history.state.jaoNavigation.pageId, 'page-claw');
    assert.equal(f.w.history.length, 3);
    await f.advance(6000);
    assert.equal(f.$('claw-result-dialog').open, true);
    await historyChange(f, () => f.w.history.back());
    assert.equal(f.page(), 'page-guest');
    assert.equal(f.$('claw-result-dialog').open, false);
    await historyChange(f, () => f.w.history.forward());
    assert.equal(f.page(), 'page-claw');
});

test('wheel admin and claw admin probability cells remain independent', t => {
    const f = fixture(t); f.login(); f.go('page-claw-admin');
    const before = [...f.$('claw-prize-editor').querySelectorAll('.editor-chance')].map(el => el.textContent);
    assert.equal(before.length, 5);
    f.go('page-admin');
    assert.deepEqual([...f.$('claw-prize-editor').querySelectorAll('.editor-chance')].map(el => el.textContent), before);
    assert.ok([...f.$('prize-editor').querySelectorAll('.editor-chance')].every(el => el.textContent.includes('%')));
});

test('memory flips preserve DOM and focus; restart cancels old mismatch callback', async t => {
    const f = fixture(t); f.go('page-memory'); f.click('memory-start');
    let cards = [...f.$('memory-board').children];
    const first = cards[0]; const second = cards.find(card => card.dataset.key.slice(0,-2) !== first.dataset.key.slice(0,-2));
    first.focus(); first.click();
    assert.equal(f.w.document.activeElement, first);
    assert.equal(f.$('memory-board').firstElementChild, first);
    assert.equal(first.querySelector('.memory-card-front').getAttribute('aria-hidden'), 'false');
    second.click(); f.click('memory-start');
    cards = [...f.$('memory-board').children]; cards[0].click();
    await f.advance(750);
    assert.equal(f.$('memory-board').querySelectorAll('.is-open').length, 1);
});

test('memory cannot flip after deadline and changing pages stops its timer', async t => {
    const f = fixture(t); f.go('page-memory'); f.click('memory-start');
    await f.advance(500); f.go('page-guest');
    const time = f.$('memory-timer').textContent;
    await f.advance(2000); assert.equal(f.$('memory-timer').textContent, time);
    f.go('page-memory'); f.click('memory-start'); await f.advance(89500);
    const cards = [...f.$('memory-board').children];
    cards[0].click(); cards.find(card => card.dataset.key.slice(0,-2) !== cards[0].dataset.key.slice(0,-2)).click();
    await f.advance(1000);
    assert.equal(f.$('memory-timer').textContent, '00:00');
    const opened = f.$('memory-board').querySelectorAll('.is-open').length;
    cards.find(card => !card.classList.contains('is-open')).click();
    assert.equal(f.$('memory-board').querySelectorAll('.is-open').length, opened);
});

test('memory reports one start and one completed result with elapsed time and matched pairs', async t => {
    const plays = [];
    const f = fixture(t, { setup(w) {
        w.SharedStore = { mode: 'sheets', getItem: () => null, recordPlay: async (game, play) => { assert.equal(game, 'memory'); plays.push(play); } };
    } });
    f.go('page-memory'); f.click('memory-start');
    await f.advance(1500);
    const cards = [...f.$('memory-board').children];
    const pairs = new Map();
    for (const card of cards) {
        const id = card.dataset.key.slice(0, -2);
        if (!pairs.has(id)) pairs.set(id, []);
        pairs.get(id).push(card);
    }
    for (const pair of pairs.values()) { pair[0].click(); pair[1].click(); }
    await f.advance(1);
    f.go('page-guest');
    assert.deepEqual(plays.map(play => play.stage), ['start', 'finish']);
    assert.equal(plays[1].id, plays[0].id);
    assert.equal(plays[1].outcome, 'won');
    assert.equal(plays[1].matched, 8); assert.equal(plays[1].total, 8);
    assert.equal(plays[1].durationMs, 1500);
    assert.equal(f.$('memory-history-status').textContent, 'บันทึกผลการเล่นแล้ว');
});

test('memory records abandoned and timed-out rounds without double-reporting navigation', async t => {
    const plays = [];
    const f = fixture(t, { setup(w) {
        w.SharedStore = { mode: 'sheets', getItem: () => null, recordPlay: async (_game, play) => { plays.push(play); } };
    } });
    f.go('page-memory'); f.click('memory-start'); await f.advance(1000);
    f.click('memory-start');
    assert.equal(plays[1].outcome, 'cancelled');
    await f.advance(90000);
    f.go('page-guest');
    assert.deepEqual(plays.map(play => play.outcome), ['started', 'cancelled', 'started', 'timeout']);
    assert.equal(plays[3].durationMs, 90000);
});

test('memory exposes a retry when history saving fails and confirms a successful retry', async t => {
    let retries = 0;
    const f = fixture(t, { setup(w) {
        w.SharedStore = { mode: 'sheets', getItem: () => null,
            recordPlay: async () => { throw new Error('Offline'); }, retryPlays: async () => { retries++; } };
    } });
    f.go('page-memory'); f.click('memory-start'); await f.advance(1);
    assert.equal(f.$('memory-retry-history').hidden, false);
    f.click('memory-retry-history'); await f.advance(1);
    assert.equal(retries, 1);
    assert.equal(f.$('memory-retry-history').hidden, true);
});

test('both stock reset controls use the cloud restock operation and adopt the returned inventory', async t => {
    const ledger = require('../games/wheel/wheel-state.js');
    const engine = require('../games/wheel/wheel-engine.js');
    const claw = require('../games/claw/claw-game.js');
    const states = { wheel: ledger.create(engine.DEFAULT_SETTINGS), claw: ledger.create(claw.DEFAULT_SETTINGS) }, calls = [];
    for (const game of ['wheel', 'claw']) states[game] = ledger.award(states[game], states[game].settings.items[0].id, 'old-' + game, '2026-10-22T00:00:00Z');
    const f = fixture(t, { setup(w) {
        w.sessionStorage.setItem('all-jao-games.wheel.session.v1', JSON.stringify({ isAdmin: true, page: 'page-admin' }));
        w.SharedStore = { mode: 'sheets', hasSession: () => true,
            getItem: key => key.includes('.wheel.v2') ? JSON.stringify(states.wheel) : key.includes('.claw.v1') ? JSON.stringify(states.claw) : null,
            setItem() { throw new Error('Stock reset must use the auditable restock operation'); },
            restock: async game => { calls.push(game); states[game] = ledger.resetStock(states[game]); return { value: states[game] }; } };
    } });
    f.click('reset-stock'); f.click('confirm-reset-stock'); await f.advance(1);
    f.go('page-claw-admin'); f.click('claw-reset-stock'); await f.advance(1);
    assert.deepEqual(calls, ['wheel', 'claw']);
    assert.deepEqual(states.wheel.issued, {}); assert.deepEqual(states.claw.issued, {});
    assert.equal(states.wheel.logs.length, 1); assert.equal(states.claw.logs.length, 1);
});

function cropFixture(t, options = {}) {
    const images = [], draws = [], exports = [], revoked = [];
    const source = 'data:image/jpeg;base64,Y3JvcHBlZA==';
    const f = fixture(t, { ...options, setup(w) {
        w.Image = class { constructor() { images.push(this); } };
        w.URL.createObjectURL = () => 'blob:crop-' + images.length;
        w.URL.revokeObjectURL = url => revoked.push(url);
        w.HTMLCanvasElement.prototype.toDataURL = function (type, quality) {
            exports.push({ width: this.width, height: this.height, type, quality });
            return source;
        };
    } });
    const preview = f.$('memory-crop-preview');
    preview.getContext = () => ({ fillRect() {}, drawImage(...args) { draws.push(args.slice(1)); } });
    preview.getBoundingClientRect = () => ({ width: 320, height: 320 });
    let captured = null;
    preview.setPointerCapture = id => { captured = id; };
    preview.hasPointerCapture = id => id === captured;
    preview.releasePointerCapture = () => { captured = null; };
    f.login(); f.go('page-memory-admin');
    function upload(key = '0:0', width = 1600, height = 800, load = true) {
        const input = f.$('memory-pair-editor').querySelector('[data-memory-image="' + key + '"]');
        Object.defineProperty(input, 'files', { configurable: true, value: [new f.w.File(['image'], 'test.png', { type: 'image/png' })] });
        input.dispatchEvent(new f.w.Event('change', { bubbles: true }));
        const image = images.at(-1);
        image.naturalWidth = width; image.naturalHeight = height;
        if (load) image.onload();
        return image;
    }
    function pointer(type, x, y, pointerType = 'mouse') {
        const event = new f.w.Event(type, { bubbles: true, cancelable: true });
        Object.assign(event, { pointerId: 1, button: 0, clientX: x, clientY: y, pointerType });
        preview.dispatchEvent(event);
    }
    return { ...f, upload, pointer, images, draws, exports, revoked, source };
}

for (const both of [true, false]) test('memory upload crops ' + (both ? 'both sides by default' : 'only the selected side when opted out') + ' and waits for admin save', t => {
    const f = cropFixture(t);
    const original = f.$('memory-pair-editor').querySelector('img').src;
    const otherPair = [...f.$('memory-pair-editor').children[1].querySelectorAll('img')].map(img => img.src);
    f.upload('0:1');
    assert.equal(f.$('memory-crop-both').checked, true);
    if (!both) f.click('memory-crop-both');
    assert.equal(f.$('memory-crop-dialog').open, true);
    assert.equal(f.w.localStorage.getItem('all-jao-games.memory.v1'), null);
    assert.equal(f.$('memory-save-status').classList.contains('unsaved'), false);
    assert.deepEqual(f.draws.at(-1), [400, 0, 800, 800, 0, 0, 512, 512]);
    f.$('memory-crop-zoom').value = '2';
    f.$('memory-crop-zoom').dispatchEvent(new f.w.Event('input'));
    assert.deepEqual(f.draws.at(-1), [600, 200, 400, 400, 0, 0, 512, 512]);
    f.click('memory-crop-apply');
    assert.equal(f.$('memory-crop-dialog').open, false);
    assert.equal(f.$('memory-save-status').classList.contains('unsaved'), true);
    assert.equal(f.w.localStorage.getItem('all-jao-games.memory.v1'), null);
    assert.deepEqual(f.exports, [{ width: 400, height: 400, type: 'image/jpeg', quality: 0.9 }]);
    assert.deepEqual(f.revoked, ['blob:crop-1']);
    assert.equal(f.w.document.activeElement.dataset.memoryImage, '0:1');
    f.click('memory-save');
    const saved = JSON.parse(f.w.localStorage.getItem('all-jao-games.memory.v1'));
    assert.equal(saved.pairs[0].first, both ? f.source : original);
    assert.equal(saved.pairs[0].second, f.source);
    assert.deepEqual([saved.pairs[1].first, saved.pairs[1].second], otherPair);
    f.go('page-memory'); f.click('memory-start');
    assert.equal(f.$('memory-board').querySelector('[data-key="pair-1-a"] img').src, both ? f.source : original);
    assert.equal(f.$('memory-board').querySelector('[data-key="pair-1-b"] img').src, f.source);
});

test('memory crop dragging, keyboard movement and reset stay within landscape and portrait images', t => {
    const f = cropFixture(t);
    f.upload();
    f.pointer('pointerdown', 160, 160);
    f.pointer('pointermove', 320, 160);
    assert.deepEqual(f.draws.at(-1).slice(0, 4), [0, 0, 800, 800]);
    f.pointer('pointermove', -1000, 160);
    assert.deepEqual(f.draws.at(-1).slice(0, 4), [800, 0, 800, 800]);
    f.pointer('pointerup', -1000, 160);
    assert.equal(f.$('memory-crop-preview').classList.contains('is-dragging'), false);
    f.click('memory-crop-reset');
    assert.deepEqual(f.draws.at(-1).slice(0, 4), [400, 0, 800, 800]);
    f.$('memory-crop-preview').dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true }));
    assert.deepEqual(f.draws.at(-1).slice(0, 4), [384, 0, 800, 800]);
    f.click('memory-crop-cancel');
    f.upload('1:0', 600, 1800);
    f.pointer('pointerdown', 160, 160, 'touch');
    f.pointer('pointermove', 160, 2000, 'touch');
    assert.deepEqual(f.draws.at(-1).slice(0, 4), [0, 0, 600, 600]);
    f.pointer('pointercancel', 160, 2000, 'touch');
    f.click('memory-crop-reset');
    assert.deepEqual(f.draws.at(-1).slice(0, 4), [0, 600, 600, 600]);
    f.click('memory-crop-apply');
    assert.equal(f.exports[0].width, 512);
    assert.equal(f.exports[0].height, 512);
});

test('memory crop cancel and native dialog close keep the old image and permit another upload', t => {
    const f = cropFixture(t);
    const originals = [...f.$('memory-pair-editor').querySelectorAll('img')].map(img => img.src);
    f.upload(); f.click('memory-crop-cancel');
    f.upload(); f.$('memory-crop-dialog').close();
    assert.deepEqual([...f.$('memory-pair-editor').querySelectorAll('img')].map(img => img.src), originals);
    assert.equal(f.$('memory-save-status').classList.contains('unsaved'), false);
    assert.equal(f.exports.length, 0);
    assert.deepEqual(f.revoked, ['blob:crop-1', 'blob:crop-2']);
    f.upload('0:0', 32, 64); f.click('memory-crop-apply');
    assert.equal(f.exports[0].width, 32, 'Small pictures are not upscaled');
});

test('memory crop handles unreadable files, late image loads and export failures without changing the draft', t => {
    const f = cropFixture(t);
    const original = f.$('memory-pair-editor').querySelector('img').src;
    const image = f.upload('0:0', 0, 0, false);
    assert.equal(f.$('memory-crop-apply').disabled, true);
    image.onerror();
    assert.match(f.$('memory-crop-status').textContent, /เปิดภาพนี้ไม่ได้/);
    const lateLoad = image.onload;
    f.click('memory-crop-cancel');
    f.upload();
    lateLoad();
    assert.equal(f.$('memory-crop-apply').disabled, false);
    f.w.HTMLCanvasElement.prototype.toDataURL = () => { throw new Error('Cannot encode'); };
    f.click('memory-crop-apply');
    assert.equal(f.$('memory-crop-dialog').open, true);
    assert.match(f.$('memory-crop-status').textContent, /ครอบตัดภาพไม่ได้/);
    assert.equal(f.$('memory-pair-editor').querySelector('img').src, original);
    assert.equal(f.$('memory-save-status').classList.contains('unsaved'), false);
});

test('memory store refresh while cropping does not replace the draft being edited', t => {
    const f = cropFixture(t);
    f.upload();
    f.w.document.dispatchEvent(new f.w.CustomEvent('jao:storechange', { detail: { game: 'memory' } }));
    f.click('memory-crop-apply'); f.click('memory-save');
    assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.memory.v1')).pairs[0].first, f.source);
});

test('quiz finishes all five questions and stores score in the live key', async t => {
    const f = fixture(t); f.go('page-quiz');
    f.$('quiz-name').value = 'ทดสอบ'; f.$('quiz-name-form').dispatchEvent(new f.w.Event('submit', { cancelable: true }));
    for (let i = 0; i < 5; i++) {
        await f.advance(1100);
        f.$('quiz-choices').querySelector('input').click(); f.click('quiz-confirm');
    }
    await f.advance(1);
    assert.equal(f.$('quiz-result').hidden, false);
    const saved = JSON.parse(f.w.localStorage.getItem('all-jao-games.quiz.v1'));
    assert.equal(saved.players.length, 1); assert.equal(saved.players[0].name, 'ทดสอบ');
    assert.equal(saved.players[0].timeMs, 5500);
});

test('quiz storage failure keeps result visible and supports a nonduplicating retry', async t => {
    const f = fixture(t); f.go('page-quiz'); f.$('quiz-name').value = 'Retry';
    f.$('quiz-name-form').dispatchEvent(new f.w.Event('submit', { cancelable: true }));
    const original = f.w.Storage.prototype.setItem;
    f.w.Storage.prototype.setItem = function (key, value) { if (key.includes('.quiz.')) throw new Error('QuotaExceededError'); return original.call(this, key, value); };
    for (let i = 0; i < 5; i++) { await f.advance(100); f.$('quiz-choices').querySelector('input').click(); f.click('quiz-confirm'); }
    await f.advance(1);
    assert.equal(f.$('quiz-result').hidden, false); assert.equal(f.$('quiz-retry-save').hidden, false);
    f.w.Storage.prototype.setItem = original;
    f.click('quiz-retry-save'); f.click('quiz-retry-save');
    assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.quiz.v1')).players.length, 1);
});

test('quiz drafts survive page changes and selecting the current tab does not reset the round', t => {
    const f = fixture(t); f.login(); f.go('page-quiz-admin');
    const question = f.$('quiz-question-editor').querySelector('[data-quiz-field="text"]'); question.value = 'คำถามที่แก้ไว้';
    question.dispatchEvent(new f.w.Event('input', { bubbles: true }));
    f.go('page-admin'); f.go('page-quiz-admin');
    assert.equal(f.$('quiz-question-editor').querySelector('[data-quiz-field="text"]').value, 'คำถามที่แก้ไว้');
    f.go('page-quiz'); f.$('quiz-name').value = 'Same page'; f.$('quiz-name-form').dispatchEvent(new f.w.Event('submit', { cancelable: true }));
    f.go('page-quiz'); assert.equal(f.$('quiz-play').hidden, false);
});

test('blocked session storage does not interrupt initialization', t => {
    const f = fixture(t, { setup(w) { Object.defineProperty(w, 'sessionStorage', { get() { throw new Error('SecurityError'); } }); } });
    f.go('page-guest'); assert.equal(f.page(), 'page-guest');
});

test('two-prize wheel labels remain horizontal and away from the rim', t => {
    const f = fixture(t);
    const labels = [];
    let transform = { x: 0, y: 0, angle: 0 };
    const stack = [];
    const context = {
        clearRect() {}, beginPath() {}, moveTo() {}, arc() {}, closePath() {}, fill() {}, stroke() {},
        save() { stack.push({ ...transform }); },
        restore() { transform = stack.pop(); },
        translate(x, y) { transform.x += x; transform.y += y; },
        rotate(angle) { transform.angle += angle; },
        measureText(text) { return { width: text.length * 20 }; },
        fillText(label, x, y) { labels.push({ label, x: transform.x + x, y: transform.y + y, angle: transform.angle }); }
    };
    f.w.drawWheel({ width: 900, getContext: () => context }, [
        { label: 'Prize A', color: '#94634e' }, { label: 'Prize B', color: '#dcc4a2' }
    ], 270);
    assert.equal(labels.length, 2);
    for (const label of labels) {
        assert.ok(Math.abs(label.angle + 270 * Math.PI / 180) < 1e-8);
        assert.ok(Math.hypot(label.x - 450, label.y - 450) < 350);
    }
});

test('wheel keeps its full spin animation and awards only once', async t => {
    const f = fixture(t, { reduced: true }); f.go('page-wheel');
    f.click('spin-button'); f.click('spin-button'); await f.advance(500);
    assert.equal(f.$('result-dialog').open, false);
    await f.advance(4500);
    assert.equal(f.$('result-dialog').open, true);
    const ledger = JSON.parse(f.w.localStorage.getItem('all-jao-games.wheel.v2'));
    assert.equal(ledger.logs.length, 1); assert.equal(Object.values(ledger.issued).reduce((a,b) => a+b, 0), 1);
});

test('Halloween wheel effects follow game phases, pause off-page, and clean up reward particles', async t => {
    const f = fixture(t);
    const stage = f.$('page-wheel').querySelector('.wheel-stage');
    assert.equal(stage.dataset.motion, 'paused');
    f.go('page-wheel');
    assert.equal(stage.dataset.motion, 'running');
    f.$('spin-button').dispatchEvent(new f.w.MouseEvent('pointerdown', { clientX: 100, clientY: 100 }));
    assert.equal(stage.querySelectorAll('.spell-spark').length, 10);
    f.click('spin-button'); await f.advance(500);
    assert.equal(stage.classList.contains('is-casting'), true);
    await f.advance(4500);
    assert.equal(stage.classList.contains('is-casting'), false);
    assert.equal(f.$('result-dialog').open, true);
    assert.equal(f.$('result-dialog').querySelectorAll('.wheel-treat-piece').length, 24);
    assert.equal(stage.querySelectorAll('.spell-spark').length, 0);
    const saved = JSON.parse(f.w.localStorage.getItem('all-jao-games.wheel.v2'));
    assert.equal(saved.logs.length, 1);
    await f.advance(2200);
    assert.equal(f.$('result-dialog').querySelector('.wheel-treat-burst'), null);
    f.go('page-guest');
    assert.equal(stage.dataset.motion, 'paused');
    assert.deepEqual(f.errors, []);
});

test('Christmas scenes switch all seasonal copy and celebrate one real award without accumulating decoration', async t => {
    const f = fixture(t);
    f.login();
    const choose = value => f.w.document.querySelector('[name="cafe-theme"][value="' + value + '"]').click();
    const totalSnow = f.w.document.querySelectorAll('.christmas-snow i').length;
    assert.equal(totalSnow, 144);
    choose('christmas'); f.click('save-theme'); await f.advance(1);
    assert.equal(f.w.document.body.dataset.christmasMotion, 'running');
    assert.doesNotMatch(f.$('wheel-title').textContent, /ผี|ฟักทอง|HALLOWEEN/i);
    assert.match(f.w.document.querySelector('.claw-marquee strong').textContent, /SANTA/);
    assert.match(f.w.document.querySelector('.hero-quote').textContent, /Where wishes/);
    f.go('page-wheel'); f.click('spin-button'); await f.advance(5000);
    assert.equal(f.$('result-dialog').open, true);
    assert.equal(f.$('result-dialog').querySelectorAll('.wheel-treat-piece').length, 32);
    assert.ok(f.$('result-dialog').querySelector('use[href="#i-christmas-snowflake"]'));
    assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.wheel.v2')).logs.length, 1);
    await f.advance(2200);
    assert.equal(f.$('result-dialog').querySelector('.wheel-treat-burst'), null);
    f.go('page-admin'); choose('halloween'); f.click('save-theme'); await f.advance(1);
    assert.equal(f.w.document.body.dataset.christmasMotion, 'paused');
    assert.match(f.$('wheel-title').textContent, /ผี/);
    choose('christmas'); f.click('save-theme'); await f.advance(1);
    assert.equal(f.w.document.querySelectorAll('.christmas-snow i').length, totalSnow);
    for (const decoration of f.w.document.querySelectorAll('.christmas-only')) {
        assert.equal(decoration.getAttribute('aria-hidden'), 'true');
        assert.equal(decoration.hasAttribute('inert'), true);
        assert.equal(decoration.querySelector('button, input, a'), null);
    }
    Object.defineProperty(f.w.document, 'hidden', { configurable: true, value: true });
    f.w.document.dispatchEvent(new f.w.Event('visibilitychange'));
    assert.equal(f.w.document.body.dataset.christmasMotion, 'paused');
});

test('Christmas reduced motion retains its scene and real prize with no particle burst', async t => {
    const f = fixture(t, { reduced: true, setup(w) {
        w.localStorage.setItem('all-jao-games.site.v1', JSON.stringify({ version: 1, theme: 'christmas' }));
    } });
    assert.equal(f.w.document.body.dataset.christmasMotion, 'paused');
    f.go('page-wheel'); f.click('spin-button'); await f.advance(5000);
    assert.equal(f.$('result-dialog').open, true);
    assert.ok(f.$('result-dialog').querySelector('.wheel-prize-orb use[href="#i-christmas-tree"]'));
    assert.equal(f.$('result-dialog').querySelector('.wheel-treat-burst'), null);
    assert.ok(f.w.document.querySelector('.christmas-wheel-village'));
    assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.wheel.v2')).logs.length, 1);
});

test('Christmas actors follow the visible page and game phases without modifying awards', async t => {
    const f = fixture(t, { setup(w) {
        w.localStorage.setItem('all-jao-games.site.v1', JSON.stringify({ version: 1, theme: 'christmas' }));
    } });
    assert.equal(f.w.document.querySelectorAll('.xmas-theatre').length, 7);
    assert.equal(f.w.document.querySelector('.xmas-theatre-welcome').dataset.motion, 'running');
    assert.equal(f.w.document.querySelector('.xmas-theatre-wheel').dataset.motion, 'paused');
    f.go('page-wheel'); f.click('spin-button'); await f.advance(100);
    assert.equal(f.w.document.querySelector('.wheel-stage').dataset.xmasPhase, 'working');
    assert.equal(f.w.document.querySelector('.xmas-theatre-wheel').dataset.motion, 'running');
    assert.equal(f.w.document.querySelector('.xmas-theatre-welcome').dataset.motion, 'paused');
    await f.advance(5000);
    assert.equal(f.w.document.querySelector('.wheel-stage').dataset.xmasPhase, 'idle');
    assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.wheel.v2')).logs.length, 1);
    f.go('page-claw'); f.click('claw-drop'); await f.advance(300);
    assert.equal(f.w.document.querySelector('.claw-machine').dataset.xmasPhase, 'working');
    await f.advance(6000);
    assert.equal(f.w.document.querySelector('.claw-machine').dataset.xmasPhase, 'idle');
    assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.claw.v1')).logs.length, 1);
    Object.defineProperty(f.w.document, 'hidden', { configurable: true, value: true });
    f.w.document.dispatchEvent(new f.w.Event('visibilitychange'));
    assert.equal(f.w.document.querySelectorAll('.xmas-theatre[data-motion="running"]').length, 0);
    assert.equal(f.w.document.querySelectorAll('.xmas-magic-burst').length, 0);
});

test('Christmas touch magic is bounded and memory tree lights reflect actual matched pairs', async t => {
    const f = fixture(t, { setup(w) {
        w.localStorage.setItem('all-jao-games.site.v1', JSON.stringify({ version: 1, theme: 'christmas' }));
    } });
    f.go('page-memory'); f.click('memory-start'); await f.advance(1);
    const stage = f.w.document.querySelector('.memory-stage');
    const cards = [...f.$('memory-board').children];
    const first = cards[0], partner = cards.find(card => card !== first && card.dataset.key.slice(0, -2) === first.dataset.key.slice(0, -2));
    for (let i = 0; i < 5; i++) first.dispatchEvent(new f.w.MouseEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
    assert.equal(stage.querySelectorAll(':scope > .xmas-magic-burst').length, 1);
    first.click(); partner.click(); await f.advance(1);
    assert.equal(f.$('memory-matches').textContent, '1');
    assert.equal(stage.dataset.xmasProgress, '1');
    assert.equal(stage.querySelectorAll('.xmas-tree-light.is-lit').length, 1);
    assert.equal(stage.querySelectorAll('.xmas-magic-burst span').length, 20);
    await f.advance(1700);
    assert.equal(stage.querySelector('.xmas-magic-burst'), null);
    assert.equal(stage.classList.contains('xmas-enchanted'), false);
    const before = f.w.document.querySelectorAll('.xmas-theatre').length;
    f.w.ChristmasEffects.init();
    assert.equal(f.w.document.querySelectorAll('.xmas-theatre').length, before);
    first.dispatchEvent(new f.w.MouseEvent('pointerdown', { bubbles: true }));
    f.go('page-guest');
    assert.equal(f.w.document.querySelectorAll('.xmas-magic-burst').length, 0);
});

test('Christmas memory shows eight themed pairs and preserves stored custom artwork', t => {
    const memory = require('../games/memory/memory-game.js');
    const config = memory.createDefault();
    const siteKey = 'all-jao-games.site.v1';
    const f = fixture(t, { setup(w) {
        w.localStorage.setItem(siteKey, JSON.stringify({ version: 1, theme: 'christmas' }));
        w.localStorage.setItem(memory.STORAGE_KEY, JSON.stringify(config));
    } });
    f.go('page-memory');
    f.click('memory-start');
    const board = f.$('memory-board');
    const cardImage = key => board.querySelector('[data-key="' + key + '"] img').getAttribute('src');
    const names = ['santa', 'tree', 'snowman', 'reindeer', 'gift', 'stocking', 'candy-cane', 'bell'];
    assert.equal(board.children.length, 16);
    names.forEach((name, index) => {
        const key = 'pair-' + (index + 1);
        const url = 'assets/christmas-memory/' + name + '.png';
        assert.equal(cardImage(key + '-a'), url);
        assert.equal(cardImage(key + '-b'), url);
    });
    assert.equal(board.querySelector('[data-key="pair-1-a"] img').alt, 'ซานตาคลอส');
    assert.equal(f.w.localStorage.getItem(memory.STORAGE_KEY), JSON.stringify(config));

    config.pairs[0].first = config.pairs[1].first;
    f.w.localStorage.setItem(memory.STORAGE_KEY, JSON.stringify(config));
    f.click('memory-start');
    assert.equal(cardImage('pair-1-a'), config.pairs[0].first);
    assert.equal(cardImage('pair-1-b'), 'assets/christmas-memory/santa.png');
    assert.equal(cardImage('pair-2-a'), 'assets/christmas-memory/tree.png');

    f.w.localStorage.setItem(siteKey, JSON.stringify({ version: 1, theme: 'halloween' }));
    f.w.dispatchEvent(new f.w.StorageEvent('storage', { key: siteKey }));
    f.click('memory-start');
    assert.equal(cardImage('pair-2-a'), config.pairs[1].first);
});

test('memory admin previews the live theme without saving themed asset paths', async t => {
    const memory = require('../games/memory/memory-game.js');
    const original = memory.createDefault();
    const siteKey = 'all-jao-games.site.v1';
    const f = fixture(t, { setup(w) {
        w.localStorage.setItem(siteKey, JSON.stringify({ version: 1, theme: 'christmas' }));
        w.localStorage.setItem(memory.STORAGE_KEY, JSON.stringify(original));
    } });
    f.login();
    f.go('page-memory-admin');
    const editor = f.$('memory-pair-editor');
    const titles = ['ซานตาคลอส', 'ต้นคริสต์มาส', 'ตุ๊กตาหิมะ', 'กวางเรนเดียร์', 'กล่องของขวัญ', 'ถุงเท้าคริสต์มาส', 'ลูกกวาดไม้เท้า', 'กระดิ่ง'];
    const thumbnails = [...editor.querySelectorAll('img')];
    assert.equal(thumbnails.length, 16);
    assert.equal(new Set(thumbnails.map(img => img.getAttribute('src'))).size, 8);
    assert.deepEqual([...editor.querySelectorAll('[data-memory-label]')].map(input => input.value), titles);
    assert.equal(thumbnails[0].getAttribute('src'), 'assets/christmas-memory/santa.png');

    const timeLimit = f.$('memory-time-limit');
    timeLimit.value = '120';
    timeLimit.dispatchEvent(new f.w.Event('input', { bubbles: true }));
    f.click('memory-save');
    await f.advance(1);
    assert.deepEqual(JSON.parse(f.w.localStorage.getItem(memory.STORAGE_KEY)), { ...original, timeLimit: 120 });

    f.w.localStorage.setItem(siteKey, JSON.stringify({ version: 1, theme: 'halloween' }));
    f.w.dispatchEvent(new f.w.StorageEvent('storage', { key: siteKey }));
    assert.equal(editor.querySelector('[data-memory-label="0"]').value, original.pairs[0].label);
    assert.equal(editor.querySelector('img').getAttribute('src'), original.pairs[0].first);
});

test('Christmas character parallax moves only decorative layers and is reset on leaving', async t => {
    const f = fixture(t, { setup(w) {
        w.localStorage.setItem('all-jao-games.site.v1', JSON.stringify({ version: 1, theme: 'christmas' }));
    } });
    f.go('page-wheel');
    const stage = f.w.document.querySelector('.wheel-stage');
    stage.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 600 });
    const originalTransform = f.$('game-wheel').style.transform;
    stage.dispatchEvent(new f.w.MouseEvent('pointermove', { clientX: 350, clientY: 450 }));
    await f.advance(20);
    assert.equal(stage.style.getPropertyValue('--xmas-look-x'), '0.75');
    assert.equal(f.$('game-wheel').style.transform, originalTransform);
    stage.dispatchEvent(new f.w.MouseEvent('pointerleave'));
    assert.equal(stage.style.getPropertyValue('--xmas-look-x'), '');
    stage.dispatchEvent(new f.w.MouseEvent('pointermove', { clientX: 350, clientY: 450 }));
    f.go('page-guest'); await f.advance(20);
    assert.equal(stage.style.getPropertyValue('--xmas-look-x'), '');
});

test('Christmas quiz charms follow questions and pause characters in hidden panels', async t => {
    const f = fixture(t, { setup(w) {
        w.localStorage.setItem('all-jao-games.site.v1', JSON.stringify({ version: 1, theme: 'christmas' }));
    } });
    const hero = f.w.document.querySelector('.hero-visual-panel');
    hero.dispatchEvent(new f.w.MouseEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
    assert.equal(hero.querySelectorAll('.xmas-magic-burst').length, 1);
    assert.equal(f.w.localStorage.getItem('all-jao-games.wheel.v2'), null);
    f.go('page-quiz');
    assert.equal(hero.querySelectorAll('.xmas-magic-burst').length, 0);
    assert.equal(f.w.document.querySelector('.quiz-name-panel .xmas-theatre').dataset.motion, 'running');
    assert.equal(f.w.document.querySelector('.quiz-play-panel .xmas-theatre').dataset.motion, 'paused');
    f.$('quiz-name').value = 'Christmas';
    f.$('quiz-name-form').dispatchEvent(new f.w.Event('submit', { cancelable: true }));
    await f.advance(1);
    assert.equal(f.w.document.querySelector('.quiz-name-panel .xmas-theatre').dataset.motion, 'paused');
    assert.equal(f.w.document.querySelector('.quiz-play-panel .xmas-theatre').dataset.motion, 'running');
    for (let i = 0; i < 5; i++) {
        assert.equal(f.w.document.querySelectorAll('.xmas-question-charms .is-lit').length, i + 1);
        await f.advance(100);
        f.$('quiz-choices').querySelector('input').click(); f.click('quiz-confirm');
        await f.advance(1);
    }
    assert.equal(f.$('quiz-result').hidden, false);
    assert.equal(f.$('quiz-result').querySelectorAll('.xmas-magic-burst').length, 1);
    assert.equal(f.w.document.querySelector('.quiz-play-panel .xmas-theatre').dataset.motion, 'paused');
    assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.quiz.v1')).players.length, 1);
    await f.advance(1700);
    assert.equal(f.$('quiz-result').querySelector('.xmas-magic-burst'), null);
});

test('explicit local Christmas preview opens the wheel and actors without changing saved settings', t => {
    const f = fixture(t, { url: 'http://127.0.0.1:4174/?previewTheme=christmas&previewGame=wheel', setup(w) {
        w.localStorage.setItem('all-jao-games.site.v1', JSON.stringify({ version: 1, theme: 'halloween' }));
    } });
    assert.equal(f.page(), 'page-wheel');
    assert.equal(f.w.document.body.dataset.theme, 'christmas');
    assert.equal(f.w.document.querySelector('.xmas-theatre-wheel').dataset.motion, 'running');
    assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.site.v1')).theme, 'halloween');
    f.go('page-guest');
    assert.equal(f.w.document.body.dataset.theme, 'christmas');
    f.login();
    assert.equal(f.w.document.body.dataset.theme, 'christmas');
    f.w.document.querySelector('[name="cafe-theme"][value="halloween"]').click();
    assert.equal(f.$('save-theme').disabled, false);
});

test('preview query cannot override a hosted shop or reopen an admin page', t => {
    for (const url of ['https://example.com/?previewTheme=christmas&previewGame=wheel', 'http://localhost:4173/?previewTheme=unknown&previewGame=wheel', 'http://localhost:4173/?previewTheme=christmas&previewGame=admin']) {
        const f = fixture(t, { url });
        assert.equal(f.page(), 'page-login');
        if (!url.includes('previewGame=admin')) assert.equal(f.w.document.body.dataset.theme, 'halloween');
    }
});

test('local preview restores Halloween and Christmas effects when the browser requests reduced motion', async t => {
    const f = fixture(t, { reduced: true, setup(w) {
        w.JAO_CONFIG = { googleSheetsUrl: '' };
        const style = w.document.createElement('style');
        style.textContent = '@media (prefers-reduced-motion: no-preference) { .test { animation: float 2s infinite; } } @media (prefers-reduced-motion: reduce) { .test { animation: none; } }';
        w.document.head.append(style);
    } });
    const rules = f.w.document.styleSheets[0].cssRules;
    assert.equal(f.w.CafeMotion.matches, false);
    assert.equal(f.w.CafeMotion.preference, 'full');
    assert.equal(rules[0].media.mediaText, 'all');
    assert.equal(rules[1].media.mediaText, 'not all');
    f.go('page-wheel');
    assert.equal(f.w.document.querySelector('.wheel-stage').dataset.motion, 'running');
    f.login(); f.w.document.querySelector('[name="cafe-theme"][value="christmas"]').click(); f.click('save-theme'); await f.advance(1);
    f.go('page-wheel');
    assert.equal(f.w.document.querySelector('.xmas-theatre-wheel').dataset.motion, 'running');
    f.click('preview-effects-button');
    assert.equal(f.w.CafeMotion.matches, true);
    assert.equal(f.w.document.querySelector('.wheel-stage').dataset.motion, 'reduced');
    assert.equal(f.w.document.querySelector('.xmas-theatre-wheel').dataset.motion, 'paused');
    assert.equal(rules[0].media.mediaText, 'not all');
    assert.equal(rules[1].media.mediaText, 'all');
    f.w.CafeMotion.setPreference('auto');
    assert.equal(rules[0].media.mediaText, '(prefers-reduced-motion: no-preference)');
    assert.equal(rules[1].media.mediaText, '(prefers-reduced-motion: reduce)');
    assert.equal(f.w.CafeMotion.matches, true);
});

test('hosted pages respect the system setting and a saved local opt-out remains reduced', t => {
    for (const options of [
        { url: 'https://example.com/', reduced: true, setup(w) { w.JAO_CONFIG = { googleSheetsUrl: 'https://example.com/exec' }; } },
        { reduced: true, setup(w) { w.JAO_CONFIG = { googleSheetsUrl: '' }; w.localStorage.setItem('all-jao-games.motion.v1', 'reduced'); } }
    ]) {
        const f = fixture(t, options);
        assert.equal(f.w.CafeMotion.matches, true);
        assert.equal(f.w.document.body.dataset.motionPreference, 'reduced');
    }
});

for (const theme of ['valentine', 'songkran']) {
    test(theme + ' saves, animates and awards its own seasonal prize exactly once', async t => {
        const f = fixture(t, { reduced: true, setup(w) { w.JAO_CONFIG = { googleSheetsUrl: '' }; } });
        const before = f.w.localStorage.getItem('all-jao-games.wheel.v2');
        f.login();
        assert.equal(f.w.document.querySelectorAll('[name="cafe-theme"]').length, 4);
        f.w.document.querySelector('[name="cafe-theme"][value="' + theme + '"]').click();
        assert.equal(f.w.document.body.dataset.theme, 'halloween');
        f.click('save-theme'); await f.advance(1);
        assert.equal(f.w.document.body.dataset.festival, theme);
        assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.site.v1')).theme, theme);
        assert.equal(f.w.localStorage.getItem('all-jao-games.wheel.v2'), before);
        assert.equal(f.w.document.querySelectorAll('.festival-live-scene').length, 7);
        f.go('page-wheel');
        const scene = f.w.document.querySelector('.festival-live-wheel');
        assert.equal(scene.dataset.motion, 'running');
        const mark = theme === 'valentine' ? 'i-valentine-heart' : 'i-songkran-flower';
        assert.equal(f.w.document.querySelector('#spin-button .pumpkin-mark use').getAttribute('href'), '#' + mark);
        f.$('spin-button').dispatchEvent(new f.w.MouseEvent('pointerdown', { bubbles: true, clientX: 120, clientY: 120 }));
        assert.equal(f.w.document.querySelectorAll('.festival-burst').length, 1);
        f.click('spin-button'); await f.advance(5000);
        assert.equal(f.$('result-dialog').open, true);
        assert.equal(f.$('result-dialog').querySelectorAll('.wheel-treat-piece').length, 32);
        assert.ok(f.$('result-dialog').querySelector('.wheel-treat-piece use[href="#' + mark + '"]'));
        assert.doesNotMatch(f.$('result-title').textContent, /ฟักทอง|ต้นสน/);
        assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.wheel.v2')).logs.length, 1);
        f.click('preview-effects-button');
        assert.equal(scene.dataset.motion, 'paused');
        assert.equal(f.w.document.querySelectorAll('.festival-burst').length, 0);
        f.click('preview-effects-button'); assert.equal(scene.dataset.motion, 'running');
        f.go('page-admin');
        f.w.document.querySelector('[name="cafe-theme"][value="halloween"]').click(); f.click('save-theme'); await f.advance(1);
        assert.equal(f.w.document.body.hasAttribute('data-festival'), false);
        assert.equal(scene.dataset.motion, 'paused');
        f.go('page-wheel'); assert.equal(f.w.document.querySelector('.wheel-stage').dataset.motion, 'running');
        assert.equal(f.w.document.querySelector('#spin-button .pumpkin-mark use').getAttribute('href'), '#i-pumpkin');
    });

    test(theme + ' celebrates actual matching pairs and cleans up on navigation', async t => {
        const f = fixture(t, { url: 'http://localhost:4173/?previewTheme=' + theme + '&previewGame=memory' });
        assert.equal(f.page(), 'page-memory'); f.click('memory-start');
        const cards = [...f.$('memory-board').children], first = cards[0];
        const partner = cards.find(card => card !== first && card.dataset.key.slice(0, -2) === first.dataset.key.slice(0, -2));
        first.click(); partner.click(); await f.advance(1);
        assert.equal(f.$('memory-matches').textContent, '1');
        assert.equal(f.w.document.querySelectorAll('.memory-stage > .festival-burst svg').length, 24);
        f.go('page-guest');
        assert.equal(f.w.document.querySelectorAll('.festival-burst').length, 0);
        assert.equal(f.w.document.querySelector('.festival-live-memory').dataset.motion, 'paused');
        const count = f.w.document.querySelectorAll('.festival-live-scene').length;
        f.w.FestivalEffects.init();
        assert.equal(f.w.document.querySelectorAll('.festival-live-scene').length, count);
    });
}

test('Christmas character effects respect reduced motion and never run in Halloween', async t => {
    for (const reduced of [false, true]) {
        const f = fixture(t, { reduced, setup(w) {
            if (reduced) w.localStorage.setItem('all-jao-games.site.v1', JSON.stringify({ version: 1, theme: 'christmas' }));
        } });
        f.go('page-wheel');
        f.$('spin-button').dispatchEvent(new f.w.MouseEvent('pointerdown', { bubbles: true }));
        assert.equal(f.w.document.querySelectorAll('.xmas-magic-burst').length, 0);
        assert.equal(f.w.document.querySelectorAll('.xmas-theatre[data-motion="running"]').length, 0);
    }
});

test('reduced motion preserves the Halloween wheel and prize without cosmetic particle animations', async t => {
    const f = fixture(t, { reduced: true });
    f.go('page-wheel');
    const stage = f.$('page-wheel').querySelector('.wheel-stage');
    assert.equal(stage.dataset.motion, 'reduced');
    f.$('spin-button').dispatchEvent(new f.w.MouseEvent('pointerdown', { clientX: 100, clientY: 100 }));
    assert.equal(stage.querySelectorAll('.spell-spark').length, 0);
    f.click('spin-button'); await f.advance(5000);
    assert.equal(f.$('result-dialog').open, true);
    assert.ok(f.$('result-dialog').querySelector('.wheel-prize-orb use[href="#i-pumpkin"]'));
    assert.equal(f.$('result-dialog').querySelector('.wheel-treat-burst'), null);
    assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.wheel.v2')).logs.length, 1);
    assert.deepEqual(f.errors, []);
});

test('cloud wheel waits for the server award and uses updated settings without writing a second award', async t => {
    const rules = require('../games/wheel/wheel-state.js');
    const engine = require('../games/wheel/wheel-engine.js');
    let saved = rules.create(engine.DEFAULT_SETTINGS), release, draws = 0;
    const pending = new Promise(resolve => { release = resolve; });
    const f = fixture(t, { setup(w) {
        w.SharedStore = {
            mode: 'sheets',
            getItem(key) {
                if (key === 'all-jao-games.site.v1') return JSON.stringify({ version: 1, theme: 'christmas' });
                return key.includes('.wheel.v2') ? JSON.stringify(saved) : null;
            },
            setItem() { throw new Error('Cloud awards must be committed only by the server draw'); },
            draw: async () => { draws++; await pending; return { value: saved, prize: { id: 'new-menu', label: 'Pumpkin latte', color: '#b84720' } }; }
        };
    } });
    f.go('page-wheel'); f.click('spin-button'); f.click('spin-button');
    await f.advance(100); f.go('page-guest');
    assert.equal(f.page(), 'page-wheel');
    assert.equal(f.$('result-dialog').open, false);
    assert.equal(f.$('spin-status').textContent, 'ซานต้ากำลังมาส่งของขวัญ…');
    const updated = rules.create({ equalChance: false, items: [{ id: 'new-menu', label: 'Pumpkin latte', quantity: 1, weight: 1, color: '#b84720' }] });
    saved = rules.award(updated, 'new-menu', 'server-award', new Date().toISOString());
    release(); await f.advance(5000);
    assert.equal(f.$('result-dialog').open, true);
    assert.equal(f.$('result-prize').textContent, 'Pumpkin latte');
    assert.equal(saved.logs.length, 1);
    assert.equal(draws, 1);
    assert.deepEqual(f.errors, []);
});

test('claw prevents page changes during award and corrupted stock cannot be overwritten', async t => {
    const f = fixture(t); f.go('page-claw'); f.click('claw-drop'); f.go('page-guest');
    assert.equal(f.page(), 'page-claw');
    await f.advance(6000); assert.equal(f.$('claw-result-dialog').open, true);
    assert.equal(f.$('claw-result-prize').hidden, false);
    assert.equal(JSON.parse(f.w.localStorage.getItem('all-jao-games.claw.v1')).logs.length, 1);
    f.$('claw-result-dialog').close(); f.go('page-guest'); assert.equal(f.page(), 'page-guest');
    f.w.localStorage.setItem('all-jao-games.claw.v1', '{broken'); f.go('page-claw');
    assert.equal(f.$('claw-drop').disabled, true);
    assert.equal(f.w.localStorage.getItem('all-jao-games.claw.v1'), '{broken');
});

test('claw releases the capsule before Sheets responds and reveals only a confirmed award', async t => {
    const rules = require('../games/wheel/wheel-state.js');
    const claw = require('../games/claw/claw-game.js');
    for (const confirmed of [true, false]) {
        await t.test(confirmed ? 'confirmed draw' : 'failed draw', async t => {
            let saved = rules.create(claw.DEFAULT_SETTINGS), finish, draws = 0;
            const prize = saved.settings.items[0];
            const pending = new Promise(resolve => { finish = resolve; });
            const f = fixture(t, { setup(w) {
                w.SharedStore = {
                    mode: 'sheets',
                    getItem: key => key === claw.STORAGE_KEY ? JSON.stringify(saved) : null,
                    async draw(game) {
                        assert.equal(game, 'claw');
                        draws++;
                        await pending;
                        if (!confirmed) throw new Error('บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง');
                        saved = rules.award(saved, prize.id, 'confirmed-claw', new Date().toISOString());
                        return { value: saved, prize };
                    }
                };
            } });
            f.go('page-claw');
            const initialCount = f.$('capsule-pile').childElementCount;
            f.click('claw-right');
            assert.equal(f.$('claw-status').textContent, 'พร้อมคีบ');
            f.click('claw-drop');
            await f.advance(4500);
            const dialog = f.$('claw-result-dialog');
            const result = f.$('claw-result-prize');
            assert.equal(dialog.open, true);
            assert.ok(dialog.classList.contains('is-waiting'));
            assert.equal(f.$('claw-carriage').matches('.is-dropping, .is-delivering, .has-capsule'), false);
            assert.equal(result.hidden, true);
            assert.equal(result.textContent, '');
            assert.equal(f.$('claw-drop').disabled, true);
            f.click('claw-drop');
            assert.equal(draws, 1);
            assert.equal(saved.logs.length, 0);
            finish();
            await f.advance(2000);
            assert.equal(dialog.classList.contains('is-waiting'), false);
            assert.equal(dialog.open, confirmed);
            assert.equal(saved.logs.length, confirmed ? 1 : 0);
            if (confirmed) {
                assert.ok(dialog.classList.contains('is-revealed'));
                assert.equal(result.textContent, prize.label);
            } else {
                assert.ok(result.hidden);
                assert.equal(f.$('capsule-pile').childElementCount, initialCount);
                assert.equal(f.$('claw-drop').disabled, false);
            }
        });
    }
});

test('stock games explain when secure browser locks are unavailable', t => {
    const f = fixture(t, { noLocks: true });
    f.go('page-wheel');
    assert.equal(f.$('spin-button').disabled, true);
    assert.match(f.$('spin-status').textContent, /localhost หรือ HTTPS/);
    f.go('page-claw');
    assert.equal(f.$('claw-drop').disabled, true);
    assert.match(f.$('claw-status').textContent, /localhost หรือ HTTPS/);
});

test('separate browsers see the same central wheel and claw stock and quiz leaderboard', async t => {
    const wheel = require('../games/wheel/wheel-state.js').create(require('../games/wheel/wheel-engine.js').DEFAULT_SETTINGS);
    const central = {
        wheel: { value: wheel, version: 0 },
        claw: { value: require('../games/wheel/wheel-state.js').create(require('../games/claw/claw-game.js').DEFAULT_SETTINGS), version: 0 },
        memory: { value: require('../games/memory/memory-game.js').createDefault(), version: 0 },
        quiz: { value: { questions: require('../games/quiz/quiz-game.js').DEFAULT_QUESTIONS, players: [] }, version: 0 }
    };
    const a = fixture(t, { shared: central, noLocks: true, reduced: true });
    const b = fixture(t, { shared: central, noLocks: true, reduced: true });
    a.go('page-wheel'); a.click('spin-button'); await a.advance(5000);
    assert.equal(central.wheel.value.logs.length, 1);
    b.login();
    assert.match(b.$('log-count').textContent, /1 รายการ/);
    a.go('page-quiz'); a.$('quiz-name').value = 'ผู้เล่น A';
    a.$('quiz-name-form').dispatchEvent(new a.w.Event('submit', { cancelable: true }));
    for (let i = 0; i < 5; i++) { a.$('quiz-choices').querySelector('input').click(); a.click('quiz-confirm'); }
    b.go('page-quiz');
    assert.match(b.$('quiz-leaderboard').textContent, /ผู้เล่น A/);
    a.go('page-claw'); a.click('claw-drop'); await a.advance(6000);
    assert.equal(central.claw.value.logs.length, 1);
    b.go('page-claw-admin');
    assert.match(b.$('claw-log-count').textContent, /1 รายการ/);
});

test('tabs support arrow key focus without accidentally triggering claw controls', t => {
    const f = fixture(t); f.go('page-claw');
    const selected = f.$('page-claw').querySelector('.game-tab.selected'); selected.focus();
    const position = f.$('claw-carriage').getAttribute('style');
    selected.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    assert.equal(f.w.document.activeElement.dataset.page, 'page-quiz');
    assert.equal(f.$('claw-carriage').getAttribute('style'), position);
});

test('animation control is absent and capsule prize stays visible', t => {
    const f = fixture(t);
    assert.equal(f.$('motion-toggle'), null);
    const css = fs.readFileSync(path.join(ROOT, 'styles/motion.css'), 'utf8');
    assert.match(css, /\.claw-result-dialog\.is-revealed \.result-label\s*\{\s*opacity: 1/);
});

test('document has unique IDs, valid navigation targets and all local assets exist', t => {
    const f = fixture(t); const ids = [...f.w.document.querySelectorAll('[id]')].map(el => el.id);
    assert.equal(new Set(ids).size, ids.length);
    f.w.document.querySelectorAll('[data-page]').forEach(el => assert.ok(f.$(el.dataset.page), el.dataset.page));
    for (const el of f.w.document.querySelectorAll('link[href], script[src]')) {
        const source = el.getAttribute('href') || el.getAttribute('src');
        if (!source.startsWith('https:')) assert.ok(fs.existsSync(path.join(ROOT, source.split('?')[0])), source);
    }
});

test('website appearance has its own protected page, separate from every game editor', t => {
    const f = fixture(t);
    assert.equal(f.$('branding-form').closest('.page').id, 'page-site-admin');
    assert.equal(f.$('save-theme').closest('.page').id, 'page-site-admin');
    for (const id of ['page-admin', 'page-memory-admin', 'page-claw-admin', 'page-quiz-admin']) {
        assert.equal(f.$(id).querySelector('.branding-panel, .theme-panel'), null);
        assert.ok(f.$(id).querySelector('[data-page="page-site-admin"]'));
    }
    f.go('page-site-admin'); assert.equal(f.page(), 'page-login');
    f.login(); f.$('page-admin').querySelector('[data-page="page-site-admin"]').click();
    assert.equal(f.page(), 'page-site-admin');
});

test('branding text survives theme switches and reload, wheel logos reset, and clearing restores themed copy', async t => {
    const f = fixture(t), key = 'all-jao-games.site.v1'; f.login(); f.go('page-site-admin');
    const input = (id, value) => { f.$(id).value = value; f.$(id).dispatchEvent(new f.w.Event('input', { bubbles: true })); };
    input('brand-name', 'ร้านเรา'); input('branding-copy-welcomeTitle', '<img src=x onerror=alert(1)>\nยินดีต้อนรับ');
    f.$('branding-form').dispatchEvent(new f.w.Event('submit', { cancelable: true })); await f.advance(1);
    assert.equal(f.w.document.querySelector('.brand').textContent, 'ร้านเรา.');
    assert.equal(f.w.document.querySelector('.welcome-heading img'), null);
    assert.match(f.w.document.querySelector('.welcome-heading').textContent, /<img/);
    const site = JSON.parse(f.w.localStorage.getItem(key)); site.branding.logo = 'data:image/png;base64,YQ==';
    f.w.localStorage.setItem(key, JSON.stringify(site));
    f.w.dispatchEvent(new f.w.StorageEvent('storage', { key }));
    const logo = f.w.document.querySelector('.wheel-brand-logo'); logo.onload();
    assert.equal(logo.closest('.wheel-hub').querySelector('.pumpkin-mark').hasAttribute('hidden'), true);
    logo.onerror(); assert.equal(logo.closest('.wheel-hub').querySelector('.pumpkin-mark').hasAttribute('hidden'), false);
    f.w.document.querySelector('[name="cafe-theme"][value="christmas"]').click(); f.click('save-theme'); await f.advance(1);
    assert.equal(JSON.parse(f.w.localStorage.getItem(key)).branding.logo, '');
    assert.equal(f.w.document.querySelector('.wheel-brand-logo'), null);
    assert.equal(f.w.document.querySelector('.brand').textContent, 'ร้านเรา.');
    const reloaded = fixture(t, { setup(w) { w.localStorage.setItem(key, f.w.localStorage.getItem(key)); } });
    assert.equal(reloaded.w.document.querySelector('.brand').textContent, 'ร้านเรา.');
    assert.match(reloaded.w.document.querySelector('.welcome-heading').textContent, /<img/);
    f.click('reset-branding-copy');
    f.$('branding-form').dispatchEvent(new f.w.Event('submit', { cancelable: true })); await f.advance(1);
    assert.equal(f.w.document.querySelector('.wheel-brand-logo'), null);
    assert.equal(f.w.document.querySelector('.pumpkin-mark').hasAttribute('hidden'), false);
    assert.match(f.w.document.querySelector('.welcome-heading').textContent, /A cup of joy/);
});

test('theme changes clear old logo drafts while retaining unsaved text; revisiting a theme does not restore its old logo', async t => {
    const key = 'all-jao-games.site.v1', source = 'data:image/png;base64,YQ==';
    const f = fixture(t, { setup(w) { w.localStorage.setItem(key, JSON.stringify({ version: 1, theme: 'halloween', branding: { name: 'ร้านเดิม', logo: source } })); } });
    f.login(); f.go('page-site-admin');
    f.$('brand-name').value = 'ชื่อที่กำลังแก้'; f.$('brand-name').dispatchEvent(new f.w.Event('input', { bubbles: true }));
    f.w.document.querySelector('[name="cafe-theme"][value="christmas"]').click();
    assert.equal(JSON.parse(f.w.localStorage.getItem(key)).branding.logo, source, 'selection alone does not reset a saved logo');
    f.click('save-theme'); await f.advance(1);
    assert.equal(f.$('brand-name').value, 'ชื่อที่กำลังแก้');
    assert.equal(f.$('brand-logo-editor').querySelector('.prize-image-thumb').hidden, true);
    f.$('branding-form').dispatchEvent(new f.w.Event('submit', { cancelable: true })); await f.advance(1);
    assert.equal(JSON.parse(f.w.localStorage.getItem(key)).branding.logo, '', 'saving text cannot resurrect the old logo');
    assert.equal(JSON.parse(f.w.localStorage.getItem(key)).branding.name, 'ชื่อที่กำลังแก้');
    f.w.document.querySelector('[name="cafe-theme"][value="halloween"]').click(); f.click('save-theme'); await f.advance(1);
    assert.equal(f.w.document.querySelector('.wheel-brand-logo'), null);
    assert.equal(f.w.document.querySelector('.pumpkin-mark use').getAttribute('href'), '#i-pumpkin');
});

test('a failed theme save preserves the current wheel logo and retry resets it only after commit', async t => {
    let fail = true;
    const key = 'all-jao-games.site.v1', source = 'data:image/png;base64,YQ==';
    const f = fixture(t, { setup(w) {
        w.localStorage.setItem(key, JSON.stringify({ version: 1, theme: 'halloween', branding: { logo: source } }));
        w.SharedStore = { mode: 'demo', getItem: k => w.localStorage.getItem(k), setItem(k, value) {
            if (fail && k === key) throw new Error('Offline'); w.localStorage.setItem(k, value);
        } };
    } });
    f.login(); f.w.document.querySelector('[name="cafe-theme"][value="songkran"]').click();
    f.click('save-theme'); await f.advance(1);
    assert.equal(JSON.parse(f.w.localStorage.getItem(key)).branding.logo, source);
    assert.equal(f.w.document.querySelector('.wheel-brand-logo').getAttribute('src'), source);
    fail = false; f.click('save-theme'); await f.advance(1);
    assert.equal(JSON.parse(f.w.localStorage.getItem(key)).branding.logo, '');
    assert.equal(f.w.document.querySelector('.wheel-brand-logo'), null);
});

test('failed branding save retains editable draft and never publishes it', async t => {
    let fail = true;
    const f = fixture(t, { setup(w) { w.SharedStore = { mode: 'demo', getItem: key => w.localStorage.getItem(key), setItem(key, value) {
        if (fail && key === 'all-jao-games.site.v1') throw new Error('Offline'); w.localStorage.setItem(key, value);
    } }; } });
    f.login(); f.go('page-site-admin'); f.$('brand-name').value = 'รอบันทึก'; f.$('brand-name').dispatchEvent(new f.w.Event('input', { bubbles: true }));
    const submit = () => f.$('branding-form').dispatchEvent(new f.w.Event('submit', { cancelable: true }));
    submit(); await f.advance(1);
    assert.equal(f.$('branding-error').hidden, false); assert.equal(f.$('brand-name').value, 'รอบันทึก');
    assert.equal(f.w.document.querySelector('.brand').textContent, 'A Place on earth.');
    fail = false; submit(); await f.advance(1);
    assert.equal(f.$('branding-error').hidden, true); assert.equal(f.w.document.querySelector('.brand').textContent, 'รอบันทึก.');
});

test('prize popups restore original themed artwork for absent or broken photos and ignore stale failures', t => {
    const f = fixture(t), dialog = f.$('result-dialog'), fallback = dialog.querySelector('.result-gift');
    const show = value => f.w.CafeMedia.showRewardImage(dialog, value, '.result-gift');
    show('data:image/png;base64,YQ==');
    const image = dialog.querySelector('.custom-prize-image'), stale = image.onerror;
    assert.equal(fallback.hidden, true); assert.equal(image.hidden, false);
    show(''); assert.equal(fallback.hidden, false); assert.equal(image.hidden, true); assert.equal(image.hasAttribute('src'), false);
    show('data:image/png;base64,Yg=='); stale(); assert.equal(image.hidden, false);
    image.onerror(); assert.equal(fallback.hidden, false); assert.equal(image.hidden, true);
});
