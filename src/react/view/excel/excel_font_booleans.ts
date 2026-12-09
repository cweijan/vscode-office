import JSZip from 'jszip';

/**
 * ExcelJS treats the mere presence of a boolean font element such as `<strike/>` as `true`
 * and ignores its `val` attribute, so `<strike val="0"/>` (explicitly off, as written by
 * PhpSpreadsheet for every font) is read as strikethrough.
 * Per ECMA-376 `val="0"` / `val="false"` means false, which is the same as omitting the element.
 */
const FALSE_BOOLEAN_FONT_ELEMENT = /<(b|i|strike|outline|shadow|condense|extend)\s+val\s*=\s*(?:"(?:0|false)"|'(?:0|false)')\s*\/>/g;

const FONT_XML_PARTS = ['xl/styles.xml', 'xl/sharedStrings.xml'];

export const removeFalseBooleanFontElements = (xml: string) => xml.replace(FALSE_BOOLEAN_FONT_ELEMENT, '');

/**
 * Returns a buffer in which the false-valued boolean font elements are removed,
 * or the original buffer when there is nothing to change or it is not a readable zip.
 */
export const normalizeFalseBooleanFonts = async (buffer: ArrayBuffer): Promise<ArrayBuffer> => {
    let zip: JSZip;
    try {
        zip = await JSZip.loadAsync(buffer);
    } catch {
        return buffer;
    }

    let changed = false;
    for (const name of FONT_XML_PARTS) {
        const file = zip.file(name);
        if (!file) continue;
        const xml = await file.async('string');
        const normalized = removeFalseBooleanFontElements(xml);
        if (normalized !== xml) {
            zip.file(name, normalized);
            changed = true;
        }
    }

    return changed ? zip.generateAsync({ type: 'arraybuffer' }) : buffer;
};
