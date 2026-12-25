/**
 * "Who is playing?" picker shown when a game starts.
 *
 * The camera cannot say for sure who at a place is the one playing, so the player
 * taps their face. The face app decides per place whether this is on and how long
 * to wait. Anything that goes wrong means the game simply starts as before.
 * Faces and codenames only; nothing is stored here.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.PlayerPicker = factory();
        if (root.document) {
            var config = (root.JAO_CONFIG && root.JAO_CONFIG.faceLink) || {};
            root.ApoePlay = root.PlayerPicker.create({
                document: root.document,
                directUrl: config.directUrl || 'http://127.0.0.1:8769/present',
                getZone: function () {
                    var link = root.FaceLink && root.FaceLink.instance;
                    return link ? link.getPrefs().zone : '';
                },
                fetch: root.fetch ? root.fetch.bind(root) : null
            });
        }
    }
}(typeof globalThis !== 'undefined' ? globalThis : window, function () {
    'use strict';

    var STYLE = '.apoe-pick{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,8,14,.78)}' +
        '.apoe-pick .panel{width:min(520px,100%);max-height:100%;overflow:auto;box-sizing:border-box;text-align:center;display:flex;flex-direction:column}' +
        '.apoe-pick .panel>*{flex-shrink:0}' +
        '.apoe-pick-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:12px;margin:12px 0;padding:4px;align-content:start;grid-auto-rows:max-content}' +
        '.apoe-pick .panel>.apoe-pick-grid{flex-shrink:1;min-height:150px;overflow:auto}' +
        '.apoe-pick-person{display:flex;flex-direction:column;align-items:center;gap:8px;padding:8px;min-height:44px;border-radius:12px;border:2px solid var(--line,#ccc);background:none;color:inherit;font:inherit;cursor:pointer;overflow-wrap:anywhere}' +
        '.apoe-pick-person[aria-pressed="true"]{border-color:var(--orange,#c2410c);box-shadow:0 0 0 2px var(--orange,#c2410c)}' +
        '.apoe-pick-person img,.apoe-pick-noface{width:80px;height:80px;border-radius:50%;object-fit:cover;background:var(--soft,#eee);display:flex;align-items:center;justify-content:center;font-size:28px}' +
        '.apoe-pick-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}' +
        '.apoe-pick-count{min-height:1.5em;margin:0 0 8px;font-size:13px}';

    function newId() {
        var c = typeof crypto !== 'undefined' ? crypto : null;
        return c && c.randomUUID ? c.randomUUID() : 'play-' + Date.now() + '-' + Math.random().toString(36).slice(2);
    }

    function create(options) {
        var doc = options.document;
        var fetchFn = options.fetch;
        var getZone = options.getZone || function () { return ''; };
        var base = String(options.directUrl || '').split('?')[0].replace(/\/present$/, '');
        var waitMs = options.requestMs || 2500;
        var tick = options.tickMs || 1000;
        var pending = null;
        var open = {};

        function ask(zone) {
            var stop = typeof AbortController === 'function' ? new AbortController() : null;
            var timer = stop ? setTimeout(function () { stop.abort(); }, waitMs) : null;
            return fetchFn(base + '/players?zone=' + encodeURIComponent(zone), {
                method: 'GET', mode: 'cors', cache: 'no-store', signal: stop ? stop.signal : undefined
            }).then(function (res) { return res.ok ? res.json() : null; })
                .catch(function () { return null; })
                .then(function (data) { if (timer) clearTimeout(timer); return data; });
        }

        function tell(play, event) {
            var body = {
                zone: play.zone, app: play.app, play_id: play.id, event: event,
                players: play.players, guessed: play.guessed
            };
            try {
                Promise.resolve(fetchFn(base + '/plays', {
                    method: 'POST', mode: 'cors', keepalive: true,
                    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
                })).catch(function () {});
            } catch (_) { /* the game never waits for this */ }
        }

        function end(app) {
            var play = open[app];
            if (!play) return;
            delete open[app];
            tell(play, 'end');
        }

        function show(people, timeoutSeconds, done) {
            if (!doc.getElementById('apoe-pick-style')) {
                var style = doc.createElement('style');
                style.id = 'apoe-pick-style';
                style.textContent = STYLE;
                doc.head.appendChild(style);
            }
            function el(tag, className, text) {
                var node = doc.createElement(tag);
                if (className) node.className = className;
                if (text) node.textContent = text;
                return node;
            }
            var back = doc.activeElement;
            var overlay = el('div', 'apoe-pick');
            overlay.id = 'apoe-pick';
            var box = el('div', 'panel');
            box.setAttribute('role', 'dialog');
            box.setAttribute('aria-modal', 'true');
            box.setAttribute('aria-labelledby', 'apoe-pick-title');
            var title = el('h2', '', 'ใครเป็นคนเล่น?');
            title.id = 'apoe-pick-title';
            box.appendChild(title);
            box.appendChild(el('p', '', 'แตะหน้าของคุณ เลือกได้หลายคน'));

            var picked = {};
            // The pre-selected person comes first, so a long list never hides them.
            people.sort(function (a, b) { return Boolean(b.closest) - Boolean(a.closest); });
            var first = people[0];
            picked[first.id] = true;

            var countdown = null;
            var count = el('p', 'apoe-pick-count');
            count.setAttribute('aria-live', 'polite');
            function stopCountdown() {
                if (countdown) clearInterval(countdown);
                countdown = null;
                count.textContent = '';
            }
            var go = el('button', 'button button-primary', 'เริ่มเล่น');
            go.type = 'button';
            go.id = 'apoe-pick-go';
            var skip = el('button', 'button button-secondary', 'ไม่ใช่ฉัน / ข้าม');
            skip.type = 'button';
            skip.id = 'apoe-pick-skip';

            var grid = el('div', 'apoe-pick-grid');
            people.forEach(function (person) {
                var button = el('button', 'apoe-pick-person');
                button.type = 'button';
                button.setAttribute('aria-pressed', String(Boolean(picked[person.id])));
                if (/^data:image\/jpeg;base64,/.test(person.photo || '')) {
                    var img = el('img');
                    img.src = person.photo;
                    img.alt = '';
                    button.appendChild(img);
                } else {
                    button.appendChild(el('span', 'apoe-pick-noface', '?'));
                }
                button.appendChild(el('span', '', person.codename || 'ผู้เล่น'));
                button.addEventListener('click', function () {
                    stopCountdown();
                    picked[person.id] = !picked[person.id];
                    button.setAttribute('aria-pressed', String(picked[person.id]));
                    go.disabled = !people.some(function (p) { return picked[p.id]; });
                });
                grid.appendChild(button);
            });
            box.appendChild(grid);
            box.appendChild(count);
            var actions = el('div', 'apoe-pick-actions');
            actions.appendChild(go);
            actions.appendChild(skip);
            box.appendChild(actions);
            overlay.appendChild(box);

            function close() {
                stopCountdown();
                overlay.remove();
                if (back && back.focus && doc.contains(back)) back.focus();
            }
            function finish(players, guessed) {
                close();
                done(players, guessed);
            }
            function chosen() {
                return people.filter(function (p) { return picked[p.id]; }).map(function (p) { return p.id; });
            }
            go.addEventListener('click', function () { finish(chosen(), false); });
            skip.addEventListener('click', function () { finish([], false); });
            overlay.addEventListener('keydown', function (event) {
                if (event.key === 'Escape') { event.preventDefault(); finish([], false); return; }
                if (event.key !== 'Tab') return;
                var focusable = Array.prototype.slice.call(box.querySelectorAll('button:not([disabled])'));
                var edge = event.shiftKey ? focusable[0] : focusable[focusable.length - 1];
                if (doc.activeElement === edge) {
                    event.preventDefault();
                    focusable[event.shiftKey ? focusable.length - 1 : 0].focus();
                }
            });
            doc.body.appendChild(overlay);
            go.focus();

            var left = timeoutSeconds;
            function label() { count.textContent = 'เริ่มเองใน ' + left + ' วินาที'; }
            label();
            countdown = setInterval(function () {
                left -= 1;
                if (left <= 0) finish(chosen(), true);
                else label();
            }, tick);
            return close;
        }

        /** Calls start() once the player is known, or right away when the picker is off. */
        function begin(app, start) {
            var zone = getZone();
            if (pending) return;
            end(app);
            if (!zone || !fetchFn) { start(); return; }
            var mine = pending = { close: null };
            function run(players, guessed) {
                if (pending !== mine) return;
                pending = null;
                if (players) {
                    open[app] = { zone: zone, app: app, id: newId(), players: players, guessed: guessed };
                    tell(open[app], 'start');
                }
                start();
            }
            ask(zone).then(function (data) {
                if (pending !== mine) return;
                if (!data || !data.picker || data.picker.enabled !== true) { run(null); return; }
                var people = (Array.isArray(data.people) ? data.people : [])
                    .filter(function (p) { return p && p.id; });
                if (!people.length) { run([], false); return; }
                var seconds = Math.max(3, Math.min(Number(data.picker.timeout_s) || 10, 60));
                mine.close = show(people, seconds, run);
            });
        }

        // Leaving the game: drop the question and close any play still open.
        function leave() {
            if (pending && pending.close) pending.close();
            pending = null;
            Object.keys(open).forEach(end);
        }
        doc.addEventListener('jao:pagechange', leave);

        return { begin: begin, end: end, leave: leave };
    }

    return { create: create };
}));
