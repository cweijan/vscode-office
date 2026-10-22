import { renderCodeBlocks } from "../codeBlock/codeMirrorManager";
import { Constants } from "../constants";
import { getMarkdown } from "../markdown/getMarkdown";
import { showToast } from "../ui/toast";
import { recordHistoryChange } from "./instantHistory";
import { processCodeRender } from "./processCode";
import { getEditorRange, setRangeByWbr, setSelectionFocus } from "./selection";
import { renderToc } from "./toc";

export const CALLOUT_TYPES = ["NOTE", "TIP", "IMPORTANT", "WARNING", "CAUTION"] as const;
export type CalloutType = typeof CALLOUT_TYPES[number];

const BOUNDARY_CLASS = "vditor-editor-boundary";
const CALLOUT_SOURCE_BLOCKS = /^(P|H[1-6]|UL|OL|BLOCKQUOTE)$/;

const renderMarkdown = (vditor: IVditor, markdown: string) => vditor.currentMode === "wysiwyg"
    ? vditor.lute.Md2VditorDOM(markdown)
    : vditor.lute.Md2VditorIRDOM(markdown);

const blockToMarkdown = (vditor: IVditor, block: HTMLElement) => vditor.currentMode === "wysiwyg"
    ? vditor.lute.VditorDOM2Md(block.outerHTML)
    : vditor.lute.VditorIRDOM2Md(block.outerHTML);

const isEmptyParagraph = (element: HTMLElement) => element.tagName === "P"
    && element.textContent.replaceAll(Constants.ZWSP, "").trim() === ""
    && !element.querySelector("img, [data-type]");

/** The direct child of the editor that holds the range start. */
const getTopLevelBlock = (vditor: IVditor, range: Range): HTMLElement | null => {
    const editor = vditor[vditor.currentMode].element;
    let node: Node | null = range.startContainer === editor
        ? editor.childNodes[Math.min(range.startOffset, editor.childNodes.length - 1)]
        : range.startContainer;
    while (node && node.parentNode !== editor) {
        node = node.parentNode;
    }
    return node instanceof HTMLElement ? node : null;
};

const renderInsertedBlocks = (vditor: IVditor, blocks: HTMLElement[]) => {
    blocks.forEach((block) => {
        block.querySelectorAll(`.vditor-${vditor.currentMode}__preview[data-render='2']`).forEach((item: HTMLElement) => {
            processCodeRender(item, vditor);
        });
    });
    renderCodeBlocks(vditor);
    renderToc(vditor);
};

/**
 * Put the caret at the start of the text block after `block`. A new paragraph is created only when no text block
 * follows, since an untouched empty paragraph would be saved as extra blank lines.
 */
const placeCaretAfter = (vditor: IVditor, block: HTMLElement) => {
    const editor = vditor[vditor.currentMode].element;
    let next = block.nextElementSibling as HTMLElement | null;
    if (!next || !/^(P|H[1-6])$/.test(next.tagName) || next.classList.contains(BOUNDARY_CLASS)) {
        next = document.createElement("p");
        next.setAttribute("data-block", "0");
        next.innerHTML = "\n";
        block.after(next);
    }
    // In IR mode a heading starts with its "## " marker; the caret belongs after it.
    const headingMarker = next.querySelector(":scope > .vditor-ir__marker--heading");
    if (headingMarker) {
        headingMarker.insertAdjacentHTML("afterend", "<wbr>");
    } else {
        next.insertAdjacentHTML("afterbegin", "<wbr>");
    }
    const range = document.createRange();
    setRangeByWbr(editor, range);
    vditor[vditor.currentMode].range = range;
};

const selectText = (vditor: IVditor, root: HTMLElement, text: string) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        const index = node.textContent.indexOf(text);
        if (index > -1) {
            const range = document.createRange();
            range.setStart(node, index);
            range.setEnd(node, index + text.length);
            setSelectionFocus(range);
            vditor[vditor.currentMode].range = range;
            return;
        }
    }
};

/** Insert rendered Markdown blocks after the block holding the caret, replacing it when it is an empty paragraph. */
const insertBlocks = (vditor: IVditor, markdown: string, savedRange?: Range | null): HTMLElement[] => {
    const editor = vditor[vditor.currentMode].element;
    const range = savedRange && editor.contains(savedRange.startContainer) ? savedRange : getEditorRange(vditor);
    const template = document.createElement("template");
    template.innerHTML = renderMarkdown(vditor, markdown);
    const blocks = Array.from(template.content.children) as HTMLElement[];
    const block = getTopLevelBlock(vditor, range);
    if (block && block.classList.contains(BOUNDARY_CLASS) && block !== editor.firstElementChild) {
        block.before(template.content);
    } else if (block && !block.classList.contains(BOUNDARY_CLASS) && isEmptyParagraph(block)) {
        block.replaceWith(template.content);
    } else if (block) {
        block.after(template.content);
    } else {
        editor.appendChild(template.content);
    }
    renderInsertedBlocks(vditor, blocks);
    return blocks;
};

/** Insert Markdown block(s) at the caret and continue editing in the paragraph after them. */
export const insertMarkdownBlock = (vditor: IVditor, markdown: string, savedRange?: Range | null) => {
    const blocks = insertBlocks(vditor, markdown, savedRange);
    if (blocks.length > 0) {
        placeCaretAfter(vditor, blocks[blocks.length - 1]);
    }
    recordHistoryChange(vditor);
};

/**
 * Turn the block holding the caret into a callout, change the type of the callout already there, or insert a new
 * callout with selected placeholder text.
 */
export const insertCallout = (vditor: IVditor, type: CalloutType, savedRange?: Range | null) => {
    const editor = vditor[vditor.currentMode].element;
    const range = savedRange && editor.contains(savedRange.startContainer) ? savedRange : getEditorRange(vditor);
    const block = getTopLevelBlock(vditor, range);
    let markdown = "";
    if (block?.getAttribute("data-type") === "callout") {
        markdown = blockToMarkdown(vditor, block).trim().replace(/^>\s*\[![A-Za-z]+\]/, `> [!${type}]`);
    } else if (block && CALLOUT_SOURCE_BLOCKS.test(block.tagName) && !isEmptyParagraph(block)
        && !block.querySelector("[data-type='code-block'], [data-type='math-block'], [data-type='html-block']")) {
        let lines = blockToMarkdown(vditor, block).trim().split("\n");
        if (block.tagName === "BLOCKQUOTE") {
            lines = lines.map((line) => line.replace(/^>\s?/, ""));
        }
        markdown = [`> [!${type}]`, ...lines.map((line) => line ? `> ${line}` : ">")].join("\n");
    }
    if (markdown) {
        const template = document.createElement("template");
        template.innerHTML = renderMarkdown(vditor, markdown);
        const blocks = Array.from(template.content.children) as HTMLElement[];
        block.replaceWith(template.content);
        renderInsertedBlocks(vditor, blocks);
        const callout = blocks[0];
        const paragraphs = callout.querySelectorAll("p, li, h1, h2, h3, h4, h5, h6");
        const caret = document.createRange();
        caret.selectNodeContents(paragraphs[paragraphs.length - 1] || callout);
        caret.collapse(false);
        setSelectionFocus(caret);
        vditor[vditor.currentMode].range = caret;
    } else {
        // Lute renders a callout only when it has body text, so start with a selected placeholder.
        const placeholder = window.VditorI18n.calloutPlaceholder || "Text";
        const blocks = insertBlocks(vditor, `> [!${type}]\n> ${placeholder}`, range);
        if (blocks[0]) {
            selectText(vditor, blocks[0], placeholder);
        }
    }
    recordHistoryChange(vditor);
};

/** Insert the next numbered footnote reference at the caret and select the placeholder of its new definition. */
export const insertFootnote = (vditor: IVditor, savedRange?: Range | null) => {
    const editor = vditor[vditor.currentMode].element;
    const range = (savedRange && editor.contains(savedRange.startContainer) ? savedRange : getEditorRange(vditor))
        .cloneRange();
    range.collapse(false);
    const startElement = range.startContainer.nodeType === Node.TEXT_NODE
        ? range.startContainer.parentElement
        : range.startContainer as HTMLElement;
    if (!startElement?.closest("p, h1, h2, h3, h4, h5, h6, li, td, th") || !editor.contains(startElement)) {
        showToast(vditor, window.VditorI18n.footnotePlaceCaret || "Place the cursor in text first", 2500, "error");
        return;
    }
    const used = Array.from(getMarkdown(vditor).matchAll(/\[\^(\d+)\]/g), (match) => Number(match[1]));
    const label = used.length > 0 ? Math.max(...used) + 1 : 1;
    const placeholder = window.VditorI18n.footnotePlaceholder || "Footnote text";
    const template = document.createElement("template");
    template.innerHTML = renderMarkdown(vditor, `x[^${label}]\n\n[^${label}]: ${placeholder}`);
    const reference = template.content.querySelector("[data-type='footnotes-ref']");
    const definitions = template.content.querySelector("[data-type='footnotes-block']") as HTMLElement | null;
    if (!reference || !definitions) {
        return;
    }
    range.insertNode(reference);
    reference.after(document.createTextNode(Constants.ZWSP));

    const existing = editor.querySelector(":scope > [data-type='footnotes-block']") as HTMLElement | null;
    let definition: HTMLElement = definitions;
    if (existing) {
        definition = definitions.querySelector("[data-type='footnotes-li'], [data-type='footnotes-def']");
        (existing.querySelector("[data-type='footnotes-defs-ol']") || existing).appendChild(definition);
    } else {
        const trailing = editor.lastElementChild;
        if (trailing?.classList.contains(BOUNDARY_CLASS)) {
            trailing.before(definitions);
        } else {
            editor.appendChild(definitions);
        }
    }
    selectText(vditor, definition, placeholder);
    recordHistoryChange(vditor);
};

/** Insert today's date (YYYY-MM-DD) at the caret as typed text. */
export const insertToday = (vditor: IVditor) => {
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, "0");
    document.execCommand("insertText", false, `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`);
};
