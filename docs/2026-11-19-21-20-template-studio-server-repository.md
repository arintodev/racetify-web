# Template Studio — Server Repository

> **Status:** Implemented
> **Date:** 2026-11-19
> **Related:** [Frontend implementation](./2026-11-13-02-12-template-studio-frontend-implementation.md) ·
> [API server persistence](../../racetify-api/docs/2026-11-19-21-00-template-studio-server-persistence.md)

The studio now saves through the API. The editor document, Fabric engine, placeholder engine, and
JSON export/import are unchanged; a new `ApiTemplateRepository` converts between the editor
document (data URLs) and the server wire format (asset references).

---

## 1. Repository selection

`repository/index.ts` defaults to `apiTemplateRepository` with `kind: "api"`. The IndexedDB and
in-memory implementations remain behind `NEXT_PUBLIC_TEMPLATE_STUDIO_LOCAL=1` for development and
for revisiting drafts created before server storage. There is no silent fallback: an API failure
surfaces an error instead of creating split-brain drafts.

Existing IndexedDB drafts are **not migrated**. Export any local template you need before switching;
`NEXT_PUBLIC_TEMPLATE_STUDIO_LOCAL=1` still exposes them.

## 2. Hydrate / dehydrate

`repository/studio-content.ts`:

- `dehydrateDocument` strips `dataUrl` from image/font assets and keeps their IDs and metadata.
- `serializeStudioContent` enforces the 2 MiB content limit before a request is sent.
- `hydrateDocument` fetches each signed asset URL, converts the bytes to a data URL, and reconstructs
  the normal `TemplateDocument`. The loader then registers the fonts with FontFace before mounting
  Fabric.
- `parseStudioContent` rejects corrupt or unsupported content with a readable error.

The server wire document and the editor document deliberately remain separate types so the editor
does not need to understand object-storage references.

## 3. API repository behaviour

`repository/api-repository.ts`:

- **list** uses `GET /generator-templates/summaries?format=studio`, so the library never downloads
  template JSON. Summaries include the signed WebP `thumbnailUrl`.
- **get** uses the detail endpoint; `404` maps to `null`. Assets are hydrated in parallel and their
  IDs are cached so subsequent saves do not re-upload them.
- **create** posts the full document when it has no assets. When it does (import or duplicate), it
  creates an empty skeleton, uploads every image/font (presign → PUT → complete), then patches the
  full content; the skeleton is deleted if the patch fails. Navigation uses the server-assigned ID.
- **save** serializes the document, uploads any unseen assets, patches name/content/dimensions, then
  deletes assets that are no longer referenced (best effort). The WebP thumbnail upload is
  best-effort and never fails the content save. Saves are last-write-wins.
- **delete** maps `409 template_in_use` to a friendly message.
- **duplicate** is `get` + `create`; assets re-upload under the new template. A server-side copy
  endpoint is a future optimization.
- Local JSON export still contains data URLs; importing such a file re-uploads its assets.

## 4. Asset uploads

- Images: PNG/JPEG/WebP up to 5 MiB. Fonts: WOFF2/WOFF/TTF/OTF up to 2 MiB.
- The presigned PUT uses `uploadToPresignedUrl` and carries no API credentials.
- Font uploads record the family name; the backend resolves the font file's internal family for
  server rendering.
- WOFF/WOFF2 fonts render in the editor. Only TTF/OTF render in generated bibs; the upload dialog
  states this.

## 5. Autosave

`hooks/use-autosave.ts` keeps the 800 ms debounce and 4 s thumbnail throttle, and adds:

- A drain loop so edits made while a save is in flight are queued instead of dropped.
- Retry with exponential backoff for network, 429, and 5xx failures (up to five attempts), with an
  “Offline — retrying” state and a banner; reconnecting resumes.
- Fatal 4xx failures (except 429) stop retrying and show the server message.
- A flush on unmount, `pagehide`, and `visibilitychange → hidden`. The final small PATCH can use a
  `keepalive` request; new asset uploads cannot be flushed this way.
- The server timestamp becomes `savedAt`; the top bar reads “Saved”, not “Saved locally”.

The store gained `saveError` and the `offline` save state. Browser-storage persistence requests and
the browser-only warning banners were removed from the API path.

## 6. Copy and generation lists

- Library copy now says templates are saved to the event and shared with the team.
- Missing/error states say “Template not found” / “Could not load the template” with a retry action.
- The Bib and Certificates generators only list studio templates.
