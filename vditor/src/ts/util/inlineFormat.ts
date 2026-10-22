import { Constants } from "../constants";
import { showToast } from "../ui/toast";
import { recordHistoryChange } from "./instantHistory";
import { setSelectionFocus } from "./selection";

export const TEXT_COLOR_PALETTE: string[] = [
    "#e03e2d", "#e67e23", "#f1c40f", "#2dc26b", "#169179", "#3598db", "#b96ad9", "#e91e63",
    "#ba372a", "#a04000", "#b7950b", "#1e8449", "#0e6655", "#236fa1", "#843fa1", "#ad1457",
    "#000000", "#34495e", "#7e8c8d", "#95a5a6", "#bdc3c7", "#ced4d9", "#ecf0f1", "#ffffff",
];

/** Translucent tints so text stays readable on both light and dark editor themes. */
export const BACKGROUND_COLOR_PALETTE: string[] = [
    "rgba(255, 212, 0, 0.35)", "rgba(255, 140, 0, 0.3)", "rgba(255, 59, 48, 0.25)", "rgba(255, 45, 135, 0.22)",
    "rgba(175, 82, 222, 0.25)", "rgba(0, 122, 255, 0.22)", "rgba(48, 176, 199, 0.28)", "rgba(52, 199, 89, 0.28)",
    "rgba(255, 212, 0, 0.6)", "rgba(255, 140, 0, 0.55)", "rgba(255, 59, 48, 0.45)", "rgba(255, 45, 135, 0.42)",
    "rgba(175, 82, 222, 0.45)", "rgba(0, 122, 255, 0.42)", "rgba(48, 176, 199, 0.5)", "rgba(142, 142, 147, 0.35)",
];

export type InlineTag = "u" | "sup" | "sub" | "kbd";

export type InlineOperation =
    | { kind: "style", property: "color" | "background-color", value: string }
    | { kind: "tag", tag: InlineTag }
    | { kind: "clear" };

interface ChipSource {
    tag: string;
    styles: Map<string, string>;
    text: string;
}

const COLOR_VALUE_PATTERN = /^(#[0-9a-f]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*(0|1|0?\.\d+)\s*)?\))$/i;
const LEAF_SELECTOR = "p, h1, h2, h3, h4, h5, h6, li, td, th";
const CHIP_TAGS = ["span", "u", "sup", "sub", "kbd", "mark", "font"];
const CHIP_SOURCE_PATTERN = /^<([a-z]+)((?:\s+[a-z-]+="[^"]*")*)\s*>([^<]*)<\/\1>$/i;
/**
 * Markdown formatting that can hold an inline HTML span and still round-trip through Lute.
 * IR mode drops inline HTML nested in formatting when saving, so there only bare text is wrapped.
 */
const WYSIWYG_WRAPPER_TAGS = ["STRONG", "B", "EM", "I", "S", "DEL", "MARK", "A"];
const WYSIWYG_FORMAT_TAGS = ["STRONG", "B", "EM", "I", "S", "DEL", "STRIKE", "MARK"];
const IR_FORMAT_TYPES = ["strong", "em", "s", "mark"];

const isBlankText = (text: string) => text.replaceAll(Constants.ZWSP, "").trim() === "";

const escapeHTML = (text: string) => text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

const decodeHTML = (html: string) => {
    const textarea = document.createElement("textarea");
    textarea.innerHTML = html;
    return textarea.value;
};

/** Parse inline HTML this feature can safely rewrite: one known tag, only style/color attributes, plain text inside. */
const parseChipSource = (source: string): ChipSource | null => {
    const match = source.match(CHIP_SOURCE_PATTERN);
    if (!match || !CHIP_TAGS.includes(match[1].toLowerCase())) {
        return null;
    }
    const styles = new Map<string, string>();
    const attributes = Array.from(match[2].matchAll(/([a-z-]+)="([^"]*)"/gi));
    for (const [, name, value] of attributes) {
        if (name.toLowerCase() === "style") {
            value.split(";").forEach((declaration) => {
                const colon = declaration.indexOf(":");
                if (colon > 0) {
                    styles.set(declaration.slice(0, colon).trim().toLowerCase(), declaration.slice(colon + 1).trim());
                }
            });
        } else if (name.toLowerCase() === "color" && match[1].toLowerCase() === "font") {
            styles.set("color", value);
        } else {
            return null;
        }
    }
    const tag = match[1].toLowerCase();
    return { tag: tag === "font" ? "span" : tag, styles, text: decodeHTML(match[3]) };
};

const buildChipSource = (chip: ChipSource): string | null => {
    if (chip.tag === "span" && chip.styles.size === 0) {
        return null;
    }
    const style = Array.from(chip.styles, ([property, value]) => `${property}: ${value}`).join("; ");
    return `<${chip.tag}${style ? ` style="${style}"` : ""}>${escapeHTML(chip.text)}</${chip.tag}>`;
};

const renderChip = (vditor: IVditor, source: string): HTMLElement | null => {
    const template = document.createElement("template");
    template.innerHTML = vditor.currentMode === "wysiwyg"
        ? vditor.lute.Md2VditorDOM(source)
        : vditor.lute.Md2VditorIRDOM(source);
    return template.content.querySelector("[data-type='html-inline']");
};

const boundaryNode = (container: Node, offset: number, isEnd: boolean): Node => {
    if (container.nodeType === Node.TEXT_NODE || container.childNodes.length === 0) {
        return container;
    }
    const index = isEnd ? offset - 1 : offset;
    return container.childNodes[Math.max(0, Math.min(index, container.childNodes.length - 1))];
};

const getLeaf = (node: Node, editor: HTMLElement): HTMLElement | null => {
    const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node as HTMLElement;
    const leaf = element?.closest(LEAF_SELECTOR) as HTMLElement | null;
    return leaf && editor.contains(leaf) ? leaf : null;
};

const setEndAtLeafEnd = (range: Range, leaf: HTMLElement) => {
    // Keep a nested list out of the selected text of its parent item.
    const nestedList = leaf.tagName === "LI"
        ? Array.from(leaf.children).find((child) => child.tagName === "UL" || child.tagName === "OL")
        : undefined;
    if (nestedList) {
        range.setEndBefore(nestedList);
    } else {
        range.setEnd(leaf, leaf.childNodes.length);
    }
};

/** Shrink a selection that spills into the next block (e.g. triple-click) back to a single leaf block. */
const resolveSingleLeaf = (range: Range, editor: HTMLElement): HTMLElement | null => {
    const startLeaf = getLeaf(boundaryNode(range.startContainer, range.startOffset, false), editor);
    const endLeaf = getLeaf(boundaryNode(range.endContainer, range.endOffset, true), editor);
    if (!startLeaf || !endLeaf) {
        return null;
    }
    if (startLeaf === endLeaf) {
        return startLeaf;
    }
    const probe = document.createRange();
    probe.setStart(endLeaf, 0);
    probe.setEnd(range.endContainer, range.endOffset);
    if (isBlankText(probe.toString())) {
        setEndAtLeafEnd(range, startLeaf);
        return startLeaf;
    }
    probe.setStart(range.startContainer, range.startOffset);
    probe.setEnd(startLeaf, startLeaf.childNodes.length);
    if (isBlankText(probe.toString())) {
        range.setStart(endLeaf, 0);
        return endLeaf;
    }
    return null;
};

/** Whether a text node can be wrapped: plain text, or text inside simple formatting (WYSIWYG only). */
const canWrapText = (vditor: IVditor, node: Text, leaf: HTMLElement): "yes" | "no" | "formatted" => {
    let formatted = false;
    for (let element = node.parentElement; element && element !== leaf; element = element.parentElement) {
        const type = element.getAttribute("data-type");
        if (vditor.currentMode === "ir") {
            if (element.classList.contains("vditor-ir__marker")) {
                return "no";
            }
            if ([...IR_FORMAT_TYPES, "a"].includes(type)) {
                formatted = true;
                continue;
            }
            if (!type && (WYSIWYG_WRAPPER_TAGS.includes(element.tagName) || element.classList.contains("vditor-ir__link"))) {
                continue;
            }
            return "no";
        }
        if (!type && WYSIWYG_WRAPPER_TAGS.includes(element.tagName)) {
            continue;
        }
        return "no";
    }
    return formatted ? "formatted" : "yes";
};

/** Replace a text segment with chips, keeping line breaks and surrounding whitespace as plain text. */
const wrapTextSegment = (vditor: IVditor, node: Text, chip: Omit<ChipSource, "text">): Node[] => {
    const fragment = document.createDocumentFragment();
    node.textContent.split(/(\n)/).forEach((part) => {
        const [, leading, text, trailing] = part.replaceAll(Constants.ZWSP, "").match(/^(\s*)([\s\S]*?)(\s*)$/);
        const source = text ? buildChipSource({ ...chip, text }) : null;
        const element = source ? renderChip(vditor, source) : null;
        if (!element) {
            fragment.appendChild(document.createTextNode(part));
            return;
        }
        if (leading) {
            fragment.appendChild(document.createTextNode(leading));
        }
        fragment.appendChild(element);
        if (trailing) {
            fragment.appendChild(document.createTextNode(trailing));
        }
    });
    const nodes = Array.from(fragment.childNodes);
    node.replaceWith(fragment);
    return nodes;
};

/** Move the part of `element` before (or after) a boundary into a shallow clone of it. */
const splitOff = (element: HTMLElement, container: Node, offset: number, side: "before" | "after") => {
    const range = document.createRange();
    if (side === "before") {
        range.setStart(element, 0);
        range.setEnd(container, offset);
    } else {
        range.setStart(container, offset);
        range.setEnd(element, element.childNodes.length);
    }
    const contents = range.extractContents();
    if (isBlankText(contents.textContent) && !(contents as DocumentFragment).querySelector?.("img")) {
        return;
    }
    const clone = element.cloneNode(false) as HTMLElement;
    clone.appendChild(contents);
    element.insertAdjacentElement(side === "before" ? "beforebegin" : "afterend", clone);
};

const outermostFormatAncestor = (node: Node, leaf: HTMLElement): HTMLElement | null => {
    let found: HTMLElement | null = null;
    for (let element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node as HTMLElement;
         element && element !== leaf; element = element.parentElement) {
        if (WYSIWYG_FORMAT_TAGS.includes(element.tagName) && !element.hasAttribute("data-type")) {
            found = element;
        }
    }
    return found;
};

/** Remove bold/italic/strike/highlight inside the range; returns the unwrapped content nodes. */
const clearMarkdownFormatting = (vditor: IVditor, range: Range, leaf: HTMLElement): Node[] => {
    const changed: Node[] = [];
    if (vditor.currentMode === "wysiwyg") {
        const startFormat = outermostFormatAncestor(range.startContainer, leaf);
        if (startFormat) {
            splitOff(startFormat, range.startContainer, range.startOffset, "before");
        }
        const endFormat = outermostFormatAncestor(range.endContainer, leaf);
        if (endFormat) {
            splitOff(endFormat, range.endContainer, range.endOffset, "after");
        }
        Array.from(leaf.querySelectorAll(WYSIWYG_FORMAT_TAGS.join(",")))
            .filter((element) => !element.hasAttribute("data-type") && range.intersectsNode(element))
            .forEach((element) => {
                const children = Array.from(element.childNodes);
                element.replaceWith(...children);
                changed.push(...children);
            });
        return changed;
    }
    // IR nodes carry their own markers, so a partially selected node is cleared as a whole.
    Array.from(leaf.querySelectorAll(IR_FORMAT_TYPES.map((type) => `[data-type='${type}']`).join(",")))
        .filter((element) => range.intersectsNode(element))
        .forEach((element: HTMLElement) => {
            Array.from(element.children)
                .filter((child) => child.classList.contains("vditor-ir__marker"))
                .forEach((marker) => marker.remove());
            const inner = Array.from(element.children)
                .find((child) => ["STRONG", "EM", "S", "MARK"].includes(child.tagName));
            const children = Array.from((inner || element).childNodes);
            if (inner) {
                inner.replaceWith(...children);
            }
            element.replaceWith(...Array.from(element.childNodes));
            changed.push(...children);
        });
    return changed;
};

const getWorkingRange = (vditor: IVditor, savedRange?: Range | null): Range | null => {
    const editor = vditor[vditor.currentMode].element;
    const selection = getSelection();
    if (selection.rangeCount > 0 && editor.contains(selection.getRangeAt(0).startContainer)
        && !selection.getRangeAt(0).collapsed) {
        return selection.getRangeAt(0).cloneRange();
    }
    if (savedRange && !savedRange.collapsed && editor.contains(savedRange.startContainer)) {
        return savedRange.cloneRange();
    }
    return null;
};

const toastError = (vditor: IVditor, key: string, fallback: string, duration = 2500) => {
    showToast(vditor, window.VditorI18n[key] || fallback, duration, "error");
};

/**
 * Apply a text color, background color, inline tag (underline, superscript, subscript, keyboard key) or clear
 * formatting on the selection. Each plain-text run becomes one inline HTML element such as
 * `<u style="color: #e03e2d">text</u>`, because this Lute build cannot round-trip Markdown or nested tags
 * inside inline HTML; existing bold/italic/strike/link formatting stays around those elements.
 */
export const applyInlineFormat = (vditor: IVditor, operation: InlineOperation, savedRange?: Range | null) => {
    if (operation.kind === "style" && operation.value && !COLOR_VALUE_PATTERN.test(operation.value)) {
        return;
    }
    const editor = vditor[vditor.currentMode].element;
    const range = getWorkingRange(vditor, savedRange);
    if (!range || isBlankText(range.toString()) && !range.cloneContents().querySelector("[data-type='html-inline']")) {
        toastError(vditor, "textColorSelectText", "Select some text first", 2000);
        return;
    }
    const startElement = range.startContainer.nodeType === Node.TEXT_NODE
        ? range.startContainer.parentElement
        : range.startContainer as HTMLElement;
    // The editor root is itself a <pre>; only code blocks inside it are off limits.
    const codeAncestor = startElement?.closest("pre, .cm-editor");
    if (codeAncestor && codeAncestor !== editor && editor.contains(codeAncestor)) {
        return;
    }
    const leaf = resolveSingleLeaf(range, editor);
    if (!leaf) {
        toastError(vditor, "textColorSingleBlock", "Select text within a single paragraph");
        return;
    }

    // Collect first, then split: splitting while walking would revisit the split-off nodes.
    const textRuns: { text: Text, start: number, end: number }[] = [];
    const chips: { element: HTMLElement, source: ChipSource }[] = [];
    let skippedFormatted = false;
    const walker = document.createTreeWalker(leaf, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!range.intersectsNode(node)) {
            continue;
        }
        if (node.nodeType === Node.ELEMENT_NODE) {
            const element = node as HTMLElement;
            const source = element.getAttribute("data-type") === "html-inline"
                ? parseChipSource(element.getAttribute("data-md-source") || "")
                : null;
            if (source) {
                chips.push({ element, source });
            }
            continue;
        }
        const text = node as Text;
        const start = text === range.startContainer ? range.startOffset : 0;
        const end = text === range.endContainer ? range.endOffset : text.length;
        if (end <= start || isBlankText(text.textContent.slice(start, end))) {
            continue;
        }
        const allowed = canWrapText(vditor, text, leaf);
        if (allowed === "formatted") {
            skippedFormatted = true;
        }
        if (allowed === "yes") {
            textRuns.push({ text, start, end });
        }
    }

    const removingTag = operation.kind === "tag" && textRuns.length === 0 && chips.length > 0
        && chips.every(({ source }) => source.tag === operation.tag);
    const wrapsText = operation.kind === "style" ? !!operation.value : operation.kind === "tag" && !removingTag;
    const changedNodes: Node[] = [];

    if (operation.kind === "clear") {
        changedNodes.push(...clearMarkdownFormatting(vditor, range, leaf));
    }
    chips.forEach(({ element, source }) => {
        if (!element.isConnected) {
            return;
        }
        let next: ChipSource = { ...source, styles: new Map(source.styles) };
        if (operation.kind === "style") {
            if (operation.value) {
                next.styles.set(operation.property, operation.value);
            } else {
                next.styles.delete(operation.property);
            }
        } else if (operation.kind === "tag") {
            next.tag = removingTag ? "span" : operation.tag;
        } else {
            next = { tag: "span", styles: new Map(), text: source.text };
        }
        const nextSource = buildChipSource(next);
        const replacement = nextSource ? renderChip(vditor, nextSource) : document.createTextNode(source.text);
        if (replacement) {
            element.replaceWith(replacement);
            changedNodes.push(replacement);
        }
    });
    if (wrapsText) {
        const chip: Omit<ChipSource, "text"> = operation.kind === "style"
            ? { tag: "span", styles: new Map([[operation.property, operation.value]]) }
            : { tag: (operation as { tag: InlineTag }).tag, styles: new Map() };
        textRuns
            .map(({ text, start, end }) => {
                if (end < text.length) {
                    text.splitText(end);
                }
                return start > 0 ? text.splitText(start) : text;
            })
            .forEach((segment) => changedNodes.push(...wrapTextSegment(vditor, segment, chip)));
    }

    if (changedNodes.length === 0) {
        if (skippedFormatted && wrapsText) {
            toastError(vditor, "textColorIRFormatted",
                "Bold, italic and link text can only be styled in WYSIWYG mode", 3000);
        }
        return;
    }

    editor.focus({ preventScroll: true });
    const connected = changedNodes
        .filter((node) => node.isConnected)
        .sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    const first = connected[0];
    const last = connected[connected.length - 1];
    if (first && first.parentNode === leaf && !first.previousSibling && first.nodeType === Node.ELEMENT_NODE) {
        // Same caret anchor Lute renders in front of an inline HTML node that starts a block.
        leaf.insertBefore(document.createTextNode(Constants.ZWSP), first);
    }
    if (first && last) {
        // Keep the result selected so another style can be applied right away.
        range.setStartBefore(first);
        range.setEndAfter(last);
    }
    setSelectionFocus(range);
    vditor[vditor.currentMode].range = range;
    recordHistoryChange(vditor);
    if (skippedFormatted && wrapsText) {
        toastError(vditor, "textColorIRFormatted",
            "Bold, italic and link text can only be styled in WYSIWYG mode", 3000);
    }
};
