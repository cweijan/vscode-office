import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { transformSync } from 'esbuild';

const source = readFileSync(new URL('../../src/service/markdown/externalWebviewSync.ts', import.meta.url), 'utf8');
const { code } = transformSync(source, { loader: 'ts', format: 'esm' });
const { ExternalWebviewSyncScheduler, scaleExternalUpdateMaxWaitMs } = await import(
    `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
);

test('coalesces rapid schedule calls into one flush', () => {
    const flushes = [];
    const scheduler = new ExternalWebviewSyncScheduler({
        getDebounceMs: () => 50,
        getMaxWaitMs: () => 500,
        onFlush: (content) => flushes.push(content),
    });
    scheduler.schedule('a');
    scheduler.schedule('ab');
    scheduler.schedule('abc');
    assert.equal(flushes.length, 0);
    scheduler.flush();
    assert.deepEqual(flushes, ['abc']);
});

test('max-wait scales for large documents', () => {
    assert.equal(scaleExternalUpdateMaxWaitMs(2000, 1000), 2000);
    assert.equal(scaleExternalUpdateMaxWaitMs(2000, 15_000), 2500);
    assert.equal(scaleExternalUpdateMaxWaitMs(2000, 60_000), 4000);
});