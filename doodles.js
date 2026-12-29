// ===============================
// CREATIVES DOODLES
// Tiny line doodles (music, code, coffee...) drifting in the bands to the
// left and right of the "CREATIVES" title. Purely decorative: aria-hidden,
// not clickable, and still (no motion) when the visitor prefers reduced motion.
// ===============================
(function () {
  const section = document.querySelector('.creatives-section');
  if (!section || !section.querySelector('.doodle-band')) return;

  // 24x24 line drawings
  const shapes = [
    'M9 18V5l10-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0', // music notes
    'M11 17V4l6 3M11 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0',                                     // single note
    'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',                                              // </>
    'M8 4C6 4 5 5 5 7v2c0 1.5-1 3-2 3 1 0 2 1.5 2 3v2c0 2 1 3 3 3M16 4c2 0 3 1 3 3v2c0 1.5 1 3 2 3-1 0-2 1.5-2 3v2c0 2-1 3-3 3', // { }
    'M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3', // coffee
    'M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H5a1 1 0 0 1-1-1v-4zM20 15h-3v5h2a1 1 0 0 0 1-1v-4z', // headphones
    'M4 7l5 5-5 5M12 17h8',                                                                // >_
    'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z', // lightbulb
    'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM10 9l5 3-5 3z',   // play
    'M12 3v5M12 16v5M3 12h5M16 12h5',                                                      // sparkle
    'M3 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0',                                                   // squiggle
    'M12 20.5s-7.5-4.6-9.3-9.2C1.5 8 3.4 4.5 7 4.5c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 3.6 0 5.5 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z', // heart
  ];

  // Small seeded random so the scatter looks the same on every visit
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // Fill the two bands either side of the "CREATIVES" title, spread out
  // horizontally: a loose grid of cells with a random jitter inside each.
  const mobile = window.innerWidth <= 768;
  const cols = mobile ? 4 : 10;
  const rows = mobile ? 2 : 3;

  section.querySelectorAll('.doodle-band').forEach((band) => {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const d = shapes[Math.floor(rand() * shapes.length)];
        const el = document.createElement('span');
        el.className = 'doodle';
        el.style.left = ((c + 0.1 + rand() * 0.7) / cols * 100).toFixed(1) + '%';
        el.style.top = ((r + 0.05 + rand() * 0.6) / rows * 100).toFixed(1) + '%';
        el.style.setProperty('--size', Math.round((mobile ? 12 : 15) + rand() * 9) + 'px');
        el.style.setProperty('--rot', Math.round(rand() * 50 - 25) + 'deg');
        el.style.setProperty('--dur', (5 + rand() * 6).toFixed(1) + 's');
        el.style.setProperty('--delay', (-rand() * 8).toFixed(1) + 's');
        el.style.setProperty('--alpha', (0.45 + rand() * 0.35).toFixed(2));
        el.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + d + '"/></svg>';
        band.appendChild(el);
      }
    }
  });
})();
