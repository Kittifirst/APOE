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
