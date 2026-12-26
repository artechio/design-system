/*! Artech I/O open source design system | MIT | github.com/artechio/design-system */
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

// Artech UI, the rest of the kit: the behaviour of the controls in ui-lab.css, as the lab
// (/design-system/) shows them. Each specimen's .demo-box[data-c] is started when it nears the screen.
// Everything stays in the page: no request is sent, no file leaves the device.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const page = $('.demo-page') || document.documentElement;
  const fa = page.lang.startsWith('fa'), rtl = getComputedStyle(page).direction === 'rtl';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const wave = (el, x) => window.ArtechUI?.burst(el, x);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const T = (en, f) => fa ? f : en;
  const press = (b, on) => b.setAttribute('aria-pressed', String(on));
  const pressed = b => b.getAttribute('aria-pressed') === 'true';
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  // The corner note is the site's own (ArtechUI.toast in ui.js).
  const toast = msg => window.ArtechUI?.toast(msg);
  // Drag helper: calls move(event) while the pointer is down on el, end(event) on release.
  const drag = (el, move, end, start) => el.addEventListener('pointerdown', e => {
    if (e.button) return;
    el.setPointerCapture(e.pointerId);
    if (start?.(e) === false) return;
    document.documentElement.classList.add('k-dragging');
    getSelection()?.removeAllRanges();
    move(e);
    const up = ev => { document.documentElement.classList.remove('k-dragging'); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); end?.(ev); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
  const fill = r => {
    const p = (r.value - r.min) / (r.max - r.min) * 100;
    r.style.setProperty('--p', p + '%');
  };
  document.addEventListener('input', e => { if (e.target.classList?.contains('ui-range')) fill(e.target); });
  $$('.ui-range').forEach(fill);
  // A menu button (aria-haspopup=menu) and its list, as the menu and split specimens use it.
  const menu = (btn, list, pick) => {
    const items = $$('[role=menuitem]', list);
    const open = on => {
      list.hidden = !on; btn.setAttribute('aria-expanded', String(on));
      if (on) items[0].focus();
    };
    btn.addEventListener('click', () => open(list.hidden));
    list.addEventListener('keydown', e => {
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') items[(i + 1) % items.length].focus();
      else if (e.key === 'ArrowUp') items[(i - 1 + items.length) % items.length].focus();
      else if (e.key === 'Escape') { open(false); btn.focus(); }
      else if (e.key === 'Enter' || e.key === ' ') document.activeElement.click();
      else if (e.key === 'Tab') open(false);
      else return;
      e.preventDefault();
    });
    items.forEach(it => it.addEventListener('click', () => { pick(it.textContent); open(false); btn.focus(); }));
    document.addEventListener('pointerdown', e => { if (!list.hidden && !list.parentNode.contains(e.target)) open(false); });
  };
  const dialog = (d, opener) => {
    opener.addEventListener('click', () => d.showModal());
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  };

  const C = {
    toggle(d) {
      const b = $('.ui-toggle', d), out = $('[data-out]', d);
      b.addEventListener('click', e => {
        const on = b.getAttribute('aria-checked') !== 'true';
        b.setAttribute('aria-checked', String(on)); out.textContent = on ? out.dataset.on : out.dataset.off;
        if (on) wave(b, e.clientX);
      });
    },
    like(d) {
      const b = $('.ui-like', d), n = $('[data-count]', d);
      b.addEventListener('click', e => { const on = !pressed(b); press(b, on); n.textContent = +n.dataset.count + on; if (on) wave(b, e.clientX); });
    },
    segmented(d) {
      // One choice (the default), any number of choices (data-multi), or one button that steps through (is-one).
      $$('.ui-seg:not(.is-one)', d).forEach(seg => {
        const bs = $$('button', seg);
        bs.forEach((b, i) => b.addEventListener('click', () => {
          if ('multi' in seg.dataset) return press(b, !pressed(b));
          bs.forEach(x => press(x, x === b)); seg.style.setProperty('--i', i);
        }));
      });
      $$('.is-one', d).forEach(b => {
        const words = $$('.ui-seg-words>span', b), pips = $$('.ui-seg-pips i', b); let at = 0;
        b.addEventListener('click', () => {
          at = (at + 1) % words.length;
          [words, pips].forEach(set => set.forEach((el, i) => el.classList.toggle('is-on', i === at)));
          b.setAttribute('aria-label', `${b.dataset.name}: ${words[at].textContent}`);
        });
      });
    },
    cursors(d) {
      // Each row is a chip set. Off plays the row's exit first. In the prompt row the word types itself out again,
      // inside a width held at its final size, so nothing beside it moves.
      $$('.ui-chip', d).forEach(b => b.addEventListener('click', () => {
        const on = !pressed(b); press(b, on); clearInterval(b._t); b.style.width = b.style.justifyContent = '';
        if (b._w) { b.textContent = b._w; b._w = null; }
        if (!on) { b.classList.add('is-off'); setTimeout(() => b.classList.remove('is-off'), 520); return; }
        if (!b.closest('[data-v="prompt"]') || reduce.matches) return;
        const word = b._w = b.textContent; b.style.width = b.getBoundingClientRect().width + 'px'; b.style.justifyContent = 'flex-start';
        let n = 0; b.textContent = '';
        b._t = setInterval(() => { b.textContent = word.slice(0, ++n); if (n >= word.length) { clearInterval(b._t); b._w = null; b.style.width = b.style.justifyContent = ''; } }, 55);
      }));
    },
    chips(d) { $$('button', d).forEach(b => b.addEventListener('click', () => press(b, !pressed(b)))); },
    pull(d) {
      const b = $('.ui-pull', d); let y0 = 0, pull = 0, skip = false;
      const flip = () => b.setAttribute('aria-checked', String(b.getAttribute('aria-checked') !== 'true'));
      drag(b, e => { pull = clamp(e.clientY - y0, 0, 50); b.style.setProperty('--pull', pull + 'px'); },
        () => { if (pull > 24) { flip(); skip = true; } b.classList.add('is-spring'); b.style.setProperty('--pull', '0px'); pull = 0; setTimeout(() => b.classList.remove('is-spring'), 460); },
        e => { y0 = e.clientY; b.classList.remove('is-spring'); });
      b.addEventListener('click', () => { if (skip) { skip = false; return; } flip(); });
    },
    dimmer(d) {
      const s = $('.ui-dimmer', d), v = $('.ui-dimmer-value', d);
      const set = n => { n = Math.round(clamp(n, 0, 100)); s.style.setProperty('--v', n); s.setAttribute('aria-valuenow', n); v.textContent = n; };
      drag(s, e => { const r = s.getBoundingClientRect(); set((r.bottom - e.clientY) / r.height * 100); });
      s.addEventListener('keydown', e => { const k = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5, PageUp: 20, PageDown: -20 }[e.key]; if (k) { e.preventDefault(); set(+s.getAttribute('aria-valuenow') + k); } });
      set(60);
    },
    vote(d) {
      const bs = $$('button', d), o = $('output', d);
      bs.forEach(b => b.addEventListener('click', e => {
        const on = !pressed(b); bs.forEach(x => press(x, false)); press(b, on);
        o.textContent = 42 + (on ? +b.dataset.dir : 0); if (on) wave(b, e.clientX);
      }));
    },
    checklist(d) {
      const bs = $$('input', d), sum = $('.ui-checklist-sum', d);
      const up = () => { const n = bs.filter(b => b.checked).length; sum.innerHTML = `[${'#'.repeat(n * 4)}${'.'.repeat((bs.length - n) * 4)}] <b>${n}/${bs.length}</b>`; };
      d.addEventListener('change', up); up();
    },
    days(d) {
      const bs = $$('.ui-days button', d), o = $('[data-days-out]', d);
      const up = () => { const n = bs.filter(pressed).length; o.textContent = T(`${n} days a week`, `${n} روز در هفته`); };
      bs.forEach(b => b.addEventListener('click', e => { press(b, !pressed(b)); if (pressed(b)) wave(b, e.clientX); up(); })); up();
    },
    slider(d) { const r = $('input', d), o = $('output', d); r.addEventListener('input', () => o.textContent = r.value); },
    range(d) {
      const [a, b] = $$('input', d), w = $('.ui-dual', d), o = $('output', d);
      const up = e => {
        if (+a.value > +b.value) (e?.target === a ? a : b).value = e?.target === a ? b.value : a.value;
        w.style.setProperty('--a', a.value + '%'); w.style.setProperty('--b', b.value + '%'); o.textContent = `${a.value} – ${b.value}`;
      };
      w.addEventListener('input', up); up();
    },
    stepper(d) {
      const i = $('input', d);
      $$('[data-step]', d).forEach(b => b.addEventListener('click', () => { i.value = clamp(+i.value + +b.dataset.step, +i.min, +i.max); i.dispatchEvent(new Event('change', { bubbles: true })); }));
      i.addEventListener('change', () => { i.value = clamp(Math.round(+i.value || 0), +i.min, +i.max); });
    },
    dial(d) {
      const s = $('.ui-dial', d), v = $('.ui-dial-value', d);
      const set = n => { n = Math.round(clamp(n, 10, 30)); s.style.setProperty('--v', (n - 10) / 20); s.setAttribute('aria-valuenow', n); v.textContent = n + '°'; };
      drag(s, e => {
        const r = s.getBoundingClientRect();
        let a = Math.atan2(e.clientX - (r.left + r.width / 2), (r.top + r.height / 2) - e.clientY) * 180 / Math.PI;
        set(10 + clamp((a + 135) / 270, 0, 1) * 20);
      });
      s.addEventListener('keydown', e => { const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); set(+s.getAttribute('aria-valuenow') + k); } });
      set(21);
    },
    wheel(d) {
      const w = $('.ui-wheel', d), os = $$('[role=option]', w);
      const up = () => { const i = clamp(Math.round(w.scrollTop / 40), 0, os.length - 1); os.forEach((o, j) => o.setAttribute('aria-selected', String(i === j))); w.setAttribute('aria-activedescendant', ''); };
      w.addEventListener('scroll', up, { passive: true });
      w.addEventListener('keydown', e => { const k = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); w.scrollBy({ top: k * 40, behavior: reduce.matches ? 'auto' : 'smooth' }); } });
      os.forEach((o, i) => o.addEventListener('click', () => w.scrollTo({ top: i * 40, behavior: 'smooth' })));
      w.scrollTop = 9 * 40; up();
    },
    pad(d) {
      const p = $('.ui-pad', d), o = $('output', d); let x = 50, y = 50;
      const set = () => { x = clamp(Math.round(x), 0, 100); y = clamp(Math.round(y), 0, 100); p.style.setProperty('--x', x); p.style.setProperty('--y', y); o.textContent = `x ${x} · y ${y}`; };
      drag(p, e => { const r = p.getBoundingClientRect(); x = (e.clientX - r.left) / r.width * 100; y = (e.clientY - r.top) / r.height * 100; set(); });
      p.addEventListener('keydown', e => { const k = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (k) { e.preventDefault(); x += k[0]; y += k[1]; set(); } });
    },
    timer(d) {
      const b = $('[data-timer]', d), o = $('output', d), ring = $('.ui-timer', d), total = 30; let left = total, id = 0, last = 0;
      const show = () => { o.textContent = mmss(Math.ceil(left)); ring.style.setProperty('--t', left / total); };
      const stop = () => { cancelAnimationFrame(id); id = 0; b.textContent = b.dataset.start; };
      const tick = now => { left = Math.max(0, left - (now - last) / 1000); last = now; show(); if (left > 0) id = requestAnimationFrame(tick); else { stop(); toast(T('Time is up', 'وقت تمام شد')); left = total; show(); } };
      b.addEventListener('click', () => { if (id) stop(); else { last = performance.now(); id = requestAnimationFrame(tick); b.textContent = b.dataset.pause; } });
    },
    balance(d) { const r = $('input', d), o = $('output', d); const up = () => o.textContent = `L ${50 - +r.value} · R ${50 + +r.value}`; r.addEventListener('input', up); up(); },
    arc(d) {
      const s = $('.ui-arc', d), path = $('.ui-arc-fill', d), knob = $('.ui-arc-knob', d), o = $('output', d), len = path.getTotalLength();
      const set = n => {
        n = Math.round(clamp(n, 0, 100)); s.style.setProperty('--v', n); s.setAttribute('aria-valuenow', n); o.textContent = n;
        const pt = path.getPointAtLength(len * n / 100); knob.setAttribute('cx', pt.x); knob.setAttribute('cy', pt.y);
      };
      drag(s, e => {
        const r = s.getBoundingClientRect(), k = r.width / 200;
        const a = Math.atan2((100 * k + r.top) - e.clientY, e.clientX - (r.left + 100 * k));
        set((1 - clamp(a, 0, Math.PI) / Math.PI) * 100);
      });
      s.addEventListener('keydown', e => { const k = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5 }[e.key]; if (k) { e.preventDefault(); set(+s.getAttribute('aria-valuenow') + k); } });
      set(65);
    },
    tags(d) {
      const ul = $('ul', d), i = $('input', d);
      const add = t => {
        const li = document.createElement("li"); li.textContent = t; li.dataset.t = t;
        const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', T('Remove ', 'حذف ') + t);
        x.addEventListener('click', () => { li.remove(); i.focus(); }); li.append(x); ul.append(li); return li;
      };
      $$('li', ul).forEach(li => { const t = li.textContent; li.remove(); add(t); });
      i.addEventListener('keydown', e => {
        const v = i.value.trim().replace(/,$/, '');
        if ((e.key === 'Enter' || e.key === ',') && v) { e.preventDefault(); if (![...ul.children].some(li => li.dataset.t === v)) wave(add(v)); i.value = ''; }
        else if (e.key === 'Backspace' && !i.value && ul.lastElementChild) ul.lastElementChild.remove();
      });
    },
    keypad(d) {
      const dots = $('.ui-keypad-dots', d), keys = $('.ui-keypad-keys', d); let code = '';
      const show = () => { dots.innerHTML = '<i></i>'.repeat(4); [...dots.children].forEach((x, j) => x.classList.toggle('is-on', j < code.length)); dots.setAttribute('aria-label', T(`Code: ${code.length} of 4`, `کد: ${code.length} از ۴`)); };
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].forEach(k => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = k;
        if (k === '⌫') b.setAttribute('aria-label', T('Delete', 'پاک کردن'));
        b.addEventListener('click', () => {
          if (k === '⌫') code = code.slice(0, -1);
          else if (k === 'OK') { if (code.length === 4) { dots.classList.add('is-ok'); toast(T('Unlocked', 'باز شد')); setTimeout(() => { code = ''; dots.classList.remove('is-ok'); show(); }, 900); } }
          else if (code.length < 4) code += k;
          show();
        });
        keys.append(b);
      });
      show();
    },
    card(d) {
      // Practice only: values stay in these fields, and nothing is stored or sent.
      const w = $('.ui-card', d), [num, exp, cvc] = $$('[data-card]', d), slots = $('.ui-card-number', d), note = $('.ui-card-note', d), state = $('.ui-card-state', d);
      const latin = s => s.replace(/[۰-۹]/g, c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '');
      slots.innerHTML = '<span><i></i><i></i><i></i><i></i></span>'.repeat(4);
      const cells = $$('i', slots); cells.forEach(c => { c.textContent = '#'; });
      // The number is grouped as it is typed; the caret stays behind the digit it was behind.
      const format = (el, shape) => {
        const before = latin(el.value.slice(0, el.selectionStart)).length, out = shape(latin(el.value));
        if (out === el.value) return;
        el.value = out;
        let at = 0; for (let n = 0; at < out.length && n < before; at++) if (/\d/.test(out[at])) n++;
        if (at === out.length - 1 && /\D/.test(out[at])) at++;
        el.setSelectionRange(at, at);
      };
      const sums = s => [...s].reverse().reduce((a, c, i) => { let n = +c; if (i % 2 && (n *= 2) > 9) n -= 9; return a + n; }, 0) % 10 === 0;
      const date = s => { const m = +s.slice(0, 2), now = new Date(); return m > 0 && m < 13 && new Date(2000 + +s.slice(2), m, 1) > now; };
      let was = false;
      const show = () => {
        const n = latin(num.value), e = latin(exp.value), c = latin(cvc.value);
        cells.forEach((el, i) => { el.textContent = n[i] || '#'; el.classList.toggle('is-on', i < n.length); });
        $('[data-face=exp]', d).textContent = (e.slice(0, 2) || '--').padEnd(2, '-') + '/' + e.slice(2).padEnd(2, '-');
        $('[data-face=cvc]', d).textContent = c.padEnd(3, '.');
        const badNum = n.length === 16 && !sums(n), badExp = e.length === 4 && !date(e), ok = n.length === 16 && e.length === 4 && c.length === 3 && !badNum && !badExp;
        num.setAttribute('aria-invalid', String(badNum)); exp.setAttribute('aria-invalid', String(badExp));
        w.classList.toggle('is-ok', ok); w.classList.toggle('is-bad', badNum || badExp);
        state.textContent = ok ? '[ok]' : badNum || badExp ? '[!!]' : '[..]';
        const text = badNum ? T('That number has a typo in it.', 'یک رقم این شماره اشتباه است.') : badExp ? T('That date is past or not a real month.', 'این تاریخ گذشته یا ماهش درست نیست.') : ok ? T('All three fit. Nothing was sent.', 'هر سه درست است. چیزی فرستاده نشد.') : note.dataset.idle;
        if (note.textContent !== text) note.textContent = text;
        if (ok && !was) { w.classList.remove('is-back'); wave($('.ui-card-front', d)); }
        was = ok;
      };
      num.addEventListener('input', () => { format(num, s => s.slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')); show(); if (latin(num.value).length === 16 && num.getAttribute('aria-invalid') === 'false' && num.selectionStart === num.value.length) exp.focus(); });
      exp.addEventListener('input', () => { format(exp, s => { s = (/^[2-9]/.test(s) ? '0' + s : s).slice(0, 4); return s.length > 2 ? s.slice(0, 2) + '/' + s.slice(2) : s; }); show(); if (latin(exp.value).length === 4 && exp.getAttribute('aria-invalid') === 'false') cvc.focus(); });
      cvc.addEventListener('input', () => { format(cvc, s => s.slice(0, 3)); show(); });
      cvc.addEventListener('focus', () => { if (!was) w.classList.add('is-back'); });
      cvc.addEventListener('blur', () => w.classList.remove('is-back'));
      [[exp, num], [cvc, exp]].forEach(([el, prev]) => el.addEventListener('keydown', e => { if (e.key === 'Backspace' && !el.value) { e.preventDefault(); prev.focus(); } }));
    },
    code(d) {
      const w = $('.ui-code', d), fs = $$('input', w);
      const check = () => { const ok = fs.every(f => f.value); w.classList.toggle('is-ok', ok); if (ok) wave(w); };
      fs.forEach((f, i) => {
        f.addEventListener('input', () => { f.value = f.value.replace(/\D/g, '').slice(-1); if (f.value && fs[i + 1]) fs[i + 1].focus(); check(); });
        f.addEventListener('keydown', e => {
          if (e.key === 'Backspace' && !f.value && fs[i - 1]) { fs[i - 1].focus(); fs[i - 1].value = ''; e.preventDefault(); check(); }
          if (e.key === 'ArrowLeft' && fs[i - 1]) fs[i - 1].focus();
          if (e.key === 'ArrowRight' && fs[i + 1]) fs[i + 1].focus();
        });
        f.addEventListener('paste', e => { e.preventDefault(); const s = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); fs.forEach((x, j) => x.value = s[j] || ''); fs[Math.min(s.length, 5)].focus(); check(); });
      });
    },
    command(d) {
      const i = $('input', d), ul = $('ul', d);
      const all = [['open settings', 'G S'], ['open inbox', 'G I'], ['new note', 'N'], ['copy page link', 'C'], ['switch theme', 'T'], ['toggle motion', 'M'], ['share this page', 'S'], ['search notes', '/']];
      let list = [], at = 0;
      const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
      const render = () => {
        const q = i.value.trim().toLowerCase();
        list = all.filter(([n]) => { let j = 0; for (const c of n) if (c === q[j]) j++; return j === q.length; });
        at = clamp(at, 0, Math.max(0, list.length - 1));
        ul.innerHTML = list.length ? list.map(([n, k], j) => { let qi = 0; const h = [...n].map(c => c === q[qi] ? (qi++, `<mark>${esc(c)}</mark>`) : esc(c)).join(''); return `<li role="option" id="cmd-${j}" aria-selected="${j === at}">${h}<kbd>${k}</kbd></li>`; }).join('') : `<li role="option" aria-disabled="true">${T('No command', 'فرمانی نیست')}</li>`;
        i.setAttribute('aria-activedescendant', list.length ? 'cmd-' + at : '');
      };
      const run = j => { if (list[j]) { toast('> ' + list[j][0]); i.value = ''; at = 0; render(); } };
      i.addEventListener('input', () => { at = 0; render(); });
      i.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') at = (at + 1) % Math.max(1, list.length); else if (e.key === 'ArrowUp') at = (at - 1 + list.length) % Math.max(1, list.length);
        else if (e.key === 'Enter') return run(at), e.preventDefault(); else return;
        e.preventDefault(); render(); ul.children[at]?.scrollIntoView({ block: 'nearest' });
      });
      ul.addEventListener('pointerdown', e => { e.preventDefault(); const li = e.target.closest('li'); if (li) run([...ul.children].indexOf(li)); });
      render();
    },
    // Changes the sample word only; the page keeps its own language.
    lang(d) {
      const all = $$('.ui-lang', d), word = $('.demo-lang-word', d);
      d.addEventListener('click', e => {
        const b = e.target.closest('.ui-lang'); if (!b) return;
        const next = b.dataset.current === 'fa' ? 'en' : 'fa';
        all.forEach(x => { x.dataset.current = next; });
        word.textContent = next === 'fa' ? 'سلام' : 'Hello'; word.lang = next;
      });
    },
    composer(d) {
      const t = $('textarea', d), b = $('button', d), log = $('ol', d);
      const grow = () => { t.style.height = 'auto'; t.style.height = Math.min(120, t.scrollHeight) + 'px'; };
      const send = () => { const v = t.value.trim(); if (!v) return; const li = document.createElement('li'); li.textContent = v; log.append(li); log.scrollTop = log.scrollHeight; t.value = ''; grow(); t.focus(); };
      t.addEventListener('input', grow); b.addEventListener('click', send);
      t.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
    },
    shortcut(d) {
      const b = $('.ui-shortcut', d); let keys = ['Ctrl', 'K'];
      const show = rec => { b.innerHTML = rec ? `<em>${b.dataset.idle}</em>` : keys.map(k => `<span>${k}</span>`).join(''); };
      b.addEventListener('click', () => { b.classList.add('is-rec'); show(true); });
      b.addEventListener('keydown', e => {
        if (!b.classList.contains('is-rec')) return;
        e.preventDefault();
        if (e.key === 'Escape') { b.classList.remove('is-rec'); return show(); }
        if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
        keys = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Meta', e.key.length === 1 ? e.key.toUpperCase() : e.key].filter(Boolean);
        b.classList.remove('is-rec'); show(); wave(b);
      });
      b.addEventListener('blur', () => { if (b.classList.contains('is-rec')) { b.classList.remove('is-rec'); show(); } });
    },
    scrub(d) {
      const h = $('.ui-scrub-handle', d), i = $('input', d); let x0 = 0, v0 = 0;
      const set = v => { i.value = clamp(Math.round(v), +i.min, +i.max); i.dispatchEvent(new Event('input', { bubbles: true })); };
      drag(h, e => set(v0 + (e.clientX - x0) / 2), null, e => { x0 = e.clientX; v0 = +i.value || 0; });
      // Hold an arrow to keep stepping; Shift steps by ten.
      $$('[data-d]', d).forEach(b => {
        let t = 0;
        const stop = () => clearTimeout(t);
        const go = (e, first) => { set((+i.value || 0) + b.dataset.d * (e.shiftKey ? 10 : 1)); t = setTimeout(() => go(e), first ? 380 : 55); };
        b.addEventListener('pointerdown', e => { e.preventDefault(); go(e, true); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => b.addEventListener(k, stop));
      });
      i.addEventListener('change', () => set(+i.value || 0));
    },
    password(d) {
      const i = $('input', d), b = $('button', d), s = $('.ui-strength', d), em = $('em', s);
      const words = [T('', ''), T('weak', 'ضعیف'), T('fair', 'متوسط'), T('good', 'خوب'), T('strong', 'قوی')];
      b.addEventListener('click', () => { const show = i.type === 'password'; i.type = show ? 'text' : 'password'; press(b, show); b.textContent = show ? b.dataset.hide : b.dataset.show; });
      i.addEventListener('input', () => {
        const v = i.value; let n = 0;
        if (v.length >= 8) n++; if (v.length >= 12) n++; if (/[A-Z]/.test(v) && /[a-z]/.test(v)) n++; if (/\d/.test(v) && /[^\w]/.test(v)) n++;
        if (v && !n) n = 1; s.dataset.s = n; em.textContent = words[n];
      });
    },
    dates(d) {
      const w = $('.ui-dates', d), now = new Date(), f = new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-GB', { weekday: 'short' });
      const days = Array.from({ length: 21 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
      const nf = new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-GB', { day: 'numeric' }), full = new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-GB', { dateStyle: 'full' });
      w.innerHTML = days.map((x, i) => `<div role="option" id="day-${i}" aria-selected="${i === 2}" aria-label="${full.format(x)}"><small>${f.format(x)}</small><b>${nf.format(x)}</b></div>`).join('');
      const os = $$('[role=option]', w); let at = 2;
      const pick = j => { at = clamp(j, 0, os.length - 1); os.forEach((o, k) => { o.setAttribute('aria-selected', String(k === at)); }); w.setAttribute('aria-activedescendant', os[at].id); os[at].scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
      os.forEach((o, j) => o.addEventListener('click', () => pick(j)));
      w.addEventListener('keydown', e => { const k = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, Home: -99, End: 99 }[e.key]; if (k) { e.preventDefault(); pick(at + k); } });
      w.setAttribute('aria-activedescendant', 'day-2');
    },
    phrase(d) {
      const i = $('input', d), b = $('button', d);
      i.addEventListener('input', () => b.disabled = i.value.trim().toLowerCase() !== 'archive');
      b.addEventListener('click', () => { toast(T('Archived', 'بایگانی شد')); i.value = ''; b.disabled = true; });
    },
    signature(d) {
      const c = $('canvas', d), x = c.getContext('2d'); let last = null;
      const size = () => { const r = c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); c.width = r.width * k; c.height = r.height * k; x.setTransform(k, 0, 0, k, 0, 0); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#2bdcb2'; x.lineWidth = 2.2; };
      size();
      drag(c, e => { const r = c.getBoundingClientRect(), p = [e.clientX - r.left, e.clientY - r.top]; if (last) { x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke(); } last = p; }, () => last = null, () => { last = null; });
      $('button', d).addEventListener('click', () => x.clearRect(0, 0, c.width, c.height));
    },
    colour(d) {
      const [h, l] = $$('input', d), w = $('.ui-colour', d), o = $('output', d);
      const hex = (H, L) => { const S = .8, a = S * Math.min(L, 1 - L), f = n => { const k = (n + H / 30) % 12; return Math.round(255 * (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
      const up = () => { const c = hex(+h.value, +l.value / 100); w.style.setProperty('--col', c); l.style.setProperty('--hue-c', hex(+h.value, .5)); o.textContent = c; };
      w.addEventListener('input', up); up();
    },
    gradient(d) {
      const [a, r, b] = $$('input', d), v = $('.ui-gradient-view', d), code = $('code', d);
      const up = () => { const g = `linear-gradient(${r.value}deg, ${a.value}, ${b.value})`; v.style.background = g; code.textContent = 'background: ' + g + ';'; };
      d.addEventListener('input', up); up();
    },
    limit(d) {
      const t = $('textarea', d), o = $('output', d), w = $('.ui-limit', d), max = +t.maxLength;
      const up = () => { const n = [...t.value].length, left = max - n; o.textContent = left; w.style.setProperty('--u', n / max); w.style.setProperty('--lc', left <= 10 ? '#df796c' : left <= 25 ? '#e8c49c' : ''); };
      t.addEventListener('input', up); up();
    },
    pattern(d) {
      const p = $('.ui-pattern', d), line = $('polyline', p), out = $('.demo-out', d);
      const dots = Array.from({ length: 9 }, (_, i) => { const e = document.createElement('i'); e.style.left = (15 + (i % 3) * 35) + '%'; e.style.top = (15 + Math.floor(i / 3) * 35) + '%'; p.append(e); return e; });
      let seq = [], tail = null;
      const draw = () => line.setAttribute('points', [...seq.map(i => `${25.5 + (i % 3) * 52.5},${25.5 + Math.floor(i / 3) * 52.5}`), ...(tail ? [tail] : [])].join(' '));
      drag(p, e => {
        const r = p.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 150, y = (e.clientY - r.top) / r.height * 150;
        dots.forEach((_, i) => { const dx = x - (22.5 + (i % 3) * 52.5), dy = y - (22.5 + Math.floor(i / 3) * 52.5); if (dx * dx + dy * dy < 300 && !seq.includes(i)) { seq.push(i); dots[i].classList.add('is-on'); } });
        tail = seq.length ? `${x},${y}` : null; draw();
      }, () => { tail = null; draw(); out.textContent = seq.length ? seq.map(i => i + 1).join(' → ') : ''; if (seq.length > 3) toast(T('Pattern saved', 'الگو ذخیره شد')); setTimeout(() => { seq = []; dots.forEach(x => x.classList.remove('is-on')); draw(); }, 900); },
      () => { seq = []; dots.forEach(x => x.classList.remove('is-on')); });
    },
    hold(d) {
      const b = $('.ui-hold', d), lab = $('.ui-hold-label', d); let id = 0, t0 = 0, done = false;
      const set = v => b.style.setProperty('--h', v);
      const stop = () => { cancelAnimationFrame(id); id = 0; if (!done) set(0); };
      const tick = now => { const v = Math.min(1, (now - t0) / 1200); set(v); if (v < 1) id = requestAnimationFrame(tick); else { done = true; b.classList.add('is-done'); lab.textContent = b.dataset.done; wave(b); setTimeout(() => { done = false; b.classList.remove('is-done'); lab.textContent = b.dataset.idle; set(0); }, 2200); } };
      const go = () => { if (id || done) return; t0 = performance.now(); id = requestAnimationFrame(tick); };
      b.addEventListener('pointerdown', go); ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => b.addEventListener(k, stop));
      b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); go(); } });
      b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') stop(); });
      b.addEventListener('contextmenu', e => e.preventDefault());
    },
    toolbar(d) {
      const bs = $$('button', d);
      bs.forEach((b, i) => {
        b.tabIndex = i ? -1 : 0;
        b.addEventListener('click', () => press(b, !pressed(b)));
        b.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; const n = bs[(i + k + bs.length) % bs.length]; b.tabIndex = -1; n.tabIndex = 0; n.focus(); });
      });
    },
    copy(d) {
      const b = $('.ui-copy', d), text = $('.ui-snippet', d).textContent; let t;
      b.addEventListener('click', async e => {
        try { await navigator.clipboard.writeText(text); } catch { return toast(T('Copy is blocked here', 'کپی اینجا بسته است')); }
        b.dataset.state = 'done'; b.textContent = b.dataset.done; wave(b, e.clientX);
        clearTimeout(t); t = setTimeout(() => { delete b.dataset.state; b.textContent = b.dataset.label; }, 2200);
      });
    },
    player(d) {
      const b = $('.ui-player-play', d), r = $('input', d), o = $('output', d); let id = 0, last = 0;
      const show = () => { fill(r); o.textContent = `${mmss(+r.value)} / 3:00`; };
      const tick = now => { r.value = +r.value + (now - last) / 1000; last = now; show(); if (+r.value >= 180) { r.value = 0; stop(); show(); } else id = requestAnimationFrame(tick); };
      const stop = () => { cancelAnimationFrame(id); id = 0; press(b, false); b.setAttribute('aria-label', T('Play', 'پخش')); };
      b.addEventListener('click', () => { if (id) return stop(); press(b, true); b.setAttribute('aria-label', T('Pause', 'توقف')); last = performance.now(); id = requestAnimationFrame(tick); });
      r.addEventListener('input', show);
    },
    slide(d) {
      const s = $('.ui-slide', d), k = $('.ui-slide-knob', d); let x0 = 0, x = 0, max = 0, moved = false;
      const set = v => { x = v; s.style.setProperty('--s', v + 'px'); s.style.setProperty('--sp', max ? v / max : 0); };
      const finish = () => { set(max); s.classList.add('is-done'); wave(s); toast(T('Published', 'منتشر شد')); setTimeout(() => { s.classList.remove('is-done'); s.classList.add('is-back'); set(0); setTimeout(() => s.classList.remove('is-back'), 400); }, 1400); };
      drag(k, e => { const v = clamp(e.clientX - x0, 0, max); if (v > 4) moved = true; set(v); },
        () => { if (x >= max * .9) finish(); else { s.classList.add('is-back'); set(0); setTimeout(() => s.classList.remove('is-back'), 400); } },
        e => { if (s.classList.contains('is-done')) return false; max = s.clientWidth - k.offsetWidth - 6; x0 = e.clientX; moved = false; s.classList.remove('is-back'); });
      k.addEventListener('click', () => { if (moved) { moved = false; return; } if (!s.classList.contains('is-done')) { max = s.clientWidth - k.offsetWidth - 6; finish(); } });
    },
    drop(d) {
      const z = $('.ui-drop', d), i = $('input', d), ul = $('ul', d);
      const kb = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
      const list = fs => { ul.innerHTML = ''; [...fs].slice(0, 5).forEach(f => { const li = document.createElement('li'); li.textContent = `${f.name} · ${kb(f.size)}`; ul.append(li); }); };
      ['dragenter', 'dragover'].forEach(k => z.addEventListener(k, e => { e.preventDefault(); z.classList.add('is-over'); }));
      ['dragleave', 'drop'].forEach(k => z.addEventListener(k, e => { e.preventDefault(); z.classList.remove('is-over'); }));
      z.addEventListener('drop', e => list(e.dataTransfer.files));
      i.addEventListener('change', () => list(i.files));
    },
    submit(d) {
      const b = $('.ui-submit', d), l = $('span', b);
      b.addEventListener('click', () => {
        if (b.dataset.state) return;
        b.dataset.state = 'busy'; b.setAttribute('aria-busy', 'true'); l.textContent = b.dataset.busy + '…';
        setTimeout(() => { b.dataset.state = 'done'; b.removeAttribute('aria-busy'); l.textContent = b.dataset.done; wave(b); }, 1200);
        setTimeout(() => { delete b.dataset.state; l.textContent = b.dataset.idle; }, 2900);
      });
    },
    confirm(d) {
      const ask = $('[data-ask]', d), p = $('p', d), o = $('output', d);
      ask.addEventListener('click', () => { ask.hidden = true; p.hidden = false; o.textContent = ''; $('[data-no]', d).focus(); });
      const back = msg => { p.hidden = true; ask.hidden = false; o.textContent = msg; ask.focus(); };
      $('[data-yes]', d).addEventListener('click', () => back(T('Draft deleted', 'پیش‌نویس حذف شد')));
      $('[data-no]', d).addEventListener('click', () => back(''));
    },
    swipe(d) {
      const sign = rtl ? 1 : -1;
      $$('li', d).forEach(li => {
        const row = $('.ui-swipe-row', li), act = $('.ui-swipe-act', li); let x0 = 0, x = 0;
        const set = v => { x = v; row.style.setProperty('--x', v + 'px'); };
        const gone = () => { li.classList.add('is-gone'); toast(T('Archived', 'بایگانی شد')); setTimeout(() => li.remove(), 360); };
        drag(row, e => { set(clamp((e.clientX - x0) * -sign, 0, li.clientWidth) * -sign); },
          () => { row.classList.add('is-back'); const a = Math.abs(x); if (a > li.clientWidth * .6) gone(); else { set(a > 48 ? 96 * sign : 0); act.tabIndex = a > 48 ? 0 : -1; } setTimeout(() => row.classList.remove('is-back'), 320); },
          e => { x0 = e.clientX - x; row.classList.remove('is-back'); });
        act.addEventListener('click', gone);
        row.addEventListener('keydown', e => { if (e.key === 'Delete' || e.key === 'Backspace') gone(); });
      });
    },
    record(d) {
      const b = $('.ui-record-btn', d), w = $('.ui-record-wave', d), o = $('output', d), bars = ' ▁▂▃▄▅▆▇█'; let id = 0, t0 = 0, hist = [];
      const tick = () => { hist.push(bars[1 + Math.floor(Math.random() * 8)]); hist = hist.slice(-16); w.textContent = hist.join(''); o.textContent = mmss((performance.now() - t0) / 1000); };
      b.addEventListener('click', () => {
        if (id) { clearInterval(id); id = 0; press(b, false); toast(T('Recording kept on this page only', 'ضبط فقط در همین صفحه ماند')); return; }
        press(b, true); t0 = performance.now(); hist = []; id = setInterval(tick, reduce.matches ? 500 : 90);
      });
    },
    compare(d) {
      const c = $('.ui-compare', d), r = $('input', d), b = $('.ui-compare-b', d);
      const ramp = ' .:-=+*#%@'; let s = '';
      for (let y = 0; y < 17; y++) { for (let x = 0; x < 60; x++) { const dx = (x / 60 - .3) * 1.8, dy = (y / 17 - .4); s += ramp[clamp(Math.round((1 - Math.hypot(dx, dy) * 1.6) * 9), 0, 9)]; } s += '\n'; }
      b.dataset.ascii = s;
      const up = () => c.style.setProperty('--c', r.value + '%'); r.addEventListener('input', up); up();
    },
    split(d) { const o = $('output', d); menu($('.ui-split-more', d), $('.ui-menu', d), t => o.textContent = '→ ' + t); },
    menu(d) { const o = $('output', d); menu($('[aria-haspopup]', d), $('.ui-menu', d), t => o.textContent = '→ ' + t); },
    mute(d) { const b = $('.ui-mute', d); b.addEventListener('click', () => { press(b, !pressed(b)); b.setAttribute('aria-label', pressed(b) ? T('Unmute', 'صدا') : T('Mute', 'بی‌صدا')); }); },
    zoom(d) {
      const v = $('.ui-zoom-view', d), o = $('output', d); let z = 100;
      $$('[data-z]', d).forEach(b => b.addEventListener('click', () => { z = clamp(z + 25 * b.dataset.z, 50, 200); v.style.setProperty('--z', z / 100); o.textContent = z + '%'; }));
    },
    reactions(d) {
      $$('button', d).forEach(b => b.addEventListener('click', e => { const on = !pressed(b), o = $('output', b); press(b, on); o.textContent = +o.textContent + (on ? 1 : -1); if (on) wave(b, e.clientX); }));
    },
    countdown(d) {
      const bs = $$('b', d);
      const up = () => { const now = new Date(), end = new Date(now.getFullYear() + 1, 0, 1); let s = Math.max(0, Math.floor((end - now) / 1000)); [86400, 3600, 60, 1].forEach((u, i) => { bs[i].textContent = String(Math.floor(s / u)).padStart(2, '0'); s %= u; }); };
      up(); setInterval(up, 1000);
    },
    poll(d) {
      const f = $('.ui-poll', d), bs = $$('button', f);
      bs.forEach(b => b.addEventListener('click', () => {
        if (f.classList.contains('is-voted')) return;
        const total = bs.reduce((n, x) => n + +x.dataset.v, 0) + 1;
        bs.forEach(x => { const v = Math.round((+x.dataset.v + (x === b)) / total * 100); x.style.setProperty('--v', v); $('b', x).textContent = v + '%'; });
        b.classList.add('is-mine'); f.classList.add('is-voted'); wave(b);
      }));
    },
    avatars(d) { $$('.ui-avatars span', d).forEach((s, i) => s.style.setProperty('--i', i)); },
    chart(d) {
      // One value set, five looks. Each switch replays the fill with an ease-out, and the hours count up with it.
      const fig = $('.ui-chart', d), rows = $$('.ui-chart-rows p', d), kinds = $$('[data-k]', d); let timer;
      const cells = (n, on, off) => Array.from({ length: 10 }, (_, k) => k < n ? `<i>${on}</i>` : `<i class="is-off">${off}</i>`).join('');
      const draw = (kind, x) => {
        const n = Math.round(x), f = Math.floor(x);
        if (kind === 'smooth') return '█'.repeat(f) + (f < 10 ? ' ▏▎▍▌▋▊▉'[Math.floor((x - f) * 8)] : '');
        if (kind === 'hash') return '[' + '#'.repeat(n) + '-'.repeat(10 - n) + ']';
        return kind === 'dots' ? cells(n, '●', '·') : kind === 'cols' ? cells(n, '', '') : cells(n, '█', '░');
      };
      const run = kind => {
        clearTimeout(timer); fig.dataset.kind = kind; let k = 0;
        const tick = () => {
          k++; const t = reduce.matches ? 1 : Math.min(1, k / 18), e = 1 - (1 - t) ** 3;
          rows.forEach(r => { const c = $('code', r), x = +c.dataset.v * e, h = draw(kind, x); if (kind === 'smooth' || kind === 'hash') c.textContent = h; else c.innerHTML = h; $('b', r).textContent = Math.round(x) + 'h'; });
          if (t < 1) timer = setTimeout(tick, 32);
        };
        tick();
      };
      kinds.forEach(b => b.addEventListener('click', () => { kinds.forEach(x => press(x, x === b)); run(b.dataset.k); }));
      run('blocks');
    },
    table(d) {
      const tb = $('tbody', d), ths = $$('th', d);
      $$('th button', d).forEach(b => b.addEventListener('click', () => {
        const th = b.parentNode, k = +b.dataset.k, asc = th.getAttribute('aria-sort') !== 'ascending';
        ths.forEach(x => x.removeAttribute('aria-sort')); th.setAttribute('aria-sort', asc ? 'ascending' : 'descending');
        [...tb.rows].sort((a, c) => { const x = a.cells[k].textContent, y = c.cells[k].textContent; return (isNaN(x) ? x.localeCompare(y) : x - y) * (asc ? 1 : -1); }).forEach(r => tb.append(r));
      }));
    },
    uploads(d) {
      const lis = $$('li', d), b = $('button', d);
      b.addEventListener('click', () => {
        b.disabled = true;
        lis.forEach((li, i) => {
          let p = 0; li.classList.remove('is-done');
          const id = setInterval(() => {
            p = Math.min(100, p + 3 + Math.random() * (8 - i * 2)); li.querySelector('i').style.setProperty('--p', p + '%'); $('output', li).textContent = Math.round(p) + '%';
            if (p >= 100) { clearInterval(id); li.classList.add('is-done'); $('output', li).textContent = '✓'; if (lis.every(x => x.classList.contains('is-done'))) { b.disabled = false; toast(T('Three files ready', 'سه فایل آماده شد')); } }
          }, 80);
        });
      });
    },
    index(d) {
      const list = $('.ui-index-list', d), lis = $$('li', list), bs = $$('.ui-index-rail button', d);
      bs.forEach(b => b.addEventListener('click', () => {
        const li = lis.find(x => x.dataset.l === b.textContent); if (!li) return;
        lis.forEach(x => x.classList.toggle('is-hit', x === li)); bs.forEach(x => x.classList.toggle('is-on', x === b));
        list.scrollTo({ top: li.offsetTop - list.offsetTop, behavior: reduce.matches ? 'auto' : 'smooth' });
      }));
    },
    spinner(d) {
      const ss = $$('[data-frames]', d); let n = 0;
      const tick = () => { n++; ss.forEach(s => { const f = [...s.dataset.frames]; const len = s.dataset.frames.includes('.') ? 3 : 1; s.textContent = len === 3 ? ['.  ', '.. ', '...', '   '][n % 4] : f[n % f.length]; }); };
      tick(); if (!reduce.matches) setInterval(tick, 110);
    },
    banner(d) {
      const bn = $('.ui-banner', d), again = $('[data-again]', d);
      $('button', bn).addEventListener('click', () => { bn.hidden = true; again.hidden = false; again.focus(); });
      again.addEventListener('click', () => { bn.hidden = false; again.hidden = true; });
    },
    skeleton(d) {
      const s = $('.ui-skeleton', d), sp = $$('span', s), b = $('button', d), text = ['AB', T('A title goes here', 'اینجا عنوان می‌آید'), T('A short line below it', 'و یک خط کوتاه زیرش')];
      const load = () => { s.classList.remove('is-loaded'); s.setAttribute('aria-busy', 'true'); sp.forEach(x => x.textContent = ''); setTimeout(() => { s.classList.add('is-loaded'); s.setAttribute('aria-busy', 'false'); sp.forEach((x, i) => x.textContent = text[i]); }, 1600); };
      b.addEventListener('click', load); load();
    },
    bell(d) {
      const w = $('.ui-bell', d), b = $('button', w), ul = $('ul', w), n = $('b', b);
      b.addEventListener('click', () => {
        const open = ul.hidden; ul.hidden = !open; b.setAttribute('aria-expanded', String(open));
        if (open && n.textContent) { w.classList.remove('is-ring'); void w.offsetWidth; w.classList.add('is-ring'); n.textContent = ''; b.setAttribute('aria-label', T('Notifications', 'اعلان‌ها')); }
      });
      document.addEventListener('pointerdown', e => { if (!ul.hidden && !w.contains(e.target)) { ul.hidden = true; b.setAttribute('aria-expanded', 'false'); } });
    },
    refresh(d) {
      const b = $('button', d), o = $('output', d);
      b.addEventListener('click', () => { b.classList.remove('is-spin'); void b.offsetWidth; b.classList.add('is-spin'); o.textContent = o.dataset.just; clearTimeout(b._t); b._t = setTimeout(() => o.textContent = o.dataset.ago, 6000); });
    },
    toast(d) { const b = $('button', d); b.addEventListener('click', () => toast(b.dataset.msg)); },
    toasts(d) { const b = $('button', d); b.addEventListener('click', () => b.dataset.msgs.split('|').forEach((m, i) => setTimeout(() => toast(m), i * 260))); },
    hint(d) {
      const b = $('.ui-hint', d);
      b.addEventListener('click', () => b.classList.toggle('is-open'));
      b.addEventListener('keydown', e => { if (e.key === 'Escape') b.classList.remove('is-open'); });
      b.addEventListener('blur', () => b.classList.remove('is-open'));
    },
    modal(d) { dialog($('dialog', d), $(':scope > button', d)); },
    sheet(d) { dialog($('dialog', d), $(':scope > button', d)); },
    tour(d) {
      const ss = $$('[data-step]', d), p = $('.ui-tour-tip p', d), prev = $('[data-prev]', d), next = $('[data-next]', d); let at = 0;
      const tips = [T('Narrow the list down here.', 'فهرست را از اینجا کوتاه کنید.'), T('Or find something by name.', 'یا چیزی را با نامش پیدا کنید.'), T('Keep what you found for later.', 'چیزی را که یافتید نگه دارید.')];
      const show = () => { ss.forEach((s, i) => s.classList.toggle('is-on', i === at)); p.textContent = `${at + 1}/3 · ${tips[at]}`; prev.disabled = !at; next.textContent = at === 2 ? T('Done', 'تمام') : T('Next', 'بعدی'); };
      prev.addEventListener('click', () => { at = Math.max(0, at - 1); show(); });
      next.addEventListener('click', () => { if (at === 2) { toast(T('Tour finished', 'راهنما تمام شد')); at = 0; } else at++; show(); });
      show();
    },
    steps(d) {
      const ls = $$('li', d), prev = $('[data-prev]', d), next = $('[data-next]', d); let at = 1;
      const show = () => { ls.forEach((l, i) => { l.classList.toggle('is-done', i < at); if (i === at) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current'); }); prev.disabled = !at; next.disabled = at === ls.length - 1; };
      prev.addEventListener('click', () => { at--; show(); }); next.addEventListener('click', () => { at++; show(); }); show();
    },
    tabs(d) {
      const ts = $$('[role=tab]', d);
      const sel = t => { ts.forEach(x => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; }); t.focus(); };
      ts.forEach((t, i) => {
        t.addEventListener('click', () => sel(t));
        t.addEventListener('keydown', e => { const k = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key]; if (k) sel(ts[(i + k + ts.length) % ts.length]); else if (e.key === 'Home') sel(ts[0]); else if (e.key === 'End') sel(ts.at(-1)); });
      });
    },
    reorder(d) {
      const ol = $('.ui-reorder', d), said = $('[data-said]', d);
      const tell = li => { said.textContent = `${li.textContent.replace('⋮⋮', '')}: ${[...ol.children].indexOf(li) + 1}/${ol.children.length}`; };
      $$('li', ol).forEach(li => {
        let y0 = 0;
        drag(li, e => {
          const dy = e.clientY - y0; li.style.translate = `0 ${dy}px`;
          const h = li.offsetHeight + 6, sib = dy > h / 2 ? li.nextElementSibling : dy < -h / 2 ? li.previousElementSibling : null;
          if (sib) { if (dy > 0) sib.after(li); else sib.before(li); y0 += dy > 0 ? h : -h; li.style.translate = `0 ${e.clientY - y0}px`; }
        }, () => { li.classList.remove('is-drag'); li.style.translate = ''; tell(li); }, e => { y0 = e.clientY; li.classList.add('is-drag'); });
        li.addEventListener('keydown', e => {
          if (!e.altKey) return;
          if (e.key === 'ArrowUp' && li.previousElementSibling) li.previousElementSibling.before(li);
          else if (e.key === 'ArrowDown' && li.nextElementSibling) li.nextElementSibling.after(li);
          else return;
          e.preventDefault(); li.focus(); tell(li);
        });
      });
    },
    dock(d) {
      const dk = $('.ui-dock', d), as = $$('a', dk);
      dk.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; as.forEach(a => { const r = a.getBoundingClientRect(), dx = Math.abs(e.clientX - (r.left + r.width / 2)); a.style.setProperty('--m', 1 + .45 * Math.max(0, 1 - dx / 110)); }); });
      dk.addEventListener('pointerleave', () => as.forEach(a => a.style.removeProperty('--m')));
      as.forEach(a => a.addEventListener('click', e => { e.preventDefault(); toast('→ ' + a.getAttribute('aria-label')); }));
    },
    pager(d) {
      const nav = $('.ui-pager', d), last = 12; let at = 4;
      const btn = (label, page, attrs = '') => `<button type="button" data-p="${page}" ${attrs}>${label}</button>`;
      const render = () => {
        const set = [...new Set([1, at - 1, at, at + 1, last])].filter(p => p >= 1 && p <= last).sort((a, b) => a - b);
        let h = btn('‹', at - 1, `aria-label="${T('Previous', 'قبلی')}" ${at === 1 ? 'disabled' : ''}`), prev = 0;
        set.forEach(p => { if (p - prev > 1) h += '<span aria-hidden="true">…</span>'; h += btn(p, p, p === at ? 'aria-current="page"' : ''); prev = p; });
        nav.innerHTML = h + btn('›', at + 1, `aria-label="${T('Next', 'بعدی')}" ${at === last ? 'disabled' : ''}`);
      };
      nav.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; at = +b.dataset.p; render(); $(`[data-p="${at}"][aria-current]`, nav)?.focus(); });
      render();
    },
    tree(d) {
      $$('[role=group]', d).forEach(g => [...g.children].forEach((x, i) => x.style.setProperty('--i', i)));
      const items = () => $$('[role=treeitem]', d).filter(x => !x.parentNode.closest('[aria-expanded="false"]'));
      const focus = x => { $$('[role=treeitem]', d).forEach(y => y.tabIndex = -1); x.tabIndex = 0; x.focus(); };
      d.addEventListener('click', e => {
        const it = e.target.closest('[role=treeitem]'); if (!it) return; e.stopPropagation();
        if (it.hasAttribute('aria-expanded')) it.setAttribute('aria-expanded', String(it.getAttribute('aria-expanded') !== 'true'));
        else { $$('.is-sel', d).forEach(x => x.classList.remove('is-sel')); void it.offsetWidth; it.classList.add('is-sel'); }
        focus(it);
      });
      d.addEventListener('keydown', e => {
        const it = e.target.closest('[role=treeitem]'); if (!it) return; const vis = items(), i = vis.indexOf(it), ex = it.getAttribute('aria-expanded');
        if (e.key === 'ArrowDown' && vis[i + 1]) focus(vis[i + 1]);
        else if (e.key === 'ArrowUp' && vis[i - 1]) focus(vis[i - 1]);
        else if (e.key === 'ArrowRight' && ex === 'false') it.setAttribute('aria-expanded', 'true');
        else if (e.key === 'ArrowLeft' && ex === 'true') it.setAttribute('aria-expanded', 'false');
        else if (e.key === 'ArrowLeft') { const p = it.parentNode.closest('[role=treeitem]'); if (p) focus(p); }
        else if (e.key === 'Enter' || e.key === ' ') it.click();
        else return;
        e.preventDefault();
      });
    },
    carousel(d) {
      const ul = $('ul', d), lis = $$('li', ul), bs = $$('.ui-carousel-dots button', d);
      const cur = i => bs.forEach((b, j) => b.setAttribute('aria-current', String(i === j)));
      bs.forEach((b, i) => b.addEventListener('click', () => { lis[i].scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' }); cur(i); }));
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.intersectionRatio > .6) cur(lis.indexOf(e.target)); }), { root: ul, threshold: .6 });
      lis.forEach(l => io.observe(l)); cur(0);
    },
    resize(d) {
      const w = $('.ui-resize', d), h = $('.ui-resize-handle', d);
      const set = v => { v = Math.round(clamp(v, 20, 80)); w.style.setProperty('--w', v + '%'); h.setAttribute('aria-valuenow', v); };
      drag(h, e => { const r = w.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); }, () => h.classList.remove('is-drag'), () => h.classList.add('is-drag'));
      h.addEventListener('keydown', e => { const k = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (k) { e.preventDefault(); set(+h.getAttribute('aria-valuenow') + k); } });
      set(35);
    },
    selection(d) {
      const box = $('.ui-selectable', d), p = $('p', box), bar = $('.ui-selbar', box); let range = null;
      const hide = () => { bar.hidden = true; range = null; };
      document.addEventListener('selectionchange', () => {
        const s = getSelection();
        if (!s.rangeCount || s.isCollapsed || !p.contains(s.anchorNode) || !p.contains(s.focusNode)) { if (!bar.contains(document.activeElement)) hide(); return; }
        range = s.getRangeAt(0);
        const r = range.getBoundingClientRect(), b = box.getBoundingClientRect();
        bar.style.left = clamp(r.left + r.width / 2 - b.left, 60, b.width - 60) + 'px'; bar.style.top = (r.top - b.top) + 'px'; bar.hidden = false;
      });
      bar.addEventListener('pointerdown', e => e.preventDefault());
      bar.addEventListener('click', async e => {
        const act = e.target.closest('button')?.dataset.act; if (!act || !range) return;
        const text = range.toString();
        if (act === 'copy') { try { await navigator.clipboard.writeText(text); toast(T('Copied', 'کپی شد')); } catch { toast(T('Copy is blocked here', 'کپی اینجا بسته است')); } }
        else if (act === 'mark') { try { const m = document.createElement('mark'); range.surroundContents(m); } catch { toast(T('Pick inside one line of text', 'داخل یک تکه متن انتخاب کنید')); } }
        else toast(T(`${[...text].length} characters, ${text.trim().split(/\s+/).length} words`, `${[...text].length} کاراکتر، ${text.trim().split(/\s+/).length} کلمه`));
        getSelection().removeAllRanges(); hide();
      });
    },
    scrollbar(d) {
      const s = $('.ui-scroll', d), o = $('output', d);
      const up = () => { const max = s.scrollHeight - s.clientHeight, v = max ? Math.round(s.scrollTop / max * 100) : 0, n = Math.round(v / 10); o.textContent = `[${'#'.repeat(n)}${'.'.repeat(10 - n)}] ${v}%`; };
      s.addEventListener('scroll', up, { passive: true }); up();
    },
    radial(d) {
      // The ring turns without end: each pick takes the short way round, and a drag spins it freely.
      const w = $('.ui-radial', d), ul = $('ul', d), lis = $$('li', ul), o = $('output', d), n = lis.length, step = 360 / n; let r = 0;
      const turn = v => { r = v; ul.style.setProperty('--r', r + 'deg'); };
      const top = () => ((Math.round(-r / step) % n) + n) % n;
      const mark = () => { const i = top(); lis.forEach((x, j) => press($('button', x), j === i)); o.textContent = $('button', lis[i]).textContent; };
      const pick = i => { let delta = (-i * step - r) % 360; if (delta > 180) delta -= 360; if (delta < -180) delta += 360; turn(r + delta); mark(); };
      lis.forEach((li, i) => li.style.setProperty('--a', i * step));
      let a0 = 0, r0 = 0, moved = false;
      const angle = e => { const b = ul.getBoundingClientRect(); return Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2)) * 180 / Math.PI; };
      let down = null;
      ul.addEventListener('pointerdown', e => { if (e.button) return; down = e; a0 = angle(e); r0 = r; moved = false; });
      ul.addEventListener('pointermove', e => {
        if (!down) return;
        let da = angle(e) - a0; if (da > 180) da -= 360; if (da < -180) da += 360;
        if (!moved && Math.abs(da) < 4) return;
        if (!moved) { moved = true; ul.setPointerCapture(e.pointerId); w.classList.add('is-drag'); document.documentElement.classList.add('k-dragging'); }
        turn(r0 + da); a0 = angle(e); r0 = r;
      });
      const up = () => { if (!down) return; down = null; document.documentElement.classList.remove('k-dragging'); if (moved) { w.classList.remove('is-drag'); turn(Math.round(r / step) * step); mark(); wave($('button', lis[top()])); setTimeout(() => { moved = false; }); } };
      ul.addEventListener('pointerup', up); ul.addEventListener('pointercancel', up);
      ul.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || moved) return; pick(lis.indexOf(b.parentNode)); wave(b, e.clientX); });
      ul.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!k) return; e.preventDefault(); turn(r - k * step); mark(); $('button', lis[top()]).focus({ preventScroll: true }); });
      mark();
    },
  };


  // One event for every control whose state is an attribute: artech:change, with the control's name
  // and the element that changed. Native inputs keep their own input and change events.
  const report = el => new MutationObserver(rs => {
    // When one part turns off and another on, the event is about the one that turned on.
    const real = rs.filter(r => r.target.getAttribute(r.attributeName) !== r.oldValue);
    const last = real.findLast(r => !['false', 'none', null].includes(r.target.getAttribute(r.attributeName))) || real.pop();
    if (last) el.dispatchEvent(new CustomEvent('artech:change', { bubbles: true, detail: { control: el.dataset.c, target: last.target, attribute: last.attributeName, value: last.target.getAttribute(last.attributeName) } }));
  }).observe(el, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['aria-checked', 'aria-pressed', 'aria-selected', 'aria-current', 'aria-valuenow', 'aria-expanded', 'aria-sort', 'open'] });

  // Start each specimen once, when it comes near the screen.
  const start = el => { const f = C[el.dataset.c]; if (f && !el.dataset.ready) { el.dataset.ready = '1'; try { f(el); report(el); } catch (err) { console.error('lab:', el.dataset.c, err); } } };
  const demos = $$('[data-c]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); start(e.target); } }), { rootMargin: '300px 0px' });
    demos.forEach(d => io.observe(d));
  } else demos.forEach(start);

  // For controls added to the page later: ArtechUI.start(element) starts those inside it.
  if (window.ArtechUI) window.ArtechUI.start = root => $$('[data-c]', root).forEach(start);

  // The rail marks the group on screen.
  const links = $$('.demo-rail a');
  const gio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => { const on = a.dataset.rail === e.target.id.slice(4); a.classList.toggle('is-current', on); if (on) { a.setAttribute('aria-current', 'true'); if (matchMedia('(max-width:960px)').matches) a.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } else a.removeAttribute('aria-current'); });
  }), { rootMargin: '-40% 0px -55% 0px' });
  $$('.demo-group').forEach(g => gio.observe(g));
})();
