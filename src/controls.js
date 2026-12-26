// Artech UI: feedback for the shared controls in ui.css. Page scripts own the state
// (aria-pressed, data-state); this file only answers it. When a control turns on, a wave of
// green ASCII glyphs (the home page's ramp and colours) runs through the control itself, on a
// grid of character cells, from the point pressed out to both ends, and fades. The canvas sits
// inside the control, behind its label, so nothing leaves the control's shape. About 460ms,
// then it stops. Nothing runs with reduced motion.
(() => {
  if (window.ArtechUI) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ramp = ' .:-=+*#%@', last = ramp.length - 1, duration = 460, cw = 7, ch = 11, band = 2.2;
  const tint = t => {
    // Dim teal, the site green, then a pale glow for the densest glyphs (as in home.js).
    const [a, b, u] = t < .6 ? [[14, 92, 74], [32, 214, 170], t / .6] : [[32, 214, 170], [214, 255, 242], (t - .6) / .4];
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * u)).join(',')})`;
  };
  let canvas, ctx, frame = 0, start = 0, w = 0, h = 0, dpr = 1, origin = 0, cols = 0, rows = 0, reach = 1;
  const tick = now => {
    const t = Math.min(1, (now - start) / duration), front = t * (reach + band), fade = 1 - t * t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const top = (h - rows * ch) / 2;
    for (let c = 0; c < cols; c++) {
      const d = Math.abs(c + .5 - origin), v = Math.max(0, 1 - Math.abs(d - front) / band) * fade;
      if (v < .08) continue;
      ctx.fillStyle = tint(v);
      const glyph = ramp[Math.max(1, Math.round(v * last))];
      for (let r = 0; r < rows; r++) ctx.fillText(glyph, c * cw + cw / 2, top + r * ch + ch / 2);
    }
    if (t < 1) frame = requestAnimationFrame(tick);
    else { ctx.clearRect(0, 0, w, h); canvas.remove(); frame = 0; }
  };
  // A wave through the control, from viewport point x (or from its middle).
  const burst = (el, x) => {
    if (reduced.matches || !el?.getBoundingClientRect) return;
    if (!canvas) {
      canvas = document.createElement('canvas'); canvas.className = 'ui-burst'; canvas.setAttribute('aria-hidden', 'true');
      ctx = canvas.getContext('2d'); if (!ctx) return;
    }
    const r = el.getBoundingClientRect();
    w = Math.round(r.width); h = Math.round(r.height); dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    el.prepend(canvas);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `600 ${ch - 1}px ui-monospace, SFMono-Regular, Consolas, Menlo, monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr';
    cols = Math.ceil(w / cw); rows = Math.max(1, Math.floor(h / ch));
    origin = (x && x >= r.left && x <= r.right ? x - r.left : w / 2) / cw;
    reach = Math.max(origin, cols - origin);
    start = performance.now();
    if (!frame) frame = requestAnimationFrame(tick);
  };
  // A short note in the corner; the toaster is made on first use and read out politely.
  let toaster = null;
  const toast = text => {
    if (!toaster) { toaster = document.createElement('div'); toaster.className = 'ui-toaster'; toaster.setAttribute('role', 'status'); toaster.setAttribute('aria-live', 'polite'); toaster.dir = document.documentElement.lang === 'fa' ? 'rtl' : 'ltr'; document.body.append(toaster); }
    const note = document.createElement('div'); note.className = 'ui-toast'; note.textContent = text;
    toaster.append(note);
    while (toaster.children.length > 3) toaster.firstChild.remove();
    setTimeout(() => { note.classList.add('is-out'); setTimeout(() => note.remove(), 260); }, 3400);
  };
  // A button's sending state: 'busy' adds a turning ASCII glyph, 'done' a wave, null clears it.
  const state = (button, value) => {
    if (!button) return;
    button.querySelector(':scope > .ui-spin')?.remove();
    if (!value) { delete button.dataset.state; button.removeAttribute('aria-busy'); return; }
    button.dataset.state = value;
    if (value === 'busy') { const spin = document.createElement('span'); spin.className = 'ui-spin'; spin.setAttribute('aria-hidden', 'true'); button.append(spin); button.setAttribute('aria-busy', 'true'); }
    else { button.removeAttribute('aria-busy'); burst(button); }
  };
  // A field's error text, at the end of its label's line; null clears it.
  const error = (field, text) => {
    const label = field?.closest('label');
    label?.querySelector('.ui-error')?.remove();
    if (!text) { field?.removeAttribute('aria-invalid'); return; }
    field.setAttribute('aria-invalid', 'true');
    if (label) { const note = document.createElement('small'); note.className = 'ui-error'; note.textContent = text; label.append(note); }
  };
  window.ArtechUI = { burst, toast, state, error };
  // Textareas grow with their text; browsers with field-sizing do it in CSS.
  if (!CSS.supports('field-sizing', 'content')) document.addEventListener('input', event => {
    const t = event.target;
    if (t.matches?.('textarea.ui-field')) { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; }
  });
  // A chip or switch that a click has just turned on answers with the wave. The page's own
  // click handler runs first (it sits on the button or its group), so aria-pressed is
  // already the new state here.
  document.addEventListener('click', event => {
    const el = event.target.closest?.('.ui-chip, .ui-switch');
    if (el && el.getAttribute('aria-pressed') === 'true') burst(el, event.clientX);
  });
  // Select: a select.ui-field becomes a button and a list in the site's own look. The real
  // <select> stays in the form, hidden, and keeps the value: a pick sets it and fires its
  // change event, so the page's scripts and the form see a plain select. The list is read
  // from the select's options each time it opens, so a translated or changed option shows.
  let uid = 0;
  const enhance = select => {
    if (select.dataset.uiSelect) return;
    select.dataset.uiSelect = '1';
    const id = `ui-select-${++uid}`, wrap = document.createElement('div');
    wrap.className = 'ui-select';
    wrap.innerHTML = `<button type="button" class="ui-field ui-select-button" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-list"><span class="ui-select-value" id="${id}-value"></span></button><ul class="ui-select-list" id="${id}-list" role="listbox" tabindex="-1" hidden></ul>`;
    const button = wrap.firstChild, value = button.firstChild, list = wrap.lastChild;
    // The visible name is the label's own text (the span before the select), then the value.
    const name = select.closest('label')?.querySelector('span');
    if (name) { name.id ||= `${id}-name`; button.setAttribute('aria-labelledby', `${name.id} ${id}-value`); }
    select.before(wrap); wrap.prepend(select); select.hidden = true; select.tabIndex = -1;
    const show = () => { value.textContent = select.selectedOptions[0]?.textContent ?? ''; };
    let active = -1;
    const items = () => [...list.children];
    const mark = i => {
      active = i;
      items().forEach((li, k) => li.classList.toggle('is-active', k === i));
      const li = items()[i];
      if (li) { button.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); }
    };
    const open = () => {
      list.replaceChildren(...[...select.options].map((o, k) => {
        const li = document.createElement('li');
        li.id = `${id}-${k}`; li.setAttribute('role', 'option'); li.textContent = o.textContent;
        li.setAttribute('aria-selected', String(o.selected));
        return li;
      }));
      list.hidden = false; button.setAttribute('aria-expanded', 'true'); wrap.classList.add('is-open');
      mark(Math.max(0, select.selectedIndex));
      // Safari does not focus a tapped button; focus it so keys and blur work everywhere.
      button.focus({ preventScroll: true });
      document.addEventListener('pointerdown', outside, true);
    };
    const close = () => {
      list.hidden = true; button.setAttribute('aria-expanded', 'false'); wrap.classList.remove('is-open');
      button.removeAttribute('aria-activedescendant');
      document.removeEventListener('pointerdown', outside, true);
    };
    // A press anywhere outside the control closes the list (a phone tap may not blur the button).
    const outside = event => { if (!wrap.contains(event.target)) close(); };
    const pick = i => {
      if (i > -1 && select.selectedIndex !== i) {
        select.selectedIndex = i; show();
        select.dispatchEvent(new Event('input', { bubbles: true }));
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      close(); button.focus();
    };
    button.addEventListener('click', () => (list.hidden ? open() : close()));
    list.addEventListener('pointerdown', event => event.preventDefault()); // keep focus on the button
    list.addEventListener('click', event => { const li = event.target.closest('li'); if (li) pick(items().indexOf(li)); });
    list.addEventListener('pointermove', event => { const li = event.target.closest('li'); if (li) mark(items().indexOf(li)); });
    button.addEventListener('keydown', event => {
      const n = select.options.length, k = event.key;
      if (list.hidden) {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(k)) { event.preventDefault(); open(); }
        return;
      }
      if (k === 'ArrowDown') { event.preventDefault(); mark(Math.min(n - 1, active + 1)); }
      else if (k === 'ArrowUp') { event.preventDefault(); mark(Math.max(0, active - 1)); }
      else if (k === 'Home') { event.preventDefault(); mark(0); }
      else if (k === 'End') { event.preventDefault(); mark(n - 1); }
      else if (k === 'Enter' || k === ' ') { event.preventDefault(); pick(active); }
      else if (k === 'Escape') { event.preventDefault(); close(); }
      else if (k === 'Tab') close();
    });
    button.addEventListener('blur', () => { if (!list.hidden) close(); });
    // Scripts may rename the options or set the value; the button follows.
    select.addEventListener('change', show);
    new MutationObserver(show).observe(select, { subtree: true, childList: true, characterData: true });
    show();
  };
  const scan = root => root.querySelectorAll?.('select.ui-field:not([data-ui-select])').forEach(enhance);
  const watch = () => {
    scan(document);
    // Forms written in by a script later (the contact form) are picked up as they arrive.
    new MutationObserver(records => records.forEach(r => r.addedNodes.forEach(node => node.nodeType === 1 && scan(node))))
      .observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();

  // A form pick (.ui-pick) that gets checked answers on its chip. A change event has no
  // pointer position, so the last press is kept for it.
  let pressX = 0;
  document.addEventListener('pointerdown', event => { pressX = event.clientX; }, { passive: true });
  document.addEventListener('change', event => {
    const input = event.target;
    if (!input.checked || !input.closest?.('.ui-pick')) return;
    const chip = input.nextElementSibling;
    if (chip) burst(chip, pressX);
    pressX = 0;
  });
})();

// Cursor exits and the prompt retype. Page scripts only flip aria-pressed or check an input; this watches for that.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const leave = el => { el.classList.remove('is-off'); void el.offsetWidth; el.classList.add('is-off'); clearTimeout(el._off); el._off = setTimeout(() => el.classList.remove('is-off'), 520); };
  const retype = chip => {
    clearInterval(chip._t);
    if (chip._w) chip.textContent = chip._w;
    if (reduce.matches || !chip.closest('[data-cursor="prompt"]') || chip.children.length > 1) return;
    const text = [...chip.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
    if (!text) return;
    const word = chip._w = text.textContent;
    chip.style.width = chip.getBoundingClientRect().width + 'px'; chip.style.justifyContent = 'flex-start';
    let n = 0; text.textContent = '';
    chip._t = setInterval(() => { text.textContent = word.slice(0, ++n); if (n >= word.length) { clearInterval(chip._t); chip._w = null; chip.style.width = chip.style.justifyContent = ''; } }, 55);
  };
  new MutationObserver(records => records.forEach(({ target: el, oldValue }) => {
    if (!el.classList.contains('ui-chip') || el.closest('.demo-cursors')) return;
    const on = el.getAttribute('aria-pressed') === 'true';
    if (on && oldValue !== 'true') { el.classList.remove('is-off'); retype(el); }
    else if (!on && oldValue === 'true') leave(el);
  })).observe(document.documentElement, { attributes: true, attributeFilter: ['aria-pressed'], attributeOldValue: true, subtree: true });
  // A radio that loses its check fires no event, so each group remembers what was on.
  document.addEventListener('change', ({ target: input }) => {
    if (!input.closest?.('.ui-pick') || input.closest('.demo-cursors')) return;
    const group = input.type === 'radio' && input.form ? [...input.form.elements].filter(i => i.name === input.name) : [input];
    group.forEach(i => { const was = i._on ?? i.defaultChecked; if (was && !i.checked && i.nextElementSibling) leave(i.nextElementSibling); if (i.checked) i.nextElementSibling?.classList.remove('is-off'); i._on = i.checked; });
  });
  // The language switch slides at once, while the page's own script opens the other address.
  // Coming back from the browser's cache, it returns to this page's language.
  document.addEventListener('click', event => {
    const b = event.target.closest?.('.ui-lang');
    if (b && !b.closest('.demo-box')) b.dataset.current = b.dataset.current === 'fa' ? 'en' : 'fa';
  });
  addEventListener('pageshow', event => {
    if (event.persisted) document.querySelectorAll('.artech-language .ui-lang').forEach(b => { b.dataset.current = document.documentElement.lang === 'fa' ? 'fa' : 'en'; });
  });
  // Dividers still below the screen wait, then draw once when they are seen.
  const rules = [...document.querySelectorAll('.ui-divider.is-marks, .ui-divider.is-dots')];
  if (rules.length && !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting, boundingClientRect: r }) => {
      if (isIntersecting || r.top < innerHeight * .9) { target.classList.remove('is-waiting'); io.unobserve(target); }
      else target.classList.add('is-waiting');
    }), { rootMargin: '0px 0px -8% 0px' });
    rules.forEach(r => io.observe(r));
  }
})();
