import { SearchOutlined } from '@ant-design/icons'
import { Card, Flex, Input } from 'antd'
import { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useWindowSize } from '../../util/reactUtils'
import { handler } from '../../util/vscode'
import './FontViewer.less'
import { FontInfo, formatUnicode, loadFont, renderGlyphItem, renderGlyphPreview } from './fontViewerMain'

const CHUNK_SIZE = 600
const SEARCH_DEBOUNCE_MS = 150

interface GlyphVisibility {
    observe: (element: Element, draw: () => void) => void
    unobserve: (element: Element) => void
}

const GlyphVisibilityContext = createContext<GlyphVisibility>(null)

interface GlyphCellProps {
    glyphKey: string
    selected: boolean
    fontInfo: FontInfo
    onSelect: (glyphKey: string) => void
}

const GlyphCell = memo(function GlyphCell({ glyphKey, selected, fontInfo, onSelect }: GlyphCellProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const visibility = useContext(GlyphVisibilityContext)

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas || !visibility) return
        canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
        let drawn = false
        const draw = () => {
            if (drawn) return
            drawn = true
            renderGlyphItem(fontInfo, canvas, glyphKey)
            visibility.unobserve(canvas)
        }
        visibility.observe(canvas, draw)
        return () => visibility.unobserve(canvas)
    }, [glyphKey, fontInfo, visibility])

    return (
        <canvas
            ref={canvasRef}
            width="100"
            height="84"
            className={`item${selected ? ' selected' : ''}`}
            id={`g${glyphKey}`}
            onClick={() => onSelect(glyphKey)}
        />
    )
})

function escapeRegExp(text: string) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * https://github.com/mathew-kurian/CharacterMap
 */
export default function FontViewer() {
    const [fontInfo, setFontInfo] = useState<FontInfo>(null)
    const [searchText, setSearchText] = useState('')
    const [search, setSearch] = useState('')
    const [glyph, setGlyph] = useState(null)
    const [selectedKey, setSelectedKey] = useState<string | null>(null)
    const [visibleCount, setVisibleCount] = useState(CHUNK_SIZE)
    const previewRef = useRef<HTMLCanvasElement>(null)
    const scrollRef = useRef<HTMLDivElement>(null)
    const sentinelRef = useRef<HTMLDivElement>(null)
    const observerRef = useRef<IntersectionObserver>(null)
    const callbacksRef = useRef(new WeakMap<Element, () => void>())
    const [_, height] = useWindowSize()

    useEffect(() => {
        handler.on("open", async (content) => {
            const info = await loadFont(content)
            setFontInfo(info)
            setGlyph(null)
            setSelectedKey(null)
            setSearchText('')
            setSearch('')
        }).emit("init")
    }, [])

    useEffect(() => {
        const timer = setTimeout(() => setSearch(searchText), SEARCH_DEBOUNCE_MS)
        return () => clearTimeout(timer)
    }, [searchText])

    const font = fontInfo?.font

    const allKeys = useMemo(() => {
        if (!font) return []
        return Object.keys(font.glyphs.glyphs)
    }, [font])

    const glyphKeys = useMemo(() => {
        if (!allKeys.length) return []
        if (!search) return allKeys
        const pattern = new RegExp(escapeRegExp(search), 'i')
        const glyphs = font.glyphs.glyphs
        const filtered: string[] = []
        for (const key of allKeys) {
            const name = glyphs[key]?.name
            if (name && pattern.test(name)) {
                filtered.push(key)
            }
        }
        return filtered
    }, [font, allKeys, search])

    const [chunkKeys, setChunkKeys] = useState<string[]>(glyphKeys)
    if (chunkKeys !== glyphKeys) {
        setChunkKeys(glyphKeys)
        setVisibleCount(CHUNK_SIZE)
    }
    const shownCount = chunkKeys === glyphKeys
        ? Math.min(visibleCount, glyphKeys.length)
        : Math.min(CHUNK_SIZE, glyphKeys.length)
    const hasMore = shownCount < glyphKeys.length

    const visibleKeys = useMemo(
        () => glyphKeys.slice(0, shownCount),
        [glyphKeys, shownCount]
    )

    useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = 0
    }, [glyphKeys])

    const getObserver = useCallback(() => {
        if (!observerRef.current) {
            observerRef.current = new IntersectionObserver((entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue
                    const draw = callbacksRef.current.get(entry.target)
                    if (draw) draw()
                }
            }, {
                root: scrollRef.current,
                rootMargin: '400px',
            })
        }
        return observerRef.current
    }, [])

    const visibility = useMemo<GlyphVisibility>(() => ({
        observe: (element, draw) => {
            callbacksRef.current.set(element, draw)
            getObserver().observe(element)
        },
        unobserve: (element) => {
            callbacksRef.current.delete(element)
            observerRef.current?.unobserve(element)
        },
    }), [getObserver])

    useEffect(() => {
        return () => {
            observerRef.current?.disconnect()
            observerRef.current = null
            callbacksRef.current = new WeakMap()
        }
    }, [fontInfo])

    useEffect(() => {
        const sentinel = sentinelRef.current
        if (!hasMore || !sentinel) return
        visibility.observe(sentinel, () => {
            setVisibleCount(count => Math.min(count + CHUNK_SIZE, glyphKeys.length))
        })
        return () => visibility.unobserve(sentinel)
        // shownCount: observe again after each chunk, so a sentinel that is still in view
        // (tall window, fast scrolling) reports again and the next chunk loads.
    }, [hasMore, glyphKeys, visibility, shownCount])

    const handleSelect = useCallback((key: string) => {
        if (!fontInfo) return
        setGlyph(fontInfo.font.glyphs.glyphs[key])
        setSelectedKey(key)
    }, [fontInfo])

    useEffect(() => {
        if (!glyph || !previewRef.current || !fontInfo) return
        renderGlyphPreview(fontInfo, previewRef.current, selectedKey)
    }, [glyph, selectedKey, fontInfo])

    const icons = visibleKeys.map((key) => (
        <GlyphCell
            key={key}
            glyphKey={key}
            selected={selectedKey === key}
            fontInfo={fontInfo}
            onSelect={handleSelect}
        />
    ))

    return (
        <Flex className="font-viewer">
            <div ref={scrollRef} style={{ background: '#FFF', overflow: 'auto', height, flexGrow: 1 }}>
                <GlyphVisibilityContext.Provider value={visibility}>
                    <div id="glyph-list-end">
                        {icons}
                    </div>
                    {hasMore && <div ref={sentinelRef} id="glyph-list-sentinel" style={{ width: '100%', height: 1 }} />}
                </GlyphVisibilityContext.Provider>
            </div>

            <Flex className="sidebar" style={{ height }}>
                <div className="sidebar-content">
                    <Card className="sidebar-card" title="Search">
                        <Input
                            placeholder="Search by glyph name"
                            prefix={<SearchOutlined />}
                            allowClear
                            autoFocus
                            value={searchText}
                            onChange={e => setSearchText(e.target.value)}
                        />
                        {font && (
                            <div className="glyph-count">
                                {glyphKeys.length} / {allKeys.length} glyphs
                            </div>
                        )}
                    </Card>

                    <Card className="sidebar-card" title="Character">
                        <div className="glyph-preview">
                            {glyph ? (
                                <canvas ref={previewRef} width="180" height="120" />
                            ) : (
                                <span className="preview-placeholder">Select a glyph to preview</span>
                            )}
                        </div>
                        <div className="info-card">
                            <div><dt>Unicode</dt><dd>{glyph?.unicodes.map(formatUnicode).join(', ') || '-'}</dd></div>
                            <div><dt>Name</dt><dd>{glyph?.name || '-'}</dd></div>
                            <div>
                                <dt>Class</dt>
                                <dd>{glyph && font ? `${font.names.fontFamily.en}-${glyph.name}` : '-'}</dd>
                            </div>
                        </div>
                    </Card>

                    <Card className="sidebar-card" title="Font">
                        <div className="info-card">
                            {!font ? (
                                <div><dt>Status</dt><dd>Waiting for font file…</dd></div>
                            ) : (
                                <>
                                    <div><dt>Family</dt><dd>{font.names.fontFamily.en}</dd></div>
                                    <div><dt>Style</dt><dd>{font.names.fontSubfamily.en}</dd></div>
                                    <div><dt>Format</dt><dd>{font.outlinesFormat}</dd></div>
                                    <div><dt>Version</dt><dd>{font.names.version.en}</dd></div>
                                </>
                            )}
                        </div>
                    </Card>
                </div>

                <div className="footer">
                    Powered by OpenType.js
                </div>
            </Flex>
        </Flex>
    )
}
