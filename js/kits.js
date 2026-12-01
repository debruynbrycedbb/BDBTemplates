/* The kits page: pick a site, see its clean kit running, download it, copy the prompt. */
(function () {
  'use strict';
  const INFO = window.KIT_INFO || {};
  const FILES = window.KIT_FILES || {};
  const $ = (s) => document.querySelector(s);
  const panel = $('#kit');
  const picks = [...document.querySelectorAll('[data-pick]')];
  const promptEl = $('[data-prompt]');
  const copyBtn = $('[data-copy]');
  const promptCache = {};
  let current = null;

  // Show the size of each kit under its name.
  picks.forEach((b) => {
    const f = FILES[b.dataset.pick];
    const meta = b.querySelector('[data-meta]');
    if (f && meta) meta.textContent = `${f.files} files · ${f.size} zip`;
  });

  // The first fenced block in PROMPT.md is the "make this kit mine" prompt.
  async function loadPrompt(kit) {
    if (!promptCache[kit]) {
      try {
        const text = await fetch(`kits/${kit}/PROMPT.md`).then((r) => (r.ok ? r.text() : Promise.reject()));
        const m = text.match(/```\n([\s\S]*?)```/);
        promptCache[kit] = m ? m[1].trim() : text;
      } catch (e) {
        promptCache[kit] = 'The prompt could not be loaded here. You will find it in PROMPT.md inside the kit.';
      }
    }
    if (current === kit) promptEl.textContent = promptCache[kit];
  }

  function show(kit, scroll) {
    if (!INFO[kit]) return;
    current = kit;
    const info = INFO[kit];
    const files = FILES[kit] || {};
    picks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === kit)));
    $('[data-kit-no]').textContent = `${info.no} · the clean kit`;
    $('[data-kit-name]').textContent = info.name;
    $('[data-kit-what]').textContent = `${info.what} Placeholder photos, a ready-made prompt and a step-by-step README.`;
    $('[data-kit-note]').textContent = info.note;
    const zip = $('[data-kit-zip]');
    zip.href = files.zip || `downloads/${kit}-kit.zip`;
    zip.textContent = `Download the kit${files.size ? ` (${files.size})` : ''}`;
    $('[data-kit-site]').href = `${info.site}.html`;
    $('[data-kit-size]').textContent = files.files ? `${files.files} files, one folder: ${kit}-kit` : '';
    const tree = $('[data-kit-tree]');
    tree.innerHTML = '';
    const top = document.createElement('b');
    top.textContent = `${kit}-kit/\n`;
    tree.append(top, (files.tree || []).map((l) => `  ${l}`).join('\n'));
    $('[data-kit-preview]').src = `kits/${kit}/index.html`;
    $('[data-kit-preview]').title = `${info.name} kit, running`;
    promptEl.textContent = 'Loading the prompt…';
    copyBtn.textContent = 'Copy the prompt';
    copyBtn.classList.remove('is-done');
    loadPrompt(kit);
    panel.hidden = false;
    if (location.hash !== `#${kit}`) history.replaceState(null, '', `#${kit}`);
    if (scroll) panel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }

  picks.forEach((b) => b.addEventListener('click', () => show(b.dataset.pick, true)));

  copyBtn.addEventListener('click', async () => {
    const text = promptEl.textContent;
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const range = document.createRange();
      range.selectNodeContents(promptEl);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      document.execCommand('copy');
    }
    copyBtn.textContent = 'Copied';
    copyBtn.classList.add('is-done');
  });

  const fromHash = location.hash.slice(1);
  if (INFO[fromHash]) show(fromHash, false);
  else show(picks[0].dataset.pick, false);
  window.addEventListener('hashchange', () => { if (INFO[location.hash.slice(1)]) show(location.hash.slice(1), true); });
})();
