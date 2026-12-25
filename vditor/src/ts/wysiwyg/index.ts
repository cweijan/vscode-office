import { cloneWikilinkCopyContents } from "../util/wikilinkCopy";
import { bindWikilinkBoundary } from "../util/wikilinkBoundary";
import { Constants } from "../constants";
import { hidePanel } from "../toolbar/setToolbar";
import { isCtrl, isFirefox } from "../util/compatibility";
import {
    bindImageLoadingState,
    blurEvent,
    copyEvent, cutEvent, dblclickEvent,
    dropEvent,
    focusEvent,
    hotkeyEvent,
    selectEvent,
    wheelZoomFontSizeEvent,
} from "../util/editorCommonEvent";
import { isHeadingMD, isHrMD, paste, splitHeadingOnNewline } from "../util/fixBrowserBehavior";
import { insertPastedCode } from "../util/processCode";
import {
    hasClosestBlock, hasClosestByAttribute,
    hasClosestByClassName, hasClosestByMatchTag,
} from "../util/hasClosest";
import { hasClosestByHeadings } from "../util/hasClosestByHeadings";
import { isDeleteInput } from "../util/instantHistory";
import { flushBufferedHistory, trackHistoryInputFromEvent } from "../util/historyInputBuffer";
import { canUsePlainTextFastPath } from "../util/plainTextFastPath";
import {
    preventImpreciseLineStartClick,
    getCursorPosition,
    getEditorRange,
    getSelectPosition,
    setRangeByWbr,
} from "../util/selection";
import { clickToc, scheduleRenderToc } from "../util/toc";
import { scheduleHighlightToolbar } from "../util/highlightToolbar";
import { afterRenderEvent } from "./afterRenderEvent";
import {
    genAPopover,
    genImagePopover,
    genLinkRefPopover,
    getPopoverSourceElement,
    highlightToolbarWYSIWYG,
    isElementVisibleInEditorViewport,
    repositionEditPopover,
} from "./highlightToolbarWYSIWYG";
import { getRenderElementNextNode, modifyPre } from "./inlineTag";
import { input } from "./input";
import {
    focusCodeBlock, isCmCodeBlock, isInsideCodeBlockChrome, isInsideCodeMirror,
    getCodeMirrorSelectionTextForCopy,
    isPlantumlRenderImage,
    isSpecialBlock,
    isSpecialPreviewBlock,
    sanitizeCodeBlocksInCopyFragment,
    setupLazyCodeMirrorObserver,
} from "../codeBlock/codeMirrorManager";
import { focusWysiwygCodeBlock, showCode } from "./showCode";
import { getMarkdown } from "../markdown/getMarkdown";
import { fireContentInput } from "../util/saveToolbarState";
import { initBlockHandle } from "./blockHandle";
import { linkClickEvent } from "../util/linkClick";
import { initTableHandle } from "./tableHandle";
import { expandMarkerWithMathSync } from "../ir/expandMarkerSync";
import { handleHtmlEditorClick } from "../htmlInline/htmlInlineEditor";
import { handleFrontMatterEditorClick } from "../codeBlock/frontMatterEditor";

class WYSIWYG {
    public range: Range;
    public element: HTMLPreElement;
    public popover: HTMLDivElement;
    public afterRenderTimeoutId: number;
    public afterRenderLastAt = 0;
    public hlToolbarTimeoutId: number;
    public preventInput: boolean;
    public composingLock = false;
    private scrollListener: () => void;
    private impreciseLineClickHandled = false;

    constructor(vditor: IVditor) {
        const divElement = document.createElement("div");
        divElement.className = "vditor-wysiwyg";

        divElement.innerHTML = `<pre class="vditor-reset" placeholder="${vditor.options.placeholder}"
 contenteditable="true" spellcheck="false"></pre>
<div class="vditor-panel vditor-panel--none"></div>`;

        this.element = divElement.firstElementChild as HTMLPreElement;
        this.popover = divElement.lastElementChild as HTMLDivElement;

        bindWikilinkBoundary(this.element);
        this.bindEvent(vditor);

        initBlockHandle(vditor, divElement, this.element);
        initTableHandle(vditor, divElement, this.element);

        linkClickEvent(vditor, divElement);
        focusEvent(vditor, this.element);
        dblclickEvent(vditor, this.element);
        blurEvent(vditor, this.element);
        hotkeyEvent(vditor, this.element);
        wheelZoomFontSizeEvent(vditor, this.element);
        selectEvent(vditor, this.element);
        dropEvent(vditor, this.element);
        copyEvent(vditor, this.element, this.copy);
        cutEvent(vditor, this.element, this.copy);
        bindImageLoadingState(this.element);
        setupLazyCodeMirrorObserver(vditor);
    }

    public unbindListener() {
        window.removeEventListener("scroll", this.scrollListener);
    }

    private isAbsoluteEditPopover() {
        return this.popover.classList.contains("vditor-panel--link")
            || this.popover.classList.contains("vditor-panel--link-ref")
            || this.popover.classList.contains("vditor-panel--image")
            || this.popover.classList.contains("vditor-panel--html-inline")
            || this.popover.classList.contains("vditor-panel--front-matter");
    }

    private copy(event: ClipboardEvent, vditor: IVditor) {
        const cmSelectionText = getCodeMirrorSelectionTextForCopy(vditor);

        if (isInsideCodeMirror(event.target)) {
            if (!event.defaultPrevented && cmSelectionText) {
                event.preventDefault();
                event.stopPropagation();
                event.clipboardData.setData("text/plain", cmSelectionText);
                event.clipboardData.setData("text/html", "");
            }
            return;
        }

        const range = getSelection().getRangeAt(0);
        if (range.toString() === "") {
            if (cmSelectionText) {
                event.preventDefault();
                event.stopPropagation();
                event.clipboardData.setData("text/plain", cmSelectionText);
                event.clipboardData.setData("text/html", "");
            }
            return;
        }
        event.stopPropagation();
        event.preventDefault();

        const rangeElement = getRangeElement(range);
        let codeElement = rangeElement?.closest("code");
        if (!codeElement && rangeElement?.childElementCount === 1 && rangeElement.firstElementChild.tagName === "CODE") {
            codeElement = rangeElement.firstElementChild as HTMLElement;
        }
        if (codeElement) {
            const wrapPre = codeElement.parentElement.tagName === "PRE";
            const text = wrapPre ? range.toString() : cloneSelectionForCopy(range).textContent;
            event.clipboardData.setData("text/plain", text);
            event.clipboardData.setData("text/html", buildCopiedCodeHTML(codeElement, text, wrapPre));
            return;
        }

        const aElement = hasClosestByMatchTag(range.startContainer, "A");
        const aEndElement = hasClosestByMatchTag(range.endContainer, "A");
        if (aElement && aEndElement && aEndElement.isSameNode(aElement)) {
            let aTitle = aElement.getAttribute("title") || "";
            if (aTitle) {
                aTitle = ` "${aTitle}"`;
            }
            event.clipboardData.setData("text/plain",
                `[${range.toString()}](${aElement.getAttribute("href")}${aTitle})`);
            event.clipboardData.setData("text/html", "");
            return;
        }

        const tempElement = document.createElement("div");
        tempElement.appendChild(cloneWikilinkCopyContents(range, vditor.wysiwyg.element));
        sanitizeCodeBlocksInCopyFragment(tempElement, vditor.wysiwyg.element, range);

        event.clipboardData.setData("text/plain", vditor.lute.VditorDOM2Md(tempElement.innerHTML).trim());
        event.clipboardData.setData("text/html", "");
    }

    private bindEvent(vditor: IVditor) {
        this.unbindListener();
        window.addEventListener("scroll", this.scrollListener = () => {
            hidePanel(vditor, ["hint"]);
            if (this.popover.style.display !== "block") {
                return;
            }
            if (this.isAbsoluteEditPopover()) {
                const sourceElement = getPopoverSourceElement(vditor);
                if (sourceElement && !isElementVisibleInEditorViewport(this.element, sourceElement)) {
                    hidePanel(vditor, ["popover"]);
                    return;
                }
                if (sourceElement) {
                    repositionEditPopover(vditor, sourceElement);
                }
                return;
            }
            const top = parseInt(this.popover.getAttribute("data-top"), 10);
            if (vditor.options.height !== "auto") {
                if (vditor.options.toolbarConfig.pin && vditor.toolbar.element.getBoundingClientRect().top === 0) {
                    this.popover.style.top = Math.max(window.scrollY - vditor.element.offsetTop - 8,
                        Math.min(top - vditor.wysiwyg.element.scrollTop, this.element.clientHeight - 21)) + "px";
                }
                return;
            } else if (!vditor.options.toolbarConfig.pin) {
                return;
            }
            this.popover.style.top = Math.max(top, (window.scrollY - vditor.element.offsetTop - 8)) + "px";
        });

        this.element.addEventListener("scroll", () => {
            hidePanel(vditor, ["hint"]);
            if (this.popover.style.display !== "block") {
                return;
            }
            if (this.isAbsoluteEditPopover()) {
                const sourceElement = getPopoverSourceElement(vditor);
                if (sourceElement && !isElementVisibleInEditorViewport(this.element, sourceElement)) {
                    hidePanel(vditor, ["popover"]);
                    return;
                }
                if (sourceElement) {
                    repositionEditPopover(vditor, sourceElement);
                }
                return;
            }
            const top = parseInt(this.popover.getAttribute("data-top"), 10) - vditor.wysiwyg.element.scrollTop;
            let max = -8;
            if (vditor.options.toolbarConfig.pin && vditor.toolbar.element.getBoundingClientRect().top === 0) {
                max = window.scrollY - vditor.element.offsetTop + max;
            }
            this.popover.style.top = Math.max(max, Math.min(top, this.element.clientHeight - 21)) + "px";
        });

        this.element.addEventListener("paste", (event: ClipboardEvent & { target: HTMLElement }) => {
            paste(vditor, event, {
                pasteCode: (code: string) => {
                    insertPastedCode(vditor, code);
                },
            });
        });

        // 中文处理
        this.element.addEventListener("compositionstart", () => {
            this.composingLock = true;
        });

        this.element.addEventListener("compositionend", (event: InputEvent) => {
            if (isInsideCodeMirror(event.target) || isInsideCodeBlockChrome(event.target)) {
                return;
            }
            const headingElement = hasClosestByHeadings(getSelection().getRangeAt(0).startContainer);
            if (headingElement && headingElement.textContent === "") {
                // heading 为空删除 https://github.com/Vanessa219/vditor/issues/150
                scheduleRenderToc(vditor);
                return;
            }
            if (!isFirefox()) {
                input(vditor, getSelection().getRangeAt(0).cloneRange(), event);
            }
            this.composingLock = false;
        });

        this.element.addEventListener("input", (event: InputEvent) => {
            if (isInsideCodeMirror(event.target) || isInsideCodeBlockChrome(event.target)) {
                return;
            }
            if (event.inputType === "deleteByDrag" || event.inputType === "insertFromDrop") {
                // https://github.com/Vanessa219/vditor/issues/801 编辑器内容拖拽问题
                return;
            }
            const recordInstantDelete = isDeleteInput(event);
            if (recordInstantDelete) {
                trackHistoryInputFromEvent(vditor, event);
            }
            if (this.preventInput) {
                this.preventInput = false;
                afterRenderEvent(vditor);
                return;
            }
            if (this.composingLock || event.data === "‘" || event.data === "“" || event.data === "《") {
                afterRenderEvent(vditor);
                return;
            }
            const range = getSelection().getRangeAt(0);
            let blockElement = hasClosestBlock(range.startContainer);
            if (!blockElement) {
                // 没有被块元素包裹
                modifyPre(vditor, range);
                blockElement = hasClosestBlock(range.startContainer);
            }
            if (!blockElement) {
                return;
            }

            let shouldFlushHistory = false;
            if (!recordInstantDelete) {
                shouldFlushHistory = trackHistoryInputFromEvent(vditor, event);
            }

            // 前后空格处理
            const startOffset = getSelectPosition(blockElement, vditor.wysiwyg.element, range).start;

            // 开始可以输入空格
            let startSpace = true;
            for (let i = startOffset - 1; i > blockElement.textContent.substr(0, startOffset).lastIndexOf("\n"); i--) {
                if (blockElement.textContent.charAt(i) !== " " &&
                    // 多个 tab 前删除不形成代码块 https://github.com/Vanessa219/vditor/issues/162 1
                    blockElement.textContent.charAt(i) !== "\t") {
                    startSpace = false;
                    break;
                }
            }
            if (startOffset === 0) {
                startSpace = false;
            }

            // 结尾可以输入空格
            let endSpace = true;
            for (let i = startOffset - 1; i < blockElement.textContent.length; i++) {
                if (blockElement.textContent.charAt(i) !== " " && blockElement.textContent.charAt(i) !== "\n") {
                    endSpace = false;
                    break;
                }
            }

            const headingElement = hasClosestByHeadings(getSelection().getRangeAt(0).startContainer);
            if (headingElement && headingElement.textContent === "") {
                // heading 为空删除 https://github.com/Vanessa219/vditor/issues/150
                scheduleRenderToc(vditor);
                headingElement.remove();
            } else if (headingElement && splitHeadingOnNewline(vditor, headingElement)) {
                scheduleRenderToc(vditor);
            }

            if ((startSpace && blockElement.getAttribute("data-type") !== "code-block")
                || endSpace || isHeadingMD(blockElement.innerHTML) ||
                (isHrMD(blockElement.innerHTML) && blockElement.previousElementSibling)) {
                fireContentInput(vditor, getMarkdown(vditor));
                if (shouldFlushHistory) {
                    flushBufferedHistory(vditor);
                } else {
                    afterRenderEvent(vditor);
                }
                return;
            }

            if (canUsePlainTextFastPath(vditor, event)) {
                if (shouldFlushHistory) {
                    flushBufferedHistory(vditor);
                } else {
                    afterRenderEvent(vditor);
                }
                return;
            }

            input(vditor, range, event);
            if (shouldFlushHistory) {
                flushBufferedHistory(vditor);
            }
        });

        this.element.addEventListener("mousedown", (event: MouseEvent & { target: HTMLElement }) => {
            if (isInsideCodeMirror(event.target) || isInsideCodeBlockChrome(event.target)) {
                return;
            }
            this.impreciseLineClickHandled = preventImpreciseLineStartClick(event, this.element);
        }, true);

        this.element.addEventListener("mouseup", (event: MouseEvent) => {
            if (this.impreciseLineClickHandled) {
                event.preventDefault();
                this.impreciseLineClickHandled = false;
            }
        }, true);

        this.element.addEventListener("click", (event: MouseEvent & { target: HTMLElement }) => {
            if (event.target.tagName === "INPUT") {
                const checkElement = event.target as HTMLInputElement;
                if (checkElement.checked) {
                    checkElement.setAttribute("checked", "checked");
                } else {
                    checkElement.removeAttribute("checked");
                }
                this.preventInput = true;
                afterRenderEvent(vditor);
                return;
            }

            if (handleHtmlEditorClick(vditor, event)) {
                clickToc(event, vditor);
                return;
            }

            if (handleFrontMatterEditorClick(vditor, event)) {
                clickToc(event, vditor);
                return;
            }

            if (event.target.tagName === "IMG" &&
                !isPlantumlRenderImage(event.target) &&
                !event.target.parentElement.classList.contains("vditor-wysiwyg__preview")) {
                if (event.target.getAttribute("data-type") === "link-ref") {
                    genLinkRefPopover(vditor, event.target);
                } else {
                    genImagePopover(event, vditor);
                }
                return;
            }

            const range = getEditorRange(vditor);
            if (event.target.isEqualNode(this.element) && this.element.lastElementChild && range.collapsed) {
                const lastRect = this.element.lastElementChild.getBoundingClientRect();
                if (event.y > lastRect.top + lastRect.height) {
                    if (this.element.lastElementChild.tagName === "P" &&
                        this.element.lastElementChild.textContent.trim().replace(Constants.ZWSP, "") === "") {
                        range.selectNodeContents(this.element.lastElementChild);
                        range.collapse(false);
                    } else {
                        this.element.insertAdjacentHTML("beforeend",
                            `<p data-block="0">${Constants.ZWSP}<wbr></p>`);
                        setRangeByWbr(this.element, range);
                    }
                }
            }

            const cmBlock = (event.target as HTMLElement).closest?.(
                "[data-type='code-block'], [data-type='math-block']",
            ) as HTMLElement;
            if (isCmCodeBlock(cmBlock)) {
                if (!isInsideCodeMirror(event.target) && !isInsideCodeBlockChrome(event.target)) {
                    highlightToolbarWYSIWYG(vditor);
                    focusWysiwygCodeBlock(cmBlock, vditor);
                }
                clickToc(event, vditor);
                return;
            }

            let previewElement = hasClosestByClassName(event.target, "vditor-wysiwyg__preview");
            if (!previewElement) {
                previewElement =
                    hasClosestByClassName(getEditorRange(vditor).startContainer, "vditor-wysiwyg__preview");
            }
            if (previewElement) {
                const blockElement = previewElement.closest(
                    "[data-type='code-block'], [data-type='math-block']",
                ) as HTMLElement;
                if (isSpecialPreviewBlock(blockElement)) {
                    focusWysiwygCodeBlock(blockElement, vditor);
                    highlightToolbarWYSIWYG(vditor);
                    clickToc(event, vditor);
                    return;
                }
            }

            const linkRefElement = hasClosestByAttribute(event.target, "data-type", "link-ref");
            if (linkRefElement) {
                genLinkRefPopover(vditor, linkRefElement as HTMLElement);
            } else {
                const aElement = hasClosestByMatchTag(event.target, "A");
                if (aElement) {
                    genAPopover(vditor, aElement as HTMLElement);
                }
            }

            highlightToolbarWYSIWYG(vditor);

            if (range.toString() === "") {
                expandMarkerWithMathSync(range, vditor);
            } else {
                setTimeout(() => {
                    expandMarkerWithMathSync(getEditorRange(vditor), vditor);
                });
            }

            // 点击后光标落于预览区，需展开代码块（仅特殊语言块）
            if (previewElement) {
                const blockElement = previewElement.closest(
                    "[data-type='code-block'], [data-type='math-block']",
                ) as HTMLElement;
                if (!focusWysiwygCodeBlock(blockElement, vditor)) {
                    showCode(previewElement, vditor);
                }
            }

            clickToc(event, vditor);
        });

        this.element.addEventListener("keyup", (event: KeyboardEvent & { target: HTMLElement }) => {
            if (event.isComposing || isCtrl(event)) {
                return;
            }
            if (isInsideCodeMirror(event.target) || isInsideCodeBlockChrome(event.target)) {
                return;
            }
            if ((event.key === "Backspace" || event.key === "Delete") &&
                vditor.wysiwyg.element.innerHTML !== "" && vditor.wysiwyg.element.childNodes.length === 1 &&
                vditor.wysiwyg.element.firstElementChild && vditor.wysiwyg.element.firstElementChild.tagName === "P"
                && vditor.wysiwyg.element.firstElementChild.childElementCount === 0
                && (vditor.wysiwyg.element.textContent === "" || vditor.wysiwyg.element.textContent === "\n")) {
                // 为空时显示 placeholder
                vditor.wysiwyg.element.innerHTML = "";
            }
            const range = getEditorRange(vditor);
            if (event.key === "Backspace") {
                // firefox headings https://github.com/Vanessa219/vditor/issues/211
                if (isFirefox() && range.startContainer.textContent === "\n" && range.startOffset === 1) {
                    range.startContainer.textContent = "";
                }
            }

            // 没有被块元素包裹
            modifyPre(vditor, range);

            if (event.key.indexOf("Arrow") > -1) {
                expandMarkerWithMathSync(range, vditor);
            }

            scheduleHighlightToolbar(vditor);

            if (event.key !== "ArrowDown" && event.key !== "ArrowRight" && event.key !== "Backspace"
                && event.key !== "ArrowLeft" && event.key !== "ArrowUp") {
                return;
            }

            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                vditor.hint.render(vditor);
            }

            // 上下左右，删除遇到块预览的处理
            let previewElement = hasClosestByClassName(range.startContainer, "vditor-wysiwyg__preview");
            if (!previewElement && range.startContainer.nodeType !== 3 && range.startOffset > 0) {
                // table 前删除遇到代码块
                const blockRenderElement = range.startContainer as HTMLElement;
                if (blockRenderElement.classList.contains("vditor-wysiwyg__block")) {
                    previewElement = blockRenderElement.lastElementChild as HTMLElement;
                }
            }
            if (!previewElement) {
                return;
            }
            const blockElement = previewElement.closest(
                "[data-type='code-block'], [data-type='math-block']",
            ) as HTMLElement;
            if (blockElement && (isSpecialBlock(blockElement) || isCmCodeBlock(blockElement))) {
                if (event.key === "ArrowDown" || event.key === "ArrowRight") {
                    focusWysiwygCodeBlock(blockElement, vditor, true);
                } else if (event.key === "ArrowUp" || event.key === "ArrowLeft" || event.key === "Backspace") {
                    focusWysiwygCodeBlock(blockElement, vditor, false);
                }
                event.preventDefault();
                return;
            }

            const previousElement = previewElement.previousElementSibling as HTMLElement;
            if (previousElement.style.display === "none") {
                if (event.key === "ArrowDown" || event.key === "ArrowRight") {
                    showCode(previewElement, vditor);
                } else {
                    showCode(previewElement, vditor, false);
                }
                return;
            }

            let codeElement = previewElement.previousElementSibling as HTMLElement;
            if (codeElement.tagName === "PRE") {
                codeElement = codeElement.firstElementChild as HTMLElement;
            }

            if (event.key === "ArrowDown" || event.key === "ArrowRight") {
                const blockRenderElement = previewElement.parentElement;
                let nextNode = getRenderElementNextNode(blockRenderElement) as HTMLElement;
                if (nextNode && nextNode.nodeType !== 3) {
                    const nextRenderElement = nextNode.querySelector(".vditor-wysiwyg__preview") as HTMLElement;
                    if (nextRenderElement) {
                        const nextBlock = nextRenderElement.closest(
                            "[data-type='code-block'], [data-type='math-block']",
                        ) as HTMLElement;
                        if (!focusWysiwygCodeBlock(nextBlock, vditor)) {
                            showCode(nextRenderElement, vditor);
                        }
                        return;
                    }
                }
                if (nextNode.nodeType === 3) {
                    while (nextNode.textContent.length === 0 && nextNode.nextSibling) {
                        nextNode = nextNode.nextSibling as HTMLElement;
                    }
                    range.setStart(nextNode, 1);
                } else {
                    range.setStart(nextNode.firstChild, 0);
                }
            } else {
                range.selectNodeContents(codeElement);
                range.collapse(false);
            }
        });
    }
}

const getRangeElement = (range: Range) => {
    const node = range.commonAncestorContainer;
    return node instanceof Element ? node : node.parentElement;
};

export const cloneSelectionForCopy = (range: Range) => {
    const fragment = range.cloneContents();
    const element = getRangeElement(range);
    if (!element?.closest(".vditor-wysiwyg") || element.closest("pre:not(.vditor-reset)")) {
        return fragment;
    }

    // Lute adds caret markers inside and around inline code. Only edit the copy.
    const stripPadding = (text: Node | null, padding = /^\u200b+|\u200b+$/g) => {
        if (text?.nodeType === Node.TEXT_NODE) {
            text.textContent = text.textContent.replace(padding, "");
        }
    };
    // cloneContents omits the code wrapper when both endpoints are inside it.
    if (element.closest("code")) {
        stripPadding(fragment.firstChild);
    }
    fragment.querySelectorAll("code:not(pre > code)").forEach(code => {
        stripPadding(code.previousSibling, /\u200b+$/);
        stripPadding(code.firstChild);
        stripPadding(code.nextSibling, /^\u200b+/);
    });
    return fragment;
};

const buildCopiedCodeHTML = (sourceCodeElement: HTMLElement, text: string, wrapPre: boolean) => {
    const codeElement = document.createElement("code");
    codeElement.className = sourceCodeElement.className;
    codeElement.textContent = text;
    for (const name of sourceCodeElement.getAttributeNames()) {
        if (name === "class") {
            continue;
        }
        const value = sourceCodeElement.getAttribute(name);
        if (value !== null) {
            codeElement.setAttribute(name, value);
        }
    }
    if (!wrapPre) {
        return codeElement.outerHTML;
    }

    const preElement = document.createElement("pre");
    preElement.appendChild(codeElement);
    return preElement.outerHTML;
};

export { WYSIWYG };
