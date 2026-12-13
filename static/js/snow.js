// Very light seasonal snowfall drawn over the page but never in the way: the
// canvas ignores clicks. A few small, faint, slow flakes spread thinly over the
// window, and a low drift of snow lies along the bottom of the screen. Runs
// only from 1 December to 6 January, so it switches itself off after the
// holidays without a new build.
(() => {
    const now = new Date();
    const inSeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
    if (!inSeason || window.top !== window) return;

    // --- Snow lying along the bottom of the screen (static) ---
    const DRIFT_HEIGHT = 22;   // svg height; the drift itself is mostly 5-12px

    const rand = (min, max) => min + Math.random() * (max - min);
    const drift = document.createElement('div');
    drift.setAttribute('aria-hidden', 'true');
    drift.style.cssText = `position:fixed;left:0;right:0;bottom:0;height:${DRIFT_HEIGHT}px;pointer-events:none;z-index:8999;` +
        'filter:drop-shadow(0 -1px 1px rgba(70,100,135,0.3)) drop-shadow(0 0 0.6px rgba(110,140,170,0.5));';
    // Long gentle rises and dips with smaller lumps on top, and a couple of
    // deeper mounds banked up in places.
    const waves = [[rand(300, 520), 2.2], [rand(110, 180), 1.4], [rand(36, 60), 0.7]]
        .map(([length, amp]) => ({ length, amp, phase: rand(0, Math.PI * 2) }));
    const mounds = [{ at: rand(0.02, 0.12), height: rand(5, 8), spread: rand(40, 70) },
                    { at: rand(0.45, 0.7), height: rand(3, 6), spread: rand(50, 90) },
                    { at: rand(0.88, 0.99), height: rand(5, 9), spread: rand(40, 70) }];

    function drawDrift() {
        const width = window.innerWidth;
        let d = `M0 ${DRIFT_HEIGHT}`;
        let previous = null;
        for (let x = 0; x <= width + 5; x += 5) {
            let depth = 6.5;
            waves.forEach(w => { depth += w.amp * Math.sin((2 * Math.PI * x) / w.length + w.phase); });
            mounds.forEach(m => { depth += m.height * Math.exp(-(((x - m.at * width) / m.spread) ** 2)); });
            const point = [x, DRIFT_HEIGHT - Math.min(DRIFT_HEIGHT - 2, depth)];
            d += previous ? ` Q${previous[0]} ${previous[1].toFixed(1)} ${((previous[0] + x) / 2).toFixed(1)} ${((previous[1] + point[1]) / 2).toFixed(1)}`
                          : ` L${x} ${point[1].toFixed(1)}`;
            previous = point;
        }
        d += ` L${width + 5} ${DRIFT_HEIGHT} Z`;
        drift.innerHTML = `<svg width="${width}" height="${DRIFT_HEIGHT}" viewBox="0 0 ${width} ${DRIFT_HEIGHT}" style="display:block;overflow:visible">
            <defs><linearGradient id="snowDriftShade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#f3f7fb"/><stop offset="1" stop-color="#dde7f1"/>
            </linearGradient></defs>
            <path d="${d}" fill="url(#snowDriftShade)"/></svg>`;
    }

    function initDrift() {
        drawDrift();
        document.body.appendChild(drift);
        // Room at the end of the page so the last of the content scrolls clear of the drift.
        document.body.style.paddingBottom = `${DRIFT_HEIGHT - 4}px`;
        let pending = null;
        window.addEventListener('resize', () => {
            clearTimeout(pending);
            pending = setTimeout(drawDrift, 200);
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initDrift);
    else initDrift();

    // --- Falling flakes (skipped when the PC asks for less motion) ---
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // One flake per this many square px of window: about 20 on a 1440x900 window.
    const PX_PER_FLAKE = 65000;

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9000;';
    const ctx = canvas.getContext('2d');
    let width = 0, height = 0, flakes = [], frame = null, lastTime = 0;

    function newFlake(anywhere) {
        return {
            x: Math.random() * width,
            y: anywhere ? Math.random() * height : -4,
            r: 0.8 + Math.random() * 1.2,          // radius, px
            speed: 10 + Math.random() * 14,        // fall, px per second
            drift: Math.random() * Math.PI * 2,    // phase of the side-to-side sway
            sway: 10 + Math.random() * 16,         // sway, px
            alpha: 0.3 + Math.random() * 0.3
        };
    }

    function resize() {
        const ratio = window.devicePixelRatio || 1;
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        const count = Math.max(8, Math.round(width * height / PX_PER_FLAKE));
        while (flakes.length < count) flakes.push(newFlake(true));
        flakes.length = count;
    }

    function draw(time) {
        const dt = Math.min((time - lastTime) / 1000, 0.05);
        lastTime = time;
        ctx.clearRect(0, 0, width, height);
        // Pale blue edge so flakes stay visible on the app's white cards too.
        ctx.shadowColor = 'rgba(110, 160, 210, 0.5)';
        ctx.shadowBlur = 4;
        ctx.fillStyle = '#ffffff';
        flakes.forEach((flake, index) => {
            flake.y += flake.speed * dt;
            flake.drift += dt * 0.6;
            if (flake.y > height + 4) flakes[index] = flake = newFlake(false);
            ctx.globalAlpha = flake.alpha;
            ctx.beginPath();
            ctx.arc(flake.x + Math.sin(flake.drift) * flake.sway, flake.y, flake.r, 0, Math.PI * 2);
            ctx.fill();
        });
        frame = requestAnimationFrame(draw);
    }

    function start() {
        if (frame !== null || document.hidden) return;
        lastTime = performance.now();
        frame = requestAnimationFrame(draw);
    }

    function stop() {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
    }

    function init() {
        document.body.appendChild(canvas);
        resize();
        window.addEventListener('resize', resize);
        // No point animating a minimised window.
        document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
        start();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
