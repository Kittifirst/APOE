(() => {
    'use strict';
    let initialized = false;
    function init({ store, isAdmin, showToast }) {
        if (initialized) return;
        initialized = true;
        const model = window.SiteDesign, media = window.CafeMedia, KEY = 'all-jao-games.site.v1';
        const clone = value => JSON.parse(JSON.stringify(value));
        const selectors = {
            welcomeTitle: '.welcome-heading', welcomeDescription: '.welcome-subheading', heroQuote: '.hero-quote',
            lobbyTitle: '#games-title', lobbyDescription: '.cafe-lobby-heading .page-subtitle', lobbyNote: '.lobby-note',
            wheelTitle: '#wheel-title', wheelDescription: '#page-wheel .page-subtitle',
            memoryTitle: '#memory-title', memoryDescription: '#page-memory .page-subtitle',
            clawTitle: '#claw-title', clawDescription: '#page-claw .page-subtitle',
            quizTitle: '#quiz-title', quizDescription: '#page-quiz .page-subtitle',
            resultTitle: '#result-title', resultNote: '#result-dialog .dialog-content > .micro-copy'
        };
        const gamePages = ['wheel', 'memory', 'claw', 'quiz'];
        const initial = {};
        const plainLines = element => [...element.childNodes].map(node => node.nodeName === 'BR' ? '\n' : node.nodeType === 3 ? node.textContent : '').join('').trim();
        for (const [field, selector] of Object.entries(selectors)) {
            const element = document.querySelector(selector);
            initial[field] = ['welcomeTitle', 'heroQuote'].includes(field) ? plainLines(element) : element.textContent.trim();
        }
        for (const game of gamePages) initial[game + 'GameName'] = document.querySelector('.game-card[data-page="page-' + game + '"] h2').textContent;
        let defaults = { ...initial }, defaultTitle = document.title;
        let saved = { branding: { name: '', logo: '' }, copy: {} }, draft = clone(saved), dirty = false, busy = false, readable = false, formGeneration = 0, savedTheme = null;
        function readSite() {
            const raw = store.getItem(KEY);
            const value = raw ? JSON.parse(raw) : { version: 1, theme: document.body.dataset.theme || 'halloween' };
            if (!model.validate(value)) throw new Error('ข้อมูลหน้าเว็บไม่ถูกต้อง');
            return value;
        }
        function appearance(site) { return { branding: { name: site.branding?.name || '', logo: site.branding?.logo || '' }, copy: { ...(site.copy || {}) } }; }
        function lines(value) {
            const nodes = [];
            value.split('\n').forEach((line, index) => { if (index) nodes.push(document.createElement('br')); nodes.push(document.createTextNode(line)); });
            return nodes;
        }
        function apply(site) {
            const current = appearance(site), name = current.branding.name.trim() || 'A Place on earth';
            document.querySelectorAll('.brand, .hero-logo > span').forEach(element => {
                const dot = element.querySelector('span')?.cloneNode(true);
                element.replaceChildren(document.createTextNode(name)); if (dot) element.append(dot);
            });
            document.querySelectorAll('.app-footer > span:first-child, .claw-marquee > span:first-child').forEach(element => { element.textContent = name; });
            document.title = current.branding.name.trim() ? name + ' · ' + defaultTitle.split(' · ').slice(1).join(' · ') : defaultTitle;
            for (const [field, selector] of Object.entries(selectors)) {
                const element = document.querySelector(selector), value = current.copy[field]?.trim() || defaults[field];
                if (field === 'heroQuote') {
                    const label = element.querySelector('.season-label'), caption = element.querySelector('.hero-quote-caption');
                    element.replaceChildren(...[label, ...lines(value), caption].filter(Boolean));
                } else if (field === 'welcomeTitle') element.replaceChildren(...lines(value));
                else if (field === 'lobbyNote') {
                    const icon = element.querySelector('svg'); element.replaceChildren(...[icon, document.createTextNode(' ' + value)].filter(Boolean));
                } else element.textContent = value;
            }
            gamePages.forEach((game, index) => {
                const name = current.copy[game + 'GameName']?.trim() || defaults[game + 'GameName'];
                document.querySelector('.game-card[data-page="page-' + game + '"] h2').textContent = name;
                const adminPage = { wheel: 'page-admin', memory: 'page-memory-admin', claw: 'page-claw-admin', quiz: 'page-quiz-admin' }[game];
                document.querySelectorAll('.game-tab[data-page="page-' + game + '"], .game-tab[data-page="' + adminPage + '"]').forEach(tab => { tab.textContent = '0' + (index + 1) + ' · ' + name; });
            });
            document.querySelectorAll('.wheel-hub').forEach(hub => {
                const fallback = hub.querySelector('.pumpkin-mark'); if (!fallback) return;
                const token = String(Number(hub.dataset.logoToken || 0) + 1); hub.dataset.logoToken = token;
                hub.querySelectorAll('.wheel-brand-logo').forEach(image => { image.onerror = image.onload = null; image.remove(); });
                fallback.removeAttribute('hidden'); hub.classList.remove('has-brand-logo');
                if (!current.branding.logo) return;
                const image = document.createElement('img'); image.className = 'wheel-brand-logo'; image.alt = 'โลโก้ ' + name;
                image.onload = () => { if (hub.dataset.logoToken === token) { fallback.setAttribute('hidden', ''); hub.classList.add('has-brand-logo'); } };
                image.onerror = () => { if (hub.dataset.logoToken === token) { image.hidden = true; fallback.removeAttribute('hidden'); hub.classList.remove('has-brand-logo'); } };
                image.src = current.branding.logo; hub.append(image);
            });
        }
        const panel = document.createElement('section'); panel.className = 'panel branding-panel'; panel.setAttribute('aria-labelledby', 'branding-title');
        panel.innerHTML = '<div class="section-heading"><div><div class="eyebrow">MAKE IT YOUR CAFÉ</div><h2 id="branding-title">ข้อความและแบรนด์ร้าน</h2><p class="micro-copy">ตั้งค่าชื่อ ข้อความ และโลโก้ปุ่มกลางวงล้อของร้าน</p></div><span class="theme-scope">แสดงให้ลูกค้าเห็น</span></div><form id="branding-form"><div class="branding-identity"><label class="field-group"><span class="field-label">ชื่อร้าน</span><input id="brand-name" class="editor-input" maxlength="80" placeholder="A Place on earth"></label><div><span class="field-label">โลโก้กลางวงล้อ</span><div id="brand-logo-editor"></div><p class="micro-copy">PNG, JPG หรือ WebP ไม่เกิน 8 MB · ไม่ใส่รูปจะใช้สัญลักษณ์ตามธีม เปลี่ยนธีมแล้วโลโก้ปุ่มจะรีเซ็ต ใส่โลโก้ร้านใหม่ได้ทุกครั้ง</p></div></div><p class="branding-help">ช่องข้อความที่เว้นว่างจะใช้ข้อความเดิมตามธีม การเปลี่ยนธีมจะเก็บข้อความที่คุณบันทึกไว้</p><div id="branding-copy-groups"></div><p id="branding-error" class="form-errors" role="alert" hidden></p><div class="branding-actions"><p id="branding-status" class="micro-copy" role="status"></p><div><button id="reset-branding-copy" class="button button-quiet" type="button">ใช้ข้อความตามธีม</button><button id="discard-branding" class="button button-quiet" type="button">ยกเลิก</button><button id="save-branding" class="button button-primary" type="submit">บันทึกหน้าเว็บ</button></div></div></form>';
        document.querySelector('.theme-panel').before(panel);
        const $ = id => document.getElementById(id);
        const groups = new Map();
        for (const [field, definition] of Object.entries(model.COPY_FIELDS)) {
            if (!groups.has(definition.group)) {
                const details = document.createElement('details'); details.className = 'branding-copy-group';
                const summary = document.createElement('summary'); summary.textContent = definition.group;
                const grid = document.createElement('div'); grid.className = 'branding-fields'; details.append(summary, grid);
                $('branding-copy-groups').append(details); groups.set(definition.group, grid);
            }
            const label = document.createElement('label'); label.className = 'field-group';
            const text = document.createElement('span'); text.className = 'field-label'; text.textContent = definition.label;
            const input = document.createElement(definition.multiline ? 'textarea' : 'input');
            input.className = 'editor-input branding-copy-input'; input.id = 'branding-copy-' + field; input.dataset.copyField = field;
            input.maxLength = definition.max; if (definition.multiline) input.rows = 3; else input.type = 'text';
            label.append(text, input); groups.get(definition.group).append(label);
        }
        function renderButtons() {
            dirty = JSON.stringify(draft) !== JSON.stringify(saved);
            $('save-branding').disabled = !isAdmin() || busy || !readable || !dirty;
            $('discard-branding').disabled = busy || !dirty;
            $('reset-branding-copy').disabled = busy || !isAdmin();
            $('brand-name').disabled = busy || !isAdmin() || !readable;
            panel.querySelectorAll('[data-copy-field]').forEach(input => { input.disabled = busy || !isAdmin() || !readable; });
        }
        function renderForm() {
            const generation = ++formGeneration;
            $('brand-name').value = draft.branding.name;
            panel.querySelectorAll('[data-copy-field]').forEach(input => { input.value = draft.copy[input.dataset.copyField] || ''; input.placeholder = defaults[input.dataset.copyField] || ''; });
            const editor = media.createImageEditor({ getValue: () => draft.branding.logo, label: 'โลโก้ร้าน', maxChars: model.MAX_LOGO_LENGTH,
                isCurrent: () => isAdmin() && generation === formGeneration,
                onChange: value => { draft.branding.logo = value; renderButtons(); $('branding-status').textContent = 'มีการแก้ไขที่ยังไม่ได้บันทึก'; }, onError: showToast });
            editor.querySelector('input').id = 'brand-logo-input'; $('brand-logo-editor').replaceChildren(editor);
            renderButtons();
        }
        function refresh() {
            if (busy) return;
            try {
                const site = readSite(); saved = appearance(site); readable = true;
                const themeChanged = savedTheme !== null && savedTheme !== site.theme;
                savedTheme = site.theme;
                if (!dirty) draft = clone(saved);
                // Keep unsaved text, but never carry an old logo/upload into a new theme.
                else if (themeChanged) draft.branding.logo = saved.branding.logo;
                if (!dirty || themeChanged) renderForm();
                apply(site); renderButtons();
            } catch (_) { readable = false; renderButtons(); $('branding-status').textContent = 'อ่านการตั้งค่าหน้าเว็บไม่ได้ กรุณาลองเชื่อมต่อใหม่'; }
        }
        panel.addEventListener('input', event => {
            if (!isAdmin() || busy) return;
            if (event.target.id === 'brand-name') draft.branding.name = event.target.value;
            else if (event.target.dataset.copyField) draft.copy[event.target.dataset.copyField] = event.target.value;
            else return;
            renderButtons(); $('branding-status').textContent = 'มีการแก้ไขที่ยังไม่ได้บันทึก';
        });
        $('reset-branding-copy').addEventListener('click', () => { if (!isAdmin() || busy) return; draft.copy = {}; renderForm(); $('branding-status').textContent = 'เลือกใช้ข้อความตามธีมแล้ว · กดบันทึกเพื่อใช้งาน'; });
        $('discard-branding').addEventListener('click', () => { if (busy) return; draft = clone(saved); dirty = false; $('branding-error').hidden = true; renderForm(); $('branding-status').textContent = 'ยกเลิกการแก้ไขแล้ว'; });
        $('branding-form').addEventListener('submit', async event => {
            event.preventDefault(); if (!isAdmin() || busy || !readable || !dirty) return;
            if (media.pending) { showToast('กรุณารอให้รูปอัปโหลดเสร็จก่อนบันทึก'); return; }
            const candidate = clone(draft);
            candidate.branding.name = candidate.branding.name.trim();
            candidate.copy = Object.fromEntries(Object.entries(candidate.copy).map(([key, value]) => [key, value.trim()]).filter(([, value]) => value));
            busy = true; renderButtons(); $('branding-error').hidden = true; $('branding-status').textContent = 'กำลังบันทึกหน้าเว็บ…';
            let succeeded = false;
            try {
                const latest = readSite();
                if (latest.theme !== savedTheme) candidate.branding.logo = latest.branding?.logo || '';
                const next = { ...latest, branding: candidate.branding, copy: candidate.copy };
                if (!model.validate(next)) throw new Error('ข้อความหรือโลโก้ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง');
                await store.setItem(KEY, JSON.stringify(next));
                saved = clone(candidate); draft = clone(candidate); dirty = false; succeeded = true;
            } catch (error) { $('branding-error').textContent = 'บันทึกไม่ได้: ' + error.message; $('branding-error').hidden = false; $('branding-status').textContent = 'การแก้ไขยังอยู่ในหน้านี้'; }
            finally { busy = false; renderButtons(); }
            if (succeeded) {
                document.dispatchEvent(new CustomEvent('jao:storechange', { detail: { game: 'site' } }));
                $('branding-status').textContent = 'บันทึกชื่อร้าน โลโก้ และข้อความแล้ว'; showToast($('branding-status').textContent);
            }
        });
        document.addEventListener('jao:themechange', event => {
            defaults = { ...initial, ...(event.detail.copy || {}) }; defaultTitle = document.title;
            refresh();
        });
        document.addEventListener('jao:pagechange', () => { if (!isAdmin() && !busy) { draft = clone(saved); dirty = false; } refresh(); });
        window.addEventListener('storage', event => { if (event.key === KEY || event.key === null) refresh(); });
        renderForm(); refresh();
    }
    window.StoreBranding = Object.freeze({ init });
})();
