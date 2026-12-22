import { diff_match_patch as DiffMatchPatch } from 'diff-match-patch';

/**
 * Keep the lines the user did not touch exactly as they were in the file.
 *
 * The WYSIWYG editor (Vditor/Lute) re-serialises the whole document, so saving would
 * otherwise rewrite lines nobody edited: `- [x]` becomes `- [X]`, tables get padded,
 * blank lines gain spaces. Given
 *   original: the file's text,
 *   baseline: the editor's serialisation of that same text, before any edit,
 *   edited:   the editor's serialisation now,
 * this returns `edited`, except that every run of lines the user left alone is taken
 * from `original`. A block the editor reformatted keeps its original form unless the
 * user changed something inside it; then the editor's version of that block is used.
 */
export function preserveUntouchedLines(original: string, baseline: string, edited: string): string {
    if (baseline === edited) return original;
    if (original === baseline) return edited;
    // The file's final newline follows the original file, whatever the editor does.
    const strip = (s: string) => (s.endsWith('\n') ? s.slice(0, -1) : s);
    const merged = mergeLines(strip(original), strip(baseline), strip(edited));
    return original.endsWith('\n') ? `${merged}\n` : merged;
}

function mergeLines(original: string, baseline: string, edited: string): string {
    if (baseline === edited) return original;

    const O = original.split('\n');
    const N = baseline.split('\n');
    const E = edited.split('\n');
    const originalToBaseline = lineDiff(O, N);
    const baselineToEdited = lineDiff(N, E);
    if (!originalToBaseline || !baselineToEdited) return edited;

    // Group the original→baseline differences into segments: a run of original lines that
    // the editor turned into baseline lines [start, end). end === start means the editor
    // dropped those original lines (they sat just before baseline line `start`).
    type Segment = { original: string[]; start: number; end: number };
    const segments: Segment[] = [];
    const segmentOf = new Int32Array(N.length).fill(-1);
    const droppedAt = new Map<number, Segment>();
    let n = 0;
    let open: Segment | undefined;
    const close = () => {
        if (!open) return;
        open.end = n;
        if (open.start === open.end) {
            if (open.original.length) droppedAt.set(open.start, open);
        } else {
            for (let i = open.start; i < open.end; i++) segmentOf[i] = segments.length;
            segments.push(open);
        }
        open = undefined;
    };
    for (const [op, lines] of originalToBaseline) {
        if (op === 0) {
            close();
            n += lines.length;
            continue;
        }
        open ??= { original: [], start: n, end: n };
        if (op === -1) open.original.push(...lines);
        else n += lines.length;
    }
    close();

    // Which baseline lines the user kept, and where the user inserted lines.
    const kept = new Uint8Array(N.length);
    const insertedBefore = new Uint8Array(N.length + 1);
    n = 0;
    for (const [op, lines] of baselineToEdited) {
        if (op === 0) {
            for (let i = 0; i < lines.length; i++) kept[n + i] = 1;
            n += lines.length;
        } else if (op === -1) {
            n += lines.length;
        } else {
            insertedBefore[n] = 1;
        }
    }
    const untouched = (s: Segment) => {
        for (let i = s.start; i < s.end; i++) {
            if (!kept[i] || (i > s.start && insertedBefore[i])) return false;
        }
        return true;
    };

    const out: string[] = [];
    const emitDropped = (at: number) => {
        const s = droppedAt.get(at);
        if (!s) return;
        const before = at === 0 || kept[at - 1];
        const after = at === N.length || kept[at];
        if (before && after && !insertedBefore[at]) out.push(...s.original);
    };
    n = 0;
    for (const [op, lines] of baselineToEdited) {
        if (op === 1) {
            out.push(...lines);
            continue;
        }
        for (let k = 0; k < lines.length; k++, n++) {
            if (op === -1) continue;
            emitDropped(n);
            const index = segmentOf[n];
            if (index < 0) {
                out.push(N[n]);
                continue;
            }
            const s = segments[index];
            if (!untouched(s)) out.push(N[n]);
            else if (n === s.start) out.push(...s.original);
        }
    }
    emitDropped(N.length);
    return out.join('\n');
}

/** Line-level diff. Returns undefined if the texts have too many distinct lines to encode. */
function lineDiff(a: string[], b: string[]): Array<[-1 | 0 | 1, string[]]> | undefined {
    const codes = new Map<string, string>();
    const lines: string[] = [];
    const encode = (text: string[]) => {
        let s = '';
        for (const line of text) {
            let c = codes.get(line);
            if (c === undefined) {
                // Skip the surrogate range so every line maps to exactly one UTF-16 unit.
                let code = lines.length;
                if (code >= 0xd800) code += 0x800;
                if (code > 0xffff) return undefined;
                c = String.fromCharCode(code);
                codes.set(line, c);
                lines.push(line);
            }
            s += c;
        }
        return s;
    };
    const ea = encode(a);
    const eb = ea === undefined ? undefined : encode(b);
    if (ea === undefined || eb === undefined) return undefined;
    const dmp = new DiffMatchPatch();
    dmp.Diff_Timeout = 2;
    const decode = (s: string) => Array.from(s, ch => {
        let code = ch.charCodeAt(0);
        if (code >= 0xe000) code -= 0x800;
        return lines[code];
    });
    return dmp.diff_main(ea, eb, false).map(([op, s]) => [op as -1 | 0 | 1, decode(s)]);
}
