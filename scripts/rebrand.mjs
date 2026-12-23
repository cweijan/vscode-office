#!/usr/bin/env node
/**
 * Zion Docs rebrand script.
 *
 * Zion Docs is a fork of Office Viewer (cweijan.vscode-office). The original names its
 * commands, editors and settings office.*, cweijan.* and vscode-office.*. VS Code needs
 * these names to be unique across all installed extensions, so this fork renames them
 * to zion-docs.*, and changes the visible "Office Viewer" labels to "Zion Docs".
 *
 * Run it after every merge from the original, then build and test:
 *   node scripts/rebrand.mjs           make the changes
 *   node scripts/rebrand.mjs --check   change nothing; exit 1 if something still needs renaming
 *
 * It only reads files tracked by git in the folders listed in SCAN, keeps each file's
 * line endings, and is safe to run again: a second run changes nothing. It also warns
 * if a merge brought back the original's Database Client ads.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');

const NEW = 'zion-docs';
const OLD = ['vscode-office', 'office', 'cweijan'];

// What package.json should say about this extension. The script only warns if it doesn't.
const IDENTITY = { name: 'zion-docs', displayName: 'Zion Docs – Office, PDF & Markdown Viewer', publisher: 'zion-tech' };

// Setting names that package.json no longer has, but docs/telemetry.md still mentions.
const EXTRA_IDS = ['zion-docs.enableTelemetry'];

// Names with an old prefix that are left as they are. The report at the end skips them.
const KEEP = [
    /^cweijan\.vscode-/,                                 // the original's ID and cweijan's other extensions
    /^vscode-office\.git$/,                              // the original's repo link
    /^office\.legacyWebStorageCleared$/,                 // storage keys: private to each extension
    /^office\.gitHistory\.(fileSplitLayout|colorMode)$/,
];

// This fork removed the original's "Supported by Database Client" ads. The report warns
// if a merge brings any of that code back.
const AD_CODE = /Database Client|database-client|Sponsor|openSponsor|sponsorBaseUrl/;

// This fork also removed the nginx grammar, which is GPL-3.0 (from vscode-nginx-conf-hint).
// The report warns if a merge brings it back.
const GPL_GRAMMAR = 'syntaxes/nginx.tmLanguage';

// README.md names the original and its ads on purpose (credits, switching notes), so the
// "Office Viewer" and ad checks skip it. The package.json description credits it too.
const REPORT_SKIP = [/^README\.md$/];
const CREDIT_LINE = /Based on Office Viewer by Weijan Chen/g;

// Files to work on (paths as `git ls-files` prints them), and files to skip.
const SCAN = [
    /^package\.json$/,
    /^index\.html$/,
    /^README[^/]*\.md$/,
    /^docs\/.+\.md$/,
    /^src\/.+\.(ts|tsx|js|jsx|mjs|cjs|css|less|html|json)$/,
    /^vditor\/src\/.+\.(ts|tsx|js|css|less|scss|html)$/,
    /^resource\/markdown\/[^/]+\.(js|css|html)$/,
];
const SKIP = [/(^|\/)dist\//, /\.min\.js$/, /^scripts\//];

const CODE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const PKG = /^package\.json$/;
const ANY = /./;

// Other changes, as [files, pattern, replace function].
const RULES = [
    // Settings section: getConfiguration('vscode-office'), affectsConfiguration('vscode-office', ...), prefix = 'vscode-office'
    [CODE, /(['"`])vscode-office\1/g, (m, q) => `${q}${NEW}${q}`],
    // Setting names built in code: `vscode-office.${key}`
    [CODE, /`vscode-office\.\$\{/g, () => `\`${NEW}.\${`],
    // Webview panel types. Two extensions can't register the same one.
    [CODE, /(['"])office-git-history\1/g, (m, q) => `${q}${NEW}-git-history${q}`],
    [CODE, /(['"])office-viewer\.viewHtml\1/g, (m, q) => `${q}${NEW}.viewHtml${q}`],
    // File icon theme
    [PKG, /"office-material-icon-theme"/g, () => `"${NEW}-material-icon-theme"`],
    // Editor names and the icon theme label: "Office Viewer", "Image Preview (Office Viewer)"
    [PKG, /("displayName":\s*)"Office Viewer"/g, (m, key) => `${key}"Zion Docs"`],
    [PKG, /\(Office Viewer\)/g, () => '(Zion Docs)'],
    // Output panel channels
    [CODE, /(createOutputChannel\(\s*)(['"])Office Viewer\2/g, (m, call, q) => `${call}${q}Zion Docs${q}`],
    [CODE, /(createOutputChannel\(\s*)(['"])Office Http Request\2/g, (m, call, q) => `${call}${q}Zion Docs HTTP Request${q}`],
    // Temp folder names
    [CODE, /(['"`])office-decompile-/g, (m, q) => `${q}${NEW}-decompile-`],
    [CODE, /officeViewer-decompress-/g, () => `${NEW}-decompress-`],
    // Visible names: page title, the viewer's name in every language, the creator saved in XMind files
    [/^index\.html$/, /<title>Office Viewer<\/title>/g, () => '<title>Zion Docs</title>'],
    [/^src\/react\/i18n\/messages\/[^/]+\.ts$/, /(\bofficeViewer:\s*)(['"])[^'"\n]*\2/g, (m, key) => `${key}'Zion Docs'`],
    [CODE, /(creator:\s*\{\s*name:\s*)(['"])Office Viewer\2/g, (m, key, q) => `${key}${q}Zion Docs${q}`],
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PREFIXES = [...OLD, NEW].map(esc).join('|');
const WHOLE_ID = new RegExp(`^(?:${PREFIXES})\\.[\\w.-]*\\w$`);
const ID_IN_TEXT = new RegExp(`(?<![\\w.-])(?:${PREFIXES})\\.[\\w.-]*\\w`, 'g');
// For the report: also finds names after a dot, such as config.vscode-office.x
const OLD_IN_TEXT = new RegExp(`(?<![\\w-])(?:${OLD.map(esc).join('|')})\\.[\\w.-]*\\w`, 'g');
// IDs given to VS Code in code: registerCommand('office.x', ...), executeCommand('office.x'), setContext keys
const ID_IN_CODE = new RegExp(
    `\\b(?:registerCommand|registerTextEditorCommand|registerCustomEditorProvider|registerWebviewPanelSerializer|executeCommand)` +
    `\\(\\s*(?:(['"\`])setContext\\1\\s*,\\s*)?(['"\`])((?:${PREFIXES})\\.[\\w.-]*\\w)\\2`, 'g');

function trackedFiles() {
    return execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' })
        .split('\0')
        .filter((f) => f && SCAN.some((r) => r.test(f)) && !SKIP.some((r) => r.test(f)));
}

// Every command, editor type, setting, context key and theme ID that package.json declares.
function idsInPackage(pkg) {
    const ids = new Set();
    (function walk(node, key) {
        if (Array.isArray(node)) return node.forEach((n) => walk(n, key));
        if (node && typeof node === 'object') {
            for (const [k, v] of Object.entries(node)) {
                if (key === 'properties' && WHOLE_ID.test(k)) ids.add(k); // setting names
                walk(v, k);
            }
            return;
        }
        if (typeof node !== 'string') return;
        if (['command', 'viewType', 'id'].includes(key) && WHOLE_ID.test(node)) ids.add(node);
        if (['when', 'enablement'].includes(key)) for (const m of node.match(ID_IN_TEXT) ?? []) ids.add(m);
    })(pkg.contributes, null);
    return ids;
}

// Maps each old name to its new name. Names that are already zion-docs.* add their old
// forms too, so code merged in later that still uses an old name gets caught.
function buildIdMap(files, texts) {
    const found = idsInPackage(JSON.parse(texts.get('package.json')));
    for (const f of files) {
        if (!CODE.test(f)) continue;
        for (const m of texts.get(f).matchAll(ID_IN_CODE)) found.add(m[3]);
    }
    EXTRA_IDS.forEach((id) => found.add(id));

    const map = new Map(); // old name -> new name
    const from = new Map(); // new name -> the old name found for it
    let renamed = 0;
    for (const id of found) {
        const rest = id.slice(id.indexOf('.')); // ".markdown.switch"
        const neu = NEW + rest;
        if (id.startsWith(`${NEW}.`)) {
            renamed++;
            for (const p of OLD) if (!KEEP.some((r) => r.test(p + rest))) map.set(p + rest, neu);
            continue;
        }
        if (KEEP.some((r) => r.test(id))) continue;
        if (from.has(neu) && from.get(neu) !== id) {
            throw new Error(`Both ${from.get(neu)} and ${id} would become ${neu}. Rename one of them by hand first.`);
        }
        from.set(neu, id);
        map.set(id, neu);
    }
    return { map, oldCount: from.size, renamed };
}

function replaceCounting(text, pattern, fn) {
    let n = 0;
    const out = text.replace(pattern, (...args) => {
        const r = fn(...args);
        if (r !== args[0]) n++;
        return r;
    });
    return [out, n];
}

function lineOf(text, index) {
    let line = 1;
    for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) line++;
    return line;
}

function main() {
    const files = trackedFiles();
    const texts = new Map(files.map((f) => [f, readFileSync(join(ROOT, f), 'utf8')]));
    const { map: idMap, oldCount, renamed } = buildIdMap(files, texts);

    const alternation = [...idMap.keys()].sort((a, b) => b.length - a.length).map(esc).join('|');
    const tail = `(?![\\w-])(?!\\.\\w)`;
    // package.json and docs: any whole name (when clauses put them after "!", spaces or
    // "config." for settings).
    // Code: only names that start a string ('office.x') or follow command: (links), so
    // a variable that happens to be called office is never touched.
    const idLoose = alternation && new RegExp(`(?:(?<![\\w.-])|(?<=\\bconfig\\.))(?:${alternation})${tail}`, 'g');
    const idInString = alternation && new RegExp(`(?<=['"\`]|command:)(?:${alternation})${tail}`, 'g');

    const changed = [];
    for (const f of files) {
        let text = texts.get(f);
        let total = 0;
        let n;
        if (alternation) {
            [text, n] = replaceCounting(text, CODE.test(f) ? idInString : idLoose, (m) => idMap.get(m));
            total += n;
        }
        for (const [where, pattern, fn] of RULES) {
            if (!where.test(f)) continue;
            [text, n] = replaceCounting(text, pattern, fn);
            total += n;
        }
        if (total > 0) {
            changed.push([f, total]);
            texts.set(f, text);
            if (!CHECK) writeFileSync(join(ROOT, f), text);
        }
    }

    // Report
    const pkg = JSON.parse(texts.get('package.json'));
    console.log(`Zion Docs rebrand${CHECK ? ' (check only, nothing written)' : ''}`);
    console.log(`  Names found: ${oldCount} old, ${renamed} already renamed`);
    const sum = changed.reduce((a, [, n]) => a + n, 0);
    if (changed.length === 0) console.log('  Nothing to change.');
    else {
        console.log(`  ${CHECK ? 'Would change' : 'Changed'} ${changed.length} files, ${sum} replacements:`);
        for (const [f, n] of changed) console.log(`    ${f}  (${n})`);
    }

    for (const [key, want] of Object.entries(IDENTITY)) {
        if (pkg[key] !== want) console.log(`  WARNING: package.json "${key}" is "${pkg[key]}", expected "${want}".`);
    }

    const left = [];
    const officeViewer = [];
    const ads = [];
    for (const f of files) {
        const text = texts.get(f);
        for (const m of text.matchAll(OLD_IN_TEXT)) {
            if (!KEEP.some((r) => r.test(m[0]))) left.push(`    ${f}:${lineOf(text, m.index)}  ${m[0]}`);
        }
        if (REPORT_SKIP.some((r) => r.test(f))) continue;
        const ov = text.replace(CREDIT_LINE, '').match(/Office Viewer/g);
        if (ov) officeViewer.push(`${f} (${ov.length})`);
        if (AD_CODE.test(text)) ads.push(f);
    }
    if (left.length) {
        console.log(`  Old-style names still there (check them by hand):`);
        left.slice(0, 40).forEach((l) => console.log(l));
        if (left.length > 40) console.log(`    ... and ${left.length - 40} more`);
    }
    if (officeViewer.length) console.log(`  "Office Viewer" still mentioned in: ${officeViewer.join(', ')}`);
    if (ads.length) console.log(`  WARNING: Database Client ads (removed in this fork) found in: ${ads.join(', ')}`);
    if (existsSync(join(ROOT, GPL_GRAMMAR)) || /"(?:id|language)":\s*"nginx"/.test(texts.get('package.json') ?? '')) {
        console.log(`  WARNING: the GPL-3.0 nginx grammar (removed in this fork) is back. Delete ${GPL_GRAMMAR}, syntaxes/nginx.configuration.json and their package.json entries.`);
    }

    if (CHECK && changed.length) process.exit(1);
}

main();
