# Artech I/O open source design system

The interface controls behind [artechio.com](https://artechio.com), plus the rest of the kit. Plain CSS and JavaScript with no dependencies and no build step.

**[Playground](https://artechio.github.io/design-system/playground.html)** · [All controls](https://artechio.github.io/design-system/) · [RTL version](https://artechio.github.io/design-system/rtl.html) · [For AI tools](https://artechio.github.io/design-system/llms.txt)

- 97 controls in 8 groups: switches, values, entry, actions, data, feedback, overlays and navigation
- Left to right (LTR) and right to left (RTL)
- A playground to edit any control and copy it
- A guide for AI tools: when to use each control, where its state is, and what is only a sample
- One dark look: hairlines, one green and a square terminal cursor as the "on" signal
- Animations are reduced when the visitor asks for less motion

## Use it

Add two tags to your page:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/artechio/design-system@v1.1.0/dist/artech-ui.css">
<script defer src="https://cdn.jsdelivr.net/gh/artechio/design-system@v1.1.0/dist/artech-ui.js"></script>
```

Or download [`dist/`](dist) and serve it yourself.

Then copy the HTML of a control from [`components/`](components/README.md):

```html
<div class="demo-box" data-c="toggle">
  <button type="button" class="ui-toggle" role="switch" aria-checked="false" aria-label="Notifications"></button>
  <span class="demo-out" data-out data-on="on" data-off="off" aria-hidden="true">off</span>
</div>
```

`data-c` names the control, and the script starts it when it comes near the screen. Keep the parts inside it, because the script looks for them. Some controls, such as the button and the field, are only CSS and need no `data-c`.

The controls keep their state in the HTML (`aria-checked`, `aria-pressed`, an input's `value`), so read it from there. Controls whose state is an attribute also send an `artech:change` event:

```js
document.addEventListener('artech:change', event => {
  console.log(event.detail.control, event.detail.value); // toggle true
});
```

They send nothing to a server. Some only show how a thing looks: the uploads, for example, are not real. [`components/`](components/README.md) and the playground say what each one is for, and the playground marks these as "Sample only".

### Controls added later

```js
ArtechUI.start(element); // starts every data-c control inside element
```

`ArtechUI` also has `toast(text)`, `state(button, 'busy' | 'done' | null)`, `error(field, text)` and `burst(element)`.

### Right to left

```html
<html dir="rtl">
```

The layout, the arrow keys and the swipes follow the direction. The few words that the script writes are in English, or in Persian when `lang="fa"`.

### Your own colours

Set any token from [`src/tokens.css`](src/tokens.css) again after the stylesheet:

```css
:root { --green: #7aa2ff; --green-hi: #a9c2ff; }
```

Some glows and tints are still written as fixed greens, so a new colour does not reach every detail yet.

## Use it with an AI tool

Give your tool one of these, or press "Copy AI prompt" in the playground:

- [`llms.txt`](https://artechio.github.io/design-system/llms.txt): the rules and a list of the controls
- [`llms-full.txt`](https://artechio.github.io/design-system/llms-full.txt): the same with the HTML of every control
- [`components.json`](https://artechio.github.io/design-system/components.json): the same as data

For example:

> Read https://artechio.github.io/design-system/llms-full.txt and build a settings page with it.

Agents that work inside this repository read [`AGENTS.md`](AGENTS.md).

## Fonts

[Vazirmatn](https://github.com/rastikerdar/vazirmatn) comes with the kit for Persian and Arabic text, under its own [SIL Open Font License](dist/fonts/OFL.txt). The browser fetches it only when a page has such text. If you serve `dist/` yourself, keep the `fonts` folder beside the stylesheet.

The styles also ask for Satoshi and Clash Display if your page loads them as `Satoshi` and `ClashDisplay`, and use the system font if it does not. Check their licences before you serve them.

## What is in here

| Path | What it is |
|---|---|
| `dist/` | The two files to use, and the Vazirmatn font |
| `src/` | The same code in parts: fonts, tokens, base, controls, kit |
| `components/` | The HTML of each control |
| `playground.html` | The playground. It needs a local server, such as `npx serve` |
| `index.html`, `rtl.html` | All controls, left to right and right to left |
| `llms.txt`, `llms-full.txt`, `components.json`, `components.rtl.json` | The guide for AI tools |

`src/`, `dist/`, `components/`, the two demo pages and the files for AI tools are generated from the source of artechio.com. Please open an issue for a bug or an idea; a change made directly to those files would be overwritten by the next export.

## Licence

[MIT](LICENSE). It covers the code. The Artech I/O name and logo are not part of it. Vazirmatn has its own licence, [OFL](dist/fonts/OFL.txt).
