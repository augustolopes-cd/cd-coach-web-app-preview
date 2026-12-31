# CD Coach (Web App): how to work here

This repository is PUBLIC, and so is its page: https://augustolopes-cd.github.io/cd-coach-web-app-preview/. No notes about people, no
private decisions, no emails. `tools/send.py` stops what it recognises; you are responsible for the rest.

## Start
1. `git fetch origin main && git switch main && git pull`. Work on `main`: no other branches, no pull requests.
2. `npm install --no-audit --no-fund --no-package-lock`, once in each new copy.
3. `python3 tools/send.py`. With no edits yet it must say "nothing changed". If it doesn't, say what changed and stop.

## Work
- Edit `web-app/artifact.html` (markup), `web-app/assets/` (scripts and CSS) and `web-app/locales/prototype/` (texts, the same key in both languages).
- Never edit what the build makes: the scripts and the CSS inside `artifact.html`, `assets/tw.css`, `assets/locales.js`, `assets/medal-3d.js`
  (from `web-app/medal-3d/`), the separate pages. Nor
  `assets/cd-theme.css`, `assets/events-data.js` and `locales/app/`, which come from elsewhere.
- Write what changed in `web-app/NEXT-VERSION.md` as you go, in product language.
- Look at the result in Chrome (`google-chrome --headless`), on desktop and at 402 x 714, light and dark. There is no Safari here: say when a
  change needs it.

## Send
- `python3 tools/send.py "What changed"` builds, checks, saves and updates the preview page. Give the link after it: the page takes a minute or two.
- `python3 tools/send.py --save "What changed"` saves and leaves the page as it is. Save at the end of every piece of work: what isn't sent can be lost.
- Always through this script, never with `git push`. Never force.

## Options
Design options are never in `web-app/` until one is chosen.
1. In `options/NAME/`: `options.js` starts with `window.CD_OPTIONS = ['A', 'B', 'C'];` and draws them on top of the app; `options.css` styles them with
   `[data-option="B"] …`. The bar to switch is added by the script (`tools/options-bar.js`), and "Atual" shows the app as it is.
2. `python3 tools/send.py --options NAME "Which options"` makes `options-NAME.html`, with its own address. The preview page doesn't change.
3. The next rounds are in the same folder and at the same address.
4. Once one is chosen: build it in `web-app/`, send the preview page, then `python3 tools/send.py --remove-options NAME`. The older rounds stay in
   the history, so one can come back (`git log -- options/NAME`).

## A version for the developer
Only when the designer says yes to that version. `python3 tools/version.py FOLDER` says what would change in the developer's repository, and `--write`
copies it. It never commits.
