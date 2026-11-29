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
import { PageHeader } from "@/components/page-header"
import { getBrowserApi } from "@/lib/api/browser"
import { RequirePermission } from "@/lib/auth/require-permission"
import { formatDateTime } from "@/lib/format"

type JobRow = Schemas["AdminJobRowDto"]
type JobDetail = Schemas["AdminJobDetailDto"]

const statusItems = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Completed" },
  { value: "failed", label: "Failed" },
]

export default function AdminJobsPage() {
  const queryClient = useQueryClient()
  const [status, setStatus] = React.useState("all")
  const [cursor, setCursor] = React.useState<string | undefined>(undefined)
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

  const rows = jobs.data?.data ?? []
  const pagination = jobs.data?.meta.pagination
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

        <div className="flex flex-wrap items-center gap-3">
          <Select
            items={statusItems}
            value={status}
            onValueChange={(value) => {
              if (typeof value === "string") {
                setStatus(value)
                setCursor(undefined)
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
                      <Badge variant="outline">{row.status}</Badge>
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
                    <Badge
                      className="mt-1"
                      variant={
                        job.status === "failed" ? "destructive" : "outline"
                      }
                    >
                      {job.status}
                    </Badge>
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
                  <p className="text-xs text-muted-foreground">Payload keys</p>
                  {job.payloadKeys.length > 0 ? (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {job.payloadKeys.map((key) => (
                        <Badge key={key} variant="secondary">
                          {key}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">
                      No payload keys.
                    </p>
                  )}
                  <p className="mt-2 text-xs text-muted-foreground">
                    Payload values are not exposed by the admin API.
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

        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCursor(pagination?.nextCursor ?? undefined)}
            disabled={!pagination?.hasMore}
          >
            Next
          </Button>
        </div>
      </div>
    </RequirePermission>
  )
}
