import format from 'date-format';
import { resolveContainedPath } from '@/service/compress/archiveUtils';
import { mkdirSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import { entries, ReadEntry } from 'tar';

function normalizeTarPath(path: string): string {
    return path.replace(/\\/g, '/').replace(/^\.\/+/, '').replace(/^\/+/, '');
}

function isTarDirectory(entry: ReadEntry): boolean {
    const type: string = entry.type;
    return type === 'Directory'
        || type === '5'
        || entry.path.endsWith('/');
}

export interface TarEntryInfo {
    path: string;
    size: number;
    isDirectory: boolean;
    mtime?: Date;
}

// tar detects gzip compression itself; `gzip` is kept for callers and is not needed here.
export async function listTarEntries(data: Buffer, _gzip: boolean): Promise<TarEntryInfo[]> {
    const result: TarEntryInfo[] = [];
    for await (const entry of entries(data)) {
        const path = normalizeTarPath(entry.path);
        result.push({
            path,
            size: entry.size,
            isDirectory: isTarDirectory(entry),
            mtime: entry.mtime,
        });
    }
    return result;
}

export function formatTarModifyTime(mtime?: Date): string | null {
    return mtime ? format('yyyy-MM-dd hh:mm:ss', mtime) : null;
}

export async function extractTarEntries(data: Buffer, destDir: string, _gzip: boolean, entryNames?: string[]): Promise<void> {
    const filter = entryNames?.length
        ? (path: string) => entryNames.includes(normalizeTarPath(path))
        : undefined;

    const fileContents: { path: string; chunks: Buffer[] }[] = [];
    for await (const entry of entries(data, filter ? { filter } : {})) {
        if (entry.type !== 'File') {
            continue;
        }
        const path = normalizeTarPath(entry.path);
        const bytes = await entry.bytes();
        fileContents.push({ path, chunks: [Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)] });
    }

    for (const file of fileContents) {
        const filePath = resolveContainedPath(destDir, file.path);
        mkdirSync(resolve(filePath, '..'), { recursive: true });
        writeFileSync(filePath, Buffer.concat(file.chunks));
    }
}
