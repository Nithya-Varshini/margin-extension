# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Margin is a Manifest V3 Chrome extension (Chrome 116+) for saving text and screenshots from web pages into "books" with notes and flags.

## Running it

There is no build step, package.json, linter or test suite. The files are plain ES modules, CSS and HTML that Chrome loads directly.

- Load: `chrome://extensions` → Developer mode → Load unpacked → this folder.
- After editing: press the reload arrow on Margin's card. Also reload open web pages to pick up `content.js` changes, and reopen the sidebar or full page for theirs.

## Architecture

Three separate UI surfaces share one local database:

- **Web page** (`content.js`): Save bar, note card, page flags and highlights, drawn in a shadow root.
- **Side panel** (`panel.html`, `panel.js`) and **full page** (`app.html`, `app.js`, hash routes such as `#/book/<id>`): both render clips with `cards.js` and use the helpers in `ui.js`.
- **Service worker** (`background.js`): commands, context menu, content script registration.

**Data flow.** `db.js` is the only access to IndexedDB (`books`, `subs`, `clips`, `images`) and to settings in `chrome.storage.local`. Extension pages and the worker import it directly. `content.js` cannot, so it sends `chrome.runtime` messages to the `handlers` map in `background.js`, which replies `{ ok, data | error }`.

**Staying in sync.** Every `readwrite` transaction notifies `db.onChange` listeners through a `BroadcastChannel`; settings changes arrive through `chrome.storage.onChanged`. Extension pages redraw the whole view in response, and defer redraws while a note is being edited or a clip is dragged.

**Page access is optional.** `<all_urls>` is an optional permission. With it, `background.js` registers `content.js` on every site; without it, the script is injected through `activeTab` when the person clicks the icon, uses Alt+S or uses the context menu. `content.js` can therefore run more than once in a tab and guards itself with `window.__margin`.

**PDF export.** `print.js` lays the book out and saves it with `Page.printToPDF` through `chrome.debugger` (attached only to the app's own tab, its only use of that permission), so the file has real text and images. It falls back to `print()` if attaching fails. Its mark links to `https://margin.invalid/book/<id>`, which never resolves: `background.js` catches that navigation (hence the one required host permission) and opens the book.

**Finding saved text again.** A clip's `anchor` is `{ exact, prefix, suffix }` with all whitespace removed, matched against the page's flattened text nodes so small layout changes do not break it.

**Data model.** A clip has type `text`, `shot` or `note`. `subId: null` means it belongs to no subtopic (shown as "Others"). Clips in a book sort by `order`, subtopics by `created`. A new clip or book field must also be added to `importAll` in `db.js`, which rebuilds each row from an allow-list, or restoring a backup drops it.

## Constraints

- `content.js` is a classic script: no imports. It has its own theme table, icons and CSS string, which duplicate `ui.css` and `ui.js`, so a theme or icon change usually needs both.
- Themes are `light`, `dark`, `pop`, `scrible`, plus `auto` (light or dark by device).
- Data never leaves the computer, and fonts are bundled in `fonts/`. Do not add network requests or remote assets.
- `README.txt` is the end-user install and usage guide, including a file list.
