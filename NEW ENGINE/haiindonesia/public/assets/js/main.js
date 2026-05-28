/* =============================================================
   main.js — Vanilla JS interaction layer (no jQuery)
   - Dark mode toggle (persist via localStorage)
   - Offcanvas menu (open/close + backdrop + ESC)
   - Search overlay (open/close + focus)
   - Pills active-state on click
   - Live clock (Asia/Jakarta)
   ============================================================= */

(() => {
    'use strict';

    const $  = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

    // ---------- 1. Theme (light / dark) -----------------------
    const THEME_KEY = 'kabar-theme';
    const root = document.documentElement;

    function applyTheme(theme) {
        root.setAttribute('data-bs-theme', theme);
        $$('[data-theme-toggle]').forEach(btn => {
            btn.setAttribute('aria-pressed', String(theme === 'dark'));
            const sun = btn.querySelector('[data-icon="sun"]');
            const moon = btn.querySelector('[data-icon="moon"]');
            if (sun && moon) {
                sun.style.display  = theme === 'dark' ? 'block' : 'none';
                moon.style.display = theme === 'dark' ? 'none' : 'block';
            }
            btn.setAttribute('aria-label', theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
        });
    }

    function initTheme() {
        const saved = localStorage.getItem(THEME_KEY);
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        applyTheme(saved || (prefersDark ? 'dark' : 'light'));

        $$('[data-theme-toggle]').forEach(btn => {
            btn.addEventListener('click', () => {
                const next = root.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
                localStorage.setItem(THEME_KEY, next);
                applyTheme(next);
            });
        });
    }

    // ---------- 2. Offcanvas menu -----------------------------
    function initOffcanvas() {
        const panel = $('[data-offcanvas]');
        const backdrop = $('[data-offcanvas-backdrop]');
        if (!panel) return;

        const open = () => {
            panel.classList.add('is-open');
            backdrop?.classList.add('is-open');
            panel.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            panel.querySelector('a,button')?.focus();
        };
        const close = () => {
            panel.classList.remove('is-open');
            backdrop?.classList.remove('is-open');
            panel.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        };

        $$('[data-offcanvas-open]').forEach(b => b.addEventListener('click', open));
        $$('[data-offcanvas-close]').forEach(b => b.addEventListener('click', close));
        backdrop?.addEventListener('click', close);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && panel.classList.contains('is-open')) close();
        });
    }

    // ---------- 3. Search overlay -----------------------------
    function initSearchOverlay() {
        const overlay = $('[data-search-overlay]');
        if (!overlay) return;
        const input = overlay.querySelector('input[type="search"]');

        const open = () => {
            overlay.classList.add('is-open');
            overlay.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            setTimeout(() => input?.focus(), 50);
        };
        const close = () => {
            overlay.classList.remove('is-open');
            overlay.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        };

        // Submit overlay search on Enter
        input?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && input.value.trim()) {
                window.location.href = '/search?q=' + encodeURIComponent(input.value.trim());
            }
        });

        $$('[data-search-open]').forEach(b => b.addEventListener('click', open));
        $$('[data-search-close]').forEach(b => b.addEventListener('click', close));
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && overlay.classList.contains('is-open')) close();
            // Slash shortcut (desktop)
            if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
                e.preventDefault();
                open();
            }
        });
    }

    // ---------- 4. Pills active state -------------------------
    function initPills() {
        $$('[data-pill-group]').forEach(group => {
            group.addEventListener('click', (e) => {
                const pill = e.target.closest('.pill');
                if (!pill || !group.contains(pill)) return;
                // biarkan navigasi normal kalau href !== "#"
                if (pill.tagName === 'A' && pill.getAttribute('href') !== '#') return;
                e.preventDefault();
                group.querySelectorAll('.pill').forEach(p => p.classList.remove('is-active'));
                pill.classList.add('is-active');
            });
        });
    }

    // ---------- 5b. Hero carousel ----------------------------
    // Slide structure: <div data-carousel> dengan child .hero-slide
    // (index sama dengan thumbnail di [data-carousel-thumbs])
    function initCarousel() {
        const carousel = $('[data-carousel]');
        if (!carousel) return;
        const slides = $$('.hero-slide', carousel);
        const dots   = $$('[data-carousel-dots] > li', carousel);
        const thumbs = $$('[data-carousel-thumbs] > li');
        const bodies = $$('[data-carousel-body] > [data-slide-body]');
        const prev   = $('[data-carousel-prev]', carousel);
        const next   = $('[data-carousel-next]', carousel);
        if (!slides.length) return;

        let idx = 0;
        let autoplayId = null;

        function go(i) {
            idx = (i + slides.length) % slides.length;
            slides.forEach((s, k) => {
                s.classList.toggle('is-active', k === idx);
                s.setAttribute('aria-hidden', String(k !== idx));
            });
            dots.forEach((d, k) => d.classList.toggle('is-active', k === idx));
            thumbs.forEach((t, k) => t.classList.toggle('is-active', k === idx));
            bodies.forEach((b, k) => {
                b.classList.toggle('is-active', k === idx);
                b.style.display = (k === idx) ? '' : 'none';
            });
        }

        function restartAutoplay() {
            clearInterval(autoplayId);
            autoplayId = setInterval(() => go(idx + 1), 6000);
        }

        prev?.addEventListener('click', () => { go(idx - 1); restartAutoplay(); });
        next?.addEventListener('click', () => { go(idx + 1); restartAutoplay(); });

        dots.forEach((dot, i) => {
            dot.querySelector('button')?.addEventListener('click', () => { go(i); restartAutoplay(); });
        });

        // Thumbnail click → ganti hero (preview); judul-nya di-link terpisah ke artikel.
        thumbs.forEach((th, i) => {
            const btn = th.querySelector('button');
            btn?.addEventListener('click', (e) => {
                e.preventDefault();
                go(i);
                restartAutoplay();
            });
        });

        // Swipe (mobile)
        let touchX = null;
        carousel.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
        carousel.addEventListener('touchend', (e) => {
            if (touchX === null) return;
            const dx = e.changedTouches[0].clientX - touchX;
            if (Math.abs(dx) > 40) { go(idx + (dx < 0 ? 1 : -1)); restartAutoplay(); }
            touchX = null;
        });

        // Pause on hover (desktop)
        carousel.addEventListener('mouseenter', () => clearInterval(autoplayId));
        carousel.addEventListener('mouseleave', restartAutoplay);

        go(0);
        restartAutoplay();
    }

    // ---------- 5. Live clock (Asia/Jakarta) ------------------
    function initClock() {
        const el = $('[data-clock]');
        if (!el) return;
        const tick = () => {
            const now = new Date();
            const fmt = new Intl.DateTimeFormat('id-ID', {
                day: 'numeric', month: 'long', year: 'numeric',
                hour: '2-digit', minute: '2-digit',
                timeZone: 'Asia/Jakarta'
            });
            const parts = fmt.format(now).replace(/\./g, ':');
            el.textContent = parts + ' WIB';
        };
        tick();
        setInterval(tick, 30 * 1000);
    }

    // ---------- 6. Share bar (Web Share API + clipboard) ------
    function initShare() {
        $$('[data-share]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const data = {
                    title: document.title,
                    text: $('meta[name="description"]')?.content || '',
                    url: location.href
                };
                if (navigator.share) {
                    try { await navigator.share(data); } catch (_) {}
                } else if (navigator.clipboard) {
                    await navigator.clipboard.writeText(location.href);
                    btn.querySelector('span').textContent = 'Tersalin!';
                    setTimeout(() => btn.querySelector('span').textContent = 'Bagikan', 1500);
                }
            });
        });
    }

    // ---------- Boot ------------------------------------------
    document.addEventListener('DOMContentLoaded', () => {
        initTheme();
        initOffcanvas();
        initSearchOverlay();
        initPills();
        initCarousel();
        initClock();
        initShare();
    });
})();
