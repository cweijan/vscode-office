import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSync } from 'esbuild';

const { outputFiles } = buildSync({
    entryPoints: [new URL('../../src/service/markdown/preserveFormatting.ts', import.meta.url).pathname],
    bundle: true, write: false, format: 'esm', platform: 'node',
});
const { preserveUntouchedLines: merge } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

// The kinds of rewrites Lute does on save.
const original = [
    '# Title', '', '- [x] done', '- [ ] todo', '', '', '| a | b |', '|---|---|', '| 1 | 2 |', '', 'Some text.', '',
].join('\n');
const baseline = [
    '# Title', '', '- [X] done', '- [ ] todo', '    ', '| a   | b   |', '| --- | --- |', '| 1   | 2   |', '', 'Some text.',
].join('\n');

test('no edit gives back the file unchanged', () => {
    assert.equal(merge(original, baseline, baseline), original);
});

test('an edit elsewhere keeps every reformatted block as it was', () => {
    const edited = baseline.replace('Some text.', 'Some new text.');
    assert.equal(merge(original, baseline, edited), original.replace('Some text.', 'Some new text.'));
});

test('editing inside a reformatted block uses the editor version of that block only', () => {
    const edited = baseline.replace('| 1   | 2   |', '| 1   | 3   |');
    const out = merge(original, baseline, edited);
    assert.match(out, /\| 1 {3}\| 3 {3}\|/);
    assert.match(out, /- \[x\] done/);       // untouched task list item keeps lower-case x
    assert.ok(out.endsWith('Some text.\n')); // trailing newline kept
});

test('inserted and deleted lines are applied', () => {
    const inserted = baseline.replace('# Title', '# Title\n\nIntro line.');
    assert.equal(merge(original, baseline, inserted), original.replace('# Title', '# Title\n\nIntro line.'));
    const deleted = baseline.replace('\n- [ ] todo', '');
    assert.equal(merge(original, baseline, deleted), original.replace('\n- [ ] todo', ''));
});

test('the user edit always survives, even on a reformatted line', () => {
    const edited = baseline.replace('- [X] done', '- [X] done today');
    const out = merge(original, baseline, edited);
    assert.match(out, /done today/);
    assert.doesNotMatch(out, /- \[x\] done\n/);
});

test('chained edits: the result of one save is the next baseline', () => {
    const e1 = baseline.replace('Some text.', 'One.');
    const w1 = merge(original, baseline, e1);
    const e2 = e1.replace('One.', 'Two.');
    assert.equal(merge(w1, e1, e2), original.replace('Some text.', 'Two.'));
});

test('falls back to the editor text when the file and baseline match', () => {
    assert.equal(merge('a\nb', 'a\nb', 'a\nc'), 'a\nc');
});

// With the real Lute engine the editor uses: an edit to one line leaves every other line
// of the file byte-for-byte as it was, and the result renders like the editor's text.
test('real Lute: only the edited line changes, rendering matches the editor', async () => {
    const { readFileSync } = await import('node:fs');
    const vm = await import('node:vm');
    const ctx = { console, setTimeout, clearTimeout };
    ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
    vm.createContext(ctx);
    vm.runInContext(readFileSync(new URL('../../vditor/src/js/lute/lute.min.js', import.meta.url), 'utf8'), ctx);
    const lute = ctx.Lute.New();
    const serialise = md => lute.VditorIRDOM2Md(lute.Md2VditorIRDOM(md));
    const html = md => lute.Md2HTML(md).replace(/\s+/g, ' ').trim();

    const file = readFileSync(new URL('./Home.md', import.meta.url), 'utf8');
    const base = serialise(file);
    assert.notEqual(base, file, 'Lute should reformat this sample');
    const line = base.split('\n').find(l => /^这是/.test(l));
    const edited = base.replace(line, `${line} Edited.`);
    const out = merge(file, base, edited);

    const changed = file.split('\n').filter((l, i) => l !== out.split('\n')[i]);
    assert.deepEqual(changed, [line]);
    assert.equal(html(out), html(edited));
});
