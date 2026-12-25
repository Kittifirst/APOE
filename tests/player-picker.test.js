'use strict';
// Tests for app/player-picker.js: the 'who is playing?' question before a game.

const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const PlayerPicker = require('../app/player-picker.js');

const PHOTO = 'data:image/jpeg;base64,AAAA';
const PEOPLE = [{ id: 'a', codename: 'Blue-Fox', photo: PHOTO }, { id: 'b', codename: 'Amber-Otter', closest: true }];
const settle = () => new Promise(resolve => setTimeout(resolve, 15));

function rig({ enabled = true, people = PEOPLE, zone = 'Hall', fail = false, tickMs = 100000, seconds = 3 } = {}) {
    const dom = new JSDOM('<body><button id="start">go</button></body>');
    const sent = [];
    const picker = PlayerPicker.create({
        document: dom.window.document,
        directUrl: 'http://127.0.0.1:8769/present',
        getZone: () => zone,
        tickMs,
        fetch: async (url, init) => {
            if (fail) throw new Error('offline');
            if (init.method === 'POST') { sent.push(JSON.parse(init.body)); return { ok: true }; }
            sent.push(url);
            return { ok: true, json: async () => ({ picker: { enabled, timeout_s: seconds }, people }) };
        }
    });
    const $ = sel => dom.window.document.querySelector(sel);
    let started = 0;
    return { picker, sent, $, dom, begin: () => picker.begin('claw', () => { started += 1; }), started: () => started };
}

test('no place, a silent face app or a switched-off picker starts the game as before', async () => {
    const none = rig({ zone: '' });
    none.begin();
    assert.equal(none.started(), 1);
    assert.equal(none.sent.length, 0);
    for (const options of [{ fail: true }, { enabled: false }]) {
        const r = rig(options);
        r.begin();
        await settle();
        assert.equal(r.started(), 1);
        assert.equal(r.$('#apoe-pick'), null);
        assert.equal(r.sent.filter(s => s.event).length, 0);
    }
});

test('the closest face is chosen already, more can be added, and start and end are reported', async () => {
    const r = rig();
    r.begin();
    r.begin();                          // a second press while asking does nothing
    await settle();
    assert.equal(r.started(), 0);
    const faces = r.dom.window.document.querySelectorAll('.apoe-pick-person');
    assert.deepEqual([...faces].map(f => f.getAttribute('aria-pressed')), ['true', 'false']);        // the closest one is listed first
    faces[1].click();
    r.$('#apoe-pick-go').click();
    assert.equal(r.started(), 1);
    r.picker.end('claw');
    r.picker.end('claw');
    const plays = r.sent.filter(s => s.event);
    assert.deepEqual(plays.map(p => p.event), ['start', 'end']);
    assert.deepEqual(plays[0].players, ['b', 'a']);
    assert.equal(plays[0].guessed, false);
    assert.equal(plays[0].play_id, plays[1].play_id);
    assert.equal(plays[0].zone, 'Hall');
});

test('no answer in time counts as a guess; skip reports nobody', async () => {
    const late = rig({ tickMs: 2 });
    late.begin();
    await new Promise(resolve => setTimeout(resolve, 80));
    assert.equal(late.started(), 1);
    assert.deepEqual([late.sent[1].players, late.sent[1].guessed], [['b'], true]);

    const skip = rig();
    skip.begin();
    await settle();
    skip.$('#apoe-pick-skip').click();
    assert.equal(skip.started(), 1);
    assert.deepEqual([skip.sent[1].players, skip.sent[1].guessed], [[], false]);
});

test('leaving the page closes the question without starting the game', async () => {
    const r = rig();
    r.begin();
    await settle();
    r.dom.window.document.dispatchEvent(new r.dom.window.CustomEvent('jao:pagechange'));
    assert.equal(r.$('#apoe-pick'), null);
    assert.equal(r.started(), 0);
});
