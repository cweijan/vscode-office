# Zion Docs

View Word, Excel, PowerPoint, PDF and many other files inside VS Code, and write Markdown in a WYSIWYG editor with colour and formatting tools.

Zion Docs is a fork of [Office Viewer](https://github.com/cweijan/vscode-office) by Weijan Chen. It is an independent project, not affiliated with or endorsed by Weijan Chen or Microsoft.

## Supported files

- Excel: `.xls`, `.xlsx`, `.xlsm`, `.csv`, `.ods`
- Word: `.docx`, `.dotx`
- PowerPoint: `.pptx`, `.pptm`
- PDF and eBook: `.pdf`, `.epub`
- Images: `.heic`, `.heif`, `.tiff`
- Design: `.psd`, `.xmind`, `.icns`, `.svg`
- Fonts: `.ttf`, `.otf`, `.woff`, `.woff2`
- Markdown: `.md`, `.markdown`
- HTML: `.html`, `.htm`
- HTTP requests: `.http`, `.rest`
- Java: `.class` (decompiled)
- Archives: `.zip`, `.jar`, `.vsix`, `.rar`, `.7z`, `.tar`, `.tar.gz`, `.tgz`, `.apk`

![A spreadsheet open in Zion Docs, with the formula bar showing =SUM(D2:D6)](image/README/spreadsheet-viewer.png)

## What Zion Docs adds

Compared with Office Viewer 4.2.3:

- **Colour and formatting tools** in the Markdown toolbar:
  - text colour and background colour, from a palette or any custom colour
  - underline, highlight, superscript, subscript and keyboard key
  - clear formatting, indent and outdent
  - callouts: Note, Tip, Important, Warning and Caution
  - an **Insert** menu: table of contents, footnote, math block, Mermaid diagram, collapsible section and today's date
- **No ads.** The "Supported by Database Client" banners are gone.
- **No telemetry.** Zion Docs does not collect usage data.

Markdown has no syntax for colours, so they are saved as small HTML tags, for example `<span style="color: #e03e2d">text</span>`.

![The Markdown editor with the text colour palette open, above callouts, a task list and a table with coloured cells](image/README/markdown-colour-tools.png)

## Markdown editor

Markdown files open in a WYSIWYG editor. To use the built-in VS Code editor instead, add this to your `settings.json`:

```json
{
    "workbench.editorAssociations": {
        "*.md": "default",
        "*.markdown": "default"
    }
}
```

Right-click in the editor to export to PDF, DOCX or HTML. PDF export needs Chromium; set its path with the `zion-docs.chromiumPath` setting.

![Export menu](image/README/export-markdown.png)

PlantUML diagrams are drawn by a PlantUML server, which receives the text of each diagram. By default this is the public server at plantuml.com (over HTTPS). To keep diagrams private, run your own server and set `zion-docs.plantumlServer` to its address.

Keyboard shortcuts are listed in [shortcut.md](shortcut.md). In addition:

- New line: `Ctrl+Enter` / `⌘ Enter`
- Hard line break: `Shift+Enter` / `⇧ Enter`
- Edit link: `Alt+Enter` / `^ Enter`
- Set code block language: `Alt+Enter` / `^ Enter`
- Edit in VS Code: `Ctrl+Alt+E` / `⌘ ^ E`
- Paste as plain text: `Ctrl+Shift+V` / `⌘ ⇧ V`

## Git History

Browse a repository's history without leaving VS Code. Open it from the Source Control view, the editor title bar, or the right-click menu in the editor or the Explorer.

![Git History showing a branch graph, a merged feature branch and a version tag](image/README/git-history.png)

## Other features

- HTML: live preview while you edit; press `Ctrl+Shift+V` to open it
- YAML: document outline, and Go to Definition for anchors and aliases
- HTTP: send requests from `.http` and `.rest` files with `Ctrl+Enter` / `⌘ Enter` (based on [REST Client](https://github.com/Huachao/vscode-restclient))
- Java: decompile and view `.class` files
- Themes: the **Material Icon Theme (Zion Docs)** file icons and the **One Dark Modern** colour themes

## Switching from Office Viewer

- Settings now start with `zion-docs.` instead of `vscode-office.`. Copy over any you changed.
- Disable Office Viewer, so the two extensions don't compete to open the same files.

## Building from source

You need [Node.js](https://nodejs.org/) 22 or later and [VS Code](https://code.visualstudio.com/) 1.101 or later.

```bash
git clone https://github.com/anoj-thilina-perera/zion-docs.git
cd zion-docs
npm ci
```

`npm ci` installs the exact versions in `package-lock.json`. `.nvmrc` names the Node.js version, so `nvm use` picks it.

- Desktop extension (all features): run `npm run dev`, then press `F5` in VS Code, or choose **Extension** in Run and Debug.
- Web extension (Markdown, HTML and YAML in the browser): run `npm run dev:web`, then choose **Extension (Web)**.
- Production build: `npm run build`. To package a `.vsix`: `npm run package`.

To bring in a new Office Viewer release, run `node scripts/sync-upstream.mjs` to list releases not merged yet, then `node scripts/sync-upstream.mjs merge`. It needs a git remote called `upstream` pointing at the original. After the merge it runs `scripts/rebrand.mjs`, which renames the original's IDs to `zion-docs.*` and warns if the ads or the GPL-licensed nginx grammar came back. It also runs `npm install` if dependencies changed, regenerates the third-party notices, and builds and tests. If there are conflicts, fix them, then run `node scripts/sync-upstream.mjs continue`. It never commits, so review the result first.

## Credits

Zion Docs is built on [Office Viewer](https://github.com/cweijan/vscode-office) by Weijan Chen, and on these projects:

- PDF rendering: [mozilla/pdf.js](https://github.com/mozilla/pdf.js/)
- DOCX rendering: [eigenpal/docx-editor](https://github.com/eigenpal/docx-editor)
- PPTX rendering: [pptxviewjs](https://www.npmjs.com/package/pptxviewjs)
- XLSX rendering:
  - [SheetJS/sheetjs](https://github.com/SheetJS/sheetjs): XLSX parsing
  - [myliang/x-spreadsheet](https://github.com/myliang/x-spreadsheet): XLSX rendering
- EPUB: [futurepress/epub.js](https://github.com/futurepress/epub.js)
- PSD: [ag-psd](https://github.com/Agamnentzar/ag-psd)
- XMind: [mind-elixir](https://github.com/ssshooter/mind-elixir-core), [@mind-elixir/import-xmind](https://github.com/ssshooter/mind-elixir-core)
- HEIC conversion: [heic2any](https://github.com/alexcorvi/heic2any)
- Java decompiler: [JetBrains/java-decompiler](https://github.com/JetBrains/intellij-community/tree/master/plugins/java-decompiler/engine)
- HTTP: [REST Client](https://github.com/Huachao/vscode-restclient)
- Markdown: [Vanessa219/vditor](https://github.com/Vanessa219/vditor)
- Material Icon Theme: [material-extensions/vscode-material-icon-theme](https://github.com/material-extensions/vscode-material-icon-theme)

The full list, with each project's licence, is in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Licence

[MIT](LICENSE). Copyright Weijan Chen (Office Viewer) and Thilina Perera (Zion Docs). Code from other projects keeps its own licence: see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
