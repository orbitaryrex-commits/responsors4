// ==========================================
// SPATIAL LAYER: pointer depth and screen transitions
// ==========================================
(function () {
    'use strict';
    const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const hasPointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const TILTABLE = '.listing, .role, .person, .stat';
    const root = document.documentElement;
    let near = null, last = null, queued = false;

    function release() {
        if (!near) return;
        near.classList.remove('is-near');
        ['--rx', '--ry', '--mx', '--my'].forEach(p => near.style.removeProperty(p));
        near = null;
    }

    function update() {
        queued = false;
        const e = last;
        root.style.setProperty('--px', (e.clientX / window.innerWidth - .5).toFixed(3));
        root.style.setProperty('--py', (e.clientY / window.innerHeight - .5).toFixed(3));
        const el = e.target.closest ? e.target.closest(TILTABLE) : null;
        if (el !== near) release();
        if (!el) return;
        near = el;
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.classList.add('is-near');
        el.style.setProperty('--rx', ((.5 - y) * 6).toFixed(2) + 'deg');
        el.style.setProperty('--ry', ((x - .5) * 8).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    }

    document.addEventListener('pointermove', e => {
        if (!motionOk.matches || !hasPointer.matches) return;
        last = e;
        if (!queued) { queued = true; requestAnimationFrame(update); }
    }, { passive: true });
    root.addEventListener('pointerleave', release);

    // only real navigation animates; the minute-by-minute refresh stays still
    const go = window.navigateTo;
    let timer;
    window.navigateTo = function (view, tab) {
        go(view, tab);
        const main = document.getElementById('app-root');
        main.classList.remove('arriving');
        void main.offsetWidth;
        main.classList.add('arriving');
        clearTimeout(timer);
        timer = setTimeout(() => main.classList.remove('arriving'), 600);
    };
})();

// Animated background. Each row: left %, top %, width px, tilt deg, opacity, seconds, pointer depth px
(function () {
    'use strict';
    const shapes = [
        [4, 12, 230, -24, .55, 17, -22],
        [72, 6, 320, 18, .4, 23, -40],
        [84, 58, 190, -38, .6, 14, -60],
        [10, 70, 340, 14, .38, 27, -34],
        [46, 82, 150, -12, .55, 12, -70],
        [40, 28, 90, 32, .45, 10, -16],
        [60, 44, 120, -30, .25, 19, -10]
    ];
    const sky = document.createElement('div');
    sky.className = 'sky';
    sky.setAttribute('aria-hidden', 'true');
    sky.innerHTML = '<b class="beam"></b><b class="beam"></b>' + shapes.map(([x, y, w, r, o, t, d], i) =>
        `<span class="drift" style="--x:${x}%;--y:${y}%;--w:clamp(${Math.round(w * .55)}px,${(w / 12.8).toFixed(1)}vw,${w}px);--d:${d}px"><i style="--r:${r}deg;--o:${o};--t:${t}s;--delay:-${i * 3}s"></i></span>`).join('');
    document.body.prepend(sky);
})();

// Cursor effects: a following light, a trail of small capsules, a ripple on click
(function () {
    'use strict';
    const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const glow = document.createElement('div');
    glow.className = 'glow';
    const canvas = document.createElement('canvas');
    canvas.className = 'trail';
    [glow, canvas].forEach(el => el.setAttribute('aria-hidden', 'true'));
    document.body.prepend(glow);
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const colors = ['255,138,61', '255,192,138', '251,238,221'];
    let bits = [], rings = [], target = null, pos = null, prev = null, frame = 0, then = 0, w = 0, h = 0;

    function size() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth; h = window.innerHeight;
        canvas.width = w * ratio; canvas.height = h * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function draw(now) {
        const step = Math.min((now - then) / 16.7, 3) || 1;
        then = now;
        ctx.clearRect(0, 0, w, h);
        if (target) {
            const ease = 1 - Math.pow(.86, step);
            pos.x += (target.x - pos.x) * ease; pos.y += (target.y - pos.y) * ease;
            glow.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
        }
        bits = bits.filter(b => (b.life -= .018 * step) > 0);
        bits.forEach(b => {
            b.x += b.vx * step; b.y += b.vy * step; b.vy -= .012 * step;
            const long = b.s * 2.4 * b.life, thick = b.s * b.life;
            ctx.save();
            ctx.translate(b.x, b.y); ctx.rotate(b.a);
            ctx.strokeStyle = `rgba(${b.c},${(b.life * .75).toFixed(3)})`;
            ctx.lineWidth = thick; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-long / 2, 0); ctx.lineTo(long / 2, 0); ctx.stroke();
            ctx.restore();
        });
        rings = rings.filter(r => (r.life -= .028 * step) > 0);
        rings.forEach(r => {
            ctx.strokeStyle = `rgba(255,138,61,${(r.life * .7).toFixed(3)})`;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(r.x, r.y, 8 + (1 - r.life) * 55, 0, Math.PI * 2); ctx.stroke();
        });
        const moving = target && Math.hypot(target.x - pos.x, target.y - pos.y) > .5;
        // the loop sleeps when nothing is moving
        frame = bits.length || rings.length || moving ? requestAnimationFrame(draw) : 0;
    }
    const wake = () => { if (!frame) { then = performance.now(); frame = requestAnimationFrame(draw); } };

    document.addEventListener('pointermove', e => {
        if (!motionOk.matches || e.pointerType === 'touch') return;
        target = { x: e.clientX, y: e.clientY };
        if (!pos) pos = { ...target };
        glow.classList.add('on');
        const dx = prev ? target.x - prev.x : 0, dy = prev ? target.y - prev.y : 0;
        if (!prev || Math.hypot(dx, dy) > 14) {
            bits.push({ x: target.x + (Math.random() - .5) * 12, y: target.y + (Math.random() - .5) * 12,
                vx: (Math.random() - .5) * .9, vy: (Math.random() - .5) * .9, a: Math.atan2(dy, dx),
                s: 5 + Math.random() * 5, c: colors[Math.floor(Math.random() * colors.length)], life: 1 });
            if (bits.length > 60) bits.shift();
            prev = target;
        }
        wake();
    }, { passive: true });
    document.addEventListener('pointerdown', e => {
        if (!motionOk.matches) return;
        rings.push({ x: e.clientX, y: e.clientY, life: 1 });
        wake();
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { glow.classList.remove('on'); prev = null; });
    motionOk.addEventListener('change', () => { if (!motionOk.matches) { bits = []; rings = []; target = pos = null; glow.classList.remove('on'); wake(); } });
    window.addEventListener('resize', size);
    size();
})();
