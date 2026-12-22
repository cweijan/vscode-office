import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSync } from 'esbuild';
import { readFileSync } from 'node:fs';

const { outputFiles } = buildSync({
    entryPoints: [new URL('../../src/service/markdown/preserveFormatting.ts', import.meta.url).pathname],
    bundle: true, format: 'esm', platform: 'node', write: false,
});
// Loaded as data so Node does not warn that the webview file has no module type.
const toModule = code => `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
const { liftInlineMarkers: lift } = await import(toModule(readFileSync(new URL('../../resource/markdown/inlineMarkers.js', import.meta.url))));
const { preserveUntouchedLines: merge } = await import(toModule(outputFiles[0].text));

const red = 'style="color: #e03e2d"';

test('moves bold, italic and strike markers outside inline tags', () => {
    assert.equal(lift(`Growth <span ${red}>**12%**</span> up`), `Growth **<span ${red}>12%</span>** up`);
    assert.equal(lift(`<span ${red}>*a*</span>`), `*<span ${red}>a</span>*`);
    assert.equal(lift(`<span ${red}>__a b__</span>`), `__<span ${red}>a b</span>__`);
    assert.equal(lift(`<span ${red}>~~old~~</span>`), `~~<span ${red}>old</span>~~`);
    assert.equal(lift(`<span ${red}>***both***</span>`), `***<span ${red}>both</span>***`);
    assert.equal(lift('<font color="red">**x**</font> <u>**y**</u>'), '**<font color="red">x</font>** **<u>y</u>**');
    assert.equal(lift(`<span ${red}>**_x_**</span>`), `**_<span ${red}>x</span>_**`);
});

test('leaves text alone when moving the markers would change it', () => {
    const unchanged = [
        `<span ${red}>**a** and **b**</span>`,
        `<span ${red}>** a **</span>`,
        `<span ${red}>**a** b</span>`,
        `**<span ${red}>12%</span>**`,
        '<div>**x**</div>',
        `\`<span ${red}>**x**</span>\``,
        'no html **here**',
    ];
    for (const text of unchanged) {
        assert.equal(lift(text), text);
    }
});

test('skips fenced code blocks but not text after them', () => {
    const md = ['```html', `<span ${red}>**x**</span>`, '```', `<span ${red}>**y**</span>`].join('\n');
    assert.equal(lift(md), ['```html', `<span ${red}>**x**</span>`, '```', `**<span ${red}>y</span>**`].join('\n'));
});

test('a code span on the same line keeps its text', () => {
    assert.equal(lift(`\`<span>**a**</span>\` and <span ${red}>**b**</span>`),
        `\`<span>**a**</span>\` and **<span ${red}>b</span>**`);
});

// The editor gets the changed text, but saving takes untouched lines from the file.
test('saving keeps the original line unless the user edits it', () => {
    const original = `# Report\n\nGrowth <span ${red}>**12%**</span> up\n\nOther text.\n`;
    const baseline = lift(original);
    const otherEdit = baseline.replace('Other text.', 'Other text, edited.');
    assert.equal(merge(original, baseline, otherEdit), original.replace('Other text.', 'Other text, edited.'));
    const lineEdit = baseline.replace(' up', ' up again');
    assert.equal(merge(original, baseline, lineEdit), `# Report\n\nGrowth **<span ${red}>12%</span>** up again\n\nOther text.\n`);
});
