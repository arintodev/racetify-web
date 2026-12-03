"use client"

import { queryKeys, type Schemas } from "@workspace/api-client"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ListChecks, RotateCcw } from "lucide-react"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { Skeleton } from "@workspace/ui/components/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { EmptyState } from "@/components/empty-state"
import {
  CursorPagination,
  useCursorPagination,
} from "@/components/cursor-pagination"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { getBrowserApi } from "@/lib/api/browser"
import { RequirePermission } from "@/lib/auth/require-permission"
import { formatDateTime, formatNumber } from "@/lib/format"
import { jobStatuses } from "@/lib/status"

type JobRow = Schemas["AdminJobRowDto"]
type JobDetail = Schemas["AdminJobDetailDto"]
type JobTypeStats = Schemas["AdminJobTypeStatsDto"]

const statusItems = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "completed", label: "Completed" },
  { value: "failed", label: "Failed" },
]

function JobStatusBadge({ status }: { status: string }) {
  const config = jobStatuses[status]
  if (!config) return <Badge variant="outline">{status}</Badge>
  return <StatusBadge label={config.label} tone={config.tone} />
}

export default function AdminJobsPage() {
  const queryClient = useQueryClient()
  const [status, setStatus] = React.useState("all")
  const pager = useCursorPagination()
  const cursor = pager.cursor
  const [selectedId, setSelectedId] = React.useState<string | null>(null)

  const jobs = useQuery({
    queryKey: queryKeys.adminJobs({ status, cursor }),
    queryFn: () =>
      getBrowserApi().requestEnvelope<JobRow[]>("/v1/admin/jobs", {
        query: {
          status: status === "all" ? undefined : status,
          limit: 25,
          cursor,
        },
      }),
  })

  const detail = useQuery({
    queryKey: ["admin", "jobs", "detail", selectedId],
    queryFn: () =>
      getBrowserApi().request<JobDetail>(`/v1/admin/jobs/${selectedId}`),
    enabled: Boolean(selectedId),
    retry: false,
  })

  const typeStats = useQuery({
    queryKey: queryKeys.adminJobStats(),
    queryFn: () =>
      getBrowserApi().request<JobTypeStats[]>("/v1/admin/jobs/stats"),
  })

  const rows = jobs.data?.data ?? []
  const pagination = jobs.data?.meta.pagination
  const typeRows = typeStats.data ?? []
  const job = detail.data

  async function retry(jobId: string) {
    try {
      await getBrowserApi().request(`/v1/admin/jobs/${jobId}/retry`, {
        method: "POST",
      })
      toast.success("Job re-queued")
      void queryClient.invalidateQueries({ queryKey: ["admin", "jobs"] })
    } catch {
      toast.error("Could not retry the job")
    }
  }

  return (
    <RequirePermission permission="system:jobs:view">
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Jobs"
          description="Outbox events and background work across the platform."
        />

        <Card>
          <CardHeader>
            <CardTitle>Jobs by type</CardTitle>
            <CardDescription>
              Outbox volume grouped by event type.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {typeStats.isPending ? (
              <Skeleton className="h-32 w-full rounded-xl" />
            ) : null}
            {typeStats.isError ? (
              <Alert variant="destructive">
                <AlertTitle>Could not load job stats</AlertTitle>
                <AlertDescription>
                  Check your administrator access and connection.
                </AlertDescription>
              </Alert>
            ) : null}
            {!typeStats.isPending &&
            !typeStats.isError &&
            typeRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No jobs have been recorded yet.
              </p>
            ) : null}
            {typeRows.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Pending</TableHead>
                      <TableHead className="text-right">Processing</TableHead>
                      <TableHead className="text-right">Completed</TableHead>
                      <TableHead className="text-right">Failed</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {typeRows.map((row) => (
                      <TableRow key={row.type}>
                        <TableCell className="font-mono text-xs">
                          {row.type}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatNumber(row.pending)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatNumber(row.processing)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatNumber(row.completed)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatNumber(row.failed)}
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums">
                          {formatNumber(row.total)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center gap-3">
          <Select
            items={statusItems}
            value={status}
            onValueChange={(value) => {
              if (typeof value === "string") {
                setStatus(value)
                pager.reset()
              }
            }}
          >
            <SelectTrigger className="w-[170px]" aria-label="Filter by status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              {statusItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">
            {jobs.isPending ? "Loading…" : `${rows.length} on this page`}
          </p>
        </div>

        {jobs.isError ? (
          <Alert variant="destructive">
            <AlertTitle>Could not load jobs</AlertTitle>
            <AlertDescription>
              Check your administrator access and connection.
            </AlertDescription>
          </Alert>
        ) : null}

        {jobs.isPending ? (
          <Skeleton className="h-64 w-full rounded-xl" />
        ) : null}

        {!jobs.isPending && rows.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No jobs match this filter"
            description="Choose a different status."
          />
        ) : null}

        {rows.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Job</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Attempts</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Error</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <p className="font-mono text-xs">{row.type}</p>
                      <p className="text-xs text-muted-foreground">{row.id}</p>
                    </TableCell>
                    <TableCell>
                      <JobStatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {row.attempts}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDateTime(row.createdAt)}
                    </TableCell>
                    <TableCell className="max-w-64 truncate text-xs text-muted-foreground">
                      {row.error?.message ?? "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedId(row.id)}
                        >
                          View
                        </Button>
                        {row.status === "failed" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void retry(row.id)}
                          >
                            <RotateCcw />
                            Retry
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : null}

        <Sheet
          open={Boolean(selectedId)}
          onOpenChange={(open) => {
            if (!open) setSelectedId(null)
          }}
        >
          <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
            <SheetHeader>
              <SheetTitle>Job</SheetTitle>
              <SheetDescription>
                {job?.type ?? "Loading job detail…"}
              </SheetDescription>
            </SheetHeader>
            {detail.isPending ? (
              <div className="px-4">
                <Skeleton className="h-40 w-full rounded-xl" />
              </div>
            ) : null}
            {detail.isError ? (
              <div className="px-4">
                <Alert variant="destructive">
                  <AlertTitle>Could not load this job</AlertTitle>
                  <AlertDescription>Check your connection.</AlertDescription>
                </Alert>
              </div>
            ) : null}
            {job ? (
              <div className="flex flex-col gap-4 px-4 pb-6 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Status</p>
                    <div className="mt-1">
                      <JobStatusBadge status={job.status} />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Attempts</p>
                    <p className="mt-1 tabular-nums">{job.attempts}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Created</p>
                    <p className="mt-1">{formatDateTime(job.createdAt)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Available</p>
                    <p className="mt-1">{formatDateTime(job.availableAt)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Started</p>
                    <p className="mt-1">
                      {job.startedAt ? formatDateTime(job.startedAt) : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Completed</p>
                    <p className="mt-1">
                      {job.completedAt ? formatDateTime(job.completedAt) : "—"}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-muted-foreground">Scope</p>
                    <p className="mt-1 font-mono text-xs">
                      {job.scope.orgId ?? job.scope.eventId ?? "Platform"}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-muted-foreground">Job ID</p>
                    <p className="mt-1 font-mono text-xs break-all">{job.id}</p>
                  </div>
                </div>

                {job.error ? (
                  <div>
                    <p className="text-xs text-muted-foreground">Error</p>
                    <div className="mt-1 rounded-lg border border-destructive/40 bg-destructive/5 p-3">
                      <p className="font-mono text-xs text-destructive">
                        {job.error.code}
                      </p>
                      <p className="mt-1 text-xs break-all">
                        {job.error.message}
                      </p>
                    </div>
                  </div>
                ) : null}

                <div>
                  <p className="text-xs text-muted-foreground">Payload</p>
                  <pre className="mt-1 max-h-96 overflow-auto rounded-lg border bg-muted/40 p-3 text-xs">
                    {JSON.stringify(job.payload, null, 2)}
                  </pre>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Sensitive keys are masked.
                  </p>
                </div>

                {job.status === "failed" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="self-start"
                    onClick={() => void retry(job.id)}
                  >
                    <RotateCcw />
                    Retry job
                  </Button>
                ) : null}
              </div>
            ) : null}
          </SheetContent>
        </Sheet>

        <CursorPagination
          page={pager.page}
          hasMore={Boolean(pagination?.hasMore)}
          canGoPrevious={pager.canGoPrevious}
          onPrevious={pager.previous}
          onNext={() => pager.next(pagination?.nextCursor)}
        />
      </div>
    </RequirePermission>
  )
}
