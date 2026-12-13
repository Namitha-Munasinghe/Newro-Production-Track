// Very light seasonal snowfall drawn over the page but never in the way: the
// canvas ignores clicks. A few small, faint, slow flakes spread thinly over the
// window. Runs only from 1 December to 6 January, so it switches itself off
// after the holidays without a new build.
(() => {
    const now = new Date();
    const inSeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
    if (!inSeason || window.top !== window) return;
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
