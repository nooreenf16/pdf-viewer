import { useEffect, useRef, useState } from "react"
import { TextLayer } from "pdfjs-dist"
import { pdfjsLib } from "~lib/pdfjs-init"

function injectPdfCss() {
    const id = "pdfjs-viewer-css"
    if (document.getElementById(id)) return

    const style = document.createElement("style")
    style.id = id

    style.textContent = `
      .textLayer {
        position: absolute;
        inset: 0;
        overflow: hidden;
        line-height: 1;
        text-size-adjust: none;
        transform-origin: 0 0;
        pointer-events: auto;
      }

      .textLayer span,
      .textLayer br {
        position: absolute;
        white-space: pre;
        transform-origin: 0 0;
        color: blue;
        font-family: inherit;
      }

      .textLayer ::selection {
        background: rgba(0, 0, 255, 0.25);
      }
    `

    document.head.appendChild(style)
}

interface Props {
    url: string
}

export function PDFViewer({ url }: Props) {
    const containerRef = useRef<HTMLDivElement>(null)

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        injectPdfCss()
    }, [])

    useEffect(() => {
        if (!containerRef.current || !url) return

        const container = containerRef.current

        container.innerHTML = ""

        setLoading(true)
        setError(null)

        loadPdf(url, container)
            .then(() => setLoading(false))
            .catch((err) => {
                console.error(err)
                setError(String(err))
                setLoading(false)
            })
    }, [url])

    return (
        <div
            style={{
                width: "100%",
                minHeight: "100vh",
                background: "#525659",
            }}
        >
            {loading && (
                <div
                    style={{
                        color: "white",
                        textAlign: "center",
                        paddingTop: 40,
                    }}
                >
                    Loading PDF...
                </div>
            )}

            {error && (
                <div
                    style={{
                        color: "salmon",
                        textAlign: "center",
                        paddingTop: 40,
                    }}
                >
                    {error}
                </div>
            )}

            <div
                ref={containerRef}
                style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "12px",
                    padding: "20px 0",
                    color: "blue",
                }}
            />
        </div>
    )
}

async function loadPdf(
    url: string,
    container: HTMLDivElement
) {
    const pdf = await pdfjsLib.getDocument({ url }).promise

    const scale = 1.5

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber)
        const viewport = page.getViewport({ scale })

        const wrapper = document.createElement("div")
        wrapper.style.position = "relative"
        wrapper.style.width = `${viewport.width}px`
        wrapper.style.height = `${viewport.height}px`
        wrapper.style.background = "#fff"
        wrapper.style.boxShadow = "0 4px 20px rgba(0,0,0,0.4)"

        const canvas = document.createElement("canvas")
        const ctx = canvas.getContext("2d")!
        const outputScale = window.devicePixelRatio || 1

        canvas.width = Math.floor(viewport.width * outputScale)
        canvas.height = Math.floor(viewport.height * outputScale)
        canvas.style.width = `${viewport.width}px`
        canvas.style.height = `${viewport.height}px`

        ctx.setTransform(outputScale, 0, 0, outputScale, 0, 0)

        // IMPORTANT: this must run before the text layer is built,
        // since it's what triggers pdf.js to inject @font-face rules
        // for any embedded fonts on this page.
        await page.render({
            canvas,
            canvasContext: ctx,
            viewport,
        }).promise

        const textLayerDiv = document.createElement("div")
        textLayerDiv.className = "textLayer"
        textLayerDiv.style.width = `${viewport.width}px`
        textLayerDiv.style.height = `${viewport.height}px`
        textLayerDiv.style.setProperty("--scale-factor", String(scale))

        const textContent = await page.getTextContent()

        const textLayer = new TextLayer({
            textContentSource: textContent,
            container: textLayerDiv,
            viewport,
        })

        await textLayer.render()

        textLayerDiv.style.width = `${viewport.width}px`
        textLayerDiv.style.height = `${viewport.height}px`

        // pdf.js's built-in span CSS reads --total-scale-factor for font-size.
        // --scale-factor is kept too since older internals/templates may still use it.
        textLayerDiv.style.setProperty("--scale-factor", String(scale))
        textLayerDiv.style.setProperty("--total-scale-factor", String(scale))

        applyFontFamilies(textLayerDiv, textContent)

        wrapper.appendChild(canvas)
        wrapper.appendChild(textLayerDiv)
        container.appendChild(wrapper)
    }
}

// Match each rendered span back to its PDF.js text item and apply
// the item's real font, falling back to the generic serif/sans-serif/
// monospace guess pdf.js derives from the font descriptor flags.
function applyFontFamilies(
    textLayerDiv: HTMLDivElement,
    textContent: Awaited<ReturnType<any>>
) {
    const items = textContent.items.filter(
        (it: any) => typeof it.str === "string"
    )
    const spans = textLayerDiv.querySelectorAll("span")

    spans.forEach((span, i) => {
        const item = items[i]
        if (!item) return

        const style = textContent.styles?.[item.fontName]
        const fallback = style?.fontFamily || "sans-serif"

            // item.fontName is the internal alias (e.g. "g_d0_f1"). If the
            // font was embedded, pdf.js already registered an @font-face
            // for this exact name while rendering the canvas, so this
            // gives a pixel-accurate match. If not embedded, it silently
            // falls through to the generic fallback.
            ; (span as HTMLElement).style.fontFamily = `"${item.fontName}", ${fallback}`
    })
}