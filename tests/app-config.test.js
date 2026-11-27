'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../app/app-config.js'), 'utf8');

function config(url) {
    const window = { location: new URL(url) };
    vm.runInNewContext(source, { window });
    return window.JAO_CONFIG;
}

test('local and VS Code previews use demo storage on any port', () => {
    for (const url of ['http://localhost:4173/', 'http://127.0.0.1:5500/index.html', 'http://[::1]:5500/', 'file:///C:/APOE/index.html']) {
        assert.equal(config(url).googleSheetsUrl, '', url);
        assert.equal(Object.isFrozen(config(url)), true);
    }
});

test('hosted pages and existing LAN installations retain the shop connection', () => {
    for (const url of ['https://kittifirst.github.io/APOE/', 'http://192.168.1.10:4173/', 'https://localhost.example.com/']) {
        assert.match(config(url).googleSheetsUrl, /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/, url);
    }
});
