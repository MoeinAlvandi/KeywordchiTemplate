// KeywordChi Hero Background Keyword Tree (Google + SearchGPT on one side, Digikala + YouTube on the other)
(function () {
    'use strict';

    var host = document.getElementById('HmTree');
    if (!host) return;
    var hero = host.closest('.hm-hero');
    var consoleEl = hero.querySelector('.hm-console');
    var input = document.getElementById('Search');
    var root = document.documentElement;
    var rtl = root.dir === 'rtl';
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var dig = hero.classList.contains('hm-hero-dig');
    var asking = false;

    var canvas = document.createElement('canvas');
    host.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var family = getComputedStyle(document.body).fontFamily;

    var W = 1, H = 1, C = null, tree = null, word = '', typed = '', seedTurn = 0, clock = 0;
    var mouse = {x: -9999, y: -9999, on: false};
    var GROW = 0.6, LEAF = 0.45, STEP = 0.14, HOLD = 9, WITHER = 0.7;

    var seeds = (consoleEl.getAttribute('data-seeds') || 'کفش ورزشی|خرید لپ تاپ').split('|');
    var tpl = {
        google: (consoleEl.getAttribute('data-tpl-google') || '').split('|'),
        gpt: (consoleEl.getAttribute('data-tpl-gpt') || '').split('|'),
        shop: (consoleEl.getAttribute('data-tpl-shop') || '').split('|'),
        youtube: (consoleEl.getAttribute('data-tpl-youtube') || '').split('|')
    };
    var ring = {
        Google: '#4285F4',
        SearchGPT: '#10A37F',
        Digikala: '#EF394E',
        YouTube: '#FF0000'
    };
    var tabs = {};
    consoleEl.querySelectorAll('li[data-search-type]').forEach(function (li) {
        tabs[li.getAttribute('data-search-type')] = {label: li.textContent.trim(), img: li.querySelector('img')};
    });

    var groups = [
        [{key: 'Google', fam: 'google', part: 0}, {key: 'SearchGPT', fam: 'gpt', part: 0}],
        [{key: 'Digikala', fam: 'shop', part: 0}, {key: 'YouTube', fam: 'youtube', part: 0}]
    ];

    var col = {};
    function readColors() {
        var s = getComputedStyle(root);
        function v(n, d) { return s.getPropertyValue(n).trim() || d; }
        col.red = v('--ds-red', '#C91D13');
        col.redSoft = v('--ds-red-soft', '#FCECEA');
        col.ink = v('--ds-ink', '#23262F');
        col.text = v('--ds-text', '#434D5A');
        col.muted = v('--ds-muted', '#7D8590');
        col.surface = v('--ds-surface', '#FFFFFF');
        col.line = v('--ds-line', '#E9ECF0');
        col.dark = root.getAttribute('data-theme') === 'dark';
        col.branch = col.dark ? 'rgba(255,255,255,0.16)' : 'rgba(35,38,47,0.16)';
        col.twig = col.dark ? 'rgba(255,255,255,0.11)' : 'rgba(35,38,47,0.11)';
    }
    new MutationObserver(readColors).observe(root, {attributes: true, attributeFilter: ['data-theme']});
    readColors();

    function leavesFor(w, g) {
        var arr = tpl[g.fam] && tpl[g.fam].length ? tpl[g.fam] : tpl.google;
        var list = arr.map(function (t) { return t.replace('{0}', w); });
        return [w].concat(list).slice(0, 3);
    }

    function rectIn(el) {
        var h = host.getBoundingClientRect(), r = el.getBoundingClientRect();
        return {l: r.left - h.left, t: r.top - h.top, r: r.right - h.left, b: r.bottom - h.top};
    }

    function layout(w) {
        C = rectIn(consoleEl);
        var out = {sides: [], born: clock};
        var sides = [
            {dir: -1, edge: C.l, outer: 14},
            {dir: 1, edge: C.r, outer: W - 14}
        ];
        sides.forEach(function (s, si) {
            var gw = Math.abs(s.edge - s.outer) - 14;
            if (gw < 150) return;
            var group = groups[rtl ? 1 - si : si];
            var wide = gw >= 320;
            var side = {dir: s.dir, edge: s.edge, wide: wide, nodes: []};
            var trunkY = C.t + 112;
            side.y = trunkY;
            if (wide) {
                var x1 = s.edge + s.dir * Math.min(70, gw * 0.22);
                var x2 = s.edge + s.dir * Math.min(132, gw * 0.38);
                var gap = 50, spread = 128;
                side.maxW = Math.min(250, gw - Math.abs(x2 - s.edge) - 20);
                group.forEach(function (g, j) {
                    var ny = trunkY + (j ? spread : -spread * 0.55);
                    side.nodes.push({key: g.key, x: x1, y: ny, labelBelow: j > 0, leaves: leavesFor(w, g).map(function (text, k) {
                        return {text: text, x: x2, y: ny + (k - 1) * gap, first: k === 0};
                    })});
                });
            } else {
                var bx = s.edge + s.dir * 34;
                side.maxW = Math.min(230, gw - 34 - 26);
                var top = C.t + 30, block = 36 + 3 * 38 + 18;
                group.forEach(function (g, j) {
                    var ny = top + j * block + 14;
                    side.nodes.push({key: g.key, x: bx, y: ny, labelSide: true, leaves: leavesFor(w, g).map(function (text, k) {
                        return {text: text, x: bx, y: ny + 44 + k * 38, first: k === 0};
                    })});
                });
            }
            out.sides.push(side);
        });
        return out;
    }

    function grow(w) {
        word = w;
        tree = layout(w);
        tree.born = clock;
        asking = false;
    }

    function want(w, isTyped) {
        if (!dig) {
            grow(w);
            return;
        }
        asking = true;
        window.dispatchEvent(new CustomEvent('hm-tree:need', {detail: {word: w, typed: !!isTyped}}));
    }

    function landings() {
        var h = host.getBoundingClientRect(), out = [];
        if (!tree) return out;
        tree.sides.forEach(function (side) {
            side.nodes.forEach(function (node, j) {
                node.leaves.forEach(function (leaf, k) {
                    ctx.font = (leaf.first ? '700 ' : '500 ') + '13px ' + family;
                    var w = Math.min(ctx.measureText(leaf.text).width, side.maxW - 26) + 26;
                    var lx = side.dir < 0 ? leaf.x - 12 - w : leaf.x + 12;
                    out.push({text: leaf.text, first: leaf.first, w: w, x: h.left + window.scrollX + lx + w / 2,
                        y: h.top + window.scrollY + leaf.y, at: GROW + (j * 3 + k) * STEP + LEAF});
                });
            });
        });
        return out;
    }

    window.HmTree = {
        grow: function (w) {
            grow(w);
            return landings();
        },
        words: function (w) {
            var seen = {}, out = [];
            groups.forEach(function (side) {
                side.forEach(function (g) {
                    leavesFor(w, g).forEach(function (t) {
                        if (!seen[t]) out.push(t);
                        seen[t] = 1;
                    });
                });
            });
            return out;
        },
        hasSides: function () { return !!(tree && tree.sides.length); },
        word: function () { return word; }
    };

    function build() {
        var r = host.getBoundingClientRect();
        W = r.width;
        H = r.height;
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = W * ratio;
        canvas.height = H * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        var first = !tree;
        grow(word || typed || seeds[seedTurn++ % seeds.length]);
        if (reduce) tree.born = -100;
        if (dig && first && !reduce) {
            tree.born = 1e9;
            want(word, false);
        }
    }

    var wait = null;
    if (input) input.addEventListener('input', function () {
        clearTimeout(wait);
        wait = setTimeout(function () {
            typed = input.value.trim().slice(0, 30);
            if (typed) want(typed, true);
            else grow(seeds[seedTurn++ % seeds.length]);
        }, dig ? 700 : 300);
    });

    hero.addEventListener('pointermove', function (e) {
        var r = host.getBoundingClientRect();
        mouse.x = e.clientX - r.left;
        mouse.y = e.clientY - r.top;
        mouse.on = true;
    });
    hero.addEventListener('pointerleave', function () { mouse.on = false; });

    function prog(age, start, dur) {
        return Math.max(0, Math.min(1, (age - start) / dur));
    }

    function curve(x0, y0, x1, y1, p, vertical) {
        var n = 24, end = Math.round(n * p);
        if (end < 1) return;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        for (var i = 1; i <= end; i++) {
            var u = i / n, v = 1 - u, x, y;
            if (vertical) {
                var my = (y0 + y1) / 2;
                x = v * v * v * x0 + 3 * v * v * u * x0 + 3 * v * u * u * x1 + u * u * u * x1;
                y = v * v * v * y0 + 3 * v * v * u * my + 3 * v * u * u * my + u * u * u * y1;
            } else {
                var mx = (x0 + x1) / 2;
                x = v * v * v * x0 + 3 * v * v * u * mx + 3 * v * u * u * mx + u * u * u * x1;
                y = v * v * v * y0 + 3 * v * v * u * y0 + 3 * v * u * u * y1 + u * u * u * y1;
            }
            ctx.lineTo(x, y);
        }
        ctx.stroke();
    }

    function fit(text, maxW) {
        if (ctx.measureText(text).width <= maxW) return text;
        while (text.length > 3 && ctx.measureText(text + '…').width > maxW) text = text.slice(0, -1);
        return text + '…';
    }

    function pill(x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    function draw(t) {
        clock = t;
        ctx.clearRect(0, 0, W, H);
        if (!tree) return;
        var age = t - tree.born;
        if (!reduce && !typed && age > HOLD + WITHER) {
            if (dig) {
                if (!asking) want(seeds[seedTurn++ % seeds.length], false);
                ctx.clearRect(0, 0, W, H);
                return;
            }
            grow(seeds[seedTurn++ % seeds.length]);
            age = 0;
        }
        var fade = reduce || typed ? 1 : 1 - prog(age, HOLD, WITHER);
        var fs = 13;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.lineCap = 'round';
        ctx.direction = rtl ? 'rtl' : 'ltr';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';

        tree.sides.forEach(function (side) {
            var hot = null;
            side.nodes.forEach(function (node, j) {
                node.leaves.forEach(function (leaf, k) {
                    ctx.font = (leaf.first ? '700 ' : '500 ') + fs + 'px ' + family;
                    var w = Math.min(ctx.measureText(leaf.text).width, side.maxW - 26) + 26;
                    var lx = side.dir < 0 ? leaf.x - 12 - w : leaf.x + 12;
                    leaf.box = {l: lx, w: w};
                    if (mouse.on && mouse.x > lx && mouse.x < lx + w && Math.abs(mouse.y - leaf.y) < 15) hot = j + ':' + k;
                });
            });

            side.nodes.forEach(function (node, j) {
                var nodeHot = hot && hot.indexOf(j + ':') === 0;
                ctx.strokeStyle = nodeHot ? col.red : col.branch;
                ctx.lineWidth = nodeHot ? 3 : 2.5;
                curve(side.edge, side.y, node.x, node.y, prog(age, 0, GROW), !side.wide);

                node.leaves.forEach(function (leaf, k) {
                    var start = GROW + (j * 3 + k) * STEP;
                    var lp = prog(age, start, LEAF);
                    if (lp <= 0) return;
                    var isHot = hot === j + ':' + k;
                    var sway = side.wide ? Math.sin(t * 1.3 + j * 2 + k) * 2 : 0;
                    var ly = leaf.y + sway;
                    ctx.strokeStyle = isHot ? col.red : col.twig;
                    ctx.lineWidth = isHot ? 2.4 : 1.6;
                    curve(node.x, node.y, leaf.x, ly, lp, !side.wide);
                    if (lp < 1) return;
                    var pop = prog(age, start + LEAF, 0.25);
                    var b = leaf.box;
                    ctx.save();
                    ctx.globalAlpha *= pop;
                    ctx.translate(0, (1 - pop) * 4);
                    ctx.shadowColor = col.dark ? 'rgba(0,0,0,0.45)' : 'rgba(35,38,47,0.08)';
                    ctx.shadowBlur = 10;
                    ctx.shadowOffsetY = 3;
                    pill(b.l, ly - 14, b.w, 28, 14);
                    ctx.fillStyle = isHot ? col.red : leaf.first ? col.redSoft : col.surface;
                    ctx.fill();
                    ctx.shadowColor = 'transparent';
                    if (!isHot && !leaf.first) {
                        ctx.strokeStyle = col.line;
                        ctx.lineWidth = 1;
                        ctx.stroke();
                    }
                    ctx.font = (leaf.first ? '700 ' : '500 ') + fs + 'px ' + family;
                    ctx.fillStyle = isHot ? '#FFFFFF' : leaf.first ? col.red : col.text;
                    ctx.fillText(fit(leaf.text, b.w - 26), b.l + b.w / 2, ly + 1);
                    ctx.restore();
                    ctx.fillStyle = isHot ? col.red : col.muted;
                    ctx.beginPath();
                    ctx.arc(leaf.x, ly, 3, 0, Math.PI * 2);
                    ctx.fill();
                });
            });

            side.nodes.forEach(function (node) {
                var p = prog(age, GROW * 0.8, 0.3);
                if (p <= 0) return;
                var r = 15 * p, tab = tabs[node.key];
                ctx.fillStyle = col.surface;
                ctx.beginPath();
                ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = ring[node.key] || col.red;
                ctx.lineWidth = 2.5;
                ctx.stroke();
                if (tab && tab.img && tab.img.complete && tab.img.naturalWidth) {
                    ctx.drawImage(tab.img, node.x - r * 0.6, node.y - r * 0.6, r * 1.2, r * 1.2);
                }
                if (tab && p >= 1) {
                    ctx.font = '600 ' + (fs - 1) + 'px ' + family;
                    ctx.fillStyle = col.muted;
                    if (node.labelSide) {
                        ctx.textAlign = side.dir < 0 ? 'right' : 'left';
                        ctx.fillText(tab.label, node.x + side.dir * 24, node.y + 1);
                        ctx.textAlign = 'center';
                    } else {
                        ctx.fillText(tab.label, node.x, node.y + (node.labelBelow ? 28 : -28));
                    }
                }
            });

            ctx.fillStyle = col.red;
            ctx.beginPath();
            ctx.arc(side.edge, side.y, 5, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }

    var running = false, last = 0, clockAcc = 0;

    function frame(now) {
        if (!running) return;
        var dt = Math.min(0.05, (now - last) / 1000 || 0);
        last = now;
        clockAcc += dt;
        draw(clockAcc);
        requestAnimationFrame(frame);
    }

    function boot() {
        build();
        if (reduce) {
            draw(0);
        } else {
            new IntersectionObserver(function (entries) {
                var on = entries[0].isIntersecting;
                if (on && !running) {
                    running = true;
                    last = performance.now();
                    requestAnimationFrame(frame);
                } else if (!on) {
                    running = false;
                }
            }).observe(hero);
        }
        host.classList.add('is-ready');
    }

    var resizeTimer = null;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            build();
            if (reduce) draw(0);
        }, 200);
    });

    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(function () {
        if (document.readyState === 'complete') boot();
        else window.addEventListener('load', boot, {once: true});
    });
})();
