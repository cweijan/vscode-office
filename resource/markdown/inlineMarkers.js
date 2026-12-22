// The editor's Markdown engine (Lute) cannot read Markdown inside inline HTML, so text like
// `<span style="color: red">**12%**</span>` (common in files from other apps) shows as a blank.
// The editor's own colour button writes `**<span style="color: red">12%</span>**` instead,
// which renders the same and works. This moves the markers outside the tag before the text
// reaches the editor. Lines the user does not edit are still saved exactly as in the file.

const TAGS = 'span|font|u|ins|mark|sup|sub|small|kbd';
const MARKERS = ['***', '**', '__', '~~', '*', '_'];
const MARKER_PATTERN = MARKERS.map(marker => marker.replace(/[*~]/g, '\\$&')).join('|');
const WRAPPED = new RegExp(`<(${TAGS})(\\s[^<>]*)?>(${MARKER_PATTERN})([^<>]+?)\\3</\\1>`, 'gi');
const FENCE = /^ {0,3}(`{3,}|~{3,})/;

function liftInText(text) {
    let previous;
    // Repeat for stacked markers such as <span>**_x_**</span>.
    for (let pass = 0; pass < 4 && text !== previous; pass++) {
        previous = text;
        text = text.replace(WRAPPED, (match, tag, attributes = '', marker, inner) => {
            if (/^\s|\s$/.test(inner) || inner.includes(marker[0])) {
                return match;
            }
            return `${marker}<${tag}${attributes}>${inner}</${tag}>${marker}`;
        });
    }
    return text;
}

function liftInLine(line) {
    if (!line.includes('<')) {
        return line;
    }
    // Leave inline code alone: split on code spans and only change the text between them.
    const parts = line.split(/(`+)([\s\S]*?[^`])\1(?!`)/);
    let result = '';
    for (let i = 0; i < parts.length; i += 3) {
        result += liftInText(parts[i]);
        if (i + 2 < parts.length) {
            result += parts[i + 1] + parts[i + 2] + parts[i + 1];
        }
    }
    return result;
}

export function liftInlineMarkers(markdown) {
    if (typeof markdown !== 'string' || !markdown.includes('<')) {
        return markdown;
    }
    let fence = null;
    return markdown.split('\n').map(line => {
        const open = line.match(FENCE);
        if (fence) {
            if (open && open[1][0] === fence[0] && open[1].length >= fence.length) {
                fence = null;
            }
            return line;
        }
        if (open) {
            fence = open[1];
            return line;
        }
        return liftInLine(line);
    }).join('\n');
}
