// Prototype hero mascot: peeks over the search console and reacts to keyword typing/tree discovery.
(function () {
    'use strict';

    var consoleEl = document.querySelector('.hm-console');
    if (!consoleEl) return;
    var input = document.getElementById('Search');
    var form = document.getElementById('formtag');
    var rtl = document.documentElement.dir === 'rtl';
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var SRC = 'prototype/bot/ajebhom-';
    var STATES = ['normal', 'happy', 'thinking', 'wink', 'surprised', 'talk', 'sleep', 'look-left', 'look-right'];
    var LOOK = rtl ? 'look-right' : 'look-left';
    var SLEEP_AFTER = 25000;
    var dig = !!consoleEl.closest('.hm-hero-dig');

    var bot = document.createElement('div');
    bot.className = 'hm-bot';
    bot.setAttribute('aria-hidden', 'true');
    bot.innerHTML = '<div class="hm-bot-bubble" hidden></div>' +
        '<div class="hm-bot-window"><div class="hm-bot-body"><div class="hm-bot-float"></div></div></div>';
    consoleEl.appendChild(bot);
    var floatEl = bot.querySelector('.hm-bot-float');
    var bubble = bot.querySelector('.hm-bot-bubble');
    var windowEl = bot.querySelector('.hm-bot-window');

    var imgs = {};
    STATES.forEach(function (name) {
        var img = document.createElement('img');
        img.className = 'hm-bot-img';
        img.alt = '';
        img.width = img.height = 320;
        img.decoding = 'async';
        if (name === 'normal') img.src = SRC + name + '.webp';
        floatEl.appendChild(img);
        imgs[name] = img;
    });
    function loadRest() {
        STATES.forEach(function (name) {
            if (!imgs[name].src) imgs[name].src = SRC + name + '.webp';
        });
    }

    var current = null;
    var timers = {};
    function show(name) {
        if (name === current) return;
        if (!imgs[name].src) imgs[name].src = SRC + name + '.webp';
        if (current) imgs[current].classList.remove('is-on');
        imgs[name].classList.add('is-on');
        current = name;
    }
    function later(key, ms, fn) {
        clearTimeout(timers[key]);
        timers[key] = setTimeout(fn, ms);
    }
    function flash(name, ms, then) {
        show(name);
        later('flash', ms, function () { show(then || rest()); });
    }
    function rest() {
        return document.activeElement === input ? LOOK : 'normal';
    }

    function say(text, ms) {
        if (!text || document.documentElement.classList.contains('is-touring')) return;
        bubble.textContent = text;
        bubble.hidden = false;
        show('talk');
        later('talk', 1800, function () { if (current === 'talk') show(rest()); });
        later('bubble', ms, hideBubble);
    }
    function hideBubble() {
        bubble.hidden = true;
        clearTimeout(timers.bubble);
    }

    var asleep = false;
    function wake() {
        if (asleep) {
            asleep = false;
            flash('surprised', 800);
        }
        later('sleep', SLEEP_AFTER, function () {
            asleep = true;
            hideBubble();
            show('sleep');
        });
    }
    ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (type) {
        window.addEventListener(type, wake, {passive: true});
    });

    if (input) {
        input.addEventListener('focus', function () {
            hideBubble();
            show(LOOK);
        });
        input.addEventListener('blur', function () {
            if (current === LOOK) show('normal');
        });
        input.addEventListener('input', function () {
            clearTimeout(timers.flash);
            show(LOOK);
            if (!dig) later('typing', 700, function () {
                if (input.value.trim()) flash('happy', 1400);
            });
        });
    }
    if (form) {
        form.addEventListener('submit', function () {
            clearTimeout(timers.typing);
            clearTimeout(timers.flash);
            flash('thinking', 900, 'happy');
        });
    }
    window.addEventListener('ajebhom-tour:end', function () { flash('happy', 1600); });
    windowEl.addEventListener('pointerenter', function () { flash('wink', 1200); });
    windowEl.addEventListener('click', function () { flash('wink', 1200); });

    var started = false, queued = null, chipsBox = null;
    function touring() {
        return document.documentElement.classList.contains('is-touring');
    }
    function find(word, typed) {
        if (!started) {
            queued = [word, typed];
            return;
        }
        clearTimeout(timers.dig);
        if ((asleep && !typed) || touring() || reduce || document.hidden) {
            land(word, false);
            return;
        }
        hideBubble();
        clearTimeout(timers.flash);
        bot.classList.add('is-digging');
        show('thinking');
        timers.dig = setTimeout(function () {
            bot.classList.remove('is-digging');
            land(word, !touring());
        }, typed ? 1000 : 700);
    }
    function land(word, throwing) {
        var tree = window.HmTree;
        if (!tree) return;
        var spots = tree.grow(word);
        consoleEl.classList.toggle('is-chips', !tree.hasSides());
        if (!tree.hasSides()) spots = chipsFor(tree.words(word), throwing);
        if (!throwing) {
            if (current === 'thinking') show(rest());
            return;
        }
        bot.classList.remove('is-found');
        void bot.offsetWidth;
        bot.classList.add('is-found');
        later('found', 600, function () { bot.classList.remove('is-found'); });
        flash('happy', 1600);
        var r = windowEl.getBoundingClientRect();
        var sx = r.left + window.scrollX + r.width / 2, sy = r.top + window.scrollY + r.height * 0.4;
        spots.forEach(function (spot) { fly(spot, sx, sy); });
    }
    function fly(spot, sx, sy) {
        var c = document.createElement('span');
        c.className = 'hm-fly' + (spot.first ? ' is-first' : '');
        c.setAttribute('aria-hidden', 'true');
        c.textContent = spot.text;
        c.style.width = spot.w + 'px';
        document.body.appendChild(c);
        var h = c.offsetHeight, dur = 560;
        var mx = (sx + spot.x) / 2, my = Math.min(sy, spot.y) - 80 - Math.abs(spot.x - sx) * 0.06;
        var frames = [];
        for (var i = 0; i <= 12; i++) {
            var u = i / 12, v = 1 - u;
            var x = v * v * sx + 2 * v * u * mx + u * u * spot.x;
            var y = v * v * sy + 2 * v * u * my + u * u * spot.y;
            frames.push({transform: 'translate(' + (x - spot.w / 2) + 'px,' + (y - h / 2) + 'px) scale(' + (0.35 + 0.65 * u) + ')',
                opacity: i === 0 ? 0 : 1});
        }
        var a = c.animate(frames, {duration: dur, delay: Math.max(0, spot.at * 1000 - dur), easing: 'cubic-bezier(.35,.1,.35,1)', fill: 'both'});
        a.onfinish = function () {
            if (spot.el) spot.el.classList.remove('is-wait');
            c.animate([{opacity: 1}, {opacity: 0}], {duration: spot.el ? 60 : 240, fill: 'forwards'}).onfinish = function () { c.remove(); };
        };
    }
    function chipsFor(words, throwing) {
        if (!chipsBox) {
            chipsBox = document.createElement('div');
            chipsBox.className = 'hm-dig';
            chipsBox.setAttribute('aria-hidden', 'true');
            var foot = consoleEl.querySelector('.hm-preview-foot');
            foot.parentNode.insertBefore(chipsBox, foot);
        }
        chipsBox.innerHTML = '';
        return words.slice(0, 6).map(function (text, i) {
            var chip = document.createElement('span');
            chip.className = 'hm-dig-chip' + (i === 0 ? ' is-first' : '') + (throwing ? ' is-wait' : '');
            chip.textContent = text;
            chipsBox.appendChild(chip);
            return chip;
        }).map(function (chip, i) {
            var r = chip.getBoundingClientRect();
            return {text: chip.textContent, first: i === 0, w: r.width, el: chip,
                x: r.left + window.scrollX + r.width / 2, y: r.top + window.scrollY + r.height / 2, at: 0.55 + i * 0.13};
        });
    }
    if (dig) window.addEventListener('hm-tree:need', function (e) { find(e.detail.word, e.detail.typed); });

    show('normal');
    function start() {
        loadRest();
        bot.classList.add('is-in');
        later('ready', reduce ? 0 : 900, function () {
            started = true;
            if (queued) find(queued[0], queued[1]);
            queued = null;
        });
        later('hint', reduce ? 600 : dig ? 3200 : 1600, function () {
            if (document.activeElement !== input && !(input && input.value)) say(consoleEl.getAttribute('data-bot-hint'), 5000);
        });
        wake();
    }
    if (reduce) bot.classList.add('is-still');
    if (document.readyState === 'complete') setTimeout(start, 300);
    else window.addEventListener('load', function () { setTimeout(start, 300); }, {once: true});
})();
