(() => {
    'use strict';
    const page = document.getElementById('page-wheel');
    const stage = page.querySelector('.wheel-stage');

    function updateDisplayLayout() {
        const { width, height } = window.screen;
        const pixelRatio = window.devicePixelRatio;
        // Screen dimensions are rounded CSS pixels on scaled displays.
        page.toggleAttribute('data-portrait-4k',
            Math.abs(width - 2160 / pixelRatio) <= 1 &&
            Math.abs(height - 3840 / pixelRatio) <= 1);
    }
    window.addEventListener('resize', updateDisplayLayout);
    updateDisplayLayout();

    const ritual = stage.querySelector('.wheel-ritual');
    const trigger = document.getElementById('spin-button');
    const label = document.getElementById('spin-label');
    const dialog = document.getElementById('result-dialog');
    const preference = window.CafeMotion || window.matchMedia('(prefers-reduced-motion: reduce)');
    const svgNamespace = 'http://www.w3.org/2000/svg';
    let awardTimer;

    // Decoration has no access to game state, prize selection, stock, or persistence.
    function symbol(name, viewBox) {
        const svg = document.createElementNS(svgNamespace, 'svg');
        svg.setAttribute('viewBox', viewBox);
        svg.setAttribute('aria-hidden', 'true');
        const use = document.createElementNS(svgNamespace, 'use');
        use.setAttribute('href', '#' + name);
        svg.append(use);
        return svg;
    }
    const embers = stage.querySelector('.wheel-embers');
    for (let index = 0; index < 14; index++) {
        const ember = document.createElement('i');
        ember.className = 'wheel-ember';
        ember.style.cssText = `--ember-x:${6 + (index * 31 % 88)}%;--ember-y:${25 + (index * 17 % 66)}%;--ember-size:${2 + index % 2}px;--ember-duration:${5 + index % 5}s;--ember-delay:${-index * .7}s`;
        embers.append(ember);
    }
    const orb = dialog.querySelector('.result-gift');
    orb.classList.add('wheel-prize-orb');
    orb.setAttribute('aria-hidden', 'true');
    const christmas = document.body.dataset.theme === 'christmas';
    const marks = { christmas: 'i-christmas-tree', valentine: 'i-valentine-heart', songkran: 'i-songkran-flower' };
    const pumpkin = symbol(marks[document.body.dataset.theme] || 'i-pumpkin', '0 0 64 64');
    pumpkin.classList.add('icon');
    orb.replaceChildren(pumpkin);
    if (!window.CafeThemes) {
        dialog.querySelector('.dialog-content > .eyebrow').textContent = christmas ? 'A GIFT OF CHRISTMAS' : 'YOUR HALLOWEEN TREAT';
        dialog.querySelector('#result-title').textContent = christmas ? 'ของขวัญใต้ต้นสนของคุณ!' : 'ฟักทองเสกโชคให้แล้ว!';
        dialog.querySelector('.dialog-content > .micro-copy').textContent = christmas ? 'ส่งความสุขเล็ก ๆ จากคาเฟ่ของเราให้คุณในเทศกาลนี้' : 'ของขวัญเล็ก ๆ จากค่ำคืนที่เต็มไปด้วยเวทมนตร์';
    }

    function motionState() {
        const active = document.getElementById('page-wheel').classList.contains('active');
        stage.dataset.motion = preference.matches ? 'reduced' : document.hidden || !active ? 'paused' : 'running';
        if (preference.matches || !active || document.hidden) {
            ritual.querySelectorAll('.spell-spark').forEach(piece => piece.remove());
            dialog.querySelectorAll('.wheel-treat-burst').forEach(layer => layer.remove());
        }
    }
    function castingState() {
        stage.classList.toggle('is-casting', label.textContent.includes('กำลังหมุน'));
    }
    new MutationObserver(castingState).observe(label, { childList: true, characterData: true, subtree: true });
    document.addEventListener('jao:pagechange', motionState);
    document.addEventListener('visibilitychange', motionState);
    preference.addEventListener('change', motionState);
    motionState();
    castingState();

    trigger.addEventListener('pointerdown', event => {
        if (trigger.disabled || preference.matches || document.hidden) return;
        // Replace the previous spray so repeated taps cannot accumulate particles.
        ritual.querySelectorAll('.spell-spark').forEach(piece => piece.remove());
        const bounds = ritual.getBoundingClientRect();
        const x = event.clientX - bounds.left;
        const y = event.clientY - bounds.top;
        for (let index = 0; index < 10; index++) {
            const angle = index * Math.PI / 5;
            const spark = document.createElement('span');
            spark.className = 'spell-spark';
            spark.setAttribute('aria-hidden', 'true');
            spark.style.cssText = `--spark-x:${x}px;--spark-y:${y}px;--spark-dx:${Math.cos(angle) * 48}px;--spark-dy:${Math.sin(angle) * 48}px`;
            ritual.append(spark);
            setTimeout(() => spark.remove(), 900);
        }
    });

    document.addEventListener('halloween:wheelwin', () => {
        if (!dialog.open || document.hidden) return;
        clearTimeout(awardTimer);
        stage.classList.add('is-awarded');
        awardTimer = setTimeout(() => stage.classList.remove('is-awarded'), 1300);
        dialog.querySelector('.wheel-treat-burst')?.remove();
        if (preference.matches) return;
        const layer = document.createElement('div');
        layer.className = 'wheel-treat-burst';
        layer.setAttribute('aria-hidden', 'true');
        layer.setAttribute('inert', '');
        const festivalShapes = {
            valentine: [['i-valentine-heart', '0 0 64 64'], ['i-valentine-rose', '0 0 64 64'], ['i-valentine-letter', '0 0 64 64']],
            songkran: [['i-songkran-flower', '0 0 64 64'], ['i-songkran-drop', '0 0 64 64'], ['i-songkran-bowl', '0 0 64 64']]
        };
        const shapes = festivalShapes[document.body.dataset.theme] || (document.body.dataset.theme === 'christmas'
            ? [['i-christmas-tree', '0 0 64 64'], ['i-christmas-gift', '0 0 64 64'], ['i-christmas-star', '0 0 64 64'], ['i-christmas-snowflake', '0 0 64 64']]
            : [['i-pumpkin', '0 0 64 64'], ['i-halloween-candy', '0 0 64 48'], ['i-halloween-ghost', '0 0 64 72'], ['i-halloween-bat', '0 0 100 50']]);
        const count = marks[document.body.dataset.theme] ? 32 : 24;
        for (let index = 0; index < count; index++) {
            const piece = document.createElement('span');
            piece.className = 'wheel-treat-piece';
            const side = index % 2 ? 1 : -1;
            piece.style.cssText = `--treat-size:${16 + index % 4 * 5}px;--treat-x:${side * (48 + index * 17 % 180)}px;--treat-y:${100 + index * 43 % 330}px;--treat-turn:${side * (90 + index * 29)}deg;--treat-delay:${index % 6 * .025}s`;
            piece.append(symbol(...shapes[index % shapes.length]));
            layer.append(piece);
        }
        dialog.append(layer);
        setTimeout(() => layer.remove(), 2100);
    });
    dialog.addEventListener('close', () => {
        dialog.querySelector('.wheel-treat-burst')?.remove();
        stage.classList.remove('is-awarded');
        clearTimeout(awardTimer);
    });
})();
