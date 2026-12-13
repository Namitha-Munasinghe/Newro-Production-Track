// Seasonal touch: here and there a short string of Christmas lights hangs
// from the bottom edge of the navbar (on the login screen, which has none, from
// the top edge of the login card), each bulb slowly twinkling.
// Purely decorative; it never takes clicks. Runs only from 1 December to
// 6 January, so it switches itself off after the holidays without a new build.
(() => {
    const now = new Date();
    const inSeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
    if (!inSeason || window.top !== window) return;

    const STRING_EVERY = 440;  // about one string per this many px of navbar
    const LIGHT_COLORS = ['#ff5a4f', '#ffcf5a', '#5fd17a', '#5fb4ff', '#fff1bf'];
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const style = document.createElement('style');
    style.textContent = `
        .app-navbar > .xmas-lights { position: absolute; left: 0; right: 0; top: 100%; height: 24px; pointer-events: none; z-index: 3; }
        /* The entry page's navbar has no gap below it; make room for the lights */
        .app-navbar--flush.has-xmas-lights { margin-bottom: 22px; }
        .login-card.has-xmas-lights { position: relative; }
        .login-card > .xmas-lights { position: absolute; left: 0; right: 0; top: 0; height: 24px; pointer-events: none; z-index: 3; }
        .xmas-lights svg { display: block; overflow: visible; }
        .xmas-lights__wire { stroke: #2f3b33; }
        body.dark-mode .xmas-lights__wire { stroke: #7c8a7f; }
        .xmas-lights__bulb { filter: drop-shadow(0 0 2.5px currentColor) drop-shadow(0 0 5px currentColor); }
        .xmas-lights--twinkle .xmas-lights__bulb { animation: xmas-lights-twinkle 5s ease-in-out infinite; }
        @keyframes xmas-lights-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }
    `;
    document.head.appendChild(style);

    const rand = (min, max) => min + Math.random() * (max - min);

    // A few strings spread across the navbar, each draped in one or two swags
    // hung from small hooks on its bottom edge.
    function lightStrings(width) {
        const edge = 1;
        const strings = Math.max(1, Math.round(width / STRING_EVERY));
        let svg = '';
        let bulbIndex = Math.floor(rand(0, LIGHT_COLORS.length));
        for (let n = 0; n < strings; n++) {
            // Each string gets its own share of the width so they never overlap.
            const slot = width / strings;
            const swags = slot > 340 ? 2 : 1;
            const swagWidth = rand(70, 95);
            const start = n * slot + rand(30, Math.max(31, slot - swags * swagWidth - 30));
            for (let w = 0; w < swags; w++) {
                const x0 = start + w * swagWidth;
                const x1 = x0 + swagWidth;
                const sag = rand(7, 10);
                svg += `<path class="xmas-lights__wire" d="M${x0.toFixed(1)} ${edge} Q${((x0 + x1) / 2).toFixed(1)} ${(edge + sag * 2).toFixed(1)} ${x1.toFixed(1)} ${edge}"
                              stroke-width="1.1" fill="none"/>`;
                [0.25, 0.5, 0.75].forEach(t => {
                    // Point on the swag (quadratic curve) at t
                    const x = x0 + (x1 - x0) * t;
                    const y = edge + 2 * (1 - t) * t * sag * 2;
                    const color = LIGHT_COLORS[bulbIndex++ % LIGHT_COLORS.length];
                    const tilt = (t - 0.5) * 30;
                    const delay = `animation-delay:-${rand(0, 5).toFixed(2)}s`;
                    svg += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tilt.toFixed(0)})">
                        <rect x="-1.6" y="-0.5" width="3.2" height="3" rx="0.8" fill="#3b4a40"/>
                        <ellipse class="xmas-lights__bulb" cx="0" cy="6.2" rx="2.8" ry="4.2" fill="${color}" style="color:${color};${delay}"/>
                    </g>`;
                });
            }
            // Hooks where the swags meet the edge
            for (let w = 0; w <= swags; w++) {
                svg += `<circle cx="${(start + w * swagWidth).toFixed(1)}" cy="${edge}" r="1.6" fill="#3b4a40"/>`;
            }
        }
        return svg;
    }

    function hangLights(host) {
        const width = host.offsetWidth;
        const strand = host.querySelector(':scope > .xmas-lights') || document.createElement('div');
        strand.className = reducedMotion ? 'xmas-lights' : 'xmas-lights xmas-lights--twinkle';
        strand.setAttribute('aria-hidden', 'true');
        strand.innerHTML = `<svg width="${width}" height="24" viewBox="0 0 ${width} 24">${lightStrings(width)}</svg>`;
        if (!strand.isConnected) {
            host.classList.add('has-xmas-lights');
            host.appendChild(strand);
        }
    }

    function init() {
        const host = document.querySelector('.app-navbar:not(.app-navbar--compact), .login-card');
        if (!host) return;
        hangLights(host);
        let pending = null;
        window.addEventListener('resize', () => {
            clearTimeout(pending);
            pending = setTimeout(() => hangLights(host), 200);
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
