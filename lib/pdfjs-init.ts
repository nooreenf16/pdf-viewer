// lib/pdfjs-init.ts
import * as pdfjsLib from "pdfjs-dist"

// Point to the worker bundled by Plasmo/webpack
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString()

export { pdfjsLib }