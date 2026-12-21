import {getEventName} from "../util/compatibility";
import {Br} from "./Br";
import {CodeTheme} from "./CodeTheme";
import {Counter} from "./Counter";
import {Custom} from "./Custom";
import {Divider} from "./Divider";
import {EditMode} from "./EditMode";
import {EditorTheme} from "./EditorTheme";
import {EditorThemeLabel} from "./EditorThemeLabel";
import {EditorThemeToggle} from "./EditorThemeToggle";
import {Headings} from "./Headings";
import {Help} from "./Help";
import {Indent} from "./Indent";
import {Find} from "./Find";
import {Info} from "./Info";
import {InsertAfter} from "./InsertAfter";
import {InsertBefore} from "./InsertBefore";
import {MenuItem} from "./MenuItem";
import {Outdent} from "./Outdent";
import {Outline} from "./Outline";
import {Redo} from "./Redo";
import {AISettings} from "./AISettings";
import {Settings} from "./Settings";
import {ColorPicker} from "./ColorPicker";
import {DropdownEntry, DropdownMenu} from "./DropdownMenu";
import {applyInlineFormat} from "../util/inlineFormat";
import {CALLOUT_TYPES, insertCallout, insertFootnote, insertMarkdownBlock, insertToday} from "../util/insertBlock";
import {insertEmptyBlock} from "../util/fixBrowserBehavior";
import {codicon, TEXT_ICONS} from "../util/codicon";
import {bindToolbarTooltipDismiss, toggleSubMenu} from "./setToolbar";
import {Undo} from "./Undo";
import {Upload} from "./Upload";

export class Toolbar {
    public elements: { [key: string]: HTMLElement };
    public element: HTMLElement;

    constructor(vditor: IVditor) {
        const options = vditor.options;
        this.elements = {};

        this.element = document.createElement("div");
        this.element.className = "vditor-toolbar";

        options.toolbar.forEach((menuItem: IMenuItem, i: number) => {
            const itemElement = this.genItem(vditor, menuItem, i);
            this.element.appendChild(itemElement);
            if (menuItem.toolbar) {
                const panelElement = document.createElement("div");
                panelElement.className = "vditor-hint vditor-panel--arrow";
                panelElement.addEventListener(getEventName(), (event) => {
                    panelElement.style.display = "none";
                });
                menuItem.toolbar.forEach((subMenuItem: IMenuItem, subI: number) => {
                    subMenuItem.level = 2;
                    panelElement.appendChild(this.genItem(vditor, subMenuItem, i + subI));
                });
                itemElement.appendChild(panelElement);
                toggleSubMenu(vditor, panelElement, itemElement.children[0], 2);
            }
        });

        if (vditor.options.toolbarConfig.hide) {
            this.element.classList.add("vditor-toolbar--hide");
        }
        if (vditor.options.toolbarConfig.pin) {
            this.element.classList.add("vditor-toolbar--pin");
        }

        if (vditor.options.counter.enable) {
            vditor.counter = new Counter(vditor);
            this.element.appendChild(vditor.counter.element);
        }
        bindToolbarTooltipDismiss(this.element);
    }

    private textStyleEntries(): DropdownEntry[] {
        const i18n = window.VditorI18n;
        return [
            {tag: "sup" as const, label: i18n.superscript || "Superscript", icon: TEXT_ICONS.sup},
            {tag: "sub" as const, label: i18n.subscript || "Subscript", icon: TEXT_ICONS.sub},
            {tag: "kbd" as const, label: i18n.keyboardKey || "Keyboard Key", icon: codicon("keyboard")},
        ].map(({tag, label, icon}) => ({
            label,
            icon,
            action: (vditor: IVditor, savedRange: Range | null) => applyInlineFormat(vditor, {kind: "tag", tag}, savedRange),
        }));
    }

    private calloutEntries(): DropdownEntry[] {
        const icons: Record<string, string> = {NOTE: "✏️", TIP: "💡", IMPORTANT: "❗", WARNING: "⚠️", CAUTION: "🔥"};
        return CALLOUT_TYPES.map((type) => ({
            label: window.VditorI18n[`callout${type[0]}${type.slice(1).toLowerCase()}`] || type,
            icon: `<span class="vditor-dropdown-menu__emoji">${icons[type]}</span>`,
            action: (vditor: IVditor, savedRange: Range | null) => insertCallout(vditor, type, savedRange),
        }));
    }

    private insertEntries(): DropdownEntry[] {
        const i18n = window.VditorI18n;
        const block = (markdown: string) => (vditor: IVditor, savedRange: Range | null) =>
            insertMarkdownBlock(vditor, markdown, savedRange);
        return [
            {label: i18n.insertToc || "Table of Contents", icon: codicon("list-tree"), action: block("[toc]")},
            {label: i18n.insertFootnote || "Footnote", icon: codicon("note"),
                action: (vditor: IVditor, savedRange: Range | null) => insertFootnote(vditor, savedRange)},
            {label: i18n.insertMath || "Math Block", icon: codicon("symbol-operator"), action: block("$$\nE = mc^2\n$$")},
            {label: i18n.insertMermaid || "Mermaid Diagram", icon: codicon("type-hierarchy"),
                action: block("```mermaid\ngraph TD\n    A[Start] --> B[End]\n```")},
            {label: i18n.insertDetails || "Collapsible Section", icon: codicon("fold"),
                action: block(`<details>\n<summary>${i18n.detailsSummary || "Summary"}</summary>\n${i18n.detailsBody || "Details"}\n</details>`)},
            {label: i18n.insertDate || "Today's Date", icon: codicon("calendar"),
                action: (vditor: IVditor) => insertToday(vditor)},
            {label: i18n.line || "Line", icon: codicon("horizontal-rule"), action: block("---")},
            {label: i18n["insert-before"] || "Empty Line Above", icon: codicon("arrow-up"),
                action: (vditor: IVditor) => insertEmptyBlock(vditor, "beforebegin")},
            {label: i18n["insert-after"] || "Empty Line Below", icon: codicon("arrow-down"),
                action: (vditor: IVditor) => insertEmptyBlock(vditor, "afterend")},
        ];
    }

    private genItem(vditor: IVditor, menuItem: IMenuItem, index: number) {
        let menuItemObj;
        switch (menuItem.name) {
            case "bold":
            case "italic":
            case "more":
            case "strike":
            case "line":
            case "quote":
            case "list":
            case "ordered-list":
            case "check":
            case "code":
            case "inline-code":
            case "link":
            case "table":
                menuItemObj = new MenuItem(vditor, menuItem);
                break;
            case "headings":
                menuItemObj = new Headings(vditor, menuItem);
                break;
            case "text-color":
                menuItemObj = new ColorPicker(vditor, menuItem, "color");
                break;
            case "background-color":
                menuItemObj = new ColorPicker(vditor, menuItem, "background-color");
                break;
            case "mark":
                menuItemObj = new MenuItem(vditor, menuItem);
                break;
            case "underline":
                menuItemObj = new Custom(vditor, {
                    ...menuItem,
                    click: () => applyInlineFormat(vditor, {kind: "tag", tag: "u"}),
                });
                break;
            case "clear-format":
                menuItemObj = new Custom(vditor, {
                    ...menuItem,
                    click: () => applyInlineFormat(vditor, {kind: "clear"}),
                });
                break;
            case "text-style":
                menuItemObj = new DropdownMenu(vditor, menuItem, this.textStyleEntries());
                break;
            case "callout":
                menuItemObj = new DropdownMenu(vditor, menuItem, this.calloutEntries());
                break;
            case "insert":
                menuItemObj = new DropdownMenu(vditor, menuItem, this.insertEntries());
                break;
            case "|":
                menuItemObj = new Divider();
                break;
            case "br":
                menuItemObj = new Br();
                break;
            case "undo":
                menuItemObj = new Undo(vditor, menuItem);
                break;
            case "redo":
                menuItemObj = new Redo(vditor, menuItem);
                break;
            case "help":
                menuItemObj = new Help(vditor, menuItem);
                break;
            case "upload":
                menuItemObj = new Upload(vditor, menuItem);
                break;
            case "info":
                menuItemObj = new Info(vditor, menuItem);
                break;
            case "find":
                menuItemObj = new Find(vditor, menuItem);
                break;
            case "edit-mode":
                menuItemObj = new EditMode(vditor, menuItem);
                break;
            case "outdent":
                menuItemObj = new Outdent(vditor, menuItem);
                break;
            case "indent":
                menuItemObj = new Indent(vditor, menuItem);
                break;
            case "outline":
                menuItemObj = new Outline(vditor, menuItem);
                break;
            case "insert-after":
                menuItemObj = new InsertAfter(vditor, menuItem);
                break;
            case "insert-before":
                menuItemObj = new InsertBefore(vditor, menuItem);
                break;
            case "code-theme":
                menuItemObj = new CodeTheme(vditor, menuItem);
                break;
            case "ai-settings":
                menuItemObj = new AISettings(vditor, menuItem);
                break;
            case "settings":
                menuItemObj = new Settings(vditor, menuItem);
                break;
            case "editor-theme-label":
                menuItemObj = new EditorThemeLabel(vditor, menuItem);
                break;
            case "editor-theme":
                menuItemObj = new EditorTheme(vditor, menuItem);
                break;
            case "editor-theme-toggle":
                menuItemObj = new EditorThemeToggle(vditor, menuItem);
                break;
            default:
                menuItemObj = new Custom(vditor, menuItem);
                break;
        }

        if (!menuItemObj) {
            return;
        }
        let key = menuItem.name;
        if (key === "br" || key === "|") {
            key = key + index;
        }

        this.elements[key] = menuItemObj.element;
        return menuItemObj.element;
    }
}
