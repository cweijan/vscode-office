# Contributing to Zion Docs

Thanks for helping. Bug reports and ideas are welcome as [GitHub issues](https://github.com/anoj-thilina-perera/zion-docs/issues). For code changes, open a pull request against `main`.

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

## Tests and checks

CI runs these on every push and pull request:

```bash
node scripts/rebrand.mjs --check
node scripts/third-party-notices.mjs --check
node --test test/markdown/documentSync.test.mjs test/markdown/preserveFormatting.test.mjs test/markdown/inlineMarkers.test.mjs
npm run package
```

If you change dependencies, run `node scripts/third-party-notices.mjs` to regenerate `THIRD-PARTY-NOTICES.md`.

## Bringing in Office Viewer releases

To bring in a new Office Viewer release, run `node scripts/sync-upstream.mjs` to list releases not merged yet, then `node scripts/sync-upstream.mjs merge`. It needs a git remote called `upstream` pointing at the original. After the merge it runs `scripts/rebrand.mjs`, which renames the original's IDs to `zion-docs.*` and warns if the ads or the GPL-licensed nginx grammar came back. It also runs `npm install` if dependencies changed, regenerates the third-party notices, and builds and tests. If there are conflicts, fix them, then run `node scripts/sync-upstream.mjs continue`. It never commits, so review the result first.
