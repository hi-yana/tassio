# Tassio - Tab Source Organizer

> Turn your Chrome New Tab into a clean, visual Kanban board for organizing the links that matter.

**Why "TASSIO"?** It is an acronym for what it does best:
**T**ab · **A**rrange · **S**leek · **S**ave · **I**nstant · **O**rganizer.

![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Status](https://img.shields.io/badge/status-open%20source-brightgreen.svg)

TASSIO replaces your New Tab with a fast, private dashboard for the links you
actually care about. Group them into boards, drag them around, save the page you
are reading in one click, and find anything in seconds. Everything runs locally
on your device.

## Features

- **Visual Kanban boards** - organize links into custom boards and reorder them with drag and drop.
- **Board color accents** - auto-generated color stripes per board, or pick your own from the header palette.
- **Quick save popup** - save the page you are on straight into any board from the Chrome toolbar.
- **Instant search** - find any link or domain across all boards, with full keyboard navigation.
- **Letter avatars** - a consistent, color-coded fallback icon for links without a favicon.
- **Light, Dark, System** - clean monochromatic themes that follow your preference.
- **1-click bookmark import** - bring your existing Chrome bookmark folders into boards.
- **Backup and restore** - export and import your whole setup as a JSON file.
- **Offline-friendly** - uses your system font, no remote scripts, no build step.

## Installation

TASSIO is distributed as source. There is nothing to compile: the folder itself
*is* the extension. Install it with **Load unpacked** in Chrome (or any
Chromium browser such as Edge, Brave, or Chromium).

**Requirements:** Chrome 102+ or any recent Chromium-based browser. TASSIO is
not on the Chrome Web Store - you install it directly from this repository.

> The folder you load must be the one that contains `manifest.json`.

### Option A - Download ZIP (easiest, no tools)

1. On the GitHub repo page, click **Code**, then **Download ZIP**.
2. **Extract** the archive to a permanent folder, for example `Documents\tassio`.
   Do not run it from inside the ZIP.
3. Open `chrome://extensions`.
4. Turn on **Developer mode** (top-right toggle).
5. Click **Load unpacked** and select the folder that contains `manifest.json`.
6. Open a new tab and TASSIO is live. Optionally pin its icon from the puzzle menu.

### Option B - Git clone (for developers)

```bash
git clone https://github.com/hi-yana/tassio.git
```

Then open `chrome://extensions`, enable **Developer mode**, click
**Load unpacked**, and pick the cloned folder.

## Updating

- **ZIP users**: download the latest ZIP, extract it over the old folder, then
  click the **refresh** icon on the TASSIO card in `chrome://extensions`.
- **Git users**: run `git pull` in the repo, then refresh the card the same way.

Your boards and settings are stored in Chrome, so updating never wipes your data.

## Releasing (maintainers)

Every release keeps `manifest.json` and `version.json` in lockstep so the in-app
update hint stays accurate. Use the helper script instead of editing versions by
hand:

```bash
node scripts/release.js 1.1 --dry-run   # preview the plan, change nothing
node scripts/release.js 1.1             # bump, commit, tag v1.1, push
```

The script validates the version, refuses to run on a dirty tree or the wrong
branch, bumps both files, commits `Release v1.1`, tags `v1.1`, and pushes. Then
create the matching GitHub release so the Settings → About hint can link to it.

## Usage

1. Open a new tab to see your boards.
2. Click a board header to rename it, or use the palette icon to set a color.
3. Add a link with the **+** button on a board, or save the current page from the
   toolbar popup.
4. Press the search shortcut to jump to any link instantly.

### Keyboard shortcuts

- `Down` / `Up` - move through search results.
- `Enter` - open the selected result, or confirm a dialog.
- `Esc` - close dialogs and search.
- `Shift` + right-click - open the browser's default context menu.

## Security & Privacy

- **Manifest V3** with a strict Content Security Policy (`script-src 'self'`);
  no remote or inline scripts.
- **URL sanitising** - only `http` and `https` links are accepted, so
  `javascript:`, `data:`, and `file:` URLs can never be stored or injected.
- **DOM-safe rendering** - your content is written through text nodes and DOM
  APIs, never as raw HTML.
- **Local data only** - boards and settings live in `chrome.storage.local` and
  are never uploaded. Favicons are resolved through Google's public favicon
  service, which means a request to `google.com` is made for links with no
  cached icon.
- **Quiet update check** - at most once a day, TASSIO fetches a tiny
  `version.json` from `raw.githubusercontent.com` to see whether a newer release
  exists. Nothing about you or your data is sent; the result only shows up in
  **Settings → About**.
- **Least privilege** - the extension requests only `storage` and `activeTab`,
  plus host access to `raw.githubusercontent.com` for the version check. Access
  to your bookmarks is optional and requested only when you run the bookmark
  import.

## Troubleshooting

- **The extension disappeared.** You moved or deleted its folder. Load it again
  from its new location with **Load unpacked**.
- **Chrome warns about developer-mode extensions.** That is expected for
  extensions installed outside the Chrome Web Store. Dismiss the prompt.
- **Changes did not apply after an update.** Click the refresh icon on the
  TASSIO card in `chrome://extensions`.

## Project Structure

```
tassio/
├── manifest.json      Manifest V3 definition
├── tassio.html        New Tab dashboard
├── popup.html         Quick-save popup markup
├── popup.js           Quick-save popup logic
├── popup.css          Quick-save popup styles
├── js/                ES modules (state, storage, board, dragdrop, ...)
├── css/               Modular stylesheets and design tokens
├── icons/             Extension icons and logo
├── LICENSE            MIT License
├── NOTICE             Attribution and trademark notice
├── version.json       Latest released version (used by the update check)
└── README.md
```

## License

TASSIO is **open source**, released under the **[MIT License](LICENSE)**. See
also [`NOTICE`](NOTICE).

- You are free to use, copy, modify, merge, publish, distribute, sublicense,
  and/or sell copies of TASSIO.
- Keep the copyright notice and the license text in all copies or substantial
  portions of the software, and credit the original author.

The **TASSIO** name and logo are the author's trademarks and are not covered by
the MIT License. Please don't use them in a way that suggests endorsement or
presents a fork as the original project.

## Contributing

Issues and pull requests are welcome. Fork the repository, make your changes,
and open a PR. Because TASSIO ships as source, you can test any change locally
with **Load unpacked** in `chrome://extensions`.

## Author

Created by **Yana**
Website: [https://yanavix.com/](https://yanavix.com/)
