"use client"

import { ApiError, queryKeys, type Schemas } from "@workspace/api-client"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Download,
  FileText,
  LayoutTemplate,
  Loader2,
  Play,
  Printer,
  Ticket,
} from "lucide-react"
import Link from "next/link"
import { useParams } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Progress } from "@workspace/ui/components/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { getBrowserApi } from "@/lib/api/browser"
import { RequirePermission } from "@/lib/auth/require-permission"
import { formatDateTime } from "@/lib/format"

type Job = Schemas["GeneratedDocumentJobDto"]

const PAPER_ITEMS = [
  { value: "a3", label: "A3" },
  { value: "a4", label: "A4" },
]

const PER_SHEET_ITEMS = ["1", "2", "4", "6", "8"].map((value) => ({
  value,
  label: `${value} per sheet`,
}))

function templateLabel(template: Schemas["GeneratorTemplateDto"]): string {
  const studio = template.format === "studio" ? " · Studio" : ""
  return `${template.name} · v${template.version}${studio}`
}

export default function BibGeneratorPage() {
  const params = useParams<{ eventId: string }>()
  const eventId = params.eventId
  const queryClient = useQueryClient()
  const [templateId, setTemplateId] = React.useState("")
  const [raceId, setRaceId] = React.useState("all")
  const [paper, setPaper] = React.useState<"a3" | "a4">("a3")
  const [perSheet, setPerSheet] = React.useState("4")
  const [jobId, setJobId] = React.useState<string | null>(null)
  const [starting, setStarting] = React.useState(false)

  const templates = useQuery({
    queryKey: [...queryKeys.templates(eventId), "bib"],
    queryFn: () =>
      getBrowserApi().request<Schemas["GeneratorTemplateDto"][]>(
        `/v1/events/${eventId}/generator-templates`,
        { query: { scope: "bib" } }
      ),
  })

  const races = useQuery({
    queryKey: queryKeys.eventRaces(eventId),
    queryFn: () =>
      getBrowserApi().request<Schemas["RaceDto"][]>(
        `/v1/events/${eventId}/races`
      ),
  })

  const participants = useQuery({
    queryKey: queryKeys.participants(eventId, {
      status: "confirmed",
      raceId: raceId === "all" ? undefined : raceId,
      limit: 100,
    }),
    queryFn: () =>
      getBrowserApi().requestEnvelope<Schemas["ParticipantRowDto"][]>(
        `/v1/events/${eventId}/participants`,
        {
          query: {
            status: "confirmed",
            raceId: raceId === "all" ? undefined : raceId,
            limit: 100,
          },
        }
      ),
  })

  const jobs = useQuery({
    queryKey: queryKeys.documentJobs(eventId, { type: "bib" }),
    queryFn: () =>
      getBrowserApi().requestEnvelope<Job[]>(
        `/v1/events/${eventId}/generated-documents`,
        { query: { type: "bib", limit: 20 } }
      ),
  })

  const job = useQuery({
    queryKey: [...queryKeys.documentJobs(eventId, { type: "bib" }), jobId],
    queryFn: () =>
      getBrowserApi().request<Job>(
        `/v1/events/${eventId}/generated-documents/${jobId}`
      ),
    enabled: Boolean(jobId),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === "pending" || status === "processing" ? 3000 : false
    },
  })

  const templateRows = templates.data ?? []
  const raceRows = races.data ?? []
  const recipientCount = participants.data?.data.length ?? 0

  React.useEffect(() => {
    if (!templateId && templateRows.length > 0) {
      setTemplateId(templateRows[0]?.id ?? "")
    }
  }, [templateId, templateRows])

  async function generate() {
    if (!templateId) {
      toast.error("Choose a bib template first")
      return
    }
    setStarting(true)
    try {
      const created = await getBrowserApi().request<Job>(
        `/v1/events/${eventId}/generated-documents`,
        {
          method: "POST",
          idempotencyKey: crypto.randomUUID(),
          body: {
            templateId,
            type: "bib",
            recipientFilter: {
              status: "confirmed",
              raceId: raceId === "all" ? undefined : raceId,
            },
            print: {
              paper,
              perSheet: Number(perSheet),
            },
          } satisfies Schemas["CreateDocumentJobRequest"],
        }
      )
      setJobId(created.id)
      void queryClient.invalidateQueries({
        queryKey: queryKeys.documentJobs(eventId, { type: "bib" }),
      })
      toast.success("Bib generation started")
    } catch (error) {
      const description =
        error instanceof ApiError
          ? (error.issues[0]?.message ??
            error.detail ??
            "Try again or choose another template.")
          : "Try again or choose another template."
      toast.error("Could not start bib generation", { description })
    } finally {
      setStarting(false)
    }
  }

  function download(jobRow: Job) {
    if (!jobRow.output?.downloadUrl) return
    window.location.assign(`/api${jobRow.output.downloadUrl}`)
  }

  async function openPrint(jobRow: Job) {
    if (!jobRow.output?.printAvailable) return

    // Open synchronously so the popup blocker sees a user gesture.
    const tab = window.open("about:blank", "_blank")
    if (!tab) {
      toast.error("Allow pop-ups to open the print PDF")
      return
    }
    tab.opener = null

    try {
      const print = await getBrowserApi().request<
        Schemas["DocumentPrintDto"]
      >(`/v1/events/${eventId}/generated-documents/${jobRow.id}/print`)
      tab.location.replace(print.downloadUrl)
    } catch (error) {
      tab.close()
      const description =
        error instanceof ApiError
          ? (error.issues[0]?.message ?? error.detail ?? "Try again.")
          : "Try again."
      toast.error("Could not open print PDF", { description })
    }
  }

  function changePaper(value: unknown) {
    if (value !== "a3" && value !== "a4") return
    setPaper(value)
    setPerSheet(value === "a4" ? "2" : "4")
  }

  const current = job.data

  return (
    <RequirePermission permission="event:generators:manage">
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Bib generator"
          description="Render printable bibs from a bib template for confirmed participants."
          actions={
            <Button
              variant="outline"
              nativeButton={false}
              render={
                <Link
                  href={`/events/${eventId}/template-studio?scope=bib`}
                />
              }
            >
              <LayoutTemplate />
              Template Studio
            </Button>
          }
        />

        <Card>
          <CardHeader>
            <CardTitle>Generate bibs</CardTitle>
            <CardDescription>
              Choose a template and optionally limit the batch to one race.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {templates.isError ? (
              <Alert variant="destructive">
                <AlertTitle>Could not load templates</AlertTitle>
                <AlertDescription>
                  Create a bib-scoped template before generating.
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                items={templateRows.map((template) => ({
                  value: template.id,
                  label: templateLabel(template),
                }))}
                value={templateId}
                onValueChange={(value) => {
                  if (typeof value === "string") setTemplateId(value)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a template" />
                </SelectTrigger>
                <SelectContent>
                  {templateRows.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {templateLabel(template)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                items={[
                  { value: "all", label: "All races" },
                  ...raceRows.map((race) => ({
                    value: race.id,
                    label: race.name,
                  })),
                ]}
                value={raceId}
                onValueChange={(value) => {
                  if (typeof value === "string") setRaceId(value)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All races" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All races</SelectItem>
                  {raceRows.map((race) => (
                    <SelectItem key={race.id} value={race.id}>
                      {race.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Print paper
                </span>
                <Select
                  items={PAPER_ITEMS}
                  value={paper}
                  onValueChange={changePaper}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="A3" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAPER_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Bibs per sheet
                </span>
                <Select
                  items={PER_SHEET_ITEMS}
                  value={perSheet}
                  onValueChange={(value) => {
                    if (typeof value === "string") setPerSheet(value)
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="4 per sheet" />
                  </SelectTrigger>
                  <SelectContent>
                    {PER_SHEET_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Studio bib templates also generate a print PDF. The layout
              auto-fits the chosen bibs per sheet with no margins or crop marks;
              paper orientation is chosen automatically.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="secondary">
                {participants.isPending
                  ? "Loading participants…"
                  : `${recipientCount} confirmed participants`}
              </Badge>
              <Button
                onClick={() => void generate()}
                disabled={starting || !templateId}
              >
                {starting ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <Play />
                )}
                {starting ? "Starting…" : "Generate bibs"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {current ? (
          <Card>
            <CardHeader>
              <CardTitle>Current job</CardTitle>
              <CardDescription className="font-mono text-xs">
                {current.id}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{current.status}</Badge>
                <Badge variant="outline">
                  {current.progress.processed} / {current.progress.total}
                </Badge>
              </div>
              <Progress
                value={
                  current.progress.total > 0
                    ? (current.progress.processed / current.progress.total) * 100
                    : 0
                }
              />
              {current.error ? (
                <Alert variant="destructive">
                  <AlertTitle>{current.error.code}</AlertTitle>
                  <AlertDescription>{current.error.message}</AlertDescription>
                </Alert>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {current.output?.downloadUrl ? (
                  <Button
                    variant="outline"
                    onClick={() => download(current)}
                  >
                    <Download />
                    Download bibs
                  </Button>
                ) : null}
                {current.output?.printAvailable ? (
                  <Button
                    variant="outline"
                    onClick={() => void openPrint(current)}
                  >
                    <Printer />
                    Open print PDF ({current.output.printPageCount ?? 0}{" "}
                    {(current.output.printPageCount ?? 0) === 1
                      ? "page"
                      : "pages"}
                    )
                  </Button>
                ) : null}
                {current.output?.printAvailable ? (
                  <Badge variant="outline">
                    {(current.output.printPaper ?? "a3").toUpperCase()} ·{" "}
                    {current.output.printPerSheet ?? 0}/sheet
                  </Badge>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Recent batches</CardTitle>
            <CardDescription>Bib jobs for this event.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {jobs.isPending ? (
              <Skeleton className="h-16 w-full rounded-lg" />
            ) : null}
            {(jobs.data?.data ?? []).map((jobRow) => (
              <div
                key={jobRow.id}
                className="flex flex-wrap items-center gap-3 rounded-lg border p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs">{jobRow.id}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(jobRow.createdAt)} ·{" "}
                    {jobRow.progress.succeeded} succeeded,{" "}
                    {jobRow.progress.failed} failed
                    {jobRow.output?.printAvailable
                      ? ` · ${jobRow.output.printPageCount ?? 0} pages · ${(
                          jobRow.output.printPaper ?? "a3"
                        ).toUpperCase()} · ${jobRow.output.printPerSheet ?? 0}/sheet`
                      : ""}
                  </p>
                </div>
                <Badge variant="outline">{jobRow.status}</Badge>
                {jobRow.output?.downloadUrl ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => download(jobRow)}
                  >
                    <Download />
                    Download
                  </Button>
                ) : null}
                {jobRow.output?.printAvailable ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void openPrint(jobRow)}
                  >
                    <Printer />
                    Print
                  </Button>
                ) : null}
              </div>
            ))}
            {!jobs.isPending && (jobs.data?.data.length ?? 0) === 0 ? (
              <EmptyState
                icon={Ticket}
                title="No bib batches yet"
                description="Generated bibs will appear here."
              />
            ) : null}
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground">
          Bib templates are managed through the generator templates API; this
          screen generates a document job from the selected template.
        </p>
      </div>
    </RequirePermission>
  )
}
