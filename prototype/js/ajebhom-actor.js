// Ajebhom as an actor in a landing's hero scene: stills of the 3D robot (one image per pose, stacked, swapped at
// once) and a speech bubble. Shared by the landings (bm.js, lr.js); each page places it with CSS and drives it.
// Stills: assets/bot/ (320px) or assets/bot/640/ (character/3d/tools/home-bot.mjs). Styles: ajebhom-actor.css.
//
//   <div class="ab-actor" aria-hidden="true">
//       <p class="ab-say" hidden></p>
//       <div class="ab-window"><div class="ab-float">
//           <img class="ab-img is-on" data-pose="normal" src="assets/bot/ajebhom-normal.webp" alt="">
//       </div></div>
//   </div>
//
//   var bot = AjebhomActor(el, {src: 'assets/bot/', poses: ['talk', 'happy']});
//   bot.show('happy'); bot.say('…'); bot.hush();
(function () {
    'use strict';

    window.AjebhomActor = function (root, opts) {
        var src = (opts && opts.src) || 'assets/bot/';
        var floatEl = root.querySelector('.ab-float');
        var sayEl = root.querySelector('.ab-say');
        var imgs = {}, current = null;

        // the pose in the markup is the first one; the rest wait for the page to finish loading
        floatEl.querySelectorAll('.ab-img').forEach(function (img) {
            imgs[img.dataset.pose] = img;
            if (img.classList.contains('is-on')) current = img.dataset.pose;
        });
        ((opts && opts.poses) || []).forEach(function (name) {
            if (imgs[name]) return;
            var img = document.createElement('img');
            img.className = 'ab-img';
            img.alt = '';
            img.width = img.height = 320;
            img.decoding = 'async';
            img.dataset.pose = name;
            floatEl.appendChild(img);
            imgs[name] = img;
        });
        function file(name) {
            return src + 'ajebhom-' + name + '.webp';
        }
        function load() {
            Object.keys(imgs).forEach(function (name) {
                if (!imgs[name].getAttribute('src')) imgs[name].src = file(name);
            });
        }
        if (document.readyState === 'complete') load();
        else window.addEventListener('load', load, {once: true});

        return {
            show: function (name) {
                if (name === current || !imgs[name]) return;
                if (!imgs[name].getAttribute('src')) imgs[name].src = file(name);
                if (current) imgs[current].classList.remove('is-on');
                imgs[name].classList.add('is-on');
                current = name;
            },
            say: function (text) {
                if (!sayEl) return;
                sayEl.textContent = text;
                sayEl.hidden = false;
                sayEl.classList.remove('is-in');
                void sayEl.offsetWidth;
                sayEl.classList.add('is-in');
            },
            hush: function () {
                if (sayEl) sayEl.hidden = true;
            },
            pose: function () {
                return current;
            },
        };
    };
})();
