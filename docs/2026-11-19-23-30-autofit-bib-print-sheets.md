# Bib Generator — Auto-fit Print UI

> **Status:** Implemented
> **Date:** 2026-11-19
> **Related:** [API print notes](../../racetify-api/docs/2026-11-19-23-30-autofit-bib-print-sheets.md)

Studio bib templates generate a print PDF; no per-bib files or ZIP are produced.

---

## 1. Controls

In the “Generate bibs” card:

- **Print paper:** A3 (default) or A4.
- **Bibs per sheet:** 1, 2, 4, 6, or 8. Defaults: A3 → 4, A4 → 2. Changing the paper resets the
  count to its default; the user can override it before generating.
- The chosen values are sent on every job:

```ts
body: {
  templateId,
  type: "bib",
  recipientFilter: { status: "confirmed", raceId? },
  print: { paper, perSheet },
}
```

- Helper copy explains that the print PDF auto-fits the chosen bibs per sheet, with no margins or
  crop marks and an automatically chosen paper orientation.

Bib jobs require a studio template; SVG/JSON bib templates are rejected with
`422 studio_template_required`.

## 2. Opening the print document

- A completed job exposes `output.printAvailable`, `printPageCount`, `printPaper`, and
  `printPerSheet`.
- “Open print PDF (N pages)” appears on the current job and as a compact “Print” action on every
  recent batch. There is no “Download bibs” action because bib jobs store no archive.
- The action opens a blank tab synchronously (so popup blockers allow it), requests a fresh signed
  URL from `GET /api/v1/events/{eventId}/generated-documents/{id}/print`, and navigates the tab to the
  **absolute** signed URL. The URL is not prefixed with `/api`; signed storage URLs are already
  absolute.
- If the popup is blocked or the request fails, the tab is closed and an error toast is shown.
- The browser’s PDF viewer provides printing and downloading; no `window.print` or print CSS is used.

## 3. Job display

- Current job: print button plus a badge such as `A3 · 4/sheet`.
- Recent batches: metadata gains `· N pages · A3 · 4/sheet`, and the row gets a Print button.
- `print_failed` and `storage_unavailable` surface through the existing job error alert.

## 4. Notes

- The print PDF is 300 DPI raster output composed from the per-bib render. Deep zoom shows the
  raster, which is intentional for print fidelity.
- No margins, gutters, crop marks, or bleed.
- Existing IndexedDB drafts and template saving are unchanged.
- Bib jobs no longer store a ZIP archive; certificate jobs keep the ZIP path.
