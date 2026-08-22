const OFFICE_DOCUMENT_EXTENSIONS = new Set([
  "doc", "docx", "xls", "xlsx", "ppt", "pptx",
]);

/**
 * Returns a browser-viewable URL. Browsers can render PDFs and images directly,
 * while Microsoft Office documents need the Office web viewer instead of a
 * direct file URL (which the browser treats as a download).
 */
export function getDocumentPreviewUrl(documentUrl: string, fileName = ""): string {
  const extension = fileName.split(".").pop()?.toLowerCase() || "";

  if (OFFICE_DOCUMENT_EXTENSIONS.has(extension) && documentUrl.startsWith("http")) {
    return `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(documentUrl)}`;
  }

  return documentUrl;
}
