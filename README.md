# Artech I/O open source design system

The interface controls behind [artechio.com](https://artechio.com), plus the rest of the kit. Plain CSS and JavaScript with no dependencies and no build step.

**[See every control live](https://artechio.com/lab/)** · [در فارسی](https://artechio.com/fa/lab/)

- 97 controls in 8 groups: switches, values, entry, actions, data, feedback, overlays and navigation
- Left to right and right to left, with English and Persian examples
- One dark look: hairlines, one green and a square terminal cursor as the "on" signal
- Animations are reduced when the visitor asks for less motion

## Use it

Add two tags to your page:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/artechio/design-system@v1.0.0/dist/artech-ui.css">
<script defer src="https://cdn.jsdelivr.net/gh/artechio/design-system@v1.0.0/dist/artech-ui.js"></script>
```

Or download the two files in [`dist/`](dist) and serve them yourself.

Then copy the HTML of a control from [`components/`](components/README.md):

```html
<div class="demo-box" data-c="toggle">
  <button type="button" class="ui-toggle" role="switch" aria-checked="false" aria-label="Notifications"></button>
  <span class="demo-out" data-out data-on="on" data-off="off" aria-hidden="true">off</span>
</div>
```

`data-c` names the control, and the script starts it when it comes near the screen. Keep the parts inside it, because the script looks for them. Some controls, such as the button and the field, are only CSS and need no `data-c`.

The controls keep their state in the HTML (`aria-checked`, `aria-pressed`, an input's `value`), so read it from there. They send nothing to a server; connecting them to your data is your part.

### Controls added later

```js
ArtechUI.start(element); // starts every data-c control inside element
```

`ArtechUI` also has `toast(text)`, `state(button, 'busy' | 'done' | null)`, `error(field, text)` and `burst(element)`.

### Right to left

Set `lang` and `dir` on the page. With `lang="fa"` the texts the script writes are in Persian.

```html
<html lang="fa" dir="rtl">
```

### Your own colours

Set any token from [`src/tokens.css`](src/tokens.css) again after the stylesheet:

```css
:root { --green: #7aa2ff; --green-hi: #a9c2ff; }
```

Some glows and tints are still written as fixed greens, so a new colour does not reach every detail yet.

## Fonts

No font is included. The styles ask for Satoshi, Clash Display, Vazirmatn and Peyda if your page loads them, and use the system font if it does not. Check each font's own licence before you serve it.

## What is in here

| Path | What it is |
|---|---|
| `dist/` | The two files to use |
| `src/` | The same code in parts: tokens, base, controls, kit |
| `components/` | The HTML of each control |
| `demo.css` | Layout of the demo pages only |
| `index.html`, `fa.html` | A demo in English and in Persian. Open them in a browser |

`src/`, `dist/`, `components/` and the two demo pages are generated from the source of artechio.com. Please open an issue for a bug or an idea; a change made directly to those files would be overwritten by the next export.

## Licence

[MIT](LICENSE). It covers the code. The Artech I/O name and logo are not part of it, and neither are the fonts.
