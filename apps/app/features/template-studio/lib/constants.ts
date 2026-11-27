export const HISTORY_LIMIT = 50
export const HISTORY_COALESCE_MS = 1000
export const AUTOSAVE_DELAY_MS = 800
export const THUMBNAIL_MULTIPLIER = 0.15
export const THUMBNAIL_MIN_INTERVAL_MS = 4000

export const ZOOM_MIN = 0.1
export const ZOOM_MAX = 4
export const ZOOM_STEP = 1.2
export const FIT_PADDING_PX = 48

export const DUPLICATE_OFFSET_MM = 5
export const NUDGE_STEP_MM = 1
export const NUDGE_SHIFT_STEP_MM = 10

export const MAX_SVG_BYTES = 5 * 1024 * 1024
export const MAX_SVG_NODES = 20_000
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const MAX_FONT_BYTES = 2 * 1024 * 1024
export const MAX_JSON_BYTES = 50 * 1024 * 1024
export const MAX_OBJECTS = 1000

export const MAX_STUDIO_CONTENT_BYTES = 2 * 1024 * 1024
export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024
export const MAX_FONT_UPLOAD_BYTES = 2 * 1024 * 1024
export const MAX_THUMBNAIL_UPLOAD_BYTES = 1024 * 1024
export const KEEPALIVE_CONTENT_BYTES = 60 * 1024

export const IMAGE_DOWNSCALE_BYTES = 1.5 * 1024 * 1024
export const IMAGE_MAX_DIMENSION = 4096
export const IMAGE_WEBP_QUALITY = 0.9

export const DRAFT_STORAGE_CAP_BYTES = 25 * 1024 * 1024

export const DRAFT_STORE_DB = "racetify-template-studio"
export const DRAFT_STORE_NAME = "drafts"

export const DEFAULT_TEMPLATE_FILE_NAME = "racetify-template"

export { SYSTEM_FONT_FAMILIES } from "@/lib/fonts"
