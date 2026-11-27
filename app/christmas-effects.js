(() => {
    'use strict';
    let initialized = false;
    // This module reads the rendered UI only. It cannot award prizes or write game data.
    function init() {
        if (initialized) return;
        initialized = true;
        const preference = window.CafeMotion || window.matchMedia('(prefers-reduced-motion: reduce)');
        const timers = new Map();
        const flights = new Map();
        const scenes = [];
        const $ = id => document.getElementById(id);
        const isChristmas = () => document.body.dataset.theme === 'christmas';
        const canAnimate = host => isChristmas() && !preference.matches && !document.hidden && !host.closest('[hidden]') && Boolean(host.closest('.page.active, dialog[open]'));
        function decorative(className) {
            const node = document.createElement('div');
            node.className = 'christmas-only ' + className;
            node.setAttribute('aria-hidden', 'true');
            node.setAttribute('inert', '');
            return node;
        }
        const sleigh = `<svg viewBox="0 0 360 150" class="xmas-sleigh-art"><g class="xmas-reindeer"><path d="m225 79 20-10 21 7 12-24 10 3-9 35-16 6-25-8z" fill="#d5ad71"/><path d="m279 58 8-16 9 8-3 15z" fill="#e9c68e"/><circle cx="294" cy="56" r="4" fill="#f47d68"/><circle cx="290" cy="51" r="1.5" fill="#18382d"/><path d="m285 45-5-16m3 8-9-4m11 4 5-10" stroke="#e2c89a" stroke-width="3" stroke-linecap="round"/><g class="xmas-hooves"><path d="m238 85-10 22-13 4m40-23 13 19 15 1" stroke="#d5ad71" stroke-width="6" stroke-linecap="round"/></g><path d="m227 78-11-13" stroke="#ead1a4" stroke-width="5" stroke-linecap="round"/></g><g class="xmas-reindeer reindeer-lead" transform="translate(57 -21) scale(.84)"><path d="m225 79 20-10 21 7 12-24 10 3-9 35-16 6-25-8z" fill="#edc68a"/><path d="m279 58 8-16 9 8-3 15z" fill="#f4d8a6"/><circle cx="295" cy="56" r="4" fill="#ffbc83"/><path d="m285 45-5-16m3 8-9-4m11 4 5-10" stroke="#e2c89a" stroke-width="3" stroke-linecap="round"/><g class="xmas-hooves"><path d="m238 85-10 22-13 4m40-23 13 19 15 1" stroke="#edc68a" stroke-width="6" stroke-linecap="round"/></g></g><path d="M149 99q49-29 89-17M264 73l45-17" stroke="#e5c17d" stroke-width="1.5"/><path d="M51 103h111q10 0 18-26 11 34-6 50H81z" fill="#b9414a"/><path d="M59 114h111M60 138h125q15 0 17-10M88 122v15m71-15 1 15" stroke="#f5d190" stroke-width="5" stroke-linecap="round"/><path d="M49 104q-15-43 20-42 28 0 31 42" fill="#9b6646"/><path d="M56 66q5-25 19-14l12 20" fill="#c79b63"/><rect x="71" y="76" width="24" height="28" rx="3" fill="#447854"/><path d="M80 76h6v28M71 85h24" stroke="#f3d28d" stroke-width="4"/><path d="M105 101q-11-34 16-41 31-3 27 41" fill="#d85452"/><path d="M104 90h43" stroke="#f4e9ce" stroke-width="7"/><circle cx="127" cy="53" r="17" fill="#f0c39d"/><circle cx="120" cy="52" r="1.8" fill="#263c2e"/><circle cx="134" cy="52" r="1.8" fill="#263c2e"/><circle cx="127" cy="56" r="3.5" fill="#df9b7b"/><path d="M110 56q16 27 34 0v13q-17 21-34-2z" fill="#fff1d4"/><path d="m107 43 14-26q24-6 34 20l-22-9-8 14" fill="#d85452"/><path d="M108 43h35" stroke="#fff1d4" stroke-width="8" stroke-linecap="round"/><circle cx="154" cy="38" r="6" fill="#fff1d4"/><g class="xmas-santa-wave"><path d="m143 75 14-16 4-16" stroke="#d85452" stroke-width="10" stroke-linecap="round"/><circle cx="162" cy="42" r="6" fill="#fff1d4"/></g><g fill="#ffe4a7"><path d="m24 103 2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="m5 87 2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g></svg>`;
        const snowman = `<svg viewBox="0 0 120 180" class="xmas-snowman-art"><ellipse cx="60" cy="171" rx="45" ry="7" fill="#06291b55"/><g class="xmas-snowman-body"><circle cx="60" cy="132" r="38" fill="#f4eed9"/><circle cx="60" cy="80" r="28" fill="#fff6de"/><path d="M33 96q27 15 52-1" stroke="#bd4550" stroke-width="13"/><path d="m77 102-2 37 12 4 1-39" fill="#bd4550"/><path d="m35 53 8-29 36 1 7 30" fill="#244f3e"/><path d="M30 55h62" stroke="#172f29" stroke-width="9" stroke-linecap="round"/><path d="M40 41h42" stroke="#bc4c4d" stroke-width="9"/><circle cx="50" cy="74" r="3" fill="#273f32"/><circle cx="71" cy="74" r="3" fill="#273f32"/><path d="m58 82 22 4-22 5" fill="#e09b59"/><path d="M48 91q10 10 22-1" stroke="#39503c" stroke-width="2" stroke-linecap="round"/><g fill="#b1925b"><circle cx="59" cy="124" r="3"/><circle cx="59" cy="141" r="3"/><circle cx="59" cy="156" r="3"/></g><path d="m27 119-21-17m8 7-1-11" stroke="#b29469" stroke-width="5" stroke-linecap="round"/><g class="xmas-snowman-wave"><path d="m93 116 17-27m-5 10 11-1m-11 1-2-13" stroke="#b29469" stroke-width="5" stroke-linecap="round"/></g></g></svg>`;
        const bell = `<svg viewBox="0 0 80 100" class="xmas-bell-art"><path d="M40 0v20" stroke="#dfc38b" stroke-width="2"/><g class="xmas-bell-swing"><path d="M34 29q-3-15 6-15t6 15" stroke="#f5d99b" stroke-width="4"/><path d="M21 49a19 19 0 0 1 38 0v15l9 13H12l9-13z" fill="#e7bc70"/><path d="M24 49a16 16 0 0 1 14-15v35H16l8-11z" fill="#ffdea2"/><ellipse cx="40" cy="77" rx="28" ry="7" fill="#b18343"/><g class="xmas-bell-clapper"><circle cx="40" cy="80" r="8" fill="#ffe8ae"/></g><path d="M40 25q-24-29-29-5 10 18 29 5 24-29 29-5-10 18-29 5" fill="#c14d50"/><path d="m33 28-7 21 13-8 7 7 1-22" fill="#a53845"/></g></svg>`;
        const tree = `<svg viewBox="0 0 180 280" class="xmas-living-tree"><ellipse cx="90" cy="263" rx="77" ry="11" fill="#061d1755"/><path d="M83 222h14v39H83z" fill="#b99058"/><g class="xmas-tree-branches"><path d="m90 34 44 69h-18l29 52h-16l38 77q-77 27-154 0l38-77H35l29-52H46z" fill="#28694c"/><path d="m90 34 0 215q-40-1-77-17l38-77H35l29-52H46z" fill="#3f8962"/><path d="M58 100q31 16 64 0M42 155q45 21 95 0M26 215q61 26 125 0" stroke="#d6b977" stroke-width="4"/><g class="xmas-tree-lights">${Array.from({ length: 8 }, (_, index) => `<circle class="xmas-tree-light" cx="${[80, 107, 68, 121, 47, 91, 135, 71][index]}" cy="${[83, 107, 136, 159, 189, 200, 218, 230][index]}" r="${index % 3 === 0 ? 5 : 4}" fill="${index % 3 === 0 ? '#f5b4a0' : '#ffe6a6'}" style="--light-delay:${index * -.55}s"/>`).join('')}</g><g fill="#cf5860"><circle cx="91" cy="124" r="8"/><circle cx="70" cy="177" r="9"/><circle cx="118" cy="207" r="8"/></g></g><path class="xmas-tree-topper" d="m90 5 7 14 16 2-12 11 3 17-14-8-14 8 3-17-12-11 16-2z" fill="#ffe8ab"/><g class="xmas-tree-present"><rect x="110" y="233" width="43" height="30" rx="3" fill="#c44e52"/><path d="M127 233h8v30h-8zM110 240h43v6h-43z" fill="#f4d899"/><path d="M131 233c-23-3-11-22-5-9l5 9 5-9c6-13 18 6-5 9" stroke="#f4d899" stroke-width="3"/></g></svg>`;
        for (const [selector, kind] of [
            ['.hero-visual-panel', 'welcome'], ['.cafe-lobby-heading', 'lobby'],
            ['.wheel-haunting', 'wheel'], ['.memory-stage .festival-scene', 'memory'],
            ['#claw-cabinet', 'claw'], ['.quiz-name-panel .festival-scene', 'quiz'],
            ['.quiz-play-panel .festival-scene', 'quiz']
        ]) {
            const host = document.querySelector(selector);
            if (!host) continue;
            const scene = decorative('xmas-theatre xmas-theatre-' + kind);
            scene.innerHTML = `<div class="xmas-aurora"></div><div class="xmas-shooting-star"></div><div class="xmas-sleigh">${sleigh}<span class="xmas-stardust"></span></div><div class="xmas-parallax"><div class="xmas-snowman">${snowman}</div><div class="xmas-tree">${tree}</div></div><div class="xmas-bell">${bell}</div><div class="xmas-magic-motes">${Array.from({ length: 7 }, (_, i) => `<i style="--mote-x:${5 + i * 14}%;--mote-delay:${-i * .9}s;--mote-duration:${5 + i % 3}s">✦</i>`).join('')}</div>`;
            host.append(scene);
            scenes.push(scene);
        }
        // Move foreground characters a few pixels, never the board or game controls.
        document.querySelectorAll('.hero-visual-panel, .cafe-lobby-heading, .wheel-stage, .memory-stage, .claw-machine, .quiz-play-panel').forEach(host => {
            host.addEventListener('pointermove', event => {
                if (!canAnimate(host) || event.pointerType === 'touch' || flights.has(host)) return;
                const box = host.getBoundingClientRect();
                if (!box.width || !box.height) return;
                const x = Math.max(-1, Math.min(1, (event.clientX - box.left) / box.width * 2 - 1));
                const y = Math.max(-1, Math.min(1, (event.clientY - box.top) / box.height * 2 - 1));
                flights.set(host, requestAnimationFrame(() => {
                    flights.delete(host);
                    host.style.setProperty('--xmas-look-x', x.toFixed(2));
                    host.style.setProperty('--xmas-look-y', y.toFixed(2));
                }));
            });
            host.addEventListener('pointerleave', () => resetLook(host));
        });
        function resetLook(host) {
            if (flights.has(host)) cancelAnimationFrame(flights.get(host));
            flights.delete(host);
            host.style.removeProperty('--xmas-look-x');
            host.style.removeProperty('--xmas-look-y');
        }
        function clearPulse(host) {
            clearTimeout(timers.get(host)); timers.delete(host);
            host.querySelectorAll(':scope > .xmas-magic-burst').forEach(layer => layer.remove());
            host.classList.remove('xmas-enchanted');
        }
        function pulse(host, event, celebration = false) {
            if (!host || !canAnimate(host)) return;
            clearPulse(host);
            const layer = decorative('xmas-magic-burst');
            const box = host.getBoundingClientRect();
            const width = box.width || 400, height = box.height || 300;
            const x = event?.clientX ? Math.max(12, Math.min(width - 12, event.clientX - box.left)) : width / 2;
            const y = event?.clientY ? Math.max(12, Math.min(height - 12, event.clientY - box.top)) : height * .4;
            layer.style.setProperty('--burst-x', x + 'px'); layer.style.setProperty('--burst-y', y + 'px');
            for (let index = 0; index < (celebration ? 20 : 10); index++) {
                const piece = document.createElement('span');
                const angle = index * 2.399;
                const distance = (celebration ? 65 : 30) + index * 4;
                piece.textContent = index % 4 === 0 ? '❄' : '✦';
                piece.style.cssText = `--burst-dx:${Math.cos(angle) * distance}px;--burst-dy:${Math.sin(angle) * distance - 25}px;--burst-turn:${index * 47}deg;--burst-size:${10 + index % 3 * 4}px;--burst-delay:${index % 4 * 35}ms`;
                layer.append(piece);
            }
            host.append(layer); host.classList.add('xmas-enchanted');
            timers.set(host, setTimeout(() => clearPulse(host), 1600));
        }
        document.addEventListener('pointerdown', event => {
            const target = event.target.closest('.game-card, #spin-button, .memory-card, .quiz-choice, .claw-control, #claw-drop');
            if (target?.disabled) return;
            const host = target
                ? target.closest('.wheel-stage, .memory-stage, .claw-machine, .quiz-play-panel') || target
                : event.target.closest('.hero-visual-panel, .cafe-lobby-heading');
            if (!host) return;
            pulse(host, event);
        });
        function observeText(element, callback) {
            new MutationObserver(callback).observe(element, { childList: true, characterData: true, subtree: true });
        }
        const wheel = document.querySelector('.wheel-stage');
        function wheelPhase() { wheel.dataset.xmasPhase = $('spin-label').textContent.includes('กำลังหมุน') ? 'working' : 'idle'; }
        observeText($('spin-label'), wheelPhase); wheelPhase();
        const claw = document.querySelector('.claw-machine');
        function clawPhase() { claw.dataset.xmasPhase = $('claw-carriage').matches('.is-dropping, .has-capsule, .is-delivering') ? 'working' : 'idle'; }
        new MutationObserver(clawPhase).observe($('claw-carriage'), { attributes: true, attributeFilter: ['class'] });
        clawPhase();
        let matches = Number($('memory-matches').textContent) || 0;
        function memoryPhase() {
            const next = Number($('memory-matches').textContent) || 0;
            const stage = document.querySelector('.memory-stage');
            if (stage.dataset.xmasProgress === String(next)) return;
            stage.dataset.xmasProgress = String(next);
            stage.querySelectorAll('.xmas-tree-light').forEach((light, index) => light.classList.toggle('is-lit', index < next));
            if (next > matches) pulse(stage, null, true);
            matches = next;
        }
        observeText($('memory-matches'), memoryPhase); memoryPhase();
        const charms = decorative('xmas-question-charms');
        charms.innerHTML = Array.from({ length: 5 }, () => '<span>✦</span>').join('');
        document.querySelector('#page-quiz .season-game-banner').append(charms);
        let question = $('quiz-question').textContent;
        function quizPhase() {
            const progress = Math.max(0, Math.min(5, Math.round(parseFloat($('quiz-progress-bar').style.width || '20') / 20)));
            [...charms.children].forEach((charm, index) => charm.classList.toggle('is-lit', index < progress));
            const next = $('quiz-question').textContent;
            if (next && next !== question) pulse($('quiz-play'));
            question = next;
        }
        observeText($('quiz-question'), quizPhase); quizPhase();
        const dialog = $('claw-result-dialog');
        let revealed = false;
        new MutationObserver(() => {
            const next = dialog.open && dialog.classList.contains('is-revealed');
            if (next && !revealed) pulse(dialog, null, true);
            revealed = next;
        }).observe(dialog, { attributes: true, attributeFilter: ['open', 'class'] });
        document.addEventListener('jao:celebrate', () => {
            if ($('page-memory').classList.contains('active')) pulse(document.querySelector('.memory-stage'), null, true);
            if ($('page-quiz').classList.contains('active')) pulse($('quiz-result'), null, true);
        });
        function updateSceneMotion() {
            for (const scene of scenes) scene.dataset.motion = canAnimate(scene) ? 'running' : 'paused';
        }
        for (const id of ['quiz-intro', 'quiz-play']) {
            new MutationObserver(updateSceneMotion).observe($(id), { attributes: true, attributeFilter: ['hidden'] });
        }
        function synchronize() {
            for (const host of [...timers.keys()]) clearPulse(host);
            for (const host of [...flights.keys()]) resetLook(host);
            updateSceneMotion();
            document.querySelectorAll('[style*="--xmas-look"]').forEach(resetLook);
        }
        document.addEventListener('jao:pagechange', synchronize);
        document.addEventListener('jao:themechange', synchronize);
        document.addEventListener('visibilitychange', synchronize);
        preference.addEventListener('change', synchronize);
        window.addEventListener('pagehide', synchronize);
        synchronize();
    }
    window.ChristmasEffects = Object.freeze({ init });
})();
