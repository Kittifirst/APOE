(() => {
    'use strict';
    const KEY = 'all-jao-games.site.v1';
    const CACHED_THEME = 'jao.shop-theme.v1';
    const themes = {
        halloween: {
            name: 'Halloween', color: '#21182d', mark: 'i-pumpkin',
            label: 'THE HALLOWEEN CAFÉ', pill: '✦ TRICK, TREAT & A LITTLE PLAY',
            welcome: ['Good brews.', 'Spooky moods.'],
            intro: 'ยินดีต้อนรับสู่คาเฟ่ฮาโลวีนของเรา เลือกเกมที่ชอบ ลุ้นของขวัญ แล้วเติมความสนุกให้แก้วโปรดของคุณ',
            eyebrow: 'PICK YOUR LITTLE HALLOWEEN ADVENTURE', title: 'พักจิบกาแฟ แวะเล่นกับผี',
            note: 'กาแฟอุ่น ๆ ของขวัญน่ารัก และความทรงจำในคืนฮาโลวีน', stamp: 'BOO!',
            badge: 'TRICK OR TREAT', result: 'YOUR HALLOWEEN TREAT', resultTitle: 'ฟักทองเสกโชคให้แล้ว!',
            resultNote: 'ของขวัญเล็ก ๆ จากค่ำคืนที่เต็มไปด้วยเวทมนตร์',
            games: ['THE HAUNTED WHEEL', 'GHOSTLY PAIRS', 'THE POTION ARCADE', 'A LITTLE WITCH QUIZ'],
            quote: ['A little coffee.', 'A little magic.'], caption: 'จิบความอร่อย แล้วปล่อยให้ความสนุกเสกช่วงเวลาดี ๆ',
            wheelTitle: 'หมุนวงล้อ คืนปล่อยผี', wheelSubtitle: 'ให้ฟักทองเสกโชค แล้วลุ้นของขวัญจากคาเฟ่ไปด้วยกัน', clawSign: 'CAPSULE CLAW',
            wheelWaiting: 'ฟักทองกำลังเสกโชคให้คุณ…',
            description: 'แสงจันทร์ ฟักทอง และคาเฟ่ลึกลับในคืนสีม่วง'
        },
        valentine: {
            name: 'Valentine', color: '#381629', mark: 'i-valentine-heart',
            label: 'THE VALENTINE GARDEN', pill: '♥ A LITTLE LOVE, A LITTLE PLAY',
            welcome: ['Love is brewing.', 'Magic is blooming.'],
            intro: 'ยินดีต้อนรับสู่สวนแห่งความรัก จิบกาแฟแก้วโปรด เล่นเกมด้วยกัน แล้วรับของขวัญแทนความรู้สึกดี ๆ',
            eyebrow: 'STEP INTO OUR LITTLE GARDEN OF LOVE', title: 'ให้หัวใจพามาเล่นด้วยกัน',
            note: 'ดอกไม้บาน กาแฟหอม และช่วงเวลาดี ๆ ที่อยากแบ่งปันให้คุณ', stamp: 'LOVE',
            badge: 'SPIN A LITTLE LOVE INTO YOUR DAY', result: 'A LITTLE LOVE, JUST FOR YOU', resultTitle: 'ของขวัญจากสวนแห่งความรัก!',
            resultNote: 'ส่งหัวใจและของขวัญชิ้นพิเศษจากคาเฟ่ของเราให้คุณ',
            games: ['THE WHEEL OF LOVE', 'A PERFECT LITTLE MATCH', 'CUPID’S GIFT BOUTIQUE', 'HOW WELL DO YOU KNOW MY HEART?'],
            quote: ['Every little moment.', 'A little more love.'], caption: 'ปล่อยให้กามเทพพาหัวใจมาเจอกับความสุขเล็ก ๆ ในวันนี้',
            wheelTitle: 'หมุนวงล้อ ให้หัวใจเลือกของขวัญ', wheelSubtitle: 'กามเทพพร้อมแล้ว ให้หัวใจลอยมา พร้อมเซอร์ไพรส์แสนหวาน', clawSign: 'CUPID’S GIFT BOUTIQUE',
            wheelWaiting: 'รอให้ความรักถือกำเนิด…',
            description: 'สวนกุหลาบใต้แสงดาว กามเทพบินได้ และจดหมายรักที่มีชีวิต'
        },
        songkran: {
            name: 'Songkran · สงกรานต์', color: '#073e50', mark: 'i-songkran-flower',
            label: 'THE SONGKRAN WATER FESTIVAL', pill: '✿ SPLASH INTO A LITTLE HAPPINESS',
            welcome: ['Fresh brews.', 'Happy splashes.'],
            intro: 'สุขสันต์วันสงกรานต์! แวะพักเติมความสดชื่น เล่นเกมรับความสุข แล้วมาสาดรอยยิ้มต้อนรับปีใหม่ไทยด้วยกัน',
            eyebrow: 'A LITTLE SPLASH, A WHOLE LOT OF JOY', title: 'สาดความสุข รับของขวัญปีใหม่ไทย',
            note: 'สายน้ำเย็นฉ่ำ ดอกไม้หอม และรอยยิ้มต้อนรับปีใหม่ไทย', stamp: 'SPLASH',
            badge: 'MAKE A SPLASH, MAKE A WISH', result: 'A SPLASH OF GOOD FORTUNE', resultTitle: 'สาดโชคดีมาให้คุณแล้ว!',
            resultNote: 'รับของขวัญพร้อมคำอวยพรให้มีความสุข สดชื่นตลอดปี',
            games: ['THE SONGKRAN SPLASH WHEEL', 'FIND YOUR FLOWER PAIRS', 'THE SPLASH & GRAB ARCADE', 'THE SUMMER FESTIVAL QUIZ'],
            quote: ['A fresh beginning.', 'A splash of joy.'], caption: 'ให้สายน้ำพาความสดชื่น และช่วงเวลาดี ๆ มาเริ่มต้นด้วยกัน',
            wheelTitle: 'หมุนวงล้อ สาดโชคดีรับสงกรานต์', wheelSubtitle: 'ช้างน้อยชวนเล่นน้ำ ดอกไม้ลอยมา พร้อมของขวัญต้อนรับปีใหม่ไทย', clawSign: 'SPLASH & GRAB',
            wheelWaiting: 'ช้างน้อยกำลังสาดโชคมาให้คุณ…',
            description: 'ศาลาริมน้ำ ช้างน้อยพ่นน้ำ พวงมาลัยไหว และสายน้ำระยิบระยับ'
        },
        christmas: {
            name: 'Christmas', color: '#102f29', mark: 'i-christmas-tree',
            label: 'THE CHRISTMAS CAFÉ', pill: '✦ WARM WISHES & A LITTLE PLAY',
            welcome: ['A cup of joy.', 'A world of magic.'],
            intro: 'ยินดีต้อนรับสู่คาเฟ่คริสต์มาสของเรา จิบกาแฟอุ่น ๆ เลือกเกมที่ชอบ แล้วมาลุ้นของขวัญด้วยกัน',
            eyebrow: 'UNWRAP A LITTLE CHRISTMAS ADVENTURE', title: 'จิบกาแฟอุ่น ๆ ลุ้นของขวัญวันคริสต์มาส',
            note: 'กาแฟอุ่น ๆ ของขวัญใต้ต้นสน และช่วงเวลาดี ๆ ที่ได้อยู่ด้วยกัน', stamp: 'JOY!',
            badge: 'SPIN A LITTLE CHRISTMAS MAGIC', result: 'A GIFT OF CHRISTMAS', resultTitle: 'ของขวัญใต้ต้นสนของคุณ!',
            resultNote: 'ส่งความสุขเล็ก ๆ จากคาเฟ่ของเราให้คุณในเทศกาลนี้',
            games: ['THE CHRISTMAS WHEEL', 'MERRY LITTLE PAIRS', 'SANTA’S GIFT ARCADE', 'THE FIRESIDE QUIZ'],
            quote: ['Where wishes', 'come to play.'], caption: 'ใต้แสงดาว ท่ามกลางหิมะ มีของขวัญชิ้นพิเศษรอคุณอยู่',
            wheelTitle: 'หมุนความมหัศจรรย์ รับของขวัญใต้ต้นสน', wheelSubtitle: 'ค่ำคืนแห่งแสงไฟ เสียงหัวเราะ และของขวัญที่รอให้คุณเปิด', clawSign: 'SANTA’S WORKSHOP',
            wheelWaiting: 'ซานต้ากำลังมาส่งของขวัญ…',
            description: 'หมู่บ้านหิมะ ต้นสนเรืองแสง และโรงงานของขวัญใต้แสงดาว'
        }
    };
    function addSymbols() {
        document.querySelector('.icon-library').insertAdjacentHTML('beforeend', `<symbol id="i-christmas-tree" viewBox="0 0 64 64"><path d="M27 48h10v13H27z" fill="#b98150"/><path d="m32 6 17 23h-9l16 23H8l16-23h-9z" fill="#4f9874"/><path d="m32 6 0 46H8l16-23h-9z" fill="#286b51"/><path d="m32 0 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#f6cf80"/><g fill="#f7d78e"><circle cx="28" cy="28" r="3"/><circle cx="39" cy="40" r="3"/></g><g fill="#df6d63"><circle cx="23" cy="43" r="3"/><circle cx="36" cy="24" r="2"/></g></symbol><symbol id="i-christmas-gift" viewBox="0 0 64 64"><rect x="9" y="25" width="46" height="34" rx="5" fill="#c4534b"/><rect x="5" y="19" width="54" height="12" rx="3" fill="#e57869"/><path d="M28 19h8v40h-8z" fill="#f7d58d"/><path d="M32 19C8 21 12-2 24 7c7 5 8 12 8 12s1-7 8-12c12-9 16 14-8 12" fill="none" stroke="#f7d58d" stroke-width="5"/></symbol>`);
    }
    function text(selector, value) {
        document.querySelectorAll(selector).forEach(element => { element.textContent = value; });
    }
    function apply(id) {
        const theme = themes[id] || themes.halloween;
        id = themes[id] ? id : 'halloween';
        document.body.dataset.theme = id;
        if (id === 'valentine' || id === 'songkran') document.body.dataset.festival = id;
        else delete document.body.dataset.festival;
        document.body.classList.toggle('halloween-cafe', id === 'halloween');
        document.body.classList.toggle('christmas-cafe', id === 'christmas');
        document.title = 'A Place on earth · ' + theme.name + ' Café';
        document.querySelector('meta[name="theme-color"]').content = theme.color;
        document.querySelector('meta[name="description"]').content = theme.intro;
        text('.season-label', theme.label);
        const quote = document.querySelector('.hero-quote');
        quote.replaceChildren(
            Object.assign(document.createElement('span'), { className: 'season-label', textContent: theme.label }),
            document.createTextNode(theme.quote[0]), document.createElement('br'), document.createTextNode(theme.quote[1]),
            Object.assign(document.createElement('span'), { className: 'hero-quote-caption', textContent: theme.caption })
        );
        text('.season-pill', theme.pill);
        const heading = document.querySelector('.welcome-heading');
        heading.replaceChildren(document.createTextNode(theme.welcome[0]), document.createElement('br'), document.createTextNode(theme.welcome[1]));
        text('.welcome-subheading', theme.intro);
        text('.cafe-lobby-heading .eyebrow', theme.eyebrow);
        text('#games-title', theme.title);
        const stamp = document.querySelector('.lobby-season');
        stamp.replaceChildren(document.createTextNode(theme.stamp), Object.assign(document.createElement('small'), { textContent: 'made with a little magic' }));
        const note = document.querySelector('.lobby-note');
        note.lastChild.textContent = ' ' + theme.note;
        text('.wheel-spell-badge', '✦  ' + theme.badge + '  ✦');
        text('#page-wheel .title-row .eyebrow', theme.games[0]);
        text('#wheel-title', theme.wheelTitle);
        text('#page-wheel .title-row .page-subtitle', theme.wheelSubtitle);
        text('.claw-marquee strong', theme.clawSign);
        text('#result-dialog .dialog-content > .eyebrow', theme.result);
        text('#result-title', theme.resultTitle);
        text('#result-dialog .dialog-content > .micro-copy', theme.resultNote);
        document.querySelectorAll('.pumpkin-mark use, .wheel-prize-orb use, .season-banner-icon use, .festival-emblem use').forEach(use => use.setAttribute('href', '#' + theme.mark));
        ['wheel', 'memory', 'claw', 'quiz'].forEach((game, index) => text('#page-' + game + ' .season-game-label', theme.games[index]));
        document.body.dataset.themeReady = '';
        document.body.style.removeProperty('visibility');
        document.dispatchEvent(new CustomEvent('jao:themechange', { detail: { theme: id, copy: {
            welcomeTitle: theme.welcome.join('\n'), welcomeDescription: theme.intro, heroQuote: theme.quote.join('\n'),
            lobbyTitle: theme.title, lobbyNote: theme.note, wheelTitle: theme.wheelTitle, wheelDescription: theme.wheelSubtitle,
            resultTitle: theme.resultTitle, resultNote: theme.resultNote
        } } }));
    }
    function init({ store, isAdmin, showToast }) {
        // Explicit local preview links must not depend on another origin's saved theme.
        const previewParameters = new URLSearchParams(window.location.search);
        const isLocalDemo = (!store.mode || store.mode === 'demo') && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
        const requestedPreview = previewParameters.get('previewTheme');
        let previewTheme = isLocalDemo && Object.hasOwn(themes, requestedPreview) ? requestedPreview : null;
        addSymbols();
        document.querySelector('.icon-library').insertAdjacentHTML('beforeend', '<symbol id="i-christmas-star" viewBox="0 0 64 64"><path d="m32 2 9 19 21 3-15 15 4 22-19-10-19 10 4-22L2 24l21-3z" fill="#f8d58e"/><path d="m32 2 0 49-19 10 4-22L2 24l21-3z" fill="#fff0c2"/></symbol><symbol id="i-christmas-snowflake" viewBox="0 0 64 64"><g fill="none" stroke="#e7f3df" stroke-width="4" stroke-linecap="round"><path d="M32 4v56M8 18l48 28M8 46l48-28M24 9l8 8 8-8M24 55l8-8 8 8M8 27l11-3-3-11M56 37l-11 3 3 11M16 51l3-11-11-3M48 13l-3 11 11 3"/></g></symbol>');
        const motionPreference = window.CafeMotion || window.matchMedia('(prefers-reduced-motion: reduce)');
        function updateChristmasMotion() {
            document.body.dataset.christmasMotion = document.hidden || motionPreference.matches || document.body.dataset.theme !== 'christmas' ? 'paused' : 'running';
        }
        document.addEventListener('visibilitychange', updateChristmasMotion);
        document.addEventListener('jao:themechange', updateChristmasMotion);
        motionPreference.addEventListener('change', updateChristmasMotion);
        // A fixed amount of decoration; changing themes never creates extra nodes or timers.
        function decoration(className) {
            const element = document.createElement('div');
            element.className = className;
            element.setAttribute('aria-hidden', 'true');
            element.setAttribute('inert', '');
            return element;
        }
        document.querySelector('.hero-visual-panel').append(decoration('christmas-only christmas-hero-art'));
        document.querySelector('.wheel-haunting').append(decoration('christmas-only christmas-wheel-village'));
        document.querySelectorAll('#page-login, #page-guest, #page-wheel, #page-memory, #page-claw, #page-quiz').forEach(page => {
            const snow = decoration('christmas-only christmas-snow');
            for (let index = 0; index < 24; index++) {
                const flake = document.createElement('i');
                flake.style.cssText = `--snow-x:${(index * 37 + 5) % 100}%;--snow-size:${2 + index % 4}px;--snow-duration:${12 + index % 7 * 2}s;--snow-delay:${-index * 1.7}s;--snow-drift:${index % 2 ? 35 : -35}px`;
                snow.append(flake);
            }
            page.append(snow);
        });
        document.querySelectorAll('.wheel-stage, .memory-stage, .claw-machine, .quiz-name-panel, .quiz-play-panel, #quiz-result, #result-dialog, #claw-result-dialog').forEach(stage => {
            const lights = decoration('christmas-only christmas-fairy-lights');
            for (let index = 0; index < 12; index++) lights.append(document.createElement('i'));
            stage.append(lights);
        });
        const ornaments = decoration('christmas-only christmas-ornaments');
        for (let index = 0; index < 4; index++) ornaments.append(document.createElement('i'));
        document.querySelector('.wheel-stage').append(ornaments);
        const onlineShop = store.mode === 'sheets';
        const configured = onlineShop && window.JAO_CONFIG?.publishedTheme;
        let remembered;
        if (onlineShop) {
            try { remembered = localStorage.getItem(CACHED_THEME); } catch (_) {}
        }
        let saved = [remembered, configured].find(id => Object.hasOwn(themes, id)) || 'halloween';
        function remember(theme) {
            if (!onlineShop) return;
            try { localStorage.setItem(CACHED_THEME, theme); } catch (_) {}
        }
        let selected = saved, busy = false, available = false, outdated = false;
        const panel = document.createElement('section');
        panel.className = 'panel theme-panel';
        panel.setAttribute('aria-labelledby', 'theme-title');
        panel.innerHTML = `<div class="section-heading"><div><div class="eyebrow">MAKE THE SEASON YOURS</div><h2 id="theme-title">ธีมของร้าน</h2><p class="micro-copy">เลือกบรรยากาศให้หน้าเข้าใช้งานและทุกเกม</p></div><span class="theme-scope">ใช้ร่วมกันทั้งร้าน</span></div><fieldset class="theme-options"><legend class="sr-only">เลือกธีมของร้าน</legend>${Object.entries(themes).map(([id, theme]) => `<label class="theme-option" data-preset="${id}"><input type="radio" name="cafe-theme" value="${id}"><span class="theme-preview"><span class="theme-preview-stars">✦ · ✧ · ✦</span><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#${theme.mark}"/></svg><span class="theme-preview-caption">${theme.label}</span></span><span class="theme-option-copy"><strong>${theme.name}<span class="theme-current" hidden>กำลังใช้งาน</span></strong><small>${theme.description}</small></span></label>`).join('')}</fieldset><div class="theme-actions"><p id="theme-status" class="micro-copy" role="status"></p><button id="save-theme" class="button button-primary" type="button">ใช้ธีมนี้กับทั้งร้าน</button></div>`;
        document.querySelector('#site-design-content').append(panel);
        document.querySelectorAll('.app-header nav').forEach(nav => {
            if (nav.closest('.page').id === 'page-site-admin') return;
            const button = document.createElement('button');
            button.type = 'button'; button.className = 'nav-button admin-only';
            button.dataset.page = 'page-site-admin'; button.textContent = 'ปรับแต่งเว็บไซต์'; button.hidden = !isAdmin();
            const gameSettings = nav.querySelector('[data-page="page-admin"], .nav-current');
            if (gameSettings) gameSettings.after(button); else nav.prepend(button);
        });
        ['memory', 'claw', 'quiz'].forEach(game => {
            const target = document.querySelector('#page-' + game + ' .title-row');
            const badge = document.createElement('div');
            badge.className = 'season-game-banner';
            badge.setAttribute('aria-hidden', 'true');
            badge.innerHTML = '<svg class="season-banner-icon" viewBox="0 0 64 64"><use href="#i-pumpkin"/></svg><span class="season-game-label"></span><span>✦</span>';
            target.after(badge);
        });
        document.querySelectorAll('.memory-stage, .quiz-name-panel, .quiz-play-panel, .quiz-result').forEach(stage => {
            stage.classList.add('festival-stage');
            const scene = document.createElement('div');
            scene.className = 'festival-scene';
            scene.setAttribute('aria-hidden', 'true');
            scene.innerHTML = '<svg class="festival-emblem" viewBox="0 0 64 64"><use href="#i-pumpkin"/></svg><svg class="festival-ghost" viewBox="0 0 64 72"><use href="#i-halloween-ghost"/></svg><svg class="festival-web" viewBox="0 0 160 160"><use href="#i-halloween-web"/></svg>';
            stage.prepend(scene);
        });
        const button = panel.querySelector('#save-theme'), status = panel.querySelector('#theme-status');
        function render() {
            panel.querySelectorAll('input').forEach(input => { input.checked = input.value === selected; input.disabled = busy || (!available && !outdated) || !isAdmin(); });
            panel.querySelectorAll('.theme-option').forEach(option => {
                option.classList.toggle('is-selected', option.dataset.preset === selected);
                option.querySelector('.theme-current').hidden = option.dataset.preset !== saved;
            });
            button.disabled = busy || !available || selected === saved || !isAdmin();
        }
        function read() {
            if (busy) return;
            if (!previewTheme && store.isLoading?.()) {
                status.textContent = 'กำลังอ่านธีมของร้าน…';
                render();
                return;
            }
            try {
                const raw = store.getItem(KEY);
                const value = previewTheme ? { version: 1, theme: previewTheme } : raw ? JSON.parse(raw) : { version: 1, theme: 'halloween' };
                if (value.version !== 1 || !Object.hasOwn(themes, value.theme)) throw new Error('ข้อมูลธีมไม่ถูกต้อง');
                const wasDirty = selected !== saved;
                saved = value.theme;
                if (!previewTheme) remember(saved);
                if (!wasDirty) selected = saved;
                available = true;
                outdated = false;
                apply(saved);
                status.textContent = selected !== saved ? 'เลือกแล้ว · กดใช้ธีมเพื่อบันทึก' : previewTheme ? 'กำลังทดลองธีม ' + themes[saved].name + ' ในเครื่องนี้' : 'ธีมปัจจุบัน: ' + themes[saved].name;
            } catch (error) {
                available = false;
                outdated = error.code === 'SITE_BACKEND_OUTDATED';
                if (outdated) {
                    const configured = window.JAO_CONFIG?.publishedTheme;
                    if (Object.hasOwn(themes, configured)) {
                        if (selected === saved) selected = configured;
                        saved = configured;
                        remember(saved);
                        apply(isAdmin() ? selected : saved);
                    }
                    status.textContent = 'ธีมที่เผยแพร่: ' + themes[saved].name +
                        ' · การบันทึกทั้งร้านจากหน้านี้ต้องอัปเดต Google Apps Script ก่อน';
                } else {
                    status.textContent = 'อ่านธีมร้านไม่ได้ กรุณาลองเชื่อมต่อใหม่';
                }
            }
            render();
        }
        panel.addEventListener('change', event => {
            if (event.target.name !== 'cafe-theme' || !isAdmin() || busy) return;
            selected = event.target.value;
            if (outdated) {
                apply(selected);
                status.textContent = 'ตัวอย่างธีม ' + themes[selected].name + ' · ยังไม่ได้ซิงก์กับร้าน';
                render();
                return;
            }
            status.textContent = selected === saved ? 'ธีมปัจจุบัน: ' + themes[saved].name : 'เลือกแล้ว · กดใช้ธีมเพื่อบันทึก';
            render();
        });
        button.addEventListener('click', async () => {
            if (!isAdmin() || busy || !available || selected === saved) return;
            const candidate = selected;
            let failure;
            busy = true; render(); status.textContent = 'กำลังบันทึกธีม…';
            try {
                const latest = JSON.parse(store.getItem(KEY) || '{"version":1,"theme":"halloween"}');
                const next = { ...latest, version: 1, theme: candidate };
                // A newly applied theme starts with its own wheel-button emblem.
                if (candidate !== latest.theme && latest.branding) next.branding = { ...latest.branding, logo: '' };
                await store.setItem(KEY, JSON.stringify(next));
                previewTheme = null;
                saved = candidate;
                remember(saved);
                selected = saved;
                apply(saved);
                status.textContent = 'ใช้ธีม ' + themes[saved].name + ' กับทุกเกมแล้ว';
                showToast(status.textContent);
            } catch (error) { failure = error; }
            finally {
                busy = false;
                if (failure) {
                    read();
                    status.textContent = 'บันทึกธีมไม่ได้: ' + failure.message;
                }
                render();
            }
        });
        window.addEventListener('storage', event => { if (event.key === KEY || event.key === null) read(); });
        document.addEventListener('jao:storechange', event => { if (event.detail.game === 'site') read(); });
        document.addEventListener('jao:pagechange', () => { if (!isAdmin()) { if (outdated) apply(saved); selected = saved; } render(); });
        window.ChristmasEffects?.init();
        window.FestivalEffects?.init();
        window.StoreBranding?.init({ store, isAdmin, showToast });
        apply(saved);
        read();
        if (store.isLoading?.()) store.ready.then(read, read);
        if (previewTheme) {
            const previewPages = { wheel: 'page-wheel', memory: 'page-memory', claw: 'page-claw', quiz: 'page-quiz', lobby: 'page-guest' };
            const destination = previewPages[previewParameters.get('previewGame')];
            if (destination) window.switchPage(destination);
        }
    }
    window.CafeThemes = Object.freeze({
        init,
        wheelWaitingMessage: () => (themes[document.body.dataset.theme] || themes.halloween).wheelWaiting,
    });
})();
