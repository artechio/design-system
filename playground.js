// The playground. It reads components.json, shows one control in a sandboxed frame and lets you edit
// its HTML. The address keeps the choice: #toggle, or #toggle&dir=rtl&green=7aa2ff&code=<edited HTML>.
// The kit's two files are written into the frame, which has no access to this page or to the network.
(async () => {
  const $ = id => document.getElementById(id);
  const here = new URL('.', location.href).href;
  let kit, rtlHtml, css, js, font = '';
  try {
    [kit, rtlHtml, css, js] = await Promise.all(['components.json', 'components.rtl.json', 'dist/artech-ui.css', 'dist/artech-ui.js'].map(async file => {
      const answer = await fetch(file);
      if (!answer.ok) throw new Error(file + ' ' + answer.status);
      return file.endsWith('.json') ? answer.json() : answer.text();
    }));
  } catch (error) {
    $('name').textContent = 'The controls could not be loaded';
    $('use').textContent = location.protocol === 'file:' ? 'Open this page through a local server, for example: npx serve' : 'Reload the page to try again.';
    console.error(error);
    return;
  }
  const byId = Object.fromEntries(kit.controls.map(c => [c.id, c]));
  const state = { id: 'toggle', dir: 'ltr', width: 'full', green: '', code: '' };

  // Two spaces per level, so a control is readable in the editor. Text and inline parts stay on their line.
  const pretty = html => {
    const block = /^(div|section|fieldset|legend|label|ul|ol|li|nav|p|table|thead|tbody|tr|dialog|figure|details|summary|button|h\d|header|form|svg|select|option|textarea|canvas|input|hr)$/;
    const closed = /^(input|hr|br|img|path|circle|line|polyline|rect)$/;
    let depth = 0, out = '', keep = 0;
    for (const part of html.match(/<!--[\s\S]*?-->|<\/?[^>]+>|[^<]+/g) || []) {
      const tag = part.match(/^<(\/?)([a-z][\w-]*)/i);
      if (!tag || !block.test(tag[2]) || keep) {
        if (tag && /^(pre|textarea|code)$/.test(tag[2])) keep += tag[1] ? -1 : 1;
        out += part; if (tag && tag[1] && keep < 0) keep = 0;
        continue;
      }
      const single = closed.test(tag[2]) || /\/>$/.test(part);
      if (tag[1]) { depth--; out += /<\/(li|div|ul|ol|fieldset|nav|section|table|thead|tbody|tr|dialog|figure|details|form|label|p|svg|select|header)>$/.test(out) ? '\n' + '  '.repeat(Math.max(0, depth)) + part : part; }
      else { out += (out ? '\n' + '  '.repeat(depth) : '') + part; if (!single) depth++; if (tag[2] === 'textarea') keep = 1; }
    }
    return out.replace(/[ \t]+\n/g, '\n').trim();
  };
  const source = () => pretty(state.dir === 'rtl' ? rtlHtml[state.id] : byId[state.id].html);
  const html = () => state.code || source();

  const encode = text => btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const decode = text => new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  const address = () => '#' + state.id + (state.dir === 'rtl' ? '&dir=rtl' : '') + (state.green ? '&green=' + state.green : '') + (state.code ? '&code=' + encode(state.code) : '');
  const read = () => {
    const [id, ...rest] = location.hash.slice(1).split('&'), more = new URLSearchParams(rest.join('&'));
    state.id = Object.hasOwn(byId, id) ? id : 'toggle';
    state.dir = more.get('dir') === 'rtl' ? 'rtl' : 'ltr';
    state.green = /^[0-9a-f]{6}$/i.test(more.get('green') || '') ? more.get('green') : '';
    try { state.code = more.get('code') ? decode(more.get('code')) : ''; } catch { state.code = ''; }
  };

  // The lighter accent is mixed from the chosen one.
  const theme = () => state.green ? `:root{--green:#${state.green};--green-hi:color-mix(in srgb,#${state.green} 75%,#fff)}` : '';
  const head = `<!DOCTYPE html>\n<html lang="{lang}" dir="{dir}">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n`;
  const page = () => head.replace('{lang}', state.dir === 'rtl' ? 'fa' : 'en').replace('{dir}', state.dir)
    + `<title>${byId[state.id].name}</title>\n${kit.install}\n<style>\nbody { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #000; color: #fff; font-family: system-ui, sans-serif; }\n.demo-box { display: flex; flex-direction: column; align-items: center; gap: 14px; }\n${theme() ? theme() + '\n' : ''}</style>\n</head>\n<body>\n${html()}\n</body>\n</html>`;
  // The frame has no network, so the font for Persian and Arabic text is written into it too.
  const fontUrl = 'fonts/Vazirmatn-VF.woff2', needsFont = text => /[\u0600-\u06ff]/.test(text);
  const loadFont = async () => {
    const answer = await fetch('dist/' + fontUrl);
    if (!answer.ok) throw new Error(fontUrl + ' ' + answer.status);
    const file = await answer.blob();
    return new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(r.result); r.onerror = () => fail(r.error); r.readAsDataURL(file); });
  };
  let asked = false;
  const preview = () => {
    if (!asked && needsFont(html())) { asked = true; loadFont().then(data => { font = data; preview(); }, console.error); }
    $('frame').srcdoc = head.replace('{lang}', state.dir === 'rtl' ? 'fa' : 'en').replace('{dir}', state.dir)
      + `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; form-action 'none'">
<style>${css.replace(fontUrl, () => needsFont(html()) && font || 'data:,')}</style>
<style>*,*::before,*::after{box-sizing:border-box}html{height:100%;color-scheme:dark;scrollbar-width:thin}body{min-height:100%;margin:0;padding:32px 20px;display:flex;flex-direction:column;justify-content:center;background:#000;color:#fff;font:400 16px/1.4 Satoshi,Vazirmatn,system-ui,sans-serif}.demo-box{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;min-width:0}${theme()}</style>
</head><body>${html()}<script>${js}<\/script><script>ArtechUI.start(document)<\/script></body></html>`;
  };
  const prompt = () => {
    const c = byId[state.id];
    return `Use the "${c.name}" control (${c.id}) from the Artech I/O open source design system in my page.

What it is for: ${c.use}
Where its state is: ${c.state}${c.sample ? `\nSample only: ${c.sample}` : ''}

Add these tags once:
${kit.install}

HTML:
${html()}
${theme() ? `\nMy accent colour:\n${theme()}\n` : ''}
Rules: keep the data-c element and the parts inside it, keep the ui- classes and the aria- attributes, make ids unique, and put it on a dark background.${state.dir === 'rtl' ? ' The page is right to left: set dir="rtl" on <html>.' : ''}
All rules and controls: ${here}llms-full.txt`;
  };

  const pressOne = (group, value) => $(group).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === value)));
  const show = () => {
    const c = byId[state.id];
    $('name').textContent = c.name; $('use').textContent = c.use; $('state').textContent = c.state;
    $('sample').textContent = c.sample || ''; $('sample-row').hidden = !c.sample;
    $('code').value = html(); $('pick').value = c.id; $('pick').dispatchEvent(new Event('change')); $('green').value = '#' + (state.green || '00c49a');
    pressOne('dir', state.dir); pressOne('width', state.width); $('view').classList.toggle('is-phone', state.width === 'phone');
    $('list').querySelectorAll('a').forEach(a => { if (a.hash === '#' + c.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    preview();
  };
  const change = () => { history.replaceState(null, '', address()); show(); };

  kit.groups.forEach(g => {
    const own = kit.controls.filter(c => c.group === g.id), title = document.createElement('h3'), set = document.createElement('optgroup'), box = document.createElement('div');
    title.textContent = set.label = g.name; box.append(title);
    own.forEach(c => { const a = document.createElement('a'); a.href = '#' + c.id; a.textContent = c.name; a.dataset.find = `${c.id} ${c.name} ${c.use}`.toLowerCase(); box.append(a); set.append(new Option(c.name, c.id)); });
    $('list').append(box); $('pick').append(set);
  });

  let wait;
  $('code').addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(() => { state.code = $('code').value === source() ? '' : $('code').value; history.replaceState(null, '', address()); preview(); }, 300); });
  // Tab leaves the editor, so nobody is trapped in it by the keyboard.
  $('find').addEventListener('input', () => {
    const q = $('find').value.trim().toLowerCase();
    $('list').querySelectorAll('div').forEach(box => { let any = false; box.querySelectorAll('a').forEach(a => { a.hidden = !a.dataset.find.includes(q); any ||= !a.hidden; }); box.hidden = !any; });
  });
  // The kit draws its own list over the select and follows its change event, so ignore our own.
  $('pick').addEventListener('change', () => { if ($('pick').value !== state.id) location.hash = $('pick').value; });
  $('dir').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.v === state.dir) return; state.dir = b.dataset.v; state.code = ''; change(); });
  $('width').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { state.width = b.dataset.v; change(); } });
  $('green').addEventListener('input', () => { state.green = $('green').value.slice(1); change(); });
  $('reset').addEventListener('click', () => { state.code = state.green = ''; change(); });
  const copies = { html, prompt, page, link: () => location.href.split('#')[0] + address() };
  document.querySelectorAll('[data-copy]').forEach(b => {
    const label = b.textContent; let back;
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(copies[b.dataset.copy]()); } catch { window.ArtechUI.toast('Copy is blocked in this browser'); return; }
      b.dataset.state = 'done'; b.textContent = 'Copied'; clearTimeout(back); back = setTimeout(() => { delete b.dataset.state; b.textContent = label; }, 1800);
    });
  });
  addEventListener('hashchange', () => { read(); show(); $('list').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }); });
  read(); show(); $('list').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
})();
