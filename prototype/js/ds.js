// Ajebhom design base: behaviour every page on the new template shares. Reveal-on-scroll for [data-ds-reveal],
// a shadow on the header once the page scrolls, the footer's "back to top" button, and window.Ds helpers pages use
// (onSee: run once when an element comes into view; countUp: count a number up; reduce: reduced motion).
window.Ds = (function () {
    'use strict';

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.body.classList.add('ds-js');

    function onSee(el, fn, margin) {
        if (!el) return;
        if (!('IntersectionObserver' in window)) {
            fn();
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            if (!entries[0].isIntersecting) return;
            io.disconnect();
            fn();
        }, {rootMargin: '0px 0px -' + (margin === undefined ? 15 : margin) + '% 0px'});
        io.observe(el);
    }

    function countUp(el, end, duration) {
        if (reduce || !window.gsap) {
            el.textContent = end.toLocaleString('en-US');
            return;
        }
        var s = {v: 0};
        gsap.to(s, {v: end, duration: duration || 1.4, ease: 'power2.out', onUpdate: function () {
            el.textContent = Math.round(s.v).toLocaleString('en-US');
        }});
    }

    // reveal: each element fades up once, a little after the one before it in the same batch
    var items = document.querySelectorAll('[data-ds-reveal]');
    if (reduce || !('IntersectionObserver' in window)) {
        items.forEach(function (el) { el.classList.add('is-in'); });
    } else {
        var queue = 0;
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                io.unobserve(e.target);
                setTimeout(function () { e.target.classList.add('is-in'); }, queue++ * 90);
                setTimeout(function () { queue = 0; }, 300);
            });
        }, {rootMargin: '0px 0px -8% 0px'});
        items.forEach(function (el) { io.observe(el); });
    }

    // the menu item of the current page (the page names it on <body data-ds-nav>)
    var current = document.body.getAttribute('data-ds-nav');
    document.querySelectorAll('[data-nav]').forEach(function (el) {
        el.classList.toggle('is-active', el.getAttribute('data-nav') === current);
    });

    // the header gets a shadow once the page has scrolled
    var header = document.querySelector('.ds-header');
    if (header) {
        var onScroll = function () {
            header.style.boxShadow = window.scrollY > 8 ? '0 8px 24px rgba(35, 38, 47, 0.06)' : '';
        };
        window.addEventListener('scroll', onScroll, {passive: true});
        onScroll();
    }

    // day / night: the <head> script already set data-theme; the switch flips it and remembers the choice,
    // and with no choice saved the page follows the system setting as it changes
    var root = document.documentElement;
    function setTheme(t, save) {
        root.classList.add('ds-theme-fade');
        root.setAttribute('data-theme', t);
        setTimeout(function () { root.classList.remove('ds-theme-fade'); }, 400);
        if (save) {
            try { localStorage.setItem('ds-theme', t); } catch (e) {}
        }
    }
    document.querySelectorAll('[data-ds-theme]').forEach(function (b) {
        b.addEventListener('click', function () {
            setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
        });
    });
    var scheme = window.matchMedia('(prefers-color-scheme: dark)');
    var onScheme = function (e) {
        var saved = null;
        try { saved = localStorage.getItem('ds-theme'); } catch (err) {}
        if (!saved) setTheme(e.matches ? 'dark' : 'light', false);
    };
    if (scheme.addEventListener) scheme.addEventListener('change', onScheme);
    else if (scheme.addListener) scheme.addListener(onScheme);

    document.querySelectorAll('[data-ds-top]').forEach(function (b) {
        b.addEventListener('click', function () {
            window.scrollTo({top: 0, behavior: reduce ? 'auto' : 'smooth'});
        });
    });

    return {reduce: reduce, onSee: onSee, countUp: countUp};
})();
