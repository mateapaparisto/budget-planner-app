# Student Budget Planner

An installable web app for one monthly budget in euros. Plain HTML, CSS and JavaScript, with no build step.
Everything a person enters stays in their own browser storage. The app sends nothing anywhere.

- `core.js`: money rules and the analyzer
- `app.js`: screens
- `sw.js`: offline use. Change `V` with every release, or phones keep the old version.
- `npm test`: checks the money rules

To host it, serve this folder over https. The font is Instrument Sans (SIL Open Font License, `fonts/OFL.txt`).
