// Guards Markdown → Word export against crafted images.
//
// vscode-html-to-docx carries its own copy of image-size 1.x, whose ICNS
// reader can loop forever on a crafted file (GHSA-w3rx-r6r6-pgpr). That copy
// cannot be upgraded from here, so before export each <img> is loaded once:
// ICNS images are dropped, and web images are inlined as data URIs so the
// library never downloads them itself (a server could send different bytes
// the second time). Local files and data URIs are only checked.

const fs = require("fs")
const path = require("path")
const { fileURLToPath } = require("url")

const ICNS_MAGIC = "icns"
const DATA_URI = /^data:([A-Za-z-+\/]+);base64, ?(.+)$/
const FETCH_TIMEOUT_MS = 15000

function isIcns(bytes) {
    return bytes.length >= 4 && bytes.toString("ascii", 0, 4) === ICNS_MAGIC
}

async function loadImage(src) {
    const dataUri = src.match(DATA_URI)
    if (dataUri) {
        return { bytes: Buffer.from(decodeURIComponent(dataUri[2]), "base64") }
    }
    if (/^https?:\/\//i.test(src)) {
        const response = await fetch(src, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
        if (!response.ok) return null
        const contentType = (response.headers.get("content-type") || "").split(";")[0].trim()
        return { bytes: Buffer.from(await response.arrayBuffer()), remote: true, contentType }
    }
    // Same lookup as vscode-html-to-docx: file:/// URLs and plain paths.
    const filePath = src.startsWith("file:///") ? fileURLToPath(src) : path.resolve(src)
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return null
    return { bytes: fs.readFileSync(filePath) }
}

export async function guardDocxImages(html) {
    const { parse } = require("node-html-parser")
    const root = parse(html)
    let changed = false
    for (const img of root.querySelectorAll("img")) {
        const src = img.getAttribute("src") || ""
        if (!src) continue
        let image = null
        try {
            image = await loadImage(src)
        } catch (error) {
            console.warn(`[docx export] skipping image ${src.slice(0, 100)}: ${error}`)
        }
        if (!image) {
            // The library would skip it too; for web images make sure it does not retry.
            if (/^https?:\/\//i.test(src)) {
                img.remove()
                changed = true
            }
            continue
        }
        if (isIcns(image.bytes)) {
            console.warn(`[docx export] skipping ICNS image ${src.slice(0, 100)}`)
            img.remove()
            changed = true
            continue
        }
        if (image.remote) {
            if (!image.contentType.startsWith("image/")) {
                img.remove()
            } else {
                img.setAttribute("src", `data:${image.contentType};base64,${image.bytes.toString("base64")}`)
            }
            changed = true
        }
    }
    return changed ? root.toString() : html
}
