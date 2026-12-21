export const codicon = (name: string, className = "") =>
    `<span class="codicon codicon-${name}${className ? ` ${className}` : ""}" aria-hidden="true"></span>`;

/** codicon 无 undo，用 redo 水平镜像 */
export const codiconUndo = (className = "") =>
    `<span class="codicon codicon-redo vditor-codicon-undo${className ? ` ${className}` : ""}" aria-hidden="true"></span>`;

/** codicon 无 outdent，用 indent 水平镜像 */
export const codiconOutdent = (className = "") =>
    `<span class="codicon codicon-indent vditor-codicon-outdent${className ? ` ${className}` : ""}" aria-hidden="true"></span>`;

/** Toolbar glyphs codicons do not provide. */
export const TEXT_ICONS = {
    underline: `<span class="vditor-text-icon vditor-text-icon--underline" aria-hidden="true">U</span>`,
    sup: `<span class="vditor-text-icon" aria-hidden="true">x<sup>2</sup></span>`,
    sub: `<span class="vditor-text-icon" aria-hidden="true">x<sub>2</sub></span>`,
    mark: `<svg class="vditor-svg-icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">`
        + `<path d="M10.9 1.4a1 1 0 0 1 1.4 0l2.3 2.3a1 1 0 0 1 0 1.4L8.4 11.3 4.7 7.6z"/>`
        + `<path d="M4 8.3 7.7 12l-1.2 1.2H3.2l-.6-.6v-2.1z"/><rect x="8.5" y="13.6" width="6.5" height="1.6" rx=".6"/></svg>`,
};

const TOOLBAR_CODICONS: Record<string, string> = {
    headings: "text-size",
    bold: "bold",
    italic: "italic",
    strike: "strikethrough",
    "text-color": "symbol-color",
    "background-color": "paintcan",
    "clear-format": "eraser",
    callout: "megaphone",
    insert: "insert",
    underline: "__underline__",
    mark: "__mark__",
    "text-style": "__sup__",
    link: "link",
    list: "list-unordered",
    "ordered-list": "list-ordered",
    check: "tasklist",
    outdent: "__outdent__",
    indent: "indent",
    quote: "quote",
    line: "horizontal-rule",
    code: "code",
    "inline-code": "symbol-text",
    "insert-before": "arrow-up",
    "insert-after": "arrow-down",
    upload: "cloud-upload",
    table: "table",
    undo: "__undo__",
    redo: "redo",
    more: "ellipsis",
    "edit-mode": "edit",
    outline: "list-tree",
    "editor-theme": "color-mode",
    "code-theme": "file-code",
    "ai-settings": "sparkle",
    settings: "settings-gear",
    info: "info",
    help: "question",
    find: "search",
};

export const TABLE_CODICONS = {
    add: "add",
    alignLeft: "layout-panel-left",
    alignCenter: "layout-panel-center",
    alignRight: "layout-panel-right",
    insertRowBelow: "run-below",
    insertRowAbove: "run-above",
    insertColumnRight: "arrow-right",
    insertColumnLeft: "arrow-left",
    deleteRow: "trash",
    deleteColumn: "trash",
} as const;

export const getToolbarCodicon = (name: string): string => {
    const icon = TOOLBAR_CODICONS[name];
    if (icon === "__undo__") {
        return codiconUndo();
    }
    if (icon === "__outdent__") {
        return codiconOutdent();
    }
    if (icon === "__underline__") {
        return TEXT_ICONS.underline;
    }
    if (icon === "__mark__") {
        return TEXT_ICONS.mark;
    }
    if (icon === "__sup__") {
        return TEXT_ICONS.sup;
    }
    return icon ? codicon(icon) : "";
};
