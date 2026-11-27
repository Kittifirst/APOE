(() => {
    'use strict';
    const KEY = 'all-jao-games.motion.v1';
    const native = window.matchMedia('(prefers-reduced-motion: reduce)');
    const events = new EventTarget();
    const originalQueries = new WeakMap();
    const localDemo = Boolean(window.JAO_CONFIG && !window.JAO_CONFIG.googleSheetsUrl &&
        ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname));
    let preference = localDemo ? 'full' : 'auto';
    try {
        const saved = localStorage.getItem(KEY);
        if (['auto', 'full', 'reduced'].includes(saved)) preference = saved;
    } catch (_) { /* The visual preference also works without browser storage. */ }
    let button;
    const reduced = () => preference === 'reduced' || (preference === 'auto' && native.matches);

    // Keep the existing Halloween and Christmas animation rules intact. A local
    // preview can opt into full effects even when Windows requests reduced motion.
    // All media rules return to their native behavior in automatic mode.
    function updateMediaRules(rules) {
        for (const rule of rules) {
            if (rule.media) {
                const original = originalQueries.get(rule) || rule.media.mediaText;
                const match = /^\(prefers-reduced-motion:\s*(reduce|no-preference)\)$/.exec(original);
                if (match) {
                    originalQueries.set(rule, original);
                    const enabled = match[1] === 'reduce' ? reduced() : !reduced();
                    const query = preference === 'auto' ? original : enabled ? 'all' : 'not all';
                    if (rule.media.mediaText !== query) rule.media.mediaText = query;
                }
            }
            if (rule.cssRules) updateMediaRules(rule.cssRules);
        }
    }
    function update() {
        document.body.dataset.motionPreference = reduced() ? 'reduced' : 'full';
        for (const sheet of document.styleSheets) {
            try { updateMediaRules(sheet.cssRules); } catch (_) { /* Cross-origin font styles are not ours to change. */ }
        }
        if (button) {
            button.textContent = reduced() ? '✦ ลูกเล่น: ลดการเคลื่อนไหว' : '✦ ลูกเล่น: เปิด';
            button.setAttribute('aria-pressed', String(!reduced()));
            button.title = reduced() ? 'เปิดลูกเล่นเคลื่อนไหวสำหรับการทดลองนี้' : 'ลดการเคลื่อนไหวสำหรับเครื่องนี้';
        }
        events.dispatchEvent(new Event('change'));
    }
    function setPreference(value) {
        if (!['auto', 'full', 'reduced'].includes(value)) return;
        preference = value;
        try { localStorage.setItem(KEY, value); } catch (_) {}
        update();
    }
    window.CafeMotion = Object.freeze({
        get matches() { return reduced(); },
        get preference() { return preference; },
        setPreference,
        addEventListener: (...args) => events.addEventListener(...args),
        removeEventListener: (...args) => events.removeEventListener(...args)
    });
    if (localDemo) {
        button = document.createElement('button');
        button.id = 'preview-effects-button';
        button.type = 'button';
        button.className = 'preview-effects-button';
        button.addEventListener('click', () => setPreference(reduced() ? 'full' : 'reduced'));
        document.body.append(button);
    }
    native.addEventListener('change', update);
    document.addEventListener('load', event => { if (event.target.tagName === 'LINK') update(); }, true);
    window.addEventListener('load', update);
    window.addEventListener('storage', event => {
        if (event.key !== KEY) return;
        preference = ['auto', 'full', 'reduced'].includes(event.newValue) ? event.newValue : localDemo ? 'full' : 'auto';
        update();
    });
    update();
})();
