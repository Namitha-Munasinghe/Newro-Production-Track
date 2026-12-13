// Seasonal touch: every minute or two Santa's sleigh flies once across the
// navbar, behind its buttons (styles in navbar.css). Runs only from 1 December
// to 6 January, so it switches itself off after the holidays without a new
// build.
(() => {
    const now = new Date();
    const inSeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
    if (!inSeason || window.top !== window) return;

    const LAST_FLIGHT_KEY = 'newro-santa-last';
    // Time between flights, shared across pages so moving between pages
    // doesn't set him off every time.
    const MIN_GAP_MS = 60 * 1000;
    const MAX_GAP_MS = 2 * 60 * 1000;
    const FIRST_FLIGHT_DELAY_MS = 8 * 1000;

    const read = (key) => { try { return localStorage.getItem(key); } catch (e) { return null; } };
    const write = (key, value) => { try { localStorage.setItem(key, value); } catch (e) {} };

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let nextGap = MIN_GAP_MS + Math.random() * (MAX_GAP_MS - MIN_GAP_MS);

    const REINDEER = `
        <ellipse cx="12" cy="25" rx="10" ry="4.6" fill="#8a5a33"/>
        <path d="M5 27l-4 7M8 28l1 7M16 28l4 6M19 27l6 5" stroke="#6b4426" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M20 23l5-7" stroke="#8a5a33" stroke-width="3.4" stroke-linecap="round"/>
        <ellipse cx="27" cy="14.5" rx="4.2" ry="2.6" fill="#8a5a33"/>
        <path d="M25 12.5l-2-6m1 3l-3-1M27 12.5l1-6m-.5 3l3-2" stroke="#ead6ad" stroke-width="1.1" stroke-linecap="round" fill="none"/>
        <circle cx="2.5" cy="23.5" r="1.6" fill="#f3e6cc"/>`;

    const SLEIGH_SVG = `
    <svg viewBox="0 0 190 56" width="190" height="56" xmlns="http://www.w3.org/2000/svg">
        <!-- sparkle trail -->
        <g fill="#ffe08a">
            <circle cx="4" cy="33" r="1.2" opacity=".5"/><circle cx="12" cy="29" r="1.6" opacity=".7"/>
            <circle cx="9" cy="38" r="1" opacity=".5"/><circle cx="20" cy="35" r="1.3" opacity=".8"/>
        </g>
        <!-- reins -->
        <path d="M70 27Q100 30 118 26T152 22" stroke="#d9b45a" stroke-width="1" fill="none"/>
        <!-- reindeer -->
        <g transform="translate(118 4)">${REINDEER}</g>
        <g transform="translate(150 0)">${REINDEER}<circle cx="31" cy="14.5" r="1.5" fill="#ff4b3e"/></g>
        <!-- sack -->
        <circle cx="40" cy="20" r="8" fill="#5c7a3a"/>
        <path d="M37 12.5q3 -3 6 0" stroke="#d9b45a" stroke-width="1.4" fill="none"/>
        <!-- Santa -->
        <circle cx="56" cy="21" r="7.5" fill="#d23a2f"/>
        <rect x="49" y="21" width="14" height="2.4" fill="#2b2b2b"/>
        <circle cx="58" cy="11" r="4.4" fill="#f4c9a6"/>
        <path d="M54 12q4 9 8.5 0q-1 5 -4.2 5.5q-3.3 -.5 -4.3 -5.5z" fill="#fff"/>
        <path d="M53.5 9.5q4.5 -8 10 -1.5l-4 -.5z" fill="#d23a2f"/>
        <path d="M53 9.5h10" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
        <circle cx="64" cy="8.5" r="1.7" fill="#fff"/>
        <!-- sleigh -->
        <path d="M28 25h44q6 0 8-9l3 1q-2 14-11 14H33q-6 0-7-6z" fill="#b8282a"/>
        <path d="M28 25h44" stroke="#d9b45a" stroke-width="1.4"/>
        <path d="M34 31v5M66 31v5" stroke="#d9b45a" stroke-width="1.6"/>
        <path d="M24 36h52q7 0 9-6" stroke="#d9b45a" stroke-width="2" fill="none" stroke-linecap="round"/>
    </svg>`;

    let santa = null;
    let flying = false;

    function build() {
        const navbar = document.querySelector('.app-navbar');
        if (!navbar) return false;
        const track = document.createElement('div');
        track.className = 'app-navbar__santa-track';
        track.setAttribute('aria-hidden', 'true');
        santa = document.createElement('div');
        santa.className = 'app-navbar__santa';
        santa.innerHTML = SLEIGH_SVG;
        santa.addEventListener('animationend', (event) => {
            if (event.animationName !== 'santa-fly') return;
            santa.classList.remove('is-flying');
            flying = false;
        });
        track.appendChild(santa);
        navbar.prepend(track);
        return true;
    }

    function fly() {
        if (flying || document.hidden) return;
        flying = true;
        write(LAST_FLIGHT_KEY, String(Date.now()));
        nextGap = MIN_GAP_MS + Math.random() * (MAX_GAP_MS - MIN_GAP_MS);
        santa.classList.remove('is-flying');
        void santa.offsetWidth; // restart the animation from the left edge
        santa.classList.add('is-flying');
    }

    function flyIfDue() {
        const last = Number(read(LAST_FLIGHT_KEY)) || 0;
        if (Date.now() - last >= nextGap) fly();
    }

    function init() {
        if (!build()) return;
        // The first flight of a session waits a little after the page opens.
        if (!read(LAST_FLIGHT_KEY)) write(LAST_FLIGHT_KEY, String(Date.now() - nextGap + FIRST_FLIGHT_DELAY_MS));
        setInterval(flyIfDue, 5 * 1000);
        setTimeout(flyIfDue, 1000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
