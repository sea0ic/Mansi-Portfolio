// ===============================
// NAV DROPDOWNS: "Projects" and "Work with me"
// - Desktop: opens on hover or click; Escape or clicking outside closes.
// - Mobile (inside the slide-out menu): tap to expand, like an accordion.
// - Keyboard: Tab to the button, Enter/Space to open, Escape to close.
// ===============================
(function () {
  const dropdowns = Array.from(document.querySelectorAll('.nav-dropdown'));
  if (!dropdowns.length) return;

  const canHover = () =>
    window.matchMedia('(hover: hover) and (pointer: fine)').matches && window.innerWidth > 768;

  function setOpen(dropdown, open) {
    dropdown.classList.toggle('open', open);
    dropdown.querySelector('.nav-dropdown-toggle').setAttribute('aria-expanded', String(open));
  }

  function closeAll(except) {
    dropdowns.forEach((d) => { if (d !== except) setOpen(d, false); });
  }

  dropdowns.forEach((dropdown) => {
    const toggle = dropdown.querySelector('.nav-dropdown-toggle');
    let hoverTimer = 0;
    let openedByHover = false;

    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      // A click right after hover-opening should keep it open, not close it
      if (openedByHover && dropdown.classList.contains('open')) {
        openedByHover = false;
        return;
      }
      const open = !dropdown.classList.contains('open');
      closeAll(dropdown);
      setOpen(dropdown, open);
    });

    dropdown.addEventListener('mouseenter', () => {
      if (!canHover()) return;
      clearTimeout(hoverTimer);
      if (!dropdown.classList.contains('open')) openedByHover = true;
      closeAll(dropdown);
      setOpen(dropdown, true);
    });

    dropdown.addEventListener('mouseleave', () => {
      if (!canHover()) return;
      hoverTimer = setTimeout(() => {
        openedByHover = false;
        setOpen(dropdown, false);
      }, 180);
    });

    dropdown.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dropdown.classList.contains('open')) {
        e.stopPropagation();
        setOpen(dropdown, false);
        toggle.focus();
      }
    });

    // Close when keyboard focus leaves the dropdown
    dropdown.addEventListener('focusout', (e) => {
      if (canHover() && !dropdown.contains(e.relatedTarget)) setOpen(dropdown, false);
    });

    // Picking an option closes the menu
    dropdown.querySelectorAll('.nav-dropdown-menu a').forEach((link) => {
      link.addEventListener('click', () => closeAll());
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-dropdown')) closeAll();
  });

  // Reset when the mobile menu closes or the layout switches size
  const toggleBtn = document.querySelector('.mobile-menu-toggle');
  if (toggleBtn) toggleBtn.addEventListener('click', () => closeAll());
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth !== lastWidth) closeAll(); // ignore mobile address-bar resizes
    lastWidth = window.innerWidth;
  });
})();
