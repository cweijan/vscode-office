#!/usr/bin/env node
// Writes THIRD-PARTY-NOTICES.md, the licences of the third-party code that ships in the extension.
//
// Part 1 is copied from scripts/third-party-notices/vendored.md: code kept in this repo.
// Part 2 lists the npm packages that end up in the package: the packages imported by src/
// and vditor/src/, the packages whose files build.ts copies, and everything they depend on
// (from package-lock.json). It reproduces each package's own licence files.
// Part 3 adds the full licence texts in scripts/third-party-notices/texts/.
//
// Usage:
//   node scripts/third-party-notices.mjs          write THIRD-PARTY-NOTICES.md
//   node scripts/third-party-notices.mjs --check  exit 1 if THIRD-PARTY-NOTICES.md is out of date
//
// Run it after `npm ci`, so node_modules matches package-lock.json.

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'THIRD-PARTY-NOTICES.md');
const PARTS = join(ROOT, 'scripts', 'third-party-notices');

// Folders whose imports are bundled into the extension. vditor/src/js holds prebuilt copies
// of other projects; vendored.md lists them.
const SOURCE_DIRS = [
    { dir: 'src', skip: [] },
    { dir: 'vditor/src', skip: ['vditor/src/js'] },
];
// Packages whose files build.ts copies into out/ (7zz.wasm and unrar.wasm).
const COPIED_PACKAGES = ['7z-wasm', 'node-unrar-js'];
// Licence files that the file-name pattern below does not catch.
const EXTRA_LICENCE_FILES = { '7z-wasm': ['unRarLicense.txt'] };
// Packages offered under a choice of licences, and the one Zion Docs uses.
const GPL_PART = /\n+(?:# )?GPL version 3[ \t]*\n[\s\S]*$/;
const LICENCE_CHOICES = {
    jszip: { use: 'MIT', cut: GPL_PART, note: 'The GPL-3.0 text in its licence file is left out.' },
    pizzip: { use: 'MIT', cut: GPL_PART, note: 'The GPL-3.0 text in its licence file is left out.' },
    dompurify: { use: 'Apache-2.0', files: ['LICENSE'], note: 'Its MPL-2.0 licence file is left out.' },
};
// Licence names to show where package.json gives none, or only points to a file.
const LICENCE_NAMES = {
    '7z-wasm': 'LGPL-2.1-or-later with the unRAR restriction',
    khroma: 'MIT',
};
// Packages whose copyleft or unusual licence has been reviewed. Others make the script warn.
const REVIEWED = new Set(['7z-wasm', 'jszip', 'pizzip', 'dompurify']);
// Full licence texts for Part 3, in order.
const FULL_TEXTS = [
    { file: 'MIT.txt', title: 'MIT License', intro: 'The copyright lines are with each entry in Part 1.' },
    { file: 'ISC.txt', title: 'ISC License', intro: 'For the packages in Part 2 that include no licence file.' },
    { file: 'Apache-2.0.txt', title: 'Apache License 2.0' },
    { file: 'GPL-3.0.txt', title: 'GNU General Public License 3.0' },
    { file: 'LGPL-2.1.txt', title: 'GNU Lesser General Public License 2.1' },
    { file: 'MulanPSL-2.0.txt', title: 'Mulan Permissive Software License, Version 2' },
];

const LICENCE_FILE = /^(licen[cs]e|copying|notice)([-_.].*)?$/i;
const BUILTINS = new Set(builtinModules.flatMap(name => [name, name.split('/')[0]]));
const IMPORT = /(?:^|[^\w$.])(?:import|export)\s+(type\s+)?(?:[^'"`;]*?\sfrom\s*)?['"]([^'"\n]+)['"]|(?:require|import)\(\s*['"]([^'"\n]+)['"]\s*\)|@import\s+(?:url\()?['"]~?([^'"\n]+)['"]/g;

const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const warnings = [];

function walk(dir, skip, out = []) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        const rel = relative(ROOT, path).split('\\').join('/');
        if (skip.some(s => rel === s || rel.startsWith(`${s}/`))) continue;
        if (entry.isDirectory()) walk(path, skip, out);
        else if (/\.(ts|tsx|js|jsx|mjs|cjs|css|less)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) out.push(path);
    }
    return out;
}

function packageName(specifier) {
    if (!specifier || /^[./]|^[a-z]+:/i.test(specifier)) return null;
    const parts = specifier.split('/');
    const name = specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
    return BUILTINS.has(name) || name === 'vscode' ? null : name;
}

function findRoots() {
    const roots = new Set(COPIED_PACKAGES);
    for (const { dir, skip } of SOURCE_DIRS) {
        for (const file of walk(join(ROOT, dir), skip)) {
            for (const match of readFileSync(file, 'utf8').matchAll(IMPORT)) {
                if (match[1]) continue; // `import type` is removed at build time
                const name = packageName(match[2] ?? match[3] ?? match[4]);
                if (name && existsSync(join(ROOT, 'node_modules', name, 'package.json'))) roots.add(name);
            }
        }
    }
    return roots;
}

// Follows dependencies through package-lock.json, resolving nested node_modules like Node does.
function findPackages(roots) {
    const lock = JSON.parse(readFileSync(join(ROOT, 'package-lock.json'), 'utf8')).packages;
    const resolveFrom = (from, dep) => {
        for (let base = from; ;) {
            const key = `${base ? `${base}/` : ''}node_modules/${dep}`;
            if (lock[key]) return key;
            if (!base) return null;
            const i = base.lastIndexOf('/node_modules/');
            base = i >= 0 ? base.slice(0, i) : '';
        }
    };
    const seen = new Set();
    const queue = [...roots].map(name => `node_modules/${name}`);
    while (queue.length) {
        const key = queue.pop();
        if (seen.has(key) || !lock[key] || !existsSync(join(ROOT, key, 'package.json'))) continue;
        seen.add(key);
        const entry = lock[key];
        const optionalPeers = entry.peerDependenciesMeta ?? {};
        const deps = [
            ...Object.keys(entry.dependencies ?? {}),
            ...Object.keys(entry.optionalDependencies ?? {}),
            ...Object.keys(entry.peerDependencies ?? {}).filter(name => !optionalPeers[name]?.optional),
        ];
        for (const dep of deps) {
            if (dep.startsWith('@types/')) continue;
            const found = resolveFrom(key, dep);
            if (found) queue.push(found);
        }
    }
    return [...seen];
}

function licenceName(pkg) {
    if (LICENCE_NAMES[pkg.name]) return LICENCE_NAMES[pkg.name];
    let licence = pkg.license ?? pkg.licenses;
    if (Array.isArray(licence)) licence = licence.map(l => l.type ?? l).join(' OR ');
    else if (licence && typeof licence === 'object') licence = licence.type;
    return licence || 'not stated';
}

function repoUrl(pkg) {
    let url = typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url;
    if (!url) return pkg.homepage ?? '';
    url = url.replace(/^git\+/, '').replace(/\.git$/, '').replace(/^git:\/\//, 'https://')
        .replace(/^(?:ssh:\/\/)?git@github\.com[:/]/, 'https://github.com/');
    if (url.startsWith('github:')) return `https://github.com/${url.slice(7)}`;
    if (/^[\w.-]+\/[\w.-]+$/.test(url)) return `https://github.com/${url}`;
    return url;
}

function authorName(pkg) {
    const author = typeof pkg.author === 'string' ? pkg.author : pkg.author?.name;
    return (author ?? '').replace(/\s*<[^>]*>/g, '').replace(/\s*\([^)]*\)/g, '').trim();
}

function readText(path, cut) {
    let text = readFileSync(path, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    if (cut) text = text.replace(cut, '');
    return text.replace(/^(?:[ \t]*\n)+/, '').trimEnd();
}

function readPackage(key) {
    const dir = join(ROOT, key);
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    const choice = LICENCE_CHOICES[pkg.name];
    let files = readdirSync(dir).filter(f => LICENCE_FILE.test(f) && statSync(join(dir, f)).isFile());
    files.push(...(EXTRA_LICENCE_FILES[pkg.name] ?? []).filter(f => existsSync(join(dir, f))));
    if (choice?.files) files = files.filter(f => choice.files.includes(f));
    files.sort(byText);
    const licence = licenceName(pkg);
    if (!REVIEWED.has(pkg.name) && /GPL|MPL|EPL|CDDL|SSPL|BUSL|-NC|not stated|SEE LICEN/i.test(licence)) {
        warnings.push(`${pkg.name}@${pkg.version}: licence "${licence}" needs a review (see REVIEWED in this script)`);
    }
    return {
        name: pkg.name,
        version: pkg.version,
        licence,
        url: repoUrl(pkg),
        author: authorName(pkg),
        text: files.map(f => readText(join(dir, f), choice?.cut)).join('\n\n'),
        choice,
    };
}

function fence(text) {
    const longest = Math.max(2, ...[...text.matchAll(/`+/g)].map(m => m[0].length));
    const marks = '`'.repeat(longest + 1);
    return `${marks}text\n${text}\n${marks}`;
}

function packageSection() {
    const unique = new Map();
    for (const key of findPackages(findRoots())) {
        const pkg = readPackage(key);
        unique.set(`${pkg.name}@${pkg.version}`, pkg);
    }
    const packages = [...unique.values()].sort((a, b) => byText(a.name, b.name) || byText(a.version, b.version));
    const label = p => `${p.name} ${p.version}`;
    const link = p => (p.url ? `[${p.name}](${p.url})` : p.name);

    const groups = new Map();
    for (const pkg of packages.filter(p => p.text)) {
        if (!groups.has(pkg.text)) groups.set(pkg.text, []);
        groups.get(pkg.text).push(pkg);
    }
    const withoutFile = packages.filter(p => !p.text);

    const lines = [
        '## Part 2: npm packages',
        '',
        `These ${packages.length} npm packages are bundled into the extension. Their licence files follow the table as each package ships them. Packages with the same licence text share one copy.`,
        '',
        '| Package | Version | Licence |',
        '| --- | --- | --- |',
        ...packages.map(p => `| ${link(p)} | ${p.version} | ${p.licence} |`),
        '',
    ];
    for (const [text, members] of [...groups].sort((a, b) => byText(a[1][0].name, b[1][0].name))) {
        lines.push(`### ${members.map(label).join(', ')}`, '');
        const licences = [...new Set(members.map(p => p.licence))].join('; ');
        lines.push(`Licence: ${licences}.`);
        for (const p of members.filter(m => m.choice)) {
            lines.push(`${p.name} is offered under a choice of licences. Zion Docs uses it under ${p.choice.use}. ${p.choice.note}`);
        }
        lines.push('', fence(text), '');
    }
    if (withoutFile.length) {
        lines.push(
            '### Packages without a licence file',
            '',
            'These packages include no licence file. The licence shown is the one in their package.json. The full MIT, ISC and Apache License 2.0 texts are in Part 3.',
            '',
            '| Package | Version | Licence | Author |',
            '| --- | --- | --- | --- |',
            ...withoutFile.map(p => `| ${link(p)} | ${p.version} | ${p.licence} | ${p.author || 'not stated'} |`),
            '',
        );
    }
    return { markdown: lines.join('\n'), packages: packages.length, texts: groups.size };
}

function build() {
    const vendored = readFileSync(join(PARTS, 'vendored.md'), 'utf8').replace(/\r\n?/g, '\n').trim();
    const npm = packageSection();
    const full = FULL_TEXTS.flatMap(({ file, title, intro }) => [`### ${title}`, '', ...(intro ? [intro, ''] : []), fence(readText(join(PARTS, 'texts', file))), '']);
    const markdown = [
        '# Third-party notices',
        '',
        'Zion Docs is based on [Office Viewer](https://github.com/cweijan/vscode-office) by Weijan Chen, and includes code from the projects listed here. Each is used under the licence shown.',
        '',
        '- [Part 1: Code kept in this repository](#part-1-code-kept-in-this-repository)',
        '- [Part 2: npm packages](#part-2-npm-packages)',
        '- [Part 3: Full licence texts](#part-3-full-licence-texts)',
        '',
        'This file is generated by `node scripts/third-party-notices.mjs`. To change Part 1 or Part 3, edit the files in `scripts/third-party-notices/` and run the script again.',
        '',
        '## Part 1: Code kept in this repository',
        '',
        vendored,
        '',
        npm.markdown,
        '## Part 3: Full licence texts',
        '',
        ...full,
    ].join('\n').trimEnd() + '\n';
    return { ...npm, markdown };
}

const { markdown, packages, texts } = build();
for (const warning of warnings) console.warn(`Warning: ${warning}`);
if (process.argv.includes('--check')) {
    const current = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
    if (current !== markdown) {
        console.error('THIRD-PARTY-NOTICES.md is out of date. Run: node scripts/third-party-notices.mjs');
        process.exit(1);
    }
    console.log(`THIRD-PARTY-NOTICES.md is up to date (${packages} npm packages).`);
} else {
    writeFileSync(OUT, markdown);
    console.log(`Wrote THIRD-PARTY-NOTICES.md: ${packages} npm packages, ${texts} licence texts, ${Math.round(Buffer.byteLength(markdown) / 1024)} KB.`);
}
