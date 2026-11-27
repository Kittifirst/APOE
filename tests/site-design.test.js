'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const design = require('../app/site-design.js');
const engine = require('../games/wheel/wheel-engine.js');
const image = 'data:image/png;base64,aGVsbG8=';

test('site design accepts legacy themes and bounded optional branding and copy', () => {
    for (const theme of ['halloween', 'christmas', 'valentine', 'songkran']) {
        assert.equal(design.validate({ version: 1, theme }), true);
        assert.equal(design.validate({ version: 1, theme, branding: { name: 'ร้านของเรา', logo: image }, copy: { welcomeTitle: 'ยินดีต้อนรับ\nแวะเล่นกัน' } }), true);
    }
    assert.equal(design.validate({ version: 1, theme: 'christmas', branding: { logo: '' }, copy: {} }), true);
});

test('site design rejects unsupported images, unknown copy and oversized values', () => {
    for (const logo of ['https://example.com/logo.png', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:image/png;base64,' + 'a'.repeat(design.MAX_LOGO_LENGTH), {}]) {
        assert.equal(design.validate({ version: 1, theme: 'christmas', branding: { logo } }), false);
    }
    for (const copy of [{ unknown: 'title' }, { welcomeTitle: 'a'.repeat(141) }, { wheelTitle: null }, []]) {
        assert.equal(design.validate({ version: 1, theme: 'halloween', copy }), false);
    }
});

test('optional prize images survive segment creation without changing probabilities or old segments', () => {
    const settings = JSON.parse(JSON.stringify(engine.DEFAULT_SETTINGS));
    const before = engine.buildSegments(settings), odds = engine.probabilities(settings);
    settings.items[0].image = image;
    assert.equal(engine.validateSettings(settings).valid, true);
    assert.equal(engine.buildSegments(settings)[0].image, image);
    assert.deepEqual(engine.probabilities(settings).map(x => x.probability), odds.map(x => x.probability));
    delete settings.items[0].image;
    assert.deepEqual(engine.buildSegments(settings), before);
    for (const invalid of ['javascript:alert(1)', 'data:image/svg+xml;base64,YQ==', 'data:image/png;base64,' + 'a'.repeat(100000)]) {
        settings.items[0].image = invalid;
        assert.equal(engine.validateSettings(settings).valid, false);
    }
});
