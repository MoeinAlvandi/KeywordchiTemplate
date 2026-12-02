// Persian Prototype AjbSay: interactive dialog & toast helper using KeywordChi assistant visuals.
window.AjbSay = (function () {
    'use strict';

    var doc = document;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var BUILT_IN = {
        success: 'انجام شد',
        error: 'خطایی رخ داد',
        warning: 'توجه کنید',
        info: 'اطلاعیه نمونه اولیه',
        confirm: 'آیا مطمئن هستید؟',
        wait: 'در حال پردازش…',
        ok: 'متوجه شدم',
        yes: 'بله',
        cancel: 'انصراف',
        close: 'بستن'
    };

    function word(k) {
        var el = doc.getElementById('AjbSayText');
        return (el && el.getAttribute('data-' + k)) || BUILT_IN[k];
    }

    var KIND = {
        success: {icon: 'fa-check', pose: 'cheer', say: 'talk'},
        error: {icon: 'fa-times', pose: 'sad', say: 'surprised'},
        warning: {icon: 'fa-exclamation', pose: 'thinking', say: 'surprised'},
        info: {icon: 'fa-info', pose: 'happy', say: 'talk'},
        confirm: {icon: 'fa-question', pose: 'thinking', say: 'talk'},
        wait: {icon: 'fa-circle-notch', pose: 'thinking', say: 'thinking'}
    };
    var api = {src: 'prototype/bot/640/'};

    function el(tag, cls, text) {
        var e = doc.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function actor(size, pose) {
        var box = el('div', 'ab-actor as-actor');
        box.style.setProperty('--ab-size', size + 'px');
        box.innerHTML = '<div class="ab-window"><div class="ab-float"><img class="ab-img is-on" alt="" width="320" height="320"></div></div>';
        var img = box.querySelector('img');
        img.setAttribute('data-pose', pose);
        img.src = api.src + 'ajebhom-' + pose + '.webp';
        var bot = window.AjebhomActor ? AjebhomActor(box, {src: api.src, poses: ['talk', 'cheer', 'sad', 'thinking', 'happy', 'surprised', 'wink']}) : null;
        return {node: box, show: function (p) { if (bot) bot.show(p); }};
    }

    var later = function (fn, ms) { return setTimeout(fn, reduce ? 0 : ms); };

    var queue = [], current = null;

    function show(o) {
        var handle = {};
        handle.done = new Promise(function (resolve) { handle._resolve = resolve; });
        handle.update = function (n) { if (handle._update) handle._update(n); else Object.assign(o, n); };
        handle.close = function (v) { if (handle._close) handle._close(v); else handle._cancelled = true; };
        queue.push({o: o, h: handle});
        if (!current) next();
        return handle;
    }

    function next() {
        var item = queue.shift();
        if (!item) {
            current = null;
            return;
        }
        if (item.h._cancelled) return next();
        current = item;
        open(item.o, item.h);
    }

    function open(o, h) {
        var opener = doc.activeElement;
        var layer = el('div', 'as-layer');
        layer.setAttribute('role', 'alertdialog');
        layer.setAttribute('aria-modal', 'true');
        var scrim = el('div', 'as-scrim');
        var stage = el('div', 'as-stage');
        var bubble = el('div', 'as-bubble');
        var badge = el('span', 'as-badge');
        badge.innerHTML = '<i class="fas"></i><b class="as-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></b>';
        var title = el('h2', 'as-title');
        title.id = 'as-t-' + Date.now();
        var text = el('p', 'as-text');
        var dots = el('span', 'as-dots', null);
        dots.innerHTML = '<i></i><i></i><i></i>';
        var actions = el('div', 'as-actions');
        var x = el('button', 'as-x');
        x.type = 'button';
        x.setAttribute('aria-label', word('close'));
        x.innerHTML = '<i class="fas fa-times"></i>';

        bubble.setAttribute('aria-labelledby', title.id);
        bubble.appendChild(x);
        bubble.appendChild(badge);
        bubble.appendChild(title);
        bubble.appendChild(text);
        bubble.appendChild(dots);
        bubble.appendChild(actions);

        var robot = actor(152, (KIND[o.type] || KIND.info).pose);
        stage.appendChild(bubble);
        stage.appendChild(robot.node);
        layer.appendChild(scrim);
        layer.appendChild(stage);
        doc.body.appendChild(layer);

        var openTimer = null, talkTimer = null, autoTimer = null, closed = false;

        function apply(n) {
            o = Object.assign({}, o, n);
            var k = KIND[o.type] || KIND.info;
            layer.className = 'as-layer is-open as-' + (KIND[o.type] ? o.type : 'info') + (o.danger ? ' is-danger' : '');
            badge.querySelector('i').className = 'fas ' + k.icon;
            title.textContent = o.title != null ? o.title : word(o.type in KIND ? o.type : 'info');
            text.textContent = o.text || '';
            text.hidden = !o.text;
            dots.hidden = o.type !== 'wait';
            x.hidden = o.type === 'wait';
            actions.innerHTML = '';
            if (o.type === 'confirm') {
                var no = el('button', 'ds-btn ds-btn-ghost as-no', o.no || word('cancel'));
                no.type = 'button';
                no.addEventListener('click', function () { close(false); });
                var yes = el('button', 'ds-btn ds-btn-primary as-yes', o.yes || word('yes'));
                yes.type = 'button';
                yes.addEventListener('click', function () { close(true); });
                actions.appendChild(no);
                actions.appendChild(yes);
            } else if (o.type !== 'wait') {
                var ok = el('button', 'ds-btn ds-btn-primary as-ok', o.ok || word('ok'));
                ok.type = 'button';
                ok.addEventListener('click', function () { close(true); });
                actions.appendChild(ok);
            }
            robot.show(k.say);
            clearTimeout(talkTimer);
            talkTimer = later(function () { if (!closed) robot.show(k.pose); }, 650);
            clearTimeout(autoTimer);
            if (o.auto) autoTimer = setTimeout(function () { close(true); }, o.auto);
        }

        function close(val) {
            if (closed) return;
            closed = true;
            clearTimeout(openTimer);
            clearTimeout(talkTimer);
            clearTimeout(autoTimer);
            layer.classList.remove('is-open');
            layer.classList.add('is-closing');
            setTimeout(function () {
                layer.remove();
                if (opener && opener.focus) try { opener.focus({preventScroll: true}); } catch (e) {}
                h._resolve(val);
                next();
            }, reduce ? 0 : 280);
        }

        h._update = function (n) {
            apply(n);
            var btn = actions.querySelector('button');
            if (btn) btn.focus({preventScroll: true});
        };
        h._close = close;

        apply(o);
        requestAnimationFrame(function () {
            openTimer = later(function () {
                var focusEl = actions.querySelector('.as-ok, .as-no, .as-yes') || bubble;
                focusEl.focus({preventScroll: true});
            }, 340);
        });

        x.addEventListener('click', function () { close(false); });
        scrim.addEventListener('click', function () { if (o.type !== 'wait') close(false); });
        layer.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && o.type !== 'wait') {
                e.preventDefault();
                close(false);
            } else if (e.key === 'Tab') {
                var f = Array.prototype.filter.call(bubble.querySelectorAll('button'), function (b) { return !b.hidden && b.offsetParent; });
                if (!f.length) return e.preventDefault();
                var i = f.indexOf(doc.activeElement);
                if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
                else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
            }
        });
    }

    var shelf = null;
    function toast(textValue, type) {
        type = KIND[type] && type !== 'confirm' && type !== 'wait' ? type : 'info';
        if (!shelf) {
            shelf = el('div', 'as-shelf');
            shelf.setAttribute('aria-live', 'polite');
            doc.body.appendChild(shelf);
        }
        var t = el('div', 'as-toast as-' + type);
        var head = el('span', 'as-head');
        var img = el('img');
        img.alt = '';
        img.src = api.src + 'ajebhom-' + KIND[type].pose + '.webp';
        head.appendChild(img);
        var b = el('p', 'as-toast-text');
        var ic = el('i', 'fas ' + KIND[type].icon);
        b.appendChild(ic);
        b.appendChild(doc.createTextNode(' ' + textValue));
        var x = el('button', 'as-toast-x');
        x.type = 'button';
        x.setAttribute('aria-label', word('close'));
        x.innerHTML = '<i class="fas fa-times"></i>';
        var bar = el('i', 'as-toast-bar');
        t.appendChild(head);
        t.appendChild(b);
        t.appendChild(x);
        t.appendChild(bar);
        shelf.appendChild(t);
        var all = shelf.querySelectorAll('.as-toast:not(.is-out)');
        if (all.length > 3) leave(all[0]);
        requestAnimationFrame(function () { t.classList.add('is-in'); });
        var life = 4500, timer = setTimeout(function () { leave(t); }, life);
        t.addEventListener('mouseenter', function () { clearTimeout(timer); t.classList.add('is-held'); });
        t.addEventListener('mouseleave', function () { t.classList.remove('is-held'); timer = setTimeout(function () { leave(t); }, 1800); });
        x.addEventListener('click', function () { leave(t); });
        function leave(n) {
            if (n.classList.contains('is-out')) return;
            n.classList.add('is-out');
            setTimeout(function () { n.remove(); }, reduce ? 0 : 420);
        }
    }

    api.show = show;
    api.toast = toast;
    ['success', 'error', 'warning', 'info'].forEach(function (k) {
        api[k] = function (text, title) { return show({type: k, text: text, title: title}).done; };
    });
    api.confirm = function (text, o) { return show(Object.assign({type: 'confirm', text: text}, o || {})).done; };
    api.wait = function (text, title) { return show({type: 'wait', text: text, title: title}); };
    return api;
})();
