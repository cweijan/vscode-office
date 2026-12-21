# Public Release Checklist (fork of cweijan/vscode-office)

## 1. Legal

- [X] Keep original MIT notice in `LICENSE` and add own copyright line
- [ ] Keep third-party license files untouched (`resource/pdf/cmaps/LICENSE`, `resource/pdf/standard_fonts/LICENSE_*`)
- [ ] Keep the **Credits** section in `README.md`
- [ ] Confirm with employer that you may publish the add-ons under your own name (written on work time/equipment?)

## 2. Telemetry (must do before publishing)

`src/service/telemetryService.ts` has the original author's Azure Application Insights connection string hardcoded. As-is, your users' usage data would be sent to their account.

- [ ] Either remove/disable telemetry, or create your own Application Insights resource (see `docs/telemetry.md`) and replace `TELEMETRY_CONNECTION_STRING`
- [ ] Update the **Usage data** section in `README.md` / `README-CN.md` / `README-TW.md` to match what your version actually does

## 3. Extension identity (`package.json`)

- [ ] `publisher`: `cweijan` → your Marketplace publisher ID
- [ ] `name`: `vscode-office` → new unique name
- [ ] `displayName`: `Office Viewer` → new distinct name
- [ ] `description`: mention your additions
- [ ] `version`: decide on own versioning (e.g. continue from 4.2.2 or restart at 1.0.0)
- [ ] `icon`: replace `image/logo.png` with your own logo
- [ ] `bugs.url` and `bugs.email` (`cweijan@163.com`) → your repo issues / your email
- [ ] `homepage` and `repository.url` → `https://github.com/ZionTechLab/tp-vscode-office`

## 4. Avoid clashing with the original extension

If a user has both installed, these IDs collide (duplicate editors, commands, shared settings).

- [ ] Rename custom editor `viewType`s `cweijan.*` (7 in `package.json`, ~19 refs in `src/`, incl. `src/extension.ts`)
- [ ] Rename command IDs `vscode-office.*` (7) and `office.*` (20) in `package.json` and where they are registered in `src/`
- [ ] Decide on the settings namespace `vscode-office.*` (~17 refs in `src/`): rename, or keep and document that settings are shared with the original

## 5. Docs

- [ ] `README.md`: new title, add "Fork of [cweijan/vscode-office](https://github.com/cweijan/vscode-office) with …" and a list of your additions
- [ ] `README.md`: remove the **Sponsor** section (promotes the original author's Database Client)
- [ ] `README.md`: update clone URL in **Getting started** (`git clone https://github.com/cweijan/vscode-office.git`)
- [ ] Apply the same changes to `README-CN.md` and `README-TW.md` (or remove them if you won't maintain translations)
- [ ] `changelog.md`: add an entry for your first release
- [ ] `docs/telemetry.md`: update or remove depending on section 2
- [ ] `.github/workflows/main.yml`: update the `vscode-office` echo text (cosmetic)

## 6. Packaging

- [ ] Run `npx @vscode/vsce ls` and check the file list. Make sure untracked/personal files aren't included (e.g. `shortcut.docx`, `shortcut.pdf`, `RELEASE-CHECKLIST.md`); add them to `.vscodeignore` if needed
- [ ] `npm run build` then `npx @vscode/vsce package`
- [ ] Install the `.vsix` alongside the original extension and confirm no conflicts
- [ ] Smoke-test main viewers: Word, Excel, PowerPoint, PDF, Markdown editor (incl. new toolbar/color features)

## 7. Publishing

- [ ] Create a publisher at https://marketplace.visualstudio.com/manage
- [ ] Create an Azure DevOps Personal Access Token (scope: Marketplace → Manage)
- [ ] `npx @vscode/vsce login <publisher>` then `npx @vscode/vsce publish`
- [ ] Optional: also publish to Open VSX (`npx ovsx publish`) for VSCodium/Cursor users
- [ ] Push code and tag the release on GitHub
