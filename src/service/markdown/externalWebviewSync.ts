/** Debounce disk → webview sync (externalUpdate), mirroring scheduleDocumentSync for the outbound path. */

export type ExternalWebviewSyncCallbacks = {
    getDebounceMs: () => number;
    getMaxWaitMs: (pendingContent: string) => number;
    onFlush: (content: string) => void;
};

export class ExternalWebviewSyncScheduler {
    private pending: string | undefined;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private firstScheduledAt = 0;

    constructor(private readonly callbacks: ExternalWebviewSyncCallbacks) {}

    schedule(content: string): void {
        this.pending = content;
        const now = Date.now();
        if (!this.firstScheduledAt) {
            this.firstScheduledAt = now;
        }
        const maxWaitMs = this.callbacks.getMaxWaitMs(content);
        if (now - this.firstScheduledAt >= maxWaitMs) {
            this.flush();
            return;
        }
        if (this.timer) {
            clearTimeout(this.timer);
        }
        const debounceMs = this.callbacks.getDebounceMs();
        this.timer = setTimeout(() => this.flush(), debounceMs);
    }

    flush(): void {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = undefined;
        }
        if (this.pending === undefined) {
            this.firstScheduledAt = 0;
            return;
        }
        const content = this.pending;
        this.pending = undefined;
        this.firstScheduledAt = 0;
        this.callbacks.onFlush(content);
    }

    dispose(): void {
        this.flush();
    }
}

const LENGTH_LARGE_PAGE = 30_000;
const LENGTH_CHAPTER = 20_000;
const LENGTH_ARTICLE = 12_000;

export function scaleExternalUpdateMaxWaitMs(baseMs: number, contentLength: number): number {
    if (contentLength >= 50_000) {
        return Math.max(baseMs, 4000);
    }
    if (contentLength >= LENGTH_LARGE_PAGE) {
        return Math.max(baseMs, 3500);
    }
    if (contentLength >= LENGTH_CHAPTER) {
        return Math.max(baseMs, 3000);
    }
    if (contentLength >= LENGTH_ARTICLE) {
        return Math.max(baseMs, 2500);
    }
    return baseMs;
}