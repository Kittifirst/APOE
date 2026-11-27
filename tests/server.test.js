'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createServer } = require('../backend/server.cjs');
const { CentralStore } = require('../backend/central-store.cjs');

test('legacy LAN data gains appearance settings without changing game records', t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'all-jao-theme-'));
    t.after(() => { if (path.dirname(directory) === os.tmpdir()) fs.rmSync(directory, { recursive: true, force: true }); });
    const original = new CentralStore(directory);
    const legacy = JSON.parse(fs.readFileSync(original.file, 'utf8'));
    delete legacy.states.site;
    delete legacy.versions.site;
    legacy.versions.wheel = 9;
    fs.writeFileSync(original.file, JSON.stringify(legacy));
    const migrated = new CentralStore(directory);
    assert.deepEqual(migrated.get('site'), { value: { version: 1, theme: 'halloween' }, version: 0 });
    assert.deepEqual(migrated.get('wheel'), { value: legacy.states.wheel, version: 9 });
    assert.equal(migrated.put('site', { version: 1, theme: 'christmas' }, 0).status, 200);
    const reloaded = new CentralStore(directory);
    assert.deepEqual(reloaded.get('wheel'), migrated.get('wheel'));
    assert.equal(reloaded.get('site').value.theme, 'christmas');
});

test('web server serves the app and keeps source and preview files private', async t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'all-jao-test-'));
    t.after(() => { if (path.dirname(directory) === os.tmpdir()) fs.rmSync(directory, { recursive: true, force: true }); });
    const server = createServer(new CentralStore(directory));
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    const base = 'http://127.0.0.1:' + server.address().port;
    const page = await fetch(base + '/');
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type'), /text\/html/);
    assert.match(await page.text(), /motion\.js/);
    for (const name of require('../scripts/public-files.cjs').filter(name => name !== 'index.html').map(name => '/' + name)) {
        const response = await fetch(base + name);
        assert.equal(response.status, 200, name);
        assert.ok((await response.text()).length > 100, name);
    }
    const first = await (await fetch(base + '/api/state/wheel')).json();
    const write = value => fetch(base + '/api/state/wheel', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value, version: first.version })
    });
    const attempts = await Promise.all([write(first.value), write(first.value)]);
    assert.deepEqual(attempts.map(result => result.status).sort(), [200, 409]);
    assert.equal((await (await fetch(base + '/api/state/wheel')).json()).version, 1);
    assert.equal(new CentralStore(directory).get('wheel').version, 1);
    const appearance = { value: { version: 1, theme: 'christmas' }, version: 0 };
    const setTheme = authorization => fetch(base + '/api/state/site', { method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: authorization }, body: JSON.stringify(appearance) });
    assert.equal((await setTheme('')).status, 401);
    assert.equal((await setTheme('Basic ' + Buffer.from('admin:1234').toString('base64'))).status, 200);
    assert.equal((await (await fetch(base + '/api/state/site')).json()).value.theme, 'christmas');
    assert.equal(new CentralStore(directory).get('site').value.theme, 'christmas');
    for (const theme of ['valentine', 'songkran']) {
        const latest = await (await fetch(base + '/api/state/site')).json();
        const response = await fetch(base + '/api/state/site', { method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from('admin:1234').toString('base64') },
            body: JSON.stringify({ version: latest.version, value: { version: 1, theme } }) });
        assert.equal(response.status, 200);
        assert.equal(new CentralStore(directory).get('site').value.theme, theme);
    }
    for (const name of ['/dummy.html', '/dummy/index.html', '/backend/server.cjs', '/backend/central-store.cjs', '/tests/ui-regression.test.js', '/README.md', '/archive/previews/dummy.html', '/data/all-jao-games.json', '/backend/google-apps-script/Code.gs']) {
        assert.equal((await fetch(base + name)).status, 404, name);
    }
});
