(() => {
    'use strict';
    const portraitPages = document.querySelectorAll('#page-login, #page-wheel');
    function updateDisplayLayout() {
        const { width, height } = window.screen;
        const pixelRatio = window.devicePixelRatio;
        // Screen dimensions are rounded CSS pixels on scaled displays.
        const portrait4k = Math.abs(width - 2160 / pixelRatio) <= 1 &&
            Math.abs(height - 3840 / pixelRatio) <= 1;
        portraitPages.forEach(page => page.toggleAttribute('data-portrait-4k', portrait4k));
    }
    window.addEventListener('resize', updateDisplayLayout);
    updateDisplayLayout();

    // The shop-admin fields stay hidden until the button is pressed. Handled here, not in main.js:
    // The button also works while the app script is still loading.
    const login = document.getElementById('login-form');
    const fields = document.getElementById('admin-fields');
    if (login && fields) login.addEventListener('submit', event => {
        event.preventDefault();
        if (!fields.hidden) return;
        event.stopImmediatePropagation();
        fields.hidden = false;
        document.getElementById('username').focus();
    });
    const status = document.getElementById('connection-status');
    function update(detail) {
        status.dataset.state = detail.state;
        status.textContent = detail.message;
    }
    document.addEventListener('jao:connection', event => update(event.detail));
    const store = window.SharedStore;
    document.querySelectorAll('[data-storage-copy]').forEach(element => {
        element.textContent = store.mode === 'sheets' ? 'บันทึกข้อมูลร่วมกันของร้าน' : 'โหมดทดลอง · เก็บข้อมูลในเครื่องนี้';
    });
    status.addEventListener('click', async () => {
        if (store.mode !== 'sheets') return;
        status.disabled = true;
        update({ state: 'loading', message: 'กำลังเชื่อมต่อข้อมูลร้าน…' });
        try { await store.refreshAll(); } catch (_) {}
        finally { status.disabled = false; }
    });
    update({ state: store.mode === 'sheets' ? 'loading' : 'demo', message: store.mode === 'sheets'
        ? 'กำลังเชื่อมต่อข้อมูลร้าน…' : store.mode === 'local' ? 'ข้อมูลจากเซิร์ฟเวอร์ในร้าน' : 'โหมดทดลอง · ข้อมูลเก็บในเครื่องนี้' });
    const script = document.createElement('script');
    const build = document.querySelector('meta[name="app-build"]')?.content || '1';
    script.src = 'app/main.js?v=' + encodeURIComponent(build);
    document.body.appendChild(script);
    Promise.resolve(store.ready).catch(() => update({ state: 'offline', message: 'เชื่อมต่อข้อมูลร้านไม่ได้ · กดเพื่อลองใหม่' }));
})();
