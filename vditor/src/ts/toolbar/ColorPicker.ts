import { codicon } from "../util/codicon";
import { applyInlineFormat, BACKGROUND_COLOR_PALETTE, TEXT_COLOR_PALETTE } from "../util/inlineFormat";
import { DropdownMenu } from "./DropdownMenu";

/** Palette drop-down for the text color or background color of the selection. */
export class ColorPicker extends DropdownMenu {
    constructor(vditor: IVditor, menuItem: IMenuItem, property: "color" | "background-color") {
        super(vditor, menuItem);

        const palette = property === "color" ? TEXT_COLOR_PALETTE : BACKGROUND_COLOR_PALETTE;
        const swatches = palette.map((color) =>
            `<button type="button" class="vditor-color-panel__swatch" data-color="${color}" title="${color}" style="--vditor-swatch-color: ${color}"></button>`,
        ).join("");
        this.panelElement.innerHTML = `<div class="vditor-color-panel">
<button type="button" class="vditor-color-panel__action" data-color="">${codicon("circle-slash")}<span>${window.VditorI18n.textColorDefault || "Default"}</span></button>
<div class="vditor-color-panel__grid">${swatches}</div>
<label class="vditor-color-panel__action vditor-color-panel__custom">${codicon("symbol-color")}<span>${window.VditorI18n.textColorCustom || "Custom…"}</span><input type="color" value="${property === "color" ? "#e03e2d" : "#fff3a3"}"></label>
</div>`;

        const apply = (value: string, savedRange: Range | null) =>
            applyInlineFormat(vditor, { kind: "style", property, value }, savedRange);
        this.panelElement.querySelectorAll("button[data-color]").forEach((button: HTMLElement) => {
            this.bindPanelAction(vditor, button, (savedRange) => apply(button.getAttribute("data-color"), savedRange));
        });
        const customInput = this.panelElement.querySelector("input[type='color']") as HTMLInputElement;
        customInput.addEventListener("change", () => this.runAction(vditor, (savedRange) => apply(customInput.value, savedRange)));
    }
}
