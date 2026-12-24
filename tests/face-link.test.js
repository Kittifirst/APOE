'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const FaceLink = require('../app/face-link.js');

function memStorage() {
    const map = new Map();
    return {
        getItem: k => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v))
    };
}

test('auto mode tries Hub first and falls back to standalone direct watcher', async () => {
    const seen = [];
    const client = FaceLink.createClient({
        storage: memStorage(),
        fetch: async url => {
            seen.push(url);
            if (url.includes('8642')) throw new Error('hub offline');
            return { ok: true, status: 200, json: async () => ({ people: [{ who: 'NongMice', id: 'P007', known: true }] }) };
        }
    });

    const res = await client.checkNow();
    assert.equal(res.ok, true);
    assert.equal(res.source, 'direct');
    assert.deepEqual(res.player, { name: 'NongMice', id: 'P007', known: true });
    assert.equal(seen.length, 2);
});

test('saveToSheet toggle defaults to display-only and persists when enabled', async () => {
    const store = memStorage();
    const client = FaceLink.createClient({
        storage: store,
        fetch: async () => ({ ok: true, status: 200, json: async () => ({ people: [{ who: 'Alice', id: 'P010' }] }) })
    });

    await client.checkNow();
    assert.equal(client.getPlayer().name, 'Alice');
    assert.equal(client.getPlayerForSheet(), null);

    client.setSaveToSheet(true);
    assert.deepEqual(client.getPlayerForSheet(), { name: 'Alice', id: 'P010', known: true });

    const reloaded = FaceLink.createClient({ storage: store });
    assert.equal(reloaded.getPrefs().saveToSheet, true);
});

test('unknown/stranger faces are ignored for consent-aware least privilege', () => {
    assert.equal(FaceLink.parsePresentPayload({ people: [{ who: 'Stranger', known: false }] }), null);
    assert.equal(FaceLink.parsePresentPayload({ people: [] }), null);
});

test('the bar sits in the open game and the face name reaches the quiz field', async () => {
    const { JSDOM } = require('jsdom');
    const fs = require('node:fs');
    const path = require('node:path');
    const ids = ['page-wheel', 'page-memory', 'page-claw', 'page-quiz'];
    const dom = new JSDOM(ids.map(id => `<section id="${id}" class="page"><main><div class="title-row"></div></main></section>`).join('') +
        '<input id="quiz-name" maxlength="50">', { runScripts: 'outside-only', url: 'https://example.test/' });
    const win = dom.window;
    win.fetch = async () => ({ ok: true, status: 200, json: async () => ({ people: [{ who: 'Alice', id: 'P010' }] }) });
    win.eval(fs.readFileSync(path.join(__dirname, '../app/face-link.js'), 'utf8'));
    const doc = win.document;
    const tick = () => new Promise(resolve => setTimeout(resolve, 20));
    await tick();
    assert.equal(doc.getElementById('apoe-face-bar'), null);

    for (const id of ids) {
        ids.forEach(other => doc.getElementById(other).classList.toggle('active', other === id));
        await tick();
        assert.equal(doc.getElementById('apoe-face-bar').closest('section').id, id);
    }

    const toggle = doc.getElementById('apoe-face-sheet-toggle');
    const input = doc.getElementById('quiz-name');
    doc.getElementById('apoe-face-check-btn').click();
    await tick();
    assert.match(doc.getElementById('apoe-face-status').textContent, /Alice/);
    assert.equal(input.value, '', 'display-only must not put the name into a saved score');
    toggle.click();
    assert.equal(input.value, 'Alice');
    toggle.click();
    assert.equal(input.value, '');
    input.value = 'Typed';
    toggle.click();
    assert.equal(input.value, 'Typed');
    win.close();
});

test('an unregistered player is shown by codename and a registered name wins', async () => {
    const seen = [];
    const client = FaceLink.createClient({
        storage: memStorage(),
        fetch: async url => {
            seen.push(url);
            return { ok: true, status: 200, json: async () => ({ people: [], visitors: [{ codename: 'Amber-Otter-001' }] }) };
        }
    });

    const res = await client.checkNow();
    assert.ok(seen[0].endsWith('/api/faces/present?codename=1'));
    assert.deepEqual(res.player, { name: 'Amber-Otter-001', id: '', known: false });
    assert.equal(FaceLink.parsePresentPayload({ people: [{ who: 'Alice', id: 'P010' }], visitors: [{ codename: 'X' }] }).name, 'Alice');
});

test('a chosen place is asked by name and another place never supplies the player', async () => {
    const seen = [];
    let answer = { from: 'camera', people: [{ who: 'Elsewhere', id: 'P999' }] };
    const client = FaceLink.createClient({
        storage: memStorage(),
        fetch: async url => {
            seen.push(url);
            const body = url.endsWith('/zones') ? { zones: ['Central hall'] } : answer;
            return { ok: true, status: 200, json: async () => body };
        }
    });
    assert.deepEqual(await client.listZones(), ['Central hall']);
    assert.match(seen[0], /\/api\/faces\/zones$/);
    client.setZone('Central hall');
    let res = await client.checkNow();
    assert.equal(res.ok, false, 'an old service that ignores the place is not trusted');
    assert.equal(client.getPlayer(), null);
    assert.match(seen[1], /zone=Central%20hall/);
    answer = { from: 'zone', people: [{ who: 'Alice', id: 'P010' }] };
    res = await client.checkNow();
    assert.equal(res.player.name, 'Alice');
    client.setZone('');
    await client.checkNow();
    assert.doesNotMatch(seen.at(-1), /zone=/);
});
