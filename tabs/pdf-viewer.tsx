// // tabs/pdf-viewer.tsx
import { useEffect, useState } from "react"
import "react-pdf/dist/Page/TextLayer.css"
import "react-pdf/dist/Page/AnnotationLayer.css"

import "~lib/pdfjs-init"

import { PDFViewer } from "~components/PdfViewer"

export default function PDFViewerPage() {
    const [pdfUrl, setPdfUrl] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)

    console.log("PDF Viewer page loaded")

    useEffect(() => {
        const params = new URLSearchParams(window.location.search)
        const raw = params.get("file") ?? params.get("pdf")

        if (!raw) {
            setError("No PDF URL provided.")
            return
        }

        setPdfUrl(decodeURIComponent(raw))
    }, [])

    if (error) return <div style={{ padding: 24, color: "red" }}>{error}</div>
    if (!pdfUrl) return <div style={{ padding: 24 }}>Loading…</div>

    return <PDFViewer url={pdfUrl} />
}
