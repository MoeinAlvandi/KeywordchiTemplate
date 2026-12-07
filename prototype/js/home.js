// KeywordChi Redesign Visual Prototype (Phase 1) - Homepage Interactions
// Handles: 8-platform hero preview & search console feedback, KPI countUp, platform & use-case tabs,
// GSAP pipeline reveal, subscription period switch, newsletter & Xmind modal demo.
(function () {
    'use strict';

    var Ds = window.Ds || {reduce: true, onSee: function (el, fn) { fn(); }, countUp: function () {}};

    function esc(s) {
        var d = document.createElement('div');
        d.textContent = s;
        return d.innerHTML;
    }

    function hash(s) {
        var h = 2166136261;
        for (var i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return Math.abs(h);
    }

    // Initialization runs at the bottom after all data arrays and helpers are defined.

    // ---------- hero: multi-platform live preview & interactive search form ----------
    function initPreview() {
        var box = document.querySelector('.hm-console');
        var rows = box && box.querySelector('[data-hm-rows]');
        if (!rows) return;
        var input = document.getElementById('Search');
        var typeHidden = document.getElementById('k-search-type');
        var form = document.getElementById('formtag');

        var seeds = (box.getAttribute('data-seeds') || 'کفش ورزشی|خرید لپ تاپ|آموزش سئو').split('|');
        var tpl = {
            Google: (box.getAttribute('data-tpl-google') || '').split('|'),
            SearchGPT: (box.getAttribute('data-tpl-gpt') || '').split('|'),
            Digikala: (box.getAttribute('data-tpl-shop') || '').split('|'),
            Basalam: (box.getAttribute('data-tpl-shop') || '').split('|'),
            Torob: (box.getAttribute('data-tpl-shop') || '').split('|'),
            LongTail: (box.getAttribute('data-tpl-longtail') || '').split('|'),
            YouTube: (box.getAttribute('data-tpl-youtube') || '').split('|'),
            Instagram: (box.getAttribute('data-tpl-instagram') || '').split('|')
        };
        var diff = (box.getAttribute('data-diff') || 'آسان|متوسط|رقابتی').split('|');
        var family = 'Google', familyLabel = 'گوگل', word = seeds[0], turn = 0, typed = false, timer = null;

        function phrases(w) {
            var baseList = tpl[family] && tpl[family].length ? tpl[family] : tpl.Google;
            var offset = family === 'Basalam' ? 2 : family === 'Torob' ? 4 : 0;
            var rotated = baseList.slice(offset).concat(baseList.slice(0, offset));
            var list = rotated.map(function (t) { return t.replace('{0}', w); });
            return [w].concat(list).slice(0, 5);
        }

        function highlight(text, w) {
            var at = text.indexOf(w);
            if (at < 0 || !w) return esc(text);
            return esc(text.slice(0, at)) + '<mark>' + esc(w) + '</mark>' + esc(text.slice(at + w.length));
        }

        function render() {
            var list = phrases(word).map(function (p, i) {
                var h = hash(p + family);
                var volume = Math.round((i === 0 ? 18000 + h % 54000 : 800 + h % 19000) / 10) * 10;
                return {text: p, volume: volume, level: i === 0 ? 2 : h % 3};
            }).sort(function (a, b) { return b.volume - a.volume; });
            var max = list[0].volume;
            rows.innerHTML = list.map(function (r, i) {
                var cls = ['is-easy', 'is-medium', 'is-hard'][r.level];
                return '<div class="ds-tr" style="animation-delay:' + (i * 70) + 'ms">' +
                    '<span class="hm-kw" dir="auto">' + highlight(r.text, word) + '</span>' +
                    '<span class="ds-bar"><i style="--v:' + Math.max(8, Math.round(r.volume / max * 100)) + '"></i><b>' + r.volume.toLocaleString('en-US') + '</b></span>' +
                    '<span class="hm-diff ' + cls + '">' + esc(diff[r.level] || '') + '</span></div>';
            }).join('');
        }

        function cycle() {
            clearTimeout(timer);
            if (typed || Ds.reduce) return;
            timer = setTimeout(function () {
                turn = (turn + 1) % seeds.length;
                word = seeds[turn];
                render();
                cycle();
            }, 4500);
        }

        if (input) {
            var wait = null;
            input.addEventListener('input', function () {
                clearTimeout(wait);
                wait = setTimeout(function () {
                    var v = input.value.trim();
                    if (v.length > 40) v = v.slice(0, 40);
                    typed = !!v;
                    word = v || seeds[turn];
                    render();
                    cycle();
                }, 220);
            });
        }

        box.querySelectorAll('.hm-tabs li[data-search-type]').forEach(function (li) {
            function selectTab(e, shouldNotify) {
                if (e && e.type === 'click') e.preventDefault();
                var f = li.getAttribute('data-search-type');
                if (!tpl[f]) return;
                family = f;
                familyLabel = li.textContent.trim();
                if (typeHidden && li.dataset.code) typeHidden.value = li.dataset.code;
                box.querySelectorAll('.hm-tabs .nav-link').forEach(function (a) {
                    var on = a.parentNode === li;
                    a.classList.toggle('is-on', on);
                    a.classList.toggle('active', on);
                    a.setAttribute('aria-selected', on ? 'true' : 'false');
                });
                render();
                if (shouldNotify && window.AjbSay) {
                    AjbSay.toast('پلتفرم پیش‌نمایش روی «' + familyLabel + '» تنظیم شد.', 'info');
                }
            }
            li.addEventListener('mouseenter', function (e) { selectTab(e, false); });
            li.addEventListener('focusin', function (e) { selectTab(e, false); });
            li.querySelector('a').addEventListener('click', function (e) { selectTab(e, true); });
        });

        // Clicking a trending ticker word fills the console in prototype mode
        document.querySelectorAll('[data-hm-seed-word]').forEach(function (a) {
            a.addEventListener('click', function (e) {
                e.preventDefault();
                var w = a.getAttribute('data-hm-seed-word');
                if (!w || !input) return;
                input.value = w;
                typed = true;
                word = w;
                render();
                input.focus();
                window.dispatchEvent(new CustomEvent('hm-tree:need', {detail: {word: w, typed: true}}));
                if (window.AjbSay) AjbSay.toast('پیش‌نمایش کلمه «' + w + '» در کنسول به‌روزرسانی شد.', 'info');
            });
        });

        if (form) {
            form.addEventListener('submit', function (e) {
                e.preventDefault();
                var q = input ? input.value.trim() : '';
                if (!q) {
                    if (window.AjbSay) AjbSay.warning('برای مشاهده نمونه خروجی، یک کلمه کلیدی یا نام محصول وارد کنید.', 'نمونه اولیه جستجو');
                    if (input) input.focus();
                    return;
                }
                typed = true;
                word = q;
                render();
                window.dispatchEvent(new CustomEvent('hm-tree:need', {detail: {word: q, typed: true}}));
                if (window.AjbSay) {
                    AjbSay.info(
                        'پیش‌نمایش بصری برای عبارت «' + q + '» در پلتفرم «' + familyLabel + '» نمایش داده شد. در نسخه نهایی، این فرم به اکشن SearchMng/Search متصل می‌شود.',
                        'شبیه‌سازی جستجو در نمونه اولیه'
                    );
                }
            });
        }

        render();
        cycle();
    }

    // ---------- KPI count-up ----------
    function initKpis() {
        var nums = document.querySelectorAll('[data-hm-count]');
        if (!nums.length) return;
        nums.forEach(function (b) { if (!Ds.reduce) b.textContent = '0'; });
        Ds.onSee(nums[0].closest('.hm-kpis'), function () {
            nums.forEach(function (b, i) {
                setTimeout(function () { Ds.countUp(b, parseFloat(b.getAttribute('data-hm-count'))); }, i * 120);
            });
        }, 5);
    }

    // ---------- interactive robot presenter for section 03 (unified 5-tab card + fixed robot) ----------
    function initUseCasePresenter() {
        var wrap = document.querySelector('.hm-uses-showcase');
        if (!wrap) return;
        var tabs = [].slice.call(wrap.querySelectorAll('[data-hm-use]'));
        var panels = [].slice.call(wrap.querySelectorAll('[data-hm-use-panel]'));
        var actorEl = wrap.querySelector('[data-hm-use-actor]');
        var bubble = wrap.querySelector('[data-hm-use-bubble]');
        var prevBtn = wrap.querySelector('[data-hm-use-prev]');
        var nextBtn = wrap.querySelector('[data-hm-use-next]');
        var replayBtn = wrap.querySelector('[data-hm-use-replay]');
        var dots = [].slice.call(wrap.querySelectorAll('[data-hm-use-dot]'));

        var MOUTH = {
            'point-right': 'point-right-talk',
            happy: 'talk',
            cheer: 'talk'
        };
        var bot = (window.AjebhomActor && actorEl)
            ? AjebhomActor(actorEl, {
                src: 'prototype/bot/640/',
                poses: ['normal', 'happy', 'talk', 'point-right', 'point-right-talk', 'cheer', 'wink']
            })
            : null;

        var current = 0;
        var talkTimer = null;
        var endTimer = null;

        function stopTalking() {
            clearInterval(talkTimer);
            clearTimeout(endTimer);
            if (actorEl) actorEl.classList.remove('is-talking');
        }

        function speak(basePose, text) {
            if (bubble && text) {
                bubble.textContent = text;
                bubble.classList.remove('is-pop');
                void bubble.offsetWidth;
                bubble.classList.add('is-pop');
            }
            if (!bot) return;
            stopTalking();
            var mouthPose = MOUTH[basePose] || 'talk';
            bot.show(basePose);
            if (Ds.reduce) return;

            if (actorEl) actorEl.classList.add('is-talking');
            var open = false;
            talkTimer = setInterval(function () {
                open = !open;
                bot.show(open ? mouthPose : basePose);
            }, 160);
            var dur = Math.min(3000, 1200 + (text ? text.length * 16 : 600));
            endTimer = setTimeout(function () {
                stopTalking();
                bot.show(basePose === 'cheer' ? 'cheer' : basePose);
            }, dur);
        }

        function select(idx, shouldSpeak) {
            if (!tabs.length) return;
            current = ((idx % tabs.length) + tabs.length) % tabs.length;
            var activeTab = tabs[current];
            var key = activeTab.getAttribute('data-hm-use');

            tabs.forEach(function (t, i) {
                var on = i === current;
                t.classList.toggle('is-on', on);
                t.setAttribute('aria-selected', on ? 'true' : 'false');
            });
            panels.forEach(function (p) {
                var show = p.getAttribute('data-hm-use-panel') === key;
                p.hidden = !show;
            });
            dots.forEach(function (d, i) {
                d.classList.toggle('is-on', i === current);
            });

            var pose = activeTab.getAttribute('data-pose') || 'point-right';
            var say = activeTab.getAttribute('data-say') || '';
            if (shouldSpeak) {
                speak(pose, say);
            } else if (bubble && say) {
                bubble.textContent = say;
                if (bot) bot.show(pose);
            }
        }

        tabs.forEach(function (tab, i) {
            tab.addEventListener('click', function () {
                select(i, true);
                if (window.innerWidth <= 1199 && tab.scrollIntoView) {
                    tab.scrollIntoView({behavior: Ds.reduce ? 'auto' : 'smooth', inline: 'center', block: 'nearest'});
                }
            });
        });

        dots.forEach(function (dot, i) {
            dot.addEventListener('click', function () { select(i, true); });
        });

        if (prevBtn) prevBtn.addEventListener('click', function () { select(current - 1, true); });
        if (nextBtn) nextBtn.addEventListener('click', function () { select(current + 1, true); });
        if (replayBtn) {
            replayBtn.addEventListener('click', function () {
                var t = tabs[current];
                speak(t.getAttribute('data-pose') || 'point-right', t.getAttribute('data-say') || '');
            });
        }

        if (actorEl) {
            var react = function () {
                if (!bot) return;
                stopTalking();
                bot.show('wink');
                setTimeout(function () { select(current + 1, true); }, Ds.reduce ? 0 : 420);
            };
            actorEl.addEventListener('click', react);
            actorEl.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    react();
                }
            });
        }

        Ds.onSee(wrap, function () {
            select(0, true);
        }, 12);
    }
    function initTabs(tabSel, panelSel, tabAttr, panelAttr) {
        var tabs = document.querySelectorAll(tabSel);
        var panels = document.querySelectorAll(panelSel);
        tabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
                var key = tab.getAttribute(tabAttr);
                tabs.forEach(function (t) {
                    var on = t === tab;
                    t.classList.toggle('is-on', on);
                    t.setAttribute('aria-selected', on ? 'true' : 'false');
                });
                panels.forEach(function (p) { p.hidden = p.getAttribute(panelAttr) !== key; });
            });
        });
    }

    // ---------- 3-step pipeline animation ----------
    function initPipeline() {
        var list = document.querySelector('[data-hm-pipeline]');
        if (!list) return;
        var steps = list.querySelectorAll('li');
        if (Ds.reduce || !window.gsap) {
            list.style.setProperty('--k', 1);
            steps.forEach(function (s) { s.classList.add('is-on'); });
            return;
        }
        Ds.onSee(list, function () {
            var tl = gsap.timeline({delay: 0.2});
            steps.forEach(function (s, i) {
                tl.call(function () { s.classList.add('is-on'); });
                if (i < steps.length - 1) tl.to(list, {'--k': (i + 1) / (steps.length - 1), duration: 0.6, ease: 'power1.inOut'});
            });
        }, 20);
    }

    // ---------- Service Explorer and subscription period switch ----------
    var KC_PRICING_SERVICES = [
        {
            key: 'keyword-research',
            title: 'تحقیق کلمات کلیدی',
            icon: 'fas fa-search',
            tone: 'is-sub',
            badges: [
                { text: 'اشتراک ماهانه', tone: 'is-sub' },
                { text: 'حجم و سختی از کیف پول', tone: 'is-wallet' }
            ],
            description: 'با ابزار تحقیق کلمات کلیدی کیوردچی می‌توانید بدون محدودیت تعداد جستجو، کلمات کلیدی مرتبط با کسب‌وکار خود را پیدا کنید، آن‌ها را بررسی کنید و خروجی اکسل دریافت کنید.',
            costTitle: 'نحوه محاسبه هزینه',
            costSummary: 'با تهیه اشتراک تحقیق کلمات کلیدی، جستجو نامحدود می‌شود؛ اما نامحدود بودن جستجو به معنی رایگان بودن اطلاعات تکمیلی کلمات نیست.',
            splitPills: [
                { tone: 'is-sub', label: 'اشتراک:', text: 'جستجوی نامحدود + اکسل + MCP' },
                { tone: 'is-wallet', label: 'کیف پول:', text: 'استعلام حجم جستجو (Search Volume) و سختی کلمه (KD) به‌ازای هر درخواست' }
            ],
            notes: [
                'امکان جستجو بدون محدودیت تعداد با اشتراک فعال',
                'محدودیت استفاده: حداکثر ۳ جستجو در دقیقه، ۳۰ جستجو در ساعت و ۳۰۰ جستجو در روز',
                'امکان دریافت خروجی اکسل کامل و استفاده از MCP برای اتصال به ابزارهای هوش مصنوعی'
            ],
            gift: 'بسته‌های اشتراک شامل ۱۰۰,۰۰۰ تا ۵۰۰,۰۰۰ تومان شارژ هدیه کیف پول برای استعلام حجم جستجو و سختی کلمه هستند.',
            guideUrl: '',
            guidePlaceholder: 'صفحه راهنمای کامل سرویس تحقیق کلمات کلیدی به‌زودی متصل می‌شود (Placeholder قابل تنظیم).'
        },
        {
            key: 'ai-content',
            title: 'تولید محتوا و مقاله با هوش مصنوعی',
            icon: 'fas fa-pen-nib',
            tone: 'is-credit',
            badges: [
                { text: 'سیستم اعتباری', tone: 'is-credit' },
                { text: 'مستقل از اشتراک جستجو', tone: 'is-sub' }
            ],
            description: 'با سیستم تولید محتوای هوشمند کیوردچی می‌توانید بر اساس کلمات کلیدی و ساختار محتوایی موردنظر خود، مقاله‌های سئو شده تولید کنید.',
            costTitle: 'نحوه محاسبه هزینه',
            priceHighlight: 'شروع بسته‌ها از 300,000 تومان',
            priceMeta: 'بسته‌های ۱۰، ۱۰۰ و ۲۰۰ تایی (پکیج ۲۰۰تایی: 4,500,000 تومان)',
            costSummary: 'خرید اعتبار تولید مقاله کاملاً مستقل از اشتراک تحقیق کلمات کلیدی است و هر اعتبار معادل تولید یک مقاله (حداکثر ۱۰۰۰ کلمه) خواهد بود.',
            creditFlow: ['۱ اعتبار مقاله', '۱ مقاله سئو AI', 'یا ۱ سناریوی اینستاگرام'],
            notes: [
                'امکان خرید اعتبار در بسته‌های ۱۰، ۱۰۰ و ۲۰۰ تایی بدون نیاز به اشتراک تحقیق کلمه',
                'امکان بازتولید رایگان محتوا و تولید تصویر با هوش مصنوعی برای مقاله‌ها',
                'اعتبار مقاله می‌تواند برای تولید سناریوی اینستاگرام نیز استفاده شود'
            ],
            gift: 'بسته‌های اشتراک تحقیق کلمه شامل ۲ تا ۷۵ اعتبار هدیه مقاله هستند.',
            guideUrl: '',
            guidePlaceholder: 'صفحه جزئیات تولید محتوای AI (مسیر فعلی سرویس: /CGAi) در نسخه نهایی به اینجا لینک می‌شود.'
        },
        {
            key: 'instagram-scenario',
            title: 'تولید سناریوی اینستاگرام',
            icon: 'fas fa-film',
            tone: 'is-credit',
            badges: [
                { text: 'مصرف از اعتبار مقاله', tone: 'is-credit' },
                { text: 'بدون نیاز به اشتراک جستجو', tone: 'is-sub' }
            ],
            description: 'با استفاده از هوش مصنوعی کیوردچی می‌توانید برای تولید محتوای اینستاگرامی، سناریوهای آماده و ساختاریافته تولید کنید.',
            costTitle: 'نحوه محاسبه هزینه و ارتباط با اعتبار مقاله',
            costSummary: 'تولید هر سناریوی اینستاگرام یک اعتبار از موجودی «اعتبار مقاله» مصرف می‌کند و نیازی به خرید اشتراک جداگانه ندارد.',
            creditFlow: ['موجودی اعتبار مقاله شما', '۱ اعتبار = ۱ سناریوی اینستاگرام', 'بدون هزینه اشتراک اضافه'],
            notes: [
                'تولید هر سناریوی اینستاگرام دقیقاً ۱ اعتبار از موجودی اعتبار مقاله کسر می‌کند',
                'برای استفاده از این سرویس نیازی به خرید اشتراک مستقل تحقیق کلمات کلیدی نیست',
                'سناریوها با ساختار آماده تولید محتوا و اجرا در ریلز/استوری ارائه می‌شوند'
            ],
            gift: 'اعتبارهای هدیه مقاله در بسته‌های اشتراک به‌طور کامل برای تولید سناریوی اینستاگرام هم قابل استفاده هستند.',
            guideUrl: '',
            guidePlaceholder: 'صفحه راهنمای سناریوی اینستاگرام به‌زودی طراحی و به این دکمه متصل می‌شود (Placeholder قابل تنظیم).'
        },
        {
            key: 'mindmap',
            title: 'نقشه محتوا و خوشه‌بندی کلمات کلیدی',
            icon: 'fas fa-project-diagram',
            tone: 'is-standalone',
            badges: [
                { text: 'سرویس مستقل', tone: 'is-sub' }
            ],
            description: 'با استفاده از ابزار نقشه محتوا، کلمات کلیدی را به‌صورت ساختاریافته و در قالب نقشه ذهنی دریافت کنید. این ابزار به شما کمک می‌کند ارتباط موضوعات، کلمات کلیدی و خوشه‌های محتوایی را بهتر شناسایی کنید.',
            costTitle: 'نحوه محاسبه هزینه',
            priceHighlight: '1,500,000 تومان',
            priceMeta: 'پرداخت مستقل پروژه‌ای',
            costSummary: 'این سرویس مستقل از اشتراک تحقیق کلمات کلیدی است و بدون نیاز به اشتراک ماهانه قابل سفارش است.',
            notes: [
                'خروجی کامل در قالب نقشه ذهنی ساختاریافته (فایل Xmind و گراف تعاملی در پنل)',
                'کمک به چیدمان خوشه‌های محتوایی (Pillar & Cluster) و ساختار لینک‌سازی داخلی',
                'مستقل از اشتراک تحقیق کلمات کلیدی و ابزارهای اعتباری'
            ],
            gift: null,
            guideUrl: '',
            guidePlaceholder: 'صفحه معرفی کامل نقشه محتوا (مسیر پنل: /rcsseo و /samplercs) به‌زودی به صورت عمومی متصل می‌شود.'
        },
        {
            key: 'linkwatch',
            title: 'تحلیل بک‌لینک و لینک‌واچ',
            icon: 'fas fa-link',
            tone: 'is-credit',
            badges: [
                { text: 'اعتبار اختصاصی لینک‌واچ', tone: 'is-credit' }
            ],
            description: 'با استفاده از لینک‌واچ می‌توانید گزارش‌های مرتبط با بک‌لینک و وضعیت لینک‌های سایت را دریافت و بررسی کنید.',
            costTitle: 'نحوه محاسبه هزینه',
            priceHighlight: '15,000 تومان / هر اعتبار',
            priceMeta: 'هر اعتبار = یک گزارش کامل بک‌لینک',
            costSummary: 'اعتبار لینک‌واچ به‌صورت تک‌موردی و بدون اشتراک ماهانه تهیه می‌شود و از اعتبار مقاله کاملاً جداست.',
            notes: [
                'هر اعتبار معادل دریافت یک گزارش کامل تحلیل بک‌لینک یک دامنه یا صفحه است',
                'بررسی بک‌لینک‌ها، دامنه‌های ارجاع‌دهنده، انکرتکست، لینک‌های سمی (۶ فاکتور) و شکاف رقبا',
                'اعتبار لینک‌واچ از اعتبار مقاله جداست و بدون تاریخ انقضا در حساب شما می‌ماند'
            ],
            gift: 'بسته‌های اشتراک تحقیق کلمه شامل ۱ تا ۱۵ اعتبار هدیه لینک‌واچ هستند.',
            guideUrl: '',
            guidePlaceholder: 'صفحه راهنمای کامل لینک‌واچ (مسیر فعلی: /linkwatch) در نسخه نهایی به این دکمه متصل می‌شود.'
        },
        {
            key: 'brand-monitor',
            title: 'پایش برند در هوش مصنوعی',
            icon: 'fas fa-robot',
            tone: 'is-standalone',
            badges: [
                { text: 'سرویس مستقل (GEO)', tone: 'is-sub' }
            ],
            description: 'ابزار مستقل AI برند مانیتور (GEO) وضعیت حضور، سهم دیده‌شدن و جایگاه برند شما را در پاسخ‌های ChatGPT و Google Gemini نسبت به رقبای حوزه بررسی می‌کند.',
            costTitle: 'نحوه محاسبه هزینه',
            priceHighlight: '4,900,000 تومان',
            priceMeta: 'بهای پایه 10,000,000 تومان با ۵۱٪ تخفیف — پرداخت موردی بدون اشتراک',
            costSummary: 'این سرویس به‌صورت مستقل و با پرداخت به‌ازای هر تحلیل ارائه می‌شود و نیازی به اشتراک ماهانه ندارد.',
            notes: [
                'ارسال پرسش‌های واقعی کاربران بازار هدف به هر دو موتور ChatGPT و Google Gemini',
                'محاسبه امتیاز دیده‌شدن برند، سهم صدا در پاسخ‌ها و جدول مقایسه با رقبا',
                'شناسایی پرسش‌هایی که رقیب معرفی می‌شود ولی نام برند شما غایب است'
            ],
            gift: null,
            guideUrl: '',
            guidePlaceholder: 'صفحه معرفی AI برند مانیتور (مسیر فعلی: /aibrandmonitor و /aibrandmonitor/sample) در نسخه نهایی متصل می‌شود.'
        }
    ];

    function renderServicePanel(svc) {
        var html = [];
        html.push('<div class="kc-exp-head"><div class="kc-exp-title-wrap">');
        html.push('<span class="kc-exp-panel-icon ' + esc(svc.tone) + '" aria-hidden="true"><i class="' + esc(svc.icon) + '"></i></span>');
        html.push('<div class="kc-exp-title-group"><h3 class="kc-exp-title">' + esc(svc.title) + '</h3>');
        html.push('<div class="kc-exp-meta">');
        svc.badges.forEach(function (b, idx) {
            if (idx > 0) html.push('<span class="kc-exp-sep" aria-hidden="true">·</span>');
            html.push('<span class="kc-exp-tag ' + esc(b.tone) + '">' + esc(b.text) + '</span>');
        });
        html.push('</div></div></div></div>');

        html.push('<p class="kc-exp-desc">' + esc(svc.description) + '</p>');

        html.push('<div class="kc-exp-section">');
        html.push('<h4 class="kc-exp-sec-label">' + esc(svc.costTitle) + '</h4>');
        if (svc.priceHighlight) {
            html.push('<div class="kc-exp-price-row">');
            html.push('<span class="kc-exp-price-tag ds-num" dir="ltr">' + esc(svc.priceHighlight) + '</span>');
            if (svc.priceMeta) html.push('<span class="kc-exp-price-meta">' + esc(svc.priceMeta) + '</span>');
            html.push('</div>');
        }
        html.push('<p class="kc-exp-cost-main">' + esc(svc.costSummary) + '</p>');

        if (svc.splitPills && svc.splitPills.length) {
            html.push('<dl class="kc-exp-split-list">');
            svc.splitPills.forEach(function (sp) {
                html.push('<div class="kc-split-row ' + esc(sp.tone) + '"><dt>' + esc(sp.label.replace(/:$/, '')) + '</dt><dd>' + esc(sp.text) + '</dd></div>');
            });
            html.push('</dl>');
        }

        if (svc.creditFlow && svc.creditFlow.length) {
            html.push('<p class="kc-credit-line" aria-label="رابطه مصرف اعتبار">');
            svc.creditFlow.forEach(function (node, idx) {
                html.push('<span' + (idx === 0 ? ' class="is-source"' : '') + '>' + esc(node) + '</span>');
                if (idx < svc.creditFlow.length - 1) {
                    html.push('<span class="kc-credit-op" aria-hidden="true">←</span>');
                }
            });
            html.push('</p>');
        }
        html.push('</div>');

        html.push('<div class="kc-exp-section kc-exp-notes"><h4 class="kc-exp-sec-label">نکات و محدودیت‌ها</h4><ul>');
        svc.notes.forEach(function (n) {
            html.push('<li>' + esc(n) + '</li>');
        });
        html.push('</ul></div>');

        if (svc.gift) {
            html.push('<p class="kc-exp-gift-line"><strong>هدیه در بسته‌ها:</strong> ' + esc(svc.gift) + '</p>');
        }

        var href = svc.guideUrl ? esc(svc.guideUrl) : '#kcServiceExplorer';
        var infoAttr = svc.guideUrl ? '' : ' data-kc-title="' + esc('راهنمای ' + svc.title) + '" data-kc-info="' + esc(svc.guidePlaceholder) + '"';
        html.push('<div class="kc-exp-foot">');
        html.push('<a class="kc-exp-guide-link" href="' + href + '" data-service-guide="' + esc(svc.key) + '"' + infoAttr + '>مشاهده راهنمای کامل این سرویس ←</a>');
        html.push('<a class="kc-exp-plans-jump" href="#kcPricingPlans">مشاهده بسته‌های اشتراک <i class="fas fa-arrow-up" aria-hidden="true"></i></a>');
        html.push('</div>');
        return html.join('');
    }

    function initServiceExplorer() {
        var root = document.getElementById('kcServiceExplorer');
        var panel = document.getElementById('kcServicePanel');
        if (!root || !panel) return;

        var tabs = Array.from(root.querySelectorAll('[data-service-key]'));
        var tablist = root.querySelector('[role="tablist"]');
        var mobileTabs = window.matchMedia('(max-width: 767.98px)');
        function updateOrientation() {
            tablist.setAttribute('aria-orientation', mobileTabs.matches ? 'horizontal' : 'vertical');
        }
        updateOrientation();
        mobileTabs.addEventListener('change', updateOrientation);
        var byKey = {};
        KC_PRICING_SERVICES.forEach(function (s) { byKey[s.key] = s; });

        function selectService(key, animate) {
            var svc = byKey[key];
            if (!svc) return;
            tabs.forEach(function (t) {
                var active = t.getAttribute('data-service-key') === key;
                t.classList.toggle('is-active', active);
                t.setAttribute('aria-selected', active ? 'true' : 'false');
                t.tabIndex = active ? 0 : -1;
                if (active) panel.setAttribute('aria-labelledby', t.id);
            });
            panel.innerHTML = renderServicePanel(svc);
            if (animate) {
                panel.classList.remove('is-animating');
                void panel.offsetWidth;
                panel.classList.add('is-animating');
            }
        }

        tabs.forEach(function (tab, index) {
            tab.id = 'kc-service-' + tab.dataset.serviceKey;
            tab.addEventListener('click', function () {
                selectService(tab.getAttribute('data-service-key'), true);
            });
            tab.addEventListener('keydown', function (event) {
                var next = mobileTabs.matches ? 'ArrowLeft' : 'ArrowDown';
                var previous = mobileTabs.matches ? 'ArrowRight' : 'ArrowUp';
                var target;
                switch (event.key) {
                    case 'Home': target = tabs[0]; break;
                    case 'End': target = tabs[tabs.length - 1]; break;
                    case next: target = tabs[(index + 1) % tabs.length]; break;
                    case previous: target = tabs[(index - 1 + tabs.length) % tabs.length]; break;
                    default: return;
                }
                event.preventDefault();
                selectService(target.dataset.serviceKey, false);
                target.focus();
            });
        });

        selectService('keyword-research', false);
    }

    function initHelpTooltips(scope) {
        var tips = Array.from((scope || document).querySelectorAll('.kc-help'));
        if (!tips.length) return;

        function closeAll(except) {
            tips.forEach(function (wrap) {
                if (wrap === except) return;
                wrap.classList.remove('is-open');
                var btn = wrap.querySelector('.kc-help-btn');
                if (btn) btn.setAttribute('aria-expanded', 'false');
            });
        }

        function clampPosition(wrap) {
            var pop = wrap.querySelector('.kc-help-pop');
            if (!pop) return;
            wrap.classList.remove('is-flip-start', 'is-flip-end');
            var rect = pop.getBoundingClientRect();
            if (rect.left < 12) {
                wrap.classList.add('is-flip-end');
            } else if (rect.right > window.innerWidth - 12) {
                wrap.classList.add('is-flip-start');
            }
        }

        tips.forEach(function (wrap) {
            var btn = wrap.querySelector('.kc-help-btn');
            if (!btn) return;
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                var willOpen = !wrap.classList.contains('is-open');
                closeAll(wrap);
                wrap.classList.toggle('is-open', willOpen);
                btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
                if (willOpen) clampPosition(wrap);
            });
            wrap.addEventListener('mouseenter', function () {
                clampPosition(wrap);
            });
            btn.addEventListener('focus', function () {
                clampPosition(wrap);
            });
        });

        document.addEventListener('click', function (e) {
            if (!e.target.closest('.kc-help')) closeAll(null);
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeAll(null);
        });
    }

    function initPricing() {
        initServiceExplorer();

        var pricingSection = document.getElementById('Pricing');
        initHelpTooltips(pricingSection);

        var plans = document.getElementById('kcPricingPlans');
        if (!plans) return;

        var switcher = plans.querySelector('.kc-period-switch');
        if (switcher) {
            var periodContent = plans.querySelectorAll('[data-pricing-months]');
            var status = plans.querySelector('[data-pricing-status]');

            function showPeriod(option) {
                if (!option) return;
                periodContent.forEach(function (item) {
                    item.hidden = item.dataset.pricingMonths !== option.value;
                });
            }

            switcher.addEventListener('change', function (event) {
                showPeriod(event.target);
                if (status && event.target.labels && event.target.labels[0]) {
                    status.textContent = 'قیمت و سهمیه بسته‌ها برای ' + event.target.labels[0].textContent.trim() + ' به‌روز شد.';
                }
            });
            showPeriod(switcher.querySelector('input:checked'));
        }

        var compareBtn = document.getElementById('kcCompareToggle');
        var comparePanel = document.getElementById('kcComparePanel');
        if (compareBtn && comparePanel) {
            compareBtn.addEventListener('click', function () {
                var open = comparePanel.hidden;
                comparePanel.hidden = !open;
                compareBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
                compareBtn.classList.toggle('is-open', open);
            });
        }
    }

    // ---------- prototype feedback for forms & interactive cards ----------
    function initPrototypeActions() {
        var newsForm = document.querySelector('.hm-news-form');
        if (newsForm) {
            newsForm.addEventListener('submit', function (e) {
                e.preventDefault();
                var emailInput = newsForm.querySelector('input[type="email"]');
                var val = emailInput ? emailInput.value.trim() : '';
                if (!val) {
                    if (window.AjbSay) AjbSay.warning('لطفاً نشانی ایمیل معتبر وارد کنید.', 'خبرنامه کیوردچی');
                    return;
                }
                if (window.AjbSay) {
                    AjbSay.success('ایمیل «' + val + '» در حالت پیش‌نمایش ثبت شد. در نسخه نهایی به سرویس خبرنامه متصل می‌شود.', 'عضویت در خبرنامه');
                }
                if (emailInput) emailInput.value = '';
            });
        }

        document.addEventListener('click', function (e) {
            var el = e.target.closest('[data-kc-info]');
            if (!el) return;
            e.preventDefault();
            var title = el.getAttribute('data-kc-title') || 'پیش‌نمایش قابلیت';
            var msg = el.getAttribute('data-kc-info');
            if (!window.AjbSay) return;

            if (el.closest('#Pricing')) {
                document.body.classList.add('kc-pricing-dialog-open');
                AjbSay.info(msg, title).finally(function () {
                    document.body.classList.remove('kc-pricing-dialog-open');
                });
            } else {
                AjbSay.info(msg, title);
            }
        });

        // Reset tour button inside prototype bar
        document.querySelectorAll('[data-kc-tour-reset]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                if (window.AjebhomTour) {
                    window.AjebhomTour.reset();
                    window.AjebhomTour.start();
                }
            });
        });
    }

    initPreview();
    initKpis();
    initTabs('[data-hm-platform]', '[data-hm-platform-panel]', 'data-hm-platform', 'data-hm-platform-panel');
    initUseCasePresenter();
    initPipeline();
    initPricing();
    initPrototypeActions();
})();
