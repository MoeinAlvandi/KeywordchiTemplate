// Prototype bottom assistant band: waves when entering viewport or hovered, CTA focuses search console.
(function () {
    'use strict';

    var band = document.querySelector('.hm-botband');
    if (!band) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var imgs = {};
    band.querySelectorAll('.hm-botband-bot img').forEach(function (img) { imgs[img.dataset.pose] = img; });
    var pose = 'happy', timer = null;

    function show(name) {
        if (name === pose || !imgs[name]) return;
        if (imgs[pose]) imgs[pose].classList.remove('is-on');
        imgs[name].classList.add('is-on');
        pose = name;
    }
    function wave() {
        if (reduce || timer) return;
        var n = 0;
        timer = setInterval(function () {
            show(n % 2 ? 'hello-2' : 'hello-1');
            if (++n > 8) {
                clearInterval(timer);
                timer = null;
                show('happy');
            }
        }, 230);
    }
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
            if (entries[0].isIntersecting) wave();
        }, {threshold: 0.55}).observe(band);
    }
    band.querySelector('.hm-botband-bot').addEventListener('pointerenter', wave);

    var tryBtn = band.querySelector('[data-hm-try]');
    var input = document.getElementById('Search');
    if (tryBtn && input) tryBtn.addEventListener('click', function (e) {
        e.preventDefault();
        var box = document.querySelector('.hm-console').getBoundingClientRect();
        window.scrollTo({top: Math.max(0, window.scrollY + box.top - 160), behavior: reduce ? 'auto' : 'smooth'});
        setTimeout(function () { input.focus({preventScroll: true}); }, reduce ? 0 : 650);
    });
})();
