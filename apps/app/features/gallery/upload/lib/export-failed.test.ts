import { describe, expect, it } from "vitest"

import { buildFailedCsv } from "./build-failed-csv"
import type { UploadItem } from "./types"

function item(overrides: Partial<UploadItem> = {}): UploadItem {
  return {
    clientId: "client-1",
    seq: 1,
    file: null,
    relativePath: null,
    displayName: "photo.jpg",
    declaredName: "photo.jpg",
    declaredMime: "image/jpeg",
    originalSize: 100,
    declaredSize: 90,
    body: null,
    width: null,
    height: null,
    resized: false,
    converted: false,
    exifPreserved: null,
    warning: null,
    status: "failed",
    progress: 0,
    batchId: null,
    serverFileId: null,
    uploadUrl: null,
    uploadHeaders: null,
    presignExpiresAt: null,
    etag: null,
    attempts: 2,
    error: null,
    ...overrides,
  }
}

describe("buildFailedCsv", () => {
  it("writes the error stage, message, and retryable flag for failed rows", () => {
    const csv = buildFailedCsv([
      item({
        error: {
          stage: "create",
          message: "The upload batch could not be started.",
          retryable: true,
        },
      }),
    ])

    expect(csv).toContain(
      "error_stage,error_message,retryable,attempts,server_file_id"
    )
    expect(csv).toContain(
      "create,The upload batch could not be started.,true,2,"
    )
  })

  it("skips rows that are not failed", () => {
    const csv = buildFailedCsv([
      item({
        status: "ready",
        error: { stage: "create", message: "not exported", retryable: true },
      }),
    ])

    expect(csv.split("\r\n")).toHaveLength(1)
  })
})
