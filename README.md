
# Tassio — Visual Bookmark Manager & Browser Workspace

> Your browser. Your workspace.

![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Status](https://img.shields.io/badge/status-open%20source-brightgreen.svg)

**Less clutter. More focus.**

Tassio transforms your browser's new tab into a clean, visual workspace for the websites, resources, and tools you use every day.

Organize your bookmarks into boards, save pages directly from your browser, and find what you need in seconds — without navigating endless bookmark folders or keeping unnecessary tabs open.

Free, open source, and no account required.

[Website](https://yanavix.com/resources/tassio/) · [Download](https://github.com/hi-yana/tassio/archive/refs/heads/main.zip) · [Report an Issue](https://github.com/hi-yana/tassio/issues) · [Support the Project](https://saweria.co/yanavix)

## Why Tassio?

Your browser should help you focus, not add to the clutter.

Traditional bookmark folders can become difficult to navigate. Open tabs pile up, useful resources get buried, and finding the right website takes longer than it should.

Tassio brings your digital essentials into one organized workspace, accessible every time you open a new tab.

### The Meaning Behind Tassio

Tassio stands for:

**T**ab · **A**rrange · **S**leek · **S**ave · **I**nstant · **O**rganizer.

Built around simplicity, organization, and everyday productivity.

## Features

### Visual Workspace

Organize websites, tools, and resources into customizable Kanban-style boards. Rearrange your links with intuitive drag-and-drop controls.

### Quick Save

Save your current webpage directly from the browser toolbar into any board. No copying and pasting URLs.

### Instant Search

Find saved websites by title or domain across all boards, with keyboard navigation for a faster workflow.

### Bookmark Import

Bring your existing browser bookmark folders into Tassio without removing your original bookmarks.

### Personalization

Make your workspace your own with customizable board colors, color-coded letter avatars, and Light, Dark, or System themes.

### Backup & Restore

Export your entire workspace as a JSON file and restore it whenever needed.

### Local-First Experience

Your boards and settings are stored locally in your browser. No account, cloud subscription, or remote database required.

### Offline-Friendly

Access and organize your saved links even without an internet connection. Opening external websites still requires connectivity.

## Who Is Tassio For?

Tassio is designed for anyone who spends a significant part of their day in a browser.

- **Developers** — organize documentation, repositories, and development tools.
- **Designers** — manage references, inspiration, and creative resources.
- **Digital Marketers** — organize analytics, campaigns, and marketing tools.
- **Project Managers** — keep project resources and dashboards within reach.
- **Freelancers** — separate client projects and everyday workflows.
- **Students & Researchers** — organize learning materials and research references.

One browser. Your own workspace.

## Browser Compatibility

| Browser | Supported |
|---|---|
| Google Chrome | Yes |
| Microsoft Edge | Yes |
| Brave | Yes |
| Chromium | Yes |

**Minimum requirement:** Chromium 102 or later.

## Installation

Tassio runs directly from its source files. No compilation, dependencies, or build process required.

Tassio is currently installed manually through your browser's extension manager.

### Option A — Download ZIP

Recommended for most users.

1. Open the [Tassio GitHub repository](https://github.com/hi-yana/tassio).
2. Click **Code → Download ZIP**.
3. Extract the ZIP file into a permanent folder, such as `Documents/tassio`.
4. Open your browser's extension manager.
5. Enable **Developer mode**.
6. Click **Load unpacked**.
7. Select the extracted folder containing `manifest.json`.
8. Open a new tab to start using Tassio.

Optionally, pin the Tassio extension to your browser toolbar for quick access.

> Keep the extracted folder in a permanent location. Moving or deleting it may prevent the extension from loading.

### Extension Manager URLs

| Browser | URL |
|---|---|
| Chrome | `chrome://extensions` |
| Edge | `edge://extensions` |
| Brave | `brave://extensions` |
| Chromium | `chrome://extensions` |

### Option B — Git Clone

Recommended for developers.

```bash
git clone https://github.com/hi-yana/tassio.git
```

Open your browser's extension manager, enable **Developer mode**, click **Load unpacked**, and select the cloned directory containing `manifest.json`.

No additional setup is required.

## Getting Started

Your workspace starts empty, giving you complete control over how you organize it.

1. Open a new browser tab.
2. Create and customize your boards.
3. Add websites using the **+** button or the toolbar popup.
4. Drag and drop links to organize your workspace.
5. Use search to quickly access your saved resources.

You can also import your existing bookmarks to get started faster.

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `↑` / `↓` | Navigate search results |
| `Enter` | Open selected result or confirm a dialog |
| `Esc` | Close search or dialogs |
| `Shift` + Right-click | Open the browser's default context menu |

## Updating Tassio

### ZIP Installation

1. Download the latest version from GitHub.
2. Extract the files into your existing Tassio folder.
3. Open your browser's extension manager.
4. Click the refresh icon on the Tassio extension card.

### Git Installation

Navigate to your Tassio directory and run:

```bash
git pull
```

Then refresh the extension from your browser's extension manager.

Your workspace data is stored separately from the extension files. Updating the existing installation should preserve your boards and settings.

Export a JSON backup before updating as an additional precaution.

## Privacy

Tassio is built with a local-first approach.

- No account or registration required.
- Boards and preferences are stored locally using `chrome.storage.local`.
- No Tassio server stores your workspace data.
- Bookmark access is requested only when using the import feature.
- Website icons may be retrieved through Google's favicon service.
- Version information is checked through GitHub, at most once per day.

Your workspace stays in your browser.

## Technical Overview

Tassio is built with native web technologies to keep the extension lightweight and straightforward.

- Manifest V3
- Vanilla JavaScript
- HTML5
- Modular CSS
- Chrome Extension APIs
- Local browser storage
- No remote scripts
- No build process

The extension uses a restrictive Content Security Policy, HTTP/HTTPS URL validation, and DOM-safe rendering.

## Project Structure

```text
tassio/
├── manifest.json
├── tassio.html
├── popup.html
├── popup.js
├── popup.css
├── js/
├── css/
├── icons/
├── scripts/
├── LICENSE
├── NOTICE
├── version.json
└── README.md
```

| File / Directory | Purpose |
|---|---|
| `manifest.json` | Extension configuration |
| `tassio.html` | New tab workspace |
| `popup.html` | Quick-save interface |
| `popup.js` | Quick-save functionality |
| `popup.css` | Quick-save styles |
| `js/` | Application modules |
| `css/` | Stylesheets and design tokens |
| `icons/` | Extension icons and branding |
| `scripts/` | Development and release utilities |
| `version.json` | Release version information |
| `LICENSE` | MIT License |
| `NOTICE` | Attribution and branding notice |

## Release Management

For maintainers, Tassio includes a release helper that keeps `manifest.json` and `version.json` synchronized.

Preview a release:

```bash
node scripts/release.js 1.1 --dry-run
```

Create a release:

```bash
node scripts/release.js 1.1
```

The release script handles version validation, version updates, commits, Git tags, and pushing changes.

Afterward, create the corresponding GitHub release so the in-app update notification can reference it.

## Troubleshooting

### Tassio no longer appears in my browser.

Make sure the original extension folder has not been moved or deleted. If necessary, load the folder again using **Load unpacked**.

### My browser displays a Developer mode warning.

This is expected when installing extensions manually outside the Chrome Web Store.

### Changes are not visible after updating.

Open your browser's extension manager and click the refresh icon on the Tassio extension card.

### Can I use Tassio alongside my existing bookmarks?

Yes. Tassio works independently of your browser's native bookmark manager. Importing bookmarks does not remove the originals.

### Does Tassio sync across devices?

Not currently. Your workspace is stored locally. You can transfer your setup using the JSON export and import features.

## Contributing

Feedback, bug reports, feature suggestions, and pull requests are welcome.

If you would like to contribute:

1. Fork this repository.
2. Create a new branch.
3. Make your changes.
4. Test locally using **Load unpacked**.
5. Submit a pull request.

You can also share feedback through [GitHub Issues](https://github.com/hi-yana/tassio/issues).

## Support the Project

Tassio is an independent project built around a simple idea: making everyday browsing more organized.

If Tassio improves your workflow, consider supporting its development.

- Star this repository.
- Share Tassio with others.
- Submit feedback and suggestions.
- [Support Tassio on Saweria](https://saweria.co/yanavix).

Every contribution helps keep the project moving forward.

## License

Tassio is free and open source under the [MIT License](LICENSE).

For attribution and branding information, see [NOTICE](NOTICE).

## Author

Designed and developed by **Yana (@yanavix)**.

- Website: [yanavix.com](https://yanavix.com/)
- GitHub: [@hi-yana](https://github.com/hi-yana)

---

**Tassio — Your browser. Your workspace.**

Less clutter. More focus.
