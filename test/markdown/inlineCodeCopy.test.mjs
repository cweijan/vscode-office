import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSync } from 'esbuild';
import puppeteer from 'puppeteer-core';

const bundle = (entry, name) => buildSync({
    entryPoints: [entry], bundle: true, write: false, format: 'iife', globalName: name,
    define: { VDITOR_VERSION: '"test"' },
    loader: { '.less': 'empty', '.css': 'empty', '.ico': 'empty', '.png': 'empty', '.svg': 'empty' },
}).outputFiles[0].text;

test('copying inline code excludes caret markers from plain text and HTML', async () => {
    const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH
        || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
    try {
        const page = await browser.newPage();
        await page.setContent(`<div id="vditor"></div><div id="context-menu">
            <button data-action="copyAsPlainText"></button><button data-action="copyAsHtml"></button>
        </div>`);
        const lute = await page.addScriptTag({ path: 'vditor/src/js/lute/lute.min.js' });
        await lute.evaluate(script => script.id = 'vditorLuteScript');
        await page.addScriptTag({ path: 'vditor/src/js/i18n/en_US.js' });
        await page.addScriptTag({ content: bundle('vditor/src/index.ts', 'Editor') });
        await page.addScriptTag({ content: bundle('resource/markdown/util.js', 'Menu') });
        await page.evaluate(() => {
            window.Vditor = Editor.default;
            const editor = new Vditor('vditor', {
                mode: 'wysiwyg', i18n: window.VditorI18n, cache: { enable: false }, toolbar: [],
                value: '| Example |\n| --- |\n| `echo hello` |\n\nTry `a < b && c`.',
            });
            Menu.createContextMenu(editor);
            Object.defineProperty(navigator, 'clipboard', {
                value: { writeText: async text => { window.copied = text; } },
            });
        });
        await page.waitForSelector('.vditor-wysiwyg td code');
        await page.$eval('.vditor-wysiwyg .vditor-reset', root => {
            root.insertAdjacentHTML('beforeend', '<pre><code>\u200bexample</code></pre>');
        });
        const cases = [
            ['td code', 'echo hello'],
            ['td', 'echo hello'],
            ['p code', 'a < b && c'],
            ['pre > code', '\u200bexample'],
        ];
        for (const [selector, expected] of cases) {
            const result = await page.evaluate(selector => {
                const target = document.querySelector('.vditor-wysiwyg ' + selector);
                getSelection().selectAllChildren(target);
                const data = new DataTransfer();
                target.dispatchEvent(new ClipboardEvent('copy', { bubbles: true, cancelable: true, clipboardData: data }));
                const click = action => {
                    window.copied = null;
                    document.querySelector('[data-action="' + action + '"]').click();
                    return window.copied;
                };
                const parse = html => new DOMParser().parseFromString(html, 'text/html');
                return {
                    plain: data.getData('text/plain'),
                    html: parse(data.getData('text/html')).querySelector('code').textContent,
                    menuPlain: click('copyAsPlainText'),
                    menuHtml: parse(click('copyAsHtml')).body.textContent,
                };
            }, selector);
            assert.deepEqual(result, { plain: expected, html: expected, menuPlain: expected, menuHtml: expected }, selector);
        }
    } finally {
        await browser.close();
    }
});
