// Seasonal touch: a layer of snow piled along the top edge of the page's main
// boxes, as if it had settled there, with a short string of Christmas lights
// hanging out from under it here and there. Purely decorative; it never takes
// clicks. Runs only from 1 December to 6 January, so it
// switches itself off after the holidays without a new build.
(() => {
    const now = new Date();
    const inSeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
    if (!inSeason || window.top !== window) return;

    // The main box on each page: log sheet, summary (and its shift cards),
    // products, settings, the entry page's top bar, and the login card.
    const SELECTORS = ['main.container', '.container .card', '.top-bar', '.login-card'];
    const HEIGHT = 16;    // deepest drift above the box edge, px
    const BELOW = 10;     // room under the edge for the lip and drips, px
    const OVERHANG = 4;   // snow spills this far past each side, px
    const LIGHT_COLORS = ['#ff5a4f', '#ffcf5a', '#5fd17a', '#5fb4ff', '#fff1bf'];
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const style = document.createElement('style');
    style.textContent = `
        .has-snow-cap { position: relative; }
        .snow-cap { position: absolute; left: -${OVERHANG}px; right: -${OVERHANG}px; top: -${HEIGHT}px;
                    height: ${HEIGHT + BELOW}px; pointer-events: none; z-index: 3; }
        .snow-cap svg { display: block; overflow: visible;
                        filter: drop-shadow(0 0 0.6px rgba(110, 140, 170, 0.55)) drop-shadow(0 2px 2px rgba(60, 90, 125, 0.28)); }
        .snow-cap__bulb { filter: drop-shadow(0 0 2.5px currentColor) drop-shadow(0 0 5px currentColor); }
        .snow-cap--twinkle .snow-cap__bulb { animation: snow-cap-twinkle 5s ease-in-out infinite; }
        @keyframes snow-cap-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }
    `;
    document.head.appendChild(style);

    const rand = (min, max) => min + Math.random() * (max - min);

    // Draws a line through points with smooth curves (midpoint quadratics).
    function smoothThrough(points) {
        let d = '';
        for (let i = 1; i < points.length - 1; i++) {
            const [x, y] = points[i];
            const [nx, ny] = points[i + 1];
            d += ` Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + nx) / 2).toFixed(1)} ${((y + ny) / 2).toFixed(1)}`;
        }
        const [lx, ly] = points[points.length - 1];
        return d + ` L${lx.toFixed(1)} ${ly.toFixed(1)}`;
    }

    // Settled snow: deepest along the middle in long, gentle drifts with
    // smaller lumps on top, thinning and rounding off over each corner. Its
    // front edge hangs a little over the box, with a few heavier clumps
    // drooping further down.
    function capShape(width) {
        const edge = HEIGHT;                       // the box's top edge, in svg px
        const step = 5;
        const count = Math.max(8, Math.round(width / step));
        const waves = [[rand(220, 420), 3.2], [rand(80, 140), 1.8], [rand(28, 46), 0.9]]
            .map(([length, amp]) => ({ length, amp, phase: rand(0, Math.PI * 2) }));
        const clumps = Array.from({ length: Math.max(1, Math.round(width / rand(110, 170))) },
            () => ({ at: rand(20, width - 20), depth: rand(2.5, 6.5), spread: rand(5, 12) }));

        const top = [], bottom = [];
        for (let i = 0; i <= count; i++) {
            const x = (i / count) * width;
            // 0 at the corners, easing up to 1 within ~22px of each end
            const taper = Math.sin(Math.min(1, x / 22, (width - x) / 22) * Math.PI / 2);
            let depth = 8.5;
            waves.forEach(w => { depth += w.amp * Math.sin((2 * Math.PI * x) / w.length + w.phase); });
            top.push([x, edge - Math.max(1.5, depth * taper) + (1 - taper) * 3]);

            let lip = 1.6 + (1 - taper) * 3;       // rounds down over each corner
            clumps.forEach(c => { lip += c.depth * Math.exp(-(((x - c.at) / c.spread) ** 2)); });
            bottom.push([x, edge + lip]);
        }
        bottom.reverse();
        const outline = `M${top[0][0]} ${top[0][1].toFixed(1)}` + smoothThrough(top) +
            ` L${bottom[0][0]} ${bottom[0][1].toFixed(1)}` + smoothThrough(bottom) + ' Z';
        const crest = `M${top[0][0]} ${top[0][1].toFixed(1)}` + smoothThrough(top);
        return { outline, crest };
    }

    // The bulbs hang about this far into the box, so boxes with less top
    // padding than this get snow only, keeping the lights clear of headings.
    const LIGHTS_NEED_PADDING = 24;

    // A few short strings of lights, each draped in one or two swags between
    // points where it disappears under the snow: none on small boxes, one on a
    // card, two on a page-wide box.
    function lightStrings(width, withLights) {
        const edge = HEIGHT + 1;
        const strings = !withLights ? 0 : width >= 700 ? 2 : width >= 260 ? 1 : 0;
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
                svg += `<path d="M${x0.toFixed(1)} ${edge} Q${((x0 + x1) / 2).toFixed(1)} ${(edge + sag * 2).toFixed(1)} ${x1.toFixed(1)} ${edge}"
                              stroke="#2f3b33" stroke-width="1.1" fill="none"/>`;
                [0.25, 0.5, 0.75].forEach(t => {
                    // Point on the swag (quadratic curve) at t
                    const x = x0 + (x1 - x0) * t;
                    const y = edge + 2 * (1 - t) * t * sag * 2;
                    const color = LIGHT_COLORS[bulbIndex++ % LIGHT_COLORS.length];
                    const tilt = (t - 0.5) * 30;
                    const delay = `animation-delay:-${rand(0, 5).toFixed(2)}s`;
                    svg += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tilt.toFixed(0)})">
                        <rect x="-1.6" y="-0.5" width="3.2" height="3" rx="0.8" fill="#3b4a40"/>
                        <ellipse class="snow-cap__bulb" cx="0" cy="6.2" rx="2.8" ry="4.2" fill="${color}" style="color:${color};${delay}"/>
                    </g>`;
                });
            }
        }
        return svg;
    }

    function addCap(box) {
        const cap = box.querySelector(':scope > .snow-cap') || document.createElement('div');
        const width = box.offsetWidth + OVERHANG * 2;
        if (!width) return;
        const { outline, crest } = capShape(width);
        const height = HEIGHT + BELOW;
        cap.className = reducedMotion ? 'snow-cap' : 'snow-cap snow-cap--twinkle';
        cap.setAttribute('aria-hidden', 'true');
        // Lit from above: bright crest, cool blue-grey shade low on the
        // drift and on the clumps hanging over the edge.
        cap.innerHTML = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
            <defs><linearGradient id="snowCapShade" x1="0" y1="0" x2="0" y2="${height}" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="#ffffff"/>
                <stop offset="${((HEIGHT - 5) / height).toFixed(2)}" stop-color="#f6f9fc"/>
                <stop offset="${(HEIGHT / height).toFixed(2)}" stop-color="#e4ecf4"/>
                <stop offset="1" stop-color="#c9d7e5"/>
            </linearGradient></defs>
            ${lightStrings(width, parseFloat(getComputedStyle(box).paddingTop) >= LIGHTS_NEED_PADDING)}
            <path d="${outline}" fill="url(#snowCapShade)"/>
            <path d="${crest}" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity="0.9"/>
        </svg>`;
        if (!cap.isConnected) {
            box.classList.add('has-snow-cap');
            box.prepend(cap);
        }
    }

    function capAll() {
        document.querySelectorAll(SELECTORS.join(',')).forEach(addCap);
    }

    function init() {
        capAll();
        let pending = null;
        window.addEventListener('resize', () => {
            clearTimeout(pending);
            pending = setTimeout(capAll, 200);
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
