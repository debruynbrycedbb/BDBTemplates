/* A site page: the live site in a lens frame.
   Desktop: the frame clears as soon as the site has loaded.
   Phones: a "Tap to try it" veil stays on top, so swiping the page scrolls the page
   instead of getting caught by the 3D site; one tap lifts it. */
(function () {
  'use strict';
  const root = document.querySelector('[data-viewer]');
  if (!root) return;
  const frame = root.querySelector('[data-frame]');
  const veil = root.querySelector('[data-veil]');
  const label = root.querySelector('[data-veil-label]');
  const status = root.querySelector('[data-status]');
  const fsBtn = root.querySelector('[data-fullscreen]');
  const glass = root.querySelector('.frame__glass');
  const touch = window.matchMedia('(pointer: coarse)').matches;
  let loaded = false;

  function lift() {
    veil.classList.add('is-gone');
    veil.tabIndex = -1;
  }

  frame.addEventListener('load', () => {
    loaded = true;
    root.classList.add('is-live');
    status.textContent = 'Live · in focus';
    if (touch) label.textContent = 'Tap to try it';
    else lift();
  });

  veil.addEventListener('click', () => {
    if (!loaded) frame.src = frame.src; // nudge a slow load
    lift();
    frame.focus();
  });

  setTimeout(() => {
    if (!loaded) status.textContent = 'Still loading · try "Open in a new tab"';
  }, 12000);

  if (fsBtn && glass.requestFullscreen) {
    fsBtn.hidden = false;
    fsBtn.addEventListener('click', () => {
      lift();
      glass.requestFullscreen().catch(() => {});
    });
  }
})();
