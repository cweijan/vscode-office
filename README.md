# Zion Docs

**Open Word, Excel, PowerPoint and PDF files right inside VS Code**, without switching to another app. Write notes and documents in Markdown with an editor that works like a word processor, with colours, tables and callouts.

![A Word document open in Zion Docs, with a formatting toolbar above the page](image/README/word-viewer.png)

## What you can do

- **Read and edit Word documents**: change text and formatting, then save.
- **Open Excel spreadsheets and CSV files**: see formulas, edit cells and save.
- **Look through PowerPoint presentations** slide by slide.
- **Read PDFs and eBooks**, with a table of contents to jump around.
- **Write Markdown like a word processor**: bold, colours, tables and checklists appear as you type, and you can export to PDF or Word.
- **Look inside zip, rar and 7z files**: open a single file without unpacking the whole archive, even if it has a password.
- **View photos, fonts and design files**: iPhone photos (HEIC), Photoshop files, XMind mind maps and fonts.
- **Browse your Git history** as a picture of branches and changes.

Zion Docs is free, shows no ads, and does not collect any data about you.

## Getting started

1. Install Zion Docs from the Extensions view in VS Code.
2. Open a file, for example by double-clicking it in the Explorer. Supported files open in Zion Docs automatically.
3. Prefer VS Code's own editor for a file type? Right-click the file, choose **Open With…**, then pick the editor you want. **Configure default editor for…** at the bottom of that list makes the choice stick.

## Spreadsheets

Excel files open in a grid with a formula bar, sheet tabs and a toolbar for fonts, colours and borders.

![A spreadsheet open in Zion Docs, with the formula bar showing =SUM(D2:D6)](image/README/spreadsheet-viewer.png)

## Presentations and PDFs

PowerPoint files show a list of slides on the left and the selected slide on the right. PDFs open with an outline, search, zoom and a dark mode for reading at night.

![A PowerPoint presentation open in Zion Docs, with slide thumbnails on the left](image/README/powerpoint-viewer.png)

![A PDF open in Zion Docs, with its outline on the left](image/README/pdf-viewer.png)

## Markdown editor

Markdown files open in an editor that shows formatting as you type, so you don't have to look at symbols like `**` or `#`. The toolbar adds:

- text colour and highlight colour, from a palette or any colour you choose
- underline, superscript, subscript and more
- callout boxes for notes, tips and warnings
- an **Insert** menu for a table of contents, footnotes, diagrams, maths and today's date

![The Markdown editor with the text colour palette open, above callouts, a task list and a table with coloured cells](image/README/markdown-colour-tools.png)

To save a copy as a PDF, a Word document or a web page, right-click in the editor and choose **Export PDF**, **Export Docx** or **Export HTML**. PDF export needs Google Chrome or Chromium on your computer.

![The right-click menu with Export PDF, Export Docx and Export HTML](image/README/export-markdown.png)

Handy shortcuts: `Ctrl+Enter` (`⌘ Enter` on a Mac) starts a new line below, and `Ctrl+Shift+V` (`⌘ ⇧ V`) pastes without formatting. See [all shortcuts](shortcut.md).

## Git History

See every change in a project as a timeline, with branches and versions drawn as a graph. Open it from the Source Control view, or run **View Git History** from the Command Palette (`Ctrl+Shift+P`).

![Git History showing a branch graph, a merged feature branch and a version tag](image/README/git-history.png)

## Supported files

| Type | Files |
| --- | --- |
| Word | `.docx`, `.dotx` |
| Excel and other spreadsheets | `.xlsx`, `.xls`, `.xlsm`, `.csv`, `.ods` |
| PowerPoint | `.pptx`, `.pptm` |
| PDF and eBooks | `.pdf`, `.epub` |
| Markdown | `.md`, `.markdown` |
| Archives | `.zip`, `.rar`, `.7z`, `.tar`, `.tar.gz`, `.tgz`, `.jar`, `.apk`, `.vsix` |
| Photos and images | `.heic`, `.heif`, `.tiff`, `.svg`, `.icns` |
| Design | `.psd` (Photoshop), `.xmind` (mind maps) |
| Fonts | `.ttf`, `.otf`, `.woff`, `.woff2` |
| For developers | `.html` (live preview), `.http` and `.rest` (send web requests), `.class` (Java, shown as source code) |

Zion Docs also includes a file icon theme, **Material Icon Theme (Zion Docs)**, and the **One Dark Modern** colour themes.

## Privacy

Zion Docs does not collect usage data, and your files stay on your computer. The one exception is PlantUML diagrams in Markdown: their text is sent to the public PlantUML server (plantuml.com) to be drawn. If your diagrams are private, search Settings for "PlantUML server" and enter the address of a server you run yourself.

## Switching from Office Viewer

Zion Docs is based on Office Viewer. If you used it before:

- Turn off Office Viewer, so the two don't both try to open the same files.
- Settings now start with `zion-docs.` instead of `vscode-office.`, so copy over any you changed.

## Help and feedback

- Found a problem or have an idea? [Open an issue on GitHub](https://github.com/anoj-thilina-perera/zion-docs/issues).
- Enjoying Zion Docs? A [review on the Marketplace](https://marketplace.visualstudio.com/items?itemName=zion-tech.zion-docs&ssr=false#review-details) helps others find it.
- Want to build it yourself or help out? See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits and licence

Zion Docs is a fork of [Office Viewer](https://github.com/cweijan/vscode-office) by Weijan Chen. It is an independent project, not affiliated with or endorsed by Weijan Chen or Microsoft.

It is built on many open-source projects, including [pdf.js](https://github.com/mozilla/pdf.js/), [docx-editor](https://github.com/eigenpal/docx-editor), [pptxviewjs](https://www.npmjs.com/package/pptxviewjs), [SheetJS](https://github.com/SheetJS/sheetjs), [x-spreadsheet](https://github.com/myliang/x-spreadsheet), [epub.js](https://github.com/futurepress/epub.js), [ag-psd](https://github.com/Agamnentzar/ag-psd), [mind-elixir](https://github.com/ssshooter/mind-elixir-core), [heic2any](https://github.com/alexcorvi/heic2any), the [JetBrains Java decompiler](https://github.com/JetBrains/intellij-community/tree/master/plugins/java-decompiler/engine), [REST Client](https://github.com/Huachao/vscode-restclient), [Vditor](https://github.com/Vanessa219/vditor) and [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme). The full list, with each project's licence, is in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

[MIT licence](LICENSE). Copyright Weijan Chen (Office Viewer) and Thilina Perera (Zion Docs).
