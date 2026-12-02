// Guided first-visit tour of KeywordChi search console & navigation, hosted by the AI assistant mascot.
(function () {
    'use strict';

    var data = document.getElementById('hm-tour-data');
    if (!data) return;

    var KEY = 'kc:proto-robot-tour:v1';
    var SRC = 'prototype/bot/ajebhom-';
    var POSES = ['hello-1', 'hello-2', 'happy', 'talk', 'up', 'up-talk', 'point-left', 'point-left-talk',
        'point-right', 'point-right-talk', 'cheer'];
    var MOUTH = {up: 'up-talk', 'point-left': 'point-left-talk', 'point-right': 'point-right-talk', happy: 'talk'};
    var GAP = 12;
    var PAD = 8;
    var SHOWN = 0.64;
    var rtl = document.documentElement.dir === 'rtl';
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var L = data.dataset;

    var steps = [].map.call(data.children, function (i) {
        return {kind: i.dataset.kind || 'feature', target: i.dataset.target, media: i.dataset.media,
            title: i.dataset.title, body: i.dataset.body};
    });

    function seen() {
        try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
    }
    function markSeen() {
        try { localStorage.setItem(KEY, '1'); } catch (e) {}
    }

    var mask, hole, guide, bot, card, nodes, launcher, imgs = {};
    function build() {
        if (mask) return;
        mask = el('div', 'htr-mask', '<i class="htr-hole"></i>');
        hole = mask.firstChild;
        guide = el('div', 'htr-guide', '<div class="htr-bot"></div>');
        guide.setAttribute('aria-hidden', 'true');
        bot = guide.firstChild;
        POSES.forEach(function (name) {
            var img = el('img', 'htr-img');
            img.alt = '';
            img.width = img.height = 320;
            img.decoding = 'async';
            img.src = SRC + name + '.webp';
            bot.appendChild(img);
            imgs[name] = img;
        });
        card = el('div', 'htr-card',
            '<button type="button" class="htr-close">&times;</button>' +
            '<h4 class="htr-title"></h4><p class="htr-body"></p>' +
            '<div class="htr-foot"><div class="htr-dots"></div><span class="htr-count ds-mono"></span></div>' +
            '<div class="htr-actions"><button type="button" class="htr-skip"></button><span></span>' +
            '<button type="button" class="htr-back"></button><button type="button" class="htr-next"></button></div>');
        card.setAttribute('role', 'dialog');
        card.setAttribute('aria-modal', 'true');
        card.setAttribute('aria-live', 'polite');
        nodes = {};
        ['close', 'title', 'body', 'dots', 'count', 'skip', 'back', 'next'].forEach(function (n) {
            nodes[n] = card.querySelector('.htr-' + n);
        });
        nodes.close.setAttribute('aria-label', L.close);
        nodes.back.textContent = L.back;
        nodes.next.addEventListener('click', function () { go(index + 1); });
        nodes.back.addEventListener('click', function () { go(index - 1); });
        nodes.skip.addEventListener('click', function () { stop(); });
        nodes.close.addEventListener('click', function () { stop(); });
        mask.addEventListener('click', function () { stop(); });
        document.body.appendChild(mask);
        document.body.appendChild(guide);
        document.body.appendChild(card);
    }
    function el(tag, cls, html) {
        var n = document.createElement(tag);
        n.className = cls;
        if (html) n.innerHTML = html;
        return n;
    }

    function buildLauncher() {
        launcher = el('button', 'htr-launch', '<img src="' + SRC + 'normal.webp" alt="" width="64" height="64"><span></span>');
        launcher.type = 'button';
        launcher.lastChild.textContent = L.launch;
        launcher.setAttribute('aria-label', L.launch);
        launcher.addEventListener('click', start);
        document.body.appendChild(launcher);

        var bar = document.querySelector('.ds-footer-bar');
        if (bar) {
            var lift = function () {
                var over = Math.max(0, document.documentElement.clientHeight - bar.getBoundingClientRect().top);
                launcher.style.transform = over ? 'translateY(-' + over + 'px)' : '';
            };
            window.addEventListener('scroll', lift, {passive: true});
            window.addEventListener('resize', lift, {passive: true});
            lift();
        }

        document.querySelectorAll('[data-kc-tour]').forEach(function (btn) {
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                start();
            });
        });
    }

    var pose = null, timers = {};
    function show(name) {
        if (name === pose) return;
        if (pose) imgs[pose].classList.remove('is-on');
        imgs[name].classList.add('is-on');
        pose = name;
    }
    function clearAnim() {
        clearInterval(timers.anim);
        clearTimeout(timers.animEnd);
    }
    function flip(a, b, every, ms) {
        clearAnim();
        show(a);
        if (reduce || !b) return;
        var on = false;
        timers.anim = setInterval(function () {
            on = !on;
            show(on ? b : a);
        }, every);
        timers.animEnd = setTimeout(function () {
            clearAnim();
            show(a);
        }, ms);
    }
    function talk(base, text) {
        flip(base, MOUTH[base], 140, Math.min(3400, 700 + text.length * 22));
    }

    function applies(step) {
        return !step.media || window.matchMedia(step.media).matches;
    }
    function targetOf(step) {
        if (step.kind !== 'feature' || !applies(step)) return null;
        var n = document.querySelector(step.target);
        if (!n) return null;
        var r = n.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden' ? n : null;
    }
    function robotSize(big) {
        var w = document.documentElement.clientWidth;
        if (big) return w < 576 ? 170 : 220;
        return w < 576 ? 112 : 150;
    }

    function reveal(n) {
        var box = n.parentElement;
        while (box && box !== document.body && box.scrollWidth <= box.clientWidth + 1) box = box.parentElement;
        if (box && box !== document.body) {
            var a = n.getBoundingClientRect(), b = box.getBoundingClientRect();
            box.scrollLeft += a.left - b.left - (b.width - a.width) / 2;
        }
        var r = n.getBoundingClientRect(), vh = document.documentElement.clientHeight;
        var need = PAD + GAP + robotSize(false) * SHOWN + card.offsetHeight + 16;
        if (r.top >= 70 && r.bottom + need <= vh) return;
        window.scrollTo({top: Math.max(0, window.scrollY + r.top - Math.max(70, vh * 0.18)), behavior: 'auto'});
    }

    function place(n) {
        var vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
        var big = !n;
        var R = robotSize(big);
        guide.style.width = guide.style.height = R + 'px';
        var cw = card.offsetWidth, ch = card.offsetHeight;
        var cx, cardTop, robotX, base;

        if (!n) {
            hole.style.cssText = 'top:' + vh / 2 + 'px;left:' + vw / 2 + 'px;width:0;height:0';
            hole.classList.add('is-none');
            var total = R * SHOWN + ch;
            cardTop = Math.max(12 + R * SHOWN, (vh - total) / 2 + R * SHOWN);
            cx = vw / 2;
            robotX = vw / 2;
            base = null;
        } else {
            var r = n.getBoundingClientRect();
            hole.style.cssText = 'top:' + (r.top - PAD) + 'px;left:' + (r.left - PAD) + 'px;width:' + (r.width + PAD * 2) +
                'px;height:' + (r.height + PAD * 2) + 'px';
            hole.classList.remove('is-none');
            var below = r.bottom + PAD + GAP + R * SHOWN;
            cardTop = below + ch <= vh - 12 ? below : r.top - PAD - GAP - ch;
            cardTop = Math.max(12 + R * SHOWN, Math.min(cardTop, vh - ch - 12));
            var tx = r.left + r.width / 2;
            cx = tx;
            var left = Math.max(12, Math.min(cx - cw / 2, vw - cw - 12));
            robotX = Math.max(left + R / 2 + 6, Math.min(tx, left + cw - R / 2 - 6));
            var off = tx - robotX;
            base = Math.abs(off) < Math.max(28, r.width / 2) ? 'up' : off < 0 ? 'point-left' : 'point-right';
        }
        var cardLeft = Math.max(12, Math.min(cx - cw / 2, vw - cw - 12));
        card.style.top = cardTop + 'px';
        card.style.left = cardLeft + 'px';
        guide.style.transform = 'translate(' + (robotX - R / 2) + 'px,' + (cardTop - R * SHOWN) + 'px)';
        return base;
    }

    var index = 0, active = false, list = [], snap = false;
    function go(i) {
        if (!active || i < 0) return;
        if (i >= list.length) { finish(); return; }
        var step = list[i];
        var n = targetOf(step);
        if (step.kind === 'feature' && !n) {
            list.splice(i, 1);
            go(i);
            return;
        }
        var forward = i >= index;
        index = i;
        clearAnim();

        var features = list.filter(function (s) { return s.kind === 'feature'; });
        var fi = features.indexOf(step);
        nodes.title.textContent = step.title;
        nodes.body.textContent = step.body;
        card.classList.toggle('is-hello', step.kind === 'hello');
        card.classList.toggle('is-end', step.kind === 'end');
        nodes.count.textContent = fi >= 0 ? (fi + 1) + ' / ' + features.length : '';
        nodes.dots.innerHTML = fi >= 0 ? features.map(function (_, k) { return '<i' + (k === fi ? ' class="on"' : '') + '></i>'; }).join('') : '';
        nodes.skip.textContent = step.kind === 'hello' ? L.later : L.skip;
        nodes.skip.hidden = step.kind === 'end';
        nodes.back.hidden = step.kind === 'hello' || i === 0;
        nodes.next.textContent = step.kind === 'hello' ? L.start : step.kind === 'end' ? L.go : L.next;
        card.classList.remove('is-in');
        void card.offsetWidth;
        card.classList.add('is-in');

        if (n) reveal(n);
        hop(forward);
        setTimeout(function () {
            if (!active) return;
            if (snap) guide.style.transition = 'none';
            var base = place(n);
            if (snap) {
                void guide.offsetWidth;
                guide.style.transition = '';
                snap = false;
            }
            if (step.kind === 'hello') {
                flip('hello-1', 'hello-2', 230, 2000);
                timers.say = setTimeout(function () { talk('happy', step.body); }, 2050);
            } else if (step.kind === 'end') {
                show('cheer');
            } else {
                talk(base, step.body);
            }
        }, 40);
        clearTimeout(timers.say);
    }

    function hop(forward) {
        if (reduce) return;
        bot.classList.remove('is-hop', 'is-hop-back');
        void bot.offsetWidth;
        bot.classList.add(forward ? 'is-hop' : 'is-hop-back');
    }

    function onKey(e) {
        if (!active) return;
        if (e.key === 'Escape') stop();
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            var fwd = rtl ? e.key === 'ArrowLeft' : e.key === 'ArrowRight';
            go(index + (fwd ? 1 : -1));
        }
    }
    function reposition() {
        if (active) place(targetOf(list[index]));
    }

    function start() {
        if (active) return;
        build();
        list = steps.filter(function (s) { return s.kind !== 'feature' || targetOf(s); });
        if (list.length < 3) return;
        active = true;
        index = 0;
        document.documentElement.classList.add('is-touring');
        if (launcher) launcher.hidden = true;

        var spot = document.querySelector('.hm-bot-window');
        var s = spot && spot.getBoundingClientRect();
        guide.classList.add('is-moving');
        if (s && s.width && s.bottom > 0 && s.top < document.documentElement.clientHeight) {
            var R0 = s.width;
            guide.style.transition = 'none';
            guide.style.width = guide.style.height = R0 + 'px';
            guide.style.transform = 'translate(' + s.left + 'px,' + s.top + 'px)';
            void guide.offsetWidth;
            guide.style.transition = '';
        } else {
            guide.classList.add('is-pop');
            snap = true;
        }
        mask.hidden = guide.hidden = card.hidden = false;
        requestAnimationFrame(function () { mask.classList.add('is-on'); });
        window.addEventListener('resize', reposition, {passive: true});
        window.addEventListener('scroll', reposition, {passive: true});
        document.addEventListener('keydown', onKey);
        go(0);
        nodes.next.focus({preventScroll: true});
    }

    function finish() {
        stop();
        var input = document.getElementById('Search');
        if (input && window.matchMedia('(hover: hover)').matches) input.focus({preventScroll: true});
    }

    function stop() {
        if (!active) return;
        var spot = document.querySelector('.hm-bot-window');
        if (spot && !reduce) {
            var s = spot.getBoundingClientRect(), vh = document.documentElement.clientHeight;
            if (s.top < 70 || s.bottom > vh) window.scrollTo({top: Math.max(0, window.scrollY + s.top - vh * 0.3), behavior: 'auto'});
        }
        active = false;
        markSeen();
        clearAnim();
        clearTimeout(timers.say);
        window.removeEventListener('resize', reposition);
        window.removeEventListener('scroll', reposition);
        document.removeEventListener('keydown', onKey);
        mask.classList.remove('is-on');
        card.hidden = true;
        var r = spot && spot.getBoundingClientRect();
        if (r && r.width && r.bottom > 0 && r.top < document.documentElement.clientHeight && !reduce) {
            show('happy');
            guide.style.width = guide.style.height = r.width + 'px';
            guide.style.transform = 'translate(' + r.left + 'px,' + r.top + 'px)';
            hop(true);
            setTimeout(done, 650);
        } else {
            done();
        }
    }
    function done() {
        mask.hidden = guide.hidden = true;
        guide.classList.remove('is-pop', 'is-moving');
        document.documentElement.classList.remove('is-touring');
        if (launcher) launcher.hidden = false;
        window.dispatchEvent(new Event('ajebhom-tour:end'));
    }

    window.AjebhomTour = {
        start: start,
        reset: function () {
            try { localStorage.removeItem(KEY); } catch (e) {}
        }
    };

    function boot() {
        buildLauncher();
        if (!seen()) setTimeout(start, reduce ? 400 : 1500);
    }
    if (document.readyState === 'complete') boot();
    else window.addEventListener('load', boot, {once: true});
})();
