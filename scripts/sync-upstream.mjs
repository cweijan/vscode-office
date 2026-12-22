#!/usr/bin/env node
/**
 * Bring a new Office Viewer release into Zion Docs.
 *
 * The original (cweijan/vscode-office) has no tags. It releases from its `dev` branch with
 * commits titled "Version x.y.z". This script finds those, merges one, and runs the steps
 * every merge needs:
 *
 *   node scripts/sync-upstream.mjs            list upstream releases not merged yet
 *   node scripts/sync-upstream.mjs merge      merge the newest one (or: merge <commit>)
 *   node scripts/sync-upstream.mjs continue   after fixing conflicts: run the remaining steps
 *
 * After the merge it runs scripts/rebrand.mjs, `npm install` if dependencies changed,
 * scripts/third-party-notices.mjs, the build and the unit tests. It never commits: review
 * the result with `git diff --cached`, then commit it yourself.
 *
 * Needs a git remote called `upstream` pointing at the original. It turns on git rerere,
 * so a conflict you fix once is fixed the same way next time.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BRANCH = 'upstream/dev';
const RELEASE = /^Version (\d+\.\d+\.\d+)$/;

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
const run = (cmd, args) => {
    console.log(`\n> ${cmd} ${args.join(' ')}`);
    const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
    if (r.status !== 0) fail(`"${cmd} ${args.join(' ')}" failed. Fix it, then run: node scripts/sync-upstream.mjs continue`);
};
function fail(msg) {
    console.error(`\n${msg}`);
    process.exit(1);
}

function pendingReleases() {
    git('fetch', '--quiet', 'upstream');
    const out = git('log', '--reverse', '--format=%H%x09%s', `HEAD..${BRANCH}`);
    return out ? out.split('\n').map(l => l.split('\t'))
        .filter(([, s]) => RELEASE.test(s))
        .map(([hash, s]) => ({ hash, version: s.match(RELEASE)[1] })) : [];
}

function mergeInProgress() {
    return spawnSync('git', ['rev-parse', '-q', '--verify', 'MERGE_HEAD'], { cwd: ROOT }).status === 0;
}

function conflicts() {
    const out = git('diff', '--name-only', '--diff-filter=U');
    return out ? out.split('\n') : [];
}

function afterMerge() {
    const left = conflicts();
    if (left.length) {
        fail(`Still in conflict:\n  ${left.join('\n  ')}\nFix them, \`git add\` them, then run this again.`);
    }
    run('node', ['scripts/rebrand.mjs']);
    // Dependencies changed if package.json's dependency sections differ from HEAD.
    const deps = src => {
        const p = JSON.parse(src);
        return JSON.stringify([p.dependencies, p.devDependencies, p.optionalDependencies, p.overrides]);
    };
    const before = deps(git('show', 'HEAD:package.json'));
    const after = deps(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    if (before !== after) run('npm', ['install', '--no-audit', '--no-fund']);
    run('node', ['scripts/third-party-notices.mjs']);
    run('npm', ['run', 'build']);
    run('node', ['--test', 'test/markdown/documentSync.test.mjs', 'test/markdown/preserveFormatting.test.mjs', 'test/markdown/inlineMarkers.test.mjs']);
    git('add', '-u'); // only files git already tracks; never stray .vsix builds
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    console.log(`
Done. Nothing is committed yet.
  1. Review: git diff --cached --stat   (package.json "version" must stay Zion Docs' own: ${pkg.version})
  2. Try it in VS Code: npm run package, then install the .vsix
  3. Commit: git commit
  4. Release: add a changelog entry ("Includes Office Viewer x.y.z"), bump the version, tag vX.Y.Z`);
}

const [cmd = 'list', arg] = process.argv.slice(2);

const gitOut = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
if (!gitOut('config', '--get', 'remote.upstream.url')) fail('No git remote called "upstream".');
if (gitOut('config', 'rerere.enabled') !== 'true') {
    git('config', 'rerere.enabled', 'true');
    console.log('Turned on git rerere for this repo.');
}

if (cmd === 'list') {
    const list = pendingReleases();
    if (!list.length) {
        console.log(`Up to date: no "Version x.y.z" commits on ${BRANCH} that main lacks.`);
    } else {
        console.log(`Office Viewer releases not merged yet (oldest first):`);
        for (const r of list) console.log(`  ${r.version}  ${r.hash.slice(0, 7)}`);
        console.log('\nMerge the newest: node scripts/sync-upstream.mjs merge');
    }
} else if (cmd === 'merge') {
    if (mergeInProgress()) fail('A merge is already in progress. Finish it with: node scripts/sync-upstream.mjs continue');
    if (git('status', '--porcelain', '--untracked-files=no')) fail('Commit or stash your changes first.');
    const list = pendingReleases();
    const target = arg ? { hash: git('rev-parse', arg), version: arg } : list.at(-1);
    if (!target) fail('Nothing to merge: already up to date.');
    console.log(`Merging Office Viewer ${target.version} (${target.hash.slice(0, 7)})...`);
    const r = spawnSync('git', ['merge', '--no-ff', '--no-commit', '-m', `Merge Office Viewer ${target.version}`, target.hash],
        { cwd: ROOT, stdio: 'inherit' });
    if (r.status !== 0 && !mergeInProgress()) fail('git merge failed.');
    const left = conflicts();
    if (left.length) {
        fail(`Conflicts to fix by hand:\n  ${left.join('\n  ')}

Usual answers:
  package.json  keep Zion Docs' name, displayName, publisher, version, repository and engines;
                take the original's new dependencies and contributions
  changelog.md  keep Zion Docs' entries at the top; drop the original's entry
                (mention it in the next Zion Docs entry instead)
  README*.md    keep Zion Docs' README; check whether the original added a feature worth listing
Then \`git add\` the files and run: node scripts/sync-upstream.mjs continue`);
    }
    afterMerge();
} else if (cmd === 'continue') {
    if (!mergeInProgress()) fail('No merge in progress. Start one with: node scripts/sync-upstream.mjs merge');
    afterMerge();
} else {
    fail('Usage: node scripts/sync-upstream.mjs [list | merge [<commit>] | continue]');
}
