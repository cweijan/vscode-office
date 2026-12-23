import { Constants } from "../constants";
import { getEventName } from "../util/compatibility";
import { getSelectionRangeInEditor, setSelectionFocus } from "../util/selection";
import { MenuItem } from "./MenuItem";
import { hidePanel } from "./setToolbar";

export interface DropdownEntry {
    label: string;
    icon?: string;
    action: (vditor: IVditor, savedRange: Range | null) => void;
}

/** Toolbar button with a drop-down panel; the editor selection is remembered while the panel is open. */
export class DropdownMenu extends MenuItem {
    protected panelElement: HTMLElement;
    protected savedRange: Range | null;

    constructor(vditor: IVditor, menuItem: IMenuItem, entries: DropdownEntry[] = []) {
        super(vditor, menuItem);
        this.savedRange = null;
        this.panelElement = document.createElement("div");
        this.panelElement.className = "vditor-hint vditor-panel--arrow";
        entries.forEach((entry) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "vditor-dropdown-menu__item";
            button.innerHTML = `${entry.icon || ""}<span>${entry.label}</span>`;
            this.bindPanelAction(vditor, button, (savedRange) => entry.action(vditor, savedRange));
            this.panelElement.appendChild(button);
        });
        this.element.appendChild(this.panelElement);

        const actionBtn = this.element.children[0] as HTMLElement;
        actionBtn.addEventListener(getEventName(), (event) => {
            event.preventDefault();
            if (actionBtn.classList.contains(Constants.CLASS_MENU_DISABLED)) {
                return;
            }
            actionBtn.blur();
            if (this.panelElement.style.display === "block") {
                this.panelElement.style.display = "none";
                return;
            }
            this.savedRange = getSelectionRangeInEditor(vditor[vditor.currentMode].element)?.cloneRange()
                ?? vditor[vditor.currentMode].range?.cloneRange() ?? null;
            hidePanel(vditor, ["subToolbar"]);
            this.panelElement.style.display = "block";
        });
    }

    /** Run `action` from a panel control, restoring the editor selection first if the click moved it. */
    protected bindPanelAction(vditor: IVditor, element: HTMLElement, action: (savedRange: Range | null) => void) {
        // Keep the editor selection while clicking inside the panel.
        element.addEventListener("mousedown", (event) => event.preventDefault());
        element.addEventListener(getEventName(), (event) => {
            event.preventDefault();
            this.runAction(vditor, action);
        });
    }

    protected runAction(vditor: IVditor, action: (savedRange: Range | null) => void) {
        this.panelElement.style.display = "none";
        const editor = vditor[vditor.currentMode].element;
        const savedRange = this.savedRange;
        this.savedRange = null;
        if (savedRange && editor.contains(savedRange.startContainer) && !getSelectionRangeInEditor(editor)) {
            editor.focus({ preventScroll: true });
            setSelectionFocus(savedRange);
        }
        action(savedRange);
    }
}
