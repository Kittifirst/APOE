'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const http = require('node:http');
const { JSDOM, VirtualConsole } = require('jsdom');

async function boot(t, cloud, actualConfig = false, options = {}) {
    const requests = [], errors = [];
    const publicFiles = require('../scripts/public-files.cjs');
    const server = http.createServer((request, response) => {
            const parsed = new URL(request.url, 'http://localhost');
            if (!parsed.pathname.endsWith('.js')) { response.writeHead(404).end(); return; }
            requests.push(parsed.pathname);
            const name = parsed.pathname.replace(/^\/my-cafe\//, '');
            if (!publicFiles.includes(name)) { response.writeHead(404).end(); return; }
            const source = name === 'app/app-config.js' && !actualConfig
                ? 'window.JAO_CONFIG = ' + JSON.stringify({
                    googleSheetsUrl: cloud ? 'https://script.google.com/macros/s/test/exec' : '',
                    publishedTheme: options.publishedTheme
                }) + ';'
                : fs.readFileSync(path.join(ROOT, name));
            response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
            response.end(source);
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => errors.push(error.message));
    const dom = new JSDOM(fs.readFileSync('index.html', 'utf8').replace(/<link\b[^>]*>/g, ''), {
        url: 'http://127.0.0.1:' + server.address().port + '/my-cafe/', resources: 'usable', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole,
        beforeParse(w) {
            w.scrollTo = () => {};
            w.HTMLElement.prototype.scrollIntoView = () => {};
            w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (_, key) => key === 'measureText' ? value => ({ width: value.length * 8 }) : () => {}, set: () => true });
            w.matchMedia = () => ({ matches: true, addEventListener() {} });
            w.ResizeObserver = class { observe() {} disconnect() {} };
            w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
            w.HTMLDialogElement.prototype.close = function () { this.open = false; };
            w.fetch = options.fetch || (async () => { throw new Error('Offline test'); });
        }
    });
    t.after(() => dom.window.close());
    await new Promise(resolve => dom.window.addEventListener('load', resolve, { once: true }));
    return { w: dom.window, requests, errors };
}

test('actual deferred bootstrap loads once under a GitHub project path and demo navigation works', async t => {
    const { w, requests, errors } = await boot(t, false);
    assert.equal(w.SharedStore.mode, 'demo');
    assert.match(w.document.getElementById('connection-status').textContent, /โหมดทดลอง/);
    assert.equal(requests.filter(url => url === '/my-cafe/app/main.js').length, 1);
    w.document.querySelector('.continue-guest-button').click();
    assert.equal(w.document.querySelector('.page.active').id, 'page-guest');
    assert.equal(w.document.querySelectorAll('#page-guest .featured-game').length, 4);
    assert.deepEqual(errors, []);
});

test('failed cloud bootstrap still opens the interface and blocks unsaved stock games', async t => {
    const { w, errors } = await boot(t, true);
    assert.equal(w.SharedStore.mode, 'sheets');
    assert.equal(w.document.getElementById('connection-status').dataset.state, 'offline');
    w.document.querySelector('.continue-guest-button').click();
    w.document.querySelector('#page-guest [data-page="page-wheel"]').click();
    assert.equal(w.document.getElementById('spin-button').disabled, true);
    assert.deepEqual(errors, []);
});

test('guest navigation and the published theme are ready while the shop snapshot is pending', async t => {
    let respond;
    const snapshot = new Promise(resolve => { respond = resolve; });
    const { w, errors } = await boot(t, true, false, {
        fetch: () => snapshot,
        publishedTheme: 'christmas'
    });
    assert.equal(w.SharedStore.isLoading(), true);
    assert.equal(w.document.body.dataset.theme, 'christmas');
    w.document.querySelector('.continue-guest-button').click();
    w.document.querySelector('#page-guest [data-page="page-wheel"]').click();
    assert.equal(w.document.querySelector('.page.active').id, 'page-wheel');
    assert.equal(w.document.getElementById('spin-button').disabled, true);
    assert.equal(w.document.getElementById('game-wheel').hasAttribute('data-loading'), true);
    respond({ ok: true, json: async () => ({ ok: true, states: {} }) });
    await w.SharedStore.ready;
    assert.equal(w.document.getElementById('game-wheel').hasAttribute('data-loading'), false);
    assert.equal(w.SharedStore.isLoading(), false);
    assert.equal(w.document.body.dataset.theme, 'christmas');
    assert.deepEqual(errors, []);
});

test('actual localhost config starts an isolated demo and permits saving a theme without Apps Script', async t => {
    const { w, errors } = await boot(t, false, true);
    const $ = id => w.document.getElementById(id);
    assert.equal(w.SharedStore.mode, 'demo');
    assert.equal(w.JAO_CONFIG.googleSheetsUrl, '');
    $('admin-fields').hidden = false; $('username').value = 'admin'; $('password').value = '1234';
    $('login-form').dispatchEvent(new w.Event('submit', { cancelable: true }));
    assert.equal(w.document.querySelector('.page.active').id, 'page-admin');
    const christmas = w.document.querySelector('[name="cafe-theme"][value="christmas"]');
    assert.equal(christmas.disabled, false);
    christmas.click();
    assert.equal($('save-theme').disabled, false);
    $('save-theme').click();
    await Promise.resolve();
    assert.equal(w.document.body.dataset.theme, 'christmas');
    assert.equal(JSON.parse(w.localStorage.getItem('all-jao-games.site.v1')).theme, 'christmas');
    assert.doesNotMatch($('theme-status').textContent, /อ่านธีมร้านไม่ได้/);
    assert.deepEqual(errors, []);
});
