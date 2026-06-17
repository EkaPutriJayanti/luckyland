"use client";

import { useMemo } from "react";
import { Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { ExportButtons, StatCard } from "@/components/ui-bits";
import { shortDate } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Order, ProductionStatus, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const COLUMNS: { key: ProductionStatus; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "in_progress", label: "In Progress" },
  { key: "dough_ready", label: "Dough Ready" },
  { key: "decorating", label: "Decorating" },
  { key: "finished", label: "Finished" },
];

// next status options per role
function nextActions(
  status: ProductionStatus,
  role: Role,
): { label: string; to: ProductionStatus }[] {
  const isBaker = role === "baker" || role === "owner" || role === "admin";
  const isDeco = role === "decorator" || role === "owner" || role === "admin";
  const out: { label: string; to: ProductionStatus }[] = [];
  if (status === "pending" && isBaker)
    out.push({ label: "Mulai", to: "in_progress" });
  if (status === "in_progress" && isBaker)
    out.push({ label: "Adonan Siap", to: "dough_ready" });
  if (status === "dough_ready" && isDeco)
    out.push({ label: "Mulai Dekor", to: "decorating" });
  if (status === "decorating" && isDeco)
    out.push({ label: "Selesai", to: "finished" });
  return out;
}

function deadlineTone(deadline: string) {
  const days = Math.ceil(
    (new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
  );
  if (days <= 0) return "text-destructive";
  if (days === 1) return "text-accent-foreground";
  return "text-muted-foreground";
}

function ProductionCard({ order }: { order: Order }) {
  const { user, setProductionStatus } = useStore();
  const role = user!.role;
  const actions = nextActions(order.productionStatus, role);

  return (
    <Card className="gap-0 py-0 shadow-sm">
      <CardContent className="space-y-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {order.customerName}
            </p>
            <p className="truncate text-xs text-muted-foreground">{order.id}</p>
          </div>
          <span
            className={cn(
              "flex items-center gap-1 whitespace-nowrap text-xs font-medium",
              deadlineTone(order.deadline),
            )}
          >
            <Clock className="size-3" />
            {shortDate(order.deadline)}
          </span>
        </div>
        <div className="space-y-1 text-xs text-muted-foreground">
          {order.items.map((it) => (
            <p key={it.productId} className="truncate">
              {it.qty}× {it.name}
            </p>
          ))}
        </div>
        {(order.size || order.theme) && (
          <div className="flex flex-wrap gap-1">
            {order.size && (
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">
                {order.size}
              </span>
            )}
            {order.theme && (
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">
                {order.theme}
              </span>
            )}
          </div>
        )}
        {actions.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {actions.map((a) => (
              <Button
                key={a.to}
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => {
                  setProductionStatus(order.id, a.to);
                  toast.success(`${order.id}: ${a.label}`);
                }}
              >
                {a.label}
              </Button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function ProductionModule() {
  const { orders, user } = useStore();
  const isOwner = user?.role === "owner";

  const tasks = useMemo(
    () =>
      orders
        .filter((o) => o.orderStatus === "verified")
        .sort(
          (a, b) =>
            new Date(a.deadline).getTime() - new Date(b.deadline).getTime(),
        ),
    [orders],
  );

  const counts = useMemo(() => {
    const c: Record<ProductionStatus, number> = {
      pending: 0,
      in_progress: 0,
      dough_ready: 0,
      decorating: 0,
      finished: 0,
    };
    tasks.forEach((t) => (c[t.productionStatus] += 1));
    return c;
  }, [tasks]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {COLUMNS.map((col) => (
            <StatCard
              key={col.key}
              label={col.label}
              value={counts[col.key]}
              tone={col.key === "finished" ? "success" : "primary"}
            />
          ))}
        </div>
        {isOwner && <ExportButtons label="produksi" />}
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        {COLUMNS.map((col) => {
          const items = tasks.filter((t) => t.productionStatus === col.key);
          return (
            <div
              key={col.key}
              className="flex flex-col gap-2 rounded-xl bg-muted/40 p-2"
            >
              <div className="flex items-center justify-between px-1 py-1">
                <StatusBadge status={col.key} />
                <span className="text-xs font-medium text-muted-foreground">
                  {items.length}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {items.length === 0 ? (
                  <p className="px-1 py-4 text-center text-xs text-muted-foreground">
                    Kosong
                  </p>
                ) : (
                  items.map((o) => <ProductionCard key={o.id} order={o} />)
                )}
              </div>
            </div>
          );
        })}
      </div>

      {isOwner && (
        <Card>
          <CardHeader>
            <CardTitle>Performa Produksi</CardTitle>
            <CardDescription>
              Antrian diurutkan otomatis berdasarkan deadline terdekat
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-xs text-muted-foreground">Total Antrian</p>
              <p className="font-heading text-lg font-bold">{tasks.length}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Selesai</p>
              <p className="font-heading text-lg font-bold">
                {counts.finished}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Dalam Proses</p>
              <p className="font-heading text-lg font-bold">
                {tasks.length - counts.finished - counts.pending}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Belum Dikerjakan</p>
              <p className="font-heading text-lg font-bold">{counts.pending}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
