(() => {
    'use strict';
    let initialized = false;
    function init() {
        if (initialized) return;
        initialized = true;
        const preference = window.CafeMotion || window.matchMedia('(prefers-reduced-motion: reduce)');
        const $ = id => document.getElementById(id);
        const activeTheme = () => ['valentine', 'songkran'].includes(document.body.dataset.theme) ? document.body.dataset.theme : null;
        const allowed = host => activeTheme() && !preference.matches && !document.hidden && !host.closest('[hidden]') && host.closest('.page.active, dialog[open]');
        const timers = new Map(), frames = new Map(), scenes = [], ambient = [];
        let mounted = false;
        const marks = { valentine: ['i-valentine-heart', 'i-valentine-rose', 'i-valentine-letter'], songkran: ['i-songkran-flower', 'i-songkran-drop', 'i-songkran-bowl'] };
        document.querySelector('.icon-library').insertAdjacentHTML('beforeend', `
            <symbol id="i-valentine-heart" viewBox="0 0 64 64"><path d="M32 58C-11 30 5-2 26 13l6 7 6-7C59-2 75 30 32 58" fill="#ed8ead"/><path d="M32 58C-11 30 5-2 26 13l6 7z" fill="#f7b4c8"/><path d="M14 23q0-6 6-5" stroke="#ffe3d9" stroke-width="4" stroke-linecap="round"/></symbol>
            <symbol id="i-valentine-rose" viewBox="0 0 64 64"><path d="M32 36v25m0-5Q9 59 8 42q20-3 24 14m0-8q21 6 24-11-18-6-24 11" fill="#74a38b" stroke="#74a38b" stroke-width="3"/><circle cx="32" cy="25" r="22" fill="#d45d89"/><path d="M20 15q26-12 25 10-3 24-25 2-15-22 10-22 25 1 9 23-17 12-16-5 4-12 14-6" fill="none" stroke="#f6b0c2" stroke-width="5" stroke-linecap="round"/></symbol>
            <symbol id="i-valentine-letter" viewBox="0 0 64 64"><rect x="5" y="16" width="54" height="39" rx="5" fill="#ffe9d1"/><path d="m7 19 25 20 25-20M7 52l17-17m33 17L40 35" stroke="#dba4a6" stroke-width="3"/><path d="M32 40c-15-9-9-20-2-14l2 3 2-3c7-6 13 5-2 14" fill="#d9618b"/></symbol>
            <symbol id="i-songkran-flower" viewBox="0 0 64 64"><g fill="#fff2d1" stroke="#e5c17b" stroke-width="1"><ellipse cx="32" cy="17" rx="10" ry="16"/><ellipse cx="32" cy="17" rx="10" ry="16" transform="rotate(72 32 32)"/><ellipse cx="32" cy="17" rx="10" ry="16" transform="rotate(144 32 32)"/><ellipse cx="32" cy="17" rx="10" ry="16" transform="rotate(216 32 32)"/><ellipse cx="32" cy="17" rx="10" ry="16" transform="rotate(288 32 32)"/></g><circle cx="32" cy="32" r="9" fill="#edb65d"/><circle cx="32" cy="32" r="4" fill="#fff4c0"/></symbol>
            <symbol id="i-songkran-drop" viewBox="0 0 64 64"><path d="M32 3C25 19 10 29 10 42a22 22 0 0 0 44 0C54 29 39 19 32 3" fill="#76dfdf"/><path d="M22 35q-10 15 4 18" fill="none" stroke="#e2fff3" stroke-width="5" stroke-linecap="round"/></symbol>
            <symbol id="i-songkran-bowl" viewBox="0 0 64 64"><path d="m6 28 9 26q17 8 34 0l9-26" fill="#dfb16b"/><ellipse cx="32" cy="28" rx="26" ry="9" fill="#f5db9b"/><ellipse cx="32" cy="27" rx="22" ry="6" fill="#7ed7cd"/><path d="M20 39h24m-20 7h16" stroke="#ffe5a9" stroke-width="3" stroke-linecap="round"/><path d="m29 23-7-10 10 2 9-8-2 12 8 5-12 2z" fill="#fff2d1"/><circle cx="33" cy="21" r="4" fill="#efb65e"/></symbol>`);
        function decoration(className) {
            const node = document.createElement('div'); node.className = className;
            node.setAttribute('aria-hidden', 'true'); node.setAttribute('inert', ''); return node;
        }
        const cupid = `<svg viewBox="0 0 190 180"><g class="fest-cupid-wings"><path d="M77 93Q-1 31 19 87q5 29 50 28M114 91q71-62 60-4-6 25-52 27" fill="#ffe9df"/><path d="M65 96 29 76m35 29-28-6m91-3 31-20m-32 29 29-6" stroke="#eabcc1" stroke-width="3" stroke-linecap="round"/></g><g class="fest-cupid-body"><path d="m74 107-6 37 50 1-5-39" fill="#fff2db"/><path d="M69 115q25 13 47-1" stroke="#eb9bb4" stroke-width="8"/><path d="m77 142-4 18m32-17 5 17" stroke="#edbfaa" stroke-width="10" stroke-linecap="round"/><circle cx="94" cy="75" r="29" fill="#f4cbb2"/><path d="M65 72q-5-43 30-35 38-9 29 38-5-27-23-18-17-20-36 15" fill="#e9be79"/><g fill="#f6d49c"><circle cx="69" cy="53" r="12"/><circle cx="82" cy="42" r="12"/><circle cx="103" cy="42" r="12"/><circle cx="118" cy="53" r="12"/></g><circle cx="84" cy="74" r="2.6" fill="#5e3f47"/><circle cx="105" cy="74" r="2.6" fill="#5e3f47"/><path d="M88 86q7 7 14-1" stroke="#ad6e76" stroke-width="2" stroke-linecap="round"/><g fill="#eaa0a2"><circle cx="75" cy="84" r="5"/><circle cx="113" cy="84" r="5"/></g><path d="m77 113-21 9m52-9 27-8" stroke="#f4cbb2" stroke-width="10" stroke-linecap="round"/><g class="fest-cupid-bow"><path d="M140 74q29 26 0 53l4-27z" stroke="#e6bf7b" stroke-width="4" fill="none"/><path d="m125 102 44-10m-8-4 9 4-7 7" stroke="#fff1cd" stroke-width="3" stroke-linecap="round"/><path d="M169 94c-13-8-8-19-1-13l2 2 2-2c7-6 12 5-3 13" fill="#eb8cac"/></g></g><path d="M70 28q25-17 52 0" stroke="#f3d18b" stroke-width="3"/><path d="m72 28-5-10m53 10 5-10" stroke="#f3d18b" stroke-width="3"/></svg>`;
        const letter = `<svg viewBox="0 0 160 180"><ellipse cx="80" cy="163" rx="57" ry="8" fill="#250b2933"/><g class="fest-letter-body"><path d="m20 74 60-36 60 36v77H20z" fill="#d58a9e"/><g class="fest-letter-heart"><path d="M80 104C9 57 36 6 70 32l10 11 10-11c34-26 61 25-10 72" fill="#ef99b5"/><path d="M48 46q0-12 12-9" stroke="#ffe4dc" stroke-width="6" stroke-linecap="round"/></g><rect x="20" y="77" width="120" height="74" rx="7" fill="#ffe9cf"/><path d="m23 81 57 42 57-42M24 148l40-38m72 38-40-38" stroke="#dcacaa" stroke-width="3"/><path d="M80 137c-20-12-13-27-4-19l4 4 4-4c9-8 16 7-4 19" fill="#cf5d86"/></g><g fill="#f4cbd4"><path d="m17 51 3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="m143 29 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></g></svg>`;
        const elephant = `<svg viewBox="0 0 220 190"><ellipse cx="109" cy="177" rx="86" ry="9" fill="#06344333"/><g class="fest-elephant-body"><ellipse cx="95" cy="120" rx="60" ry="42" fill="#99d5d0"/><path d="M48 136v34h20v-27m52 1v26h20v-38" stroke="#99d5d0" stroke-width="17" stroke-linecap="round"/><path d="M38 110 20 93" stroke="#8bc7c2" stroke-width="7" stroke-linecap="round"/><path d="M40 105q50 29 99-5v45H42z" fill="#ed9c83"/><g fill="#f8dd9d"><circle cx="63" cy="120" r="7"/><circle cx="104" cy="131" r="7"/><circle cx="126" cy="113" r="5"/></g><g stroke="#fff0cb" stroke-width="3"><path d="m63 109 0 22m-11-11h22m30 0v22m-11-11h22"/></g><circle cx="145" cy="94" r="40" fill="#b4e4d9"/><g class="fest-elephant-ear"><ellipse cx="119" cy="98" rx="26" ry="31" fill="#76bbb9"/><ellipse cx="122" cy="99" rx="18" ry="22" fill="#9bd5cb"/></g><path d="M157 92q10-10 19 0" stroke="#285f63" stroke-width="3" stroke-linecap="round"/><circle cx="176" cy="106" r="7" fill="#e9bda7"/><g class="fest-elephant-trunk"><path d="M176 115q33 47 28-10" stroke="#b4e4d9" stroke-width="20" stroke-linecap="round"/></g><path d="m133 60 11-16 11 16 17-3-5 18h-39l-5-18z" fill="#f2ce84"/><circle cx="147" cy="59" r="5" fill="#ef947e"/></g><g class="fest-water-streams" stroke="#b7f7ef" fill="none" stroke-linecap="round"><path class="fest-water-jet" d="M204 98q-5-94-81-71" stroke-width="5" stroke-dasharray="8 10"/><path class="fest-water-jet jet-two" d="M205 100q-47-85-105-32" stroke-width="3" stroke-dasharray="6 10"/></g><g fill="#d8fff3" class="fest-splash-drops"><path d="m113 24-7-10q-10 12 1 14"/><path d="m94 61-11-4q-2 14 9 9"/><circle cx="152" cy="13" r="3"/></g></svg>`;
        const bowl = `<svg viewBox="0 0 170 180"><ellipse cx="85" cy="164" rx="64" ry="9" fill="#063e4c44"/><g class="fest-bowl-body"><path d="m27 103 16 48q42 22 84 0l16-48" fill="#d8ac69"/><path d="M44 127q40 20 82 0m-75 14q34 16 68 0" stroke="#f7dca0" stroke-width="4"/><ellipse cx="85" cy="103" rx="58" ry="20" fill="#f8df9f"/><ellipse cx="85" cy="102" rx="50" ry="14" fill="#79d9ce"/><path class="fest-bowl-wave" d="M41 102q15-8 30 0t30 0 30 0" stroke="#d3fff0" stroke-width="3"/><g class="fest-floating-flower"><g fill="#fff3d6"><ellipse cx="81" cy="82" rx="10" ry="19"/><ellipse cx="81" cy="82" rx="10" ry="19" transform="rotate(72 81 99)"/><ellipse cx="81" cy="82" rx="10" ry="19" transform="rotate(144 81 99)"/><ellipse cx="81" cy="82" rx="10" ry="19" transform="rotate(216 81 99)"/><ellipse cx="81" cy="82" rx="10" ry="19" transform="rotate(288 81 99)"/></g><circle cx="81" cy="99" r="9" fill="#edb85e"/></g></g><g class="fest-bowl-droplets" fill="#b0f2e4"><path d="M42 27C39 37 31 42 31 48a11 11 0 0 0 22 0C53 42 45 36 42 27"/><path d="M129 25C126 33 121 37 121 43a8 8 0 0 0 16 0C137 37 132 32 129 25"/></g></svg>`;
        const balloons = `<svg viewBox="0 0 180 220"><g class="fest-balloon red-balloon"><path d="M69 109C-15 55 17-8 56 24l13 14 13-14c39-32 71 31-13 85" fill="#e887ab"/><path d="M69 110q-20 50 2 105" stroke="#e7c294" stroke-width="2"/><path d="M32 43q0-13 13-10" stroke="#ffe1d7" stroke-width="7" stroke-linecap="round"/></g><g class="fest-balloon gold-balloon"><path d="M133 135C78 99 99 58 125 79l8 9 8-9c26-21 47 20-8 56" fill="#efc395"/><path d="M133 136q9 40-18 79" stroke="#e7c294" stroke-width="1.5"/></g></svg>`;
        const sun = `<svg viewBox="0 0 180 180"><g class="fest-sun-rays" stroke="#f5d489" stroke-width="6" stroke-linecap="round"><path d="M90 8v17m0 130v17M8 90h17m130 0h17M32 32l12 12m92 92 12 12M32 148l12-12m92-92 12-12"/></g><circle cx="90" cy="90" r="48" fill="#f6d48d"/><circle cx="90" cy="90" r="39" fill="#ffe8ae"/><path d="M68 85q6-7 12 0m20 0q6-7 12 0M77 104q13 13 27 0" stroke="#bd8d51" stroke-width="3" stroke-linecap="round"/><g fill="#edb185"><ellipse cx="62" cy="98" rx="8" ry="5"/><ellipse cx="118" cy="98" rx="8" ry="5"/></g></svg>`;
        function mountScenes() {
            if (mounted) return;
            mounted = true;
            for (const [selector, kind] of [['.hero-visual-panel', 'welcome'], ['.cafe-lobby-heading', 'lobby'], ['.wheel-haunting', 'wheel'], ['.memory-stage .festival-scene', 'memory'], ['#claw-cabinet', 'claw'], ['.quiz-name-panel .festival-scene', 'quiz'], ['.quiz-play-panel .festival-scene', 'quiz']]) {
                const host = document.querySelector(selector); if (!host) continue;
                const scene = decoration('festive-only festival-live-scene festival-live-' + kind);
                scene.innerHTML = `<div class="fest-atmosphere"></div><div class="fest-ripples"><i></i><i></i><i></i></div><div class="fest-scene-art"></div><div class="fest-sky-traveler"><div class="valentine-drawing">${balloons}</div><div class="songkran-drawing">${sun}</div></div><div class="fest-parallax"><div class="fest-sidekick fest-sidekick-left"><div class="valentine-drawing">${letter}</div><div class="songkran-drawing">${bowl}</div></div><div class="fest-sidekick fest-sidekick-right"><div class="valentine-drawing">${cupid}</div><div class="songkran-drawing">${elephant}</div></div></div><div class="fest-canopy">${Array.from({ length: 7 }, (_, index) => `<svg viewBox="0 0 64 64" style="--hang-index:${index}"><use href="#i-valentine-heart"/></svg>`).join('')}</div>`;
                host.append(scene); scenes.push(scene);
            }
            for (const page of document.querySelectorAll('#page-login, #page-guest, #page-wheel, #page-memory, #page-claw, #page-quiz')) {
                const layer = decoration('festive-only festival-ambient');
                layer.innerHTML = Array.from({ length: 18 }, (_, index) => `<svg class="fest-mote" viewBox="0 0 64 64" style="--mote-x:${(index * 37 + 3) % 100}%;--mote-size:${10 + index % 4 * 5}px;--mote-time:${8 + index % 6 * 2}s;--mote-delay:${-index * 1.3}s;--mote-drift:${index % 2 ? 32 : -32}px"><use href="#i-valentine-heart"/></svg>`).join('');
                page.append(layer); ambient.push(layer);
            }
        }
        const charms = decoration('festive-only festival-progress');
        charms.innerHTML = '<span></span>'.repeat(5);
        document.querySelector('#page-quiz .season-game-banner').append(charms);
        let lastTheme;
        function clear(host) {
            clearTimeout(timers.get(host)); timers.delete(host);
            host.querySelectorAll(':scope > .festival-burst').forEach(layer => layer.remove());
            host.classList.remove('festival-energized');
        }
        function pulse(host, celebration = false, event) {
            if (!host || !allowed(host)) return;
            clear(host);
            const rect = host.getBoundingClientRect();
            const x = event?.clientX ? Math.max(12, Math.min((rect.width || 400) - 12, event.clientX - rect.left)) : (rect.width || 400) / 2;
            const y = event?.clientY ? Math.max(12, Math.min((rect.height || 300) - 12, event.clientY - rect.top)) : (rect.height || 300) * .4;
            const layer = decoration('festive-only festival-burst');
            layer.style.cssText = `--burst-x:${x}px;--burst-y:${y}px`;
            layer.innerHTML = Array.from({ length: celebration ? 24 : 12 }, (_, index) => {
                const angle = index * 2.399, distance = (celebration ? 65 : 30) + index * 5;
                return `<svg viewBox="0 0 64 64" style="--dx:${Math.cos(angle) * distance}px;--dy:${Math.sin(angle) * distance - 30}px;--turn:${index * 41}deg;--piece-size:${14 + index % 4 * 4}px;--piece-delay:${index % 4 * 30}ms"><use href="#${marks[activeTheme()][index % 3]}"/></svg>`;
            }).join('');
            host.append(layer); host.classList.add('festival-energized');
            timers.set(host, setTimeout(() => clear(host), 1600));
        }
        document.addEventListener('pointerdown', event => {
            const target = event.target.closest('.game-card, #spin-button, .memory-card, .quiz-choice, .claw-control, #claw-drop');
            if (target?.disabled) return;
            pulse(target?.closest('.wheel-stage, .memory-stage, .claw-machine, .quiz-play-panel') || target || event.target.closest('.hero-visual-panel, .cafe-lobby-heading'), false, event);
        });
        const pointerHosts = document.querySelectorAll('.hero-visual-panel, .cafe-lobby-heading, .wheel-stage, .memory-stage, .claw-machine, .quiz-play-panel');
        function reset(host) { if (frames.has(host)) cancelAnimationFrame(frames.get(host)); frames.delete(host); host.style.removeProperty('--fest-look-x'); host.style.removeProperty('--fest-look-y'); }
        pointerHosts.forEach(host => {
            host.addEventListener('pointermove', event => {
                if (!allowed(host) || event.pointerType === 'touch' || frames.has(host)) return;
                const rect = host.getBoundingClientRect(); if (!rect.width || !rect.height) return;
                const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
                const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
                frames.set(host, requestAnimationFrame(() => { frames.delete(host); host.style.setProperty('--fest-look-x', x.toFixed(2)); host.style.setProperty('--fest-look-y', y.toFixed(2)); }));
            });
            host.addEventListener('pointerleave', () => reset(host));
        });
        const observeText = (node, callback) => new MutationObserver(callback).observe(node, { childList: true, characterData: true, subtree: true });
        const wheel = document.querySelector('.wheel-stage'), claw = document.querySelector('.claw-machine');
        const wheelPhase = () => { wheel.dataset.festivalPhase = $('spin-label').textContent.includes('กำลังหมุน') ? 'working' : 'idle'; };
        const clawPhase = () => { claw.dataset.festivalPhase = $('claw-carriage').matches('.is-dropping, .has-capsule, .is-delivering') ? 'working' : 'idle'; };
        observeText($('spin-label'), wheelPhase); wheelPhase();
        new MutationObserver(clawPhase).observe($('claw-carriage'), { attributes: true, attributeFilter: ['class'] }); clawPhase();
        let matched = Number($('memory-matches').textContent) || 0;
        observeText($('memory-matches'), () => {
            const count = Number($('memory-matches').textContent) || 0;
            if (count > matched) pulse(document.querySelector('.memory-stage'), true);
            matched = count;
        });
        let question = $('quiz-question').textContent;
        function quizProgress() {
            const count = Math.round(parseFloat($('quiz-progress-bar').style.width || '20') / 20);
            [...charms.children].forEach((charm, index) => charm.classList.toggle('is-lit', index < count));
            if ($('quiz-question').textContent && question !== $('quiz-question').textContent) pulse($('quiz-play'));
            question = $('quiz-question').textContent;
        }
        observeText($('quiz-question'), quizProgress); quizProgress();
        document.addEventListener('jao:celebrate', () => {
            if ($('page-memory').classList.contains('active')) pulse(document.querySelector('.memory-stage'), true);
            if ($('page-quiz').classList.contains('active')) pulse($('quiz-result'), true);
        });
        let revealed = false;
        new MutationObserver(() => {
            const next = $('claw-result-dialog').open && $('claw-result-dialog').classList.contains('is-revealed');
            if (next && !revealed) pulse($('claw-result-dialog'), true);
            revealed = next;
        }).observe($('claw-result-dialog'), { attributes: true, attributeFilter: ['open', 'class'] });
        function updateMotion() {
            scenes.forEach(scene => { scene.dataset.motion = allowed(scene) ? 'running' : 'paused'; });
            ambient.forEach(layer => { layer.dataset.motion = allowed(layer) ? 'running' : 'paused'; });
        }
        function synchronize() {
            [...timers.keys()].forEach(clear); pointerHosts.forEach(reset);
            const theme = activeTheme();
            if (theme) mountScenes();
            if (theme && theme !== lastTheme) {
                document.querySelectorAll('.festival-ambient use, .fest-canopy use').forEach((use, index) => use.setAttribute('href', '#' + marks[theme][index % (use.closest('.fest-canopy') ? 1 : 3)]));
                charms.querySelectorAll('span').forEach(charm => { charm.textContent = theme === 'valentine' ? '♥' : '✿'; });
            }
            lastTheme = theme; updateMotion();
        }
        for (const id of ['quiz-intro', 'quiz-play']) new MutationObserver(updateMotion).observe($(id), { attributes: true, attributeFilter: ['hidden'] });
        for (const name of ['jao:pagechange', 'jao:themechange', 'visibilitychange']) document.addEventListener(name, synchronize);
        preference.addEventListener('change', synchronize); window.addEventListener('pagehide', synchronize);
        synchronize();
    }
    window.FestivalEffects = Object.freeze({ init });
})();
