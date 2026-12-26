# Guide for AI agents

This is the Artech I/O open source design system: interface controls in plain CSS and JavaScript, with no build step.

## Using it in a page

Read `llms-full.txt` first. It has the rules, then the guide and the HTML of every control. `components.json` is the same as data; look a control up by its `id`.

- Choose by the `use` text, not by the name alone.
- Check `sample`. When it is there, the control shows something it does not really do, such as uploading. Connect real code, or tell the person that it is a sample.
- Copy the HTML as it is, then change words, ids, names and values.

## Working on this repository

These files are generated from the source of artechio.com. Do not edit them here, because the next export overwrites them:

- `src/`, `dist/`, `components/`
- `index.html`, `rtl.html`
- `llms.txt`, `llms-full.txt`, `components.json`, `components.rtl.json`

Kept by hand here: `README.md`, `AGENTS.md`, `LICENSE`, `playground.html`, `playground.css`, `playground.js`, `demo.css`.

To propose a change to a generated file, open an issue that says which control, what happens and what should happen.

## Checking a change

There is no test suite. Serve the folder (`npx serve`), then:

1. Open `playground.html` and the control you touched, in LTR and in RTL.
2. Try it with the keyboard as well as the mouse.
3. Look for errors in the browser console.
4. Say what you checked and what you did not.
