"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  Banknote,
  Coins,
  Loader2,
  Receipt,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import { ordersApi } from "@/lib/api-client";
import { formatCOP, formatLongDate, todayISO } from "@/lib/format";
import { cn } from "@/lib/utils";

import { SalesReportResponse } from "@/types";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

type RangeType = "today" | "date" | "range";

const RANGE_OPTIONS: { value: RangeType; label: string }[] = [
  { value: "today", label: "Hoy" },
  { value: "date", label: "Fecha" },
  { value: "range", label: "Rango" },
];

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums">
        {value}
      </p>
    </div>
  );
}

export default function SalesPage() {
  const [report, setReport] = useState<SalesReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const [rangeType, setRangeType] = useState<RangeType>("today");
  const [dateInput, setDateInput] = useState(() => todayISO());
  const [fromInput, setFromInput] = useState(() => todayISO());
  const [toInput, setToInput] = useState(() => todayISO());

  // Descarta respuestas viejas si el usuario cambia el filtro rápido.
  const requestRef = useRef(0);

  const rangeInvalid = rangeType === "range" && fromInput > toInput;

  const loadReport = useCallback(async () => {
    if (rangeInvalid) return;

    const id = ++requestRef.current;
    setLoading(true);
    setFailed(false);

    try {
      const r =
        rangeType === "today"
          ? await ordersApi.reportToday()
          : rangeType === "date"
            ? await ordersApi.reportByDate(dateInput)
            : await ordersApi.reportByRange(fromInput, toInput);

      if (id === requestRef.current) setReport(r);
    } catch (e) {
      console.error(e);
      if (id === requestRef.current) setFailed(true);
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, [rangeType, dateInput, fromInput, toInput, rangeInvalid]);

  // Carga automática al cambiar cualquier filtro
  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const subtitle =
    rangeType === "today"
      ? `Hoy, ${formatLongDate(todayISO())}`
      : rangeType === "date"
        ? formatLongDate(dateInput)
        : `Del ${formatLongDate(fromInput)} al ${formatLongDate(toInput)}`;

  const avgTicket =
    report && report.TotalSales > 0
      ? Math.round(report.TotalRevenue / report.TotalSales)
      : 0;

  const products = report?.ProductsSold ?? [];
  const maxRevenue = Math.max(...products.map((p) => p.TotalRevenue), 1);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* HEADER */}
      <div className="flex flex-col gap-4 border-b bg-background px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            Resumen de ventas
          </h2>
          <p className="text-sm text-muted-foreground first-letter:uppercase">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Periodo"
            className="inline-flex rounded-lg bg-muted p-1"
          >
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={rangeType === opt.value}
                onClick={() => setRangeType(opt.value)}
                className={cn(
                  "h-9 rounded-md px-4 text-sm font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  rangeType === opt.value
                    ? "bg-background shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {rangeType === "date" && (
            <Input
              type="date"
              value={dateInput}
              max={todayISO()}
              onChange={(e) => e.target.value && setDateInput(e.target.value)}
              aria-label="Fecha"
              className="h-10 w-full sm:w-40"
            />
          )}

          {rangeType === "range" && (
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <Input
                type="date"
                value={fromInput}
                max={toInput}
                onChange={(e) => e.target.value && setFromInput(e.target.value)}
                aria-label="Desde"
                className="h-10 sm:w-40"
              />
              <span className="text-sm text-muted-foreground">a</span>
              <Input
                type="date"
                value={toInput}
                min={fromInput}
                max={todayISO()}
                onChange={(e) => e.target.value && setToInput(e.target.value)}
                aria-label="Hasta"
                className="h-10 sm:w-40"
              />
            </div>
          )}

          <Button
            variant="outline"
            size="icon"
            className="ml-auto h-10 w-10 lg:ml-0"
            onClick={loadReport}
            disabled={loading || rangeInvalid}
            aria-label="Actualizar reporte"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* CONTENT */}
      <ScrollArea className="min-h-0 flex-1">
        <div className="mx-auto max-w-5xl p-4 sm:p-6">
          {rangeInvalid ? (
            <div className="py-20 text-center">
              <p className="text-sm font-medium">El rango no es válido</p>
              <p className="text-sm text-muted-foreground">
                La fecha inicial debe ser anterior a la final.
              </p>
            </div>
          ) : loading && !report ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="col-span-2 h-28 animate-pulse rounded-2xl bg-muted" />
                <div className="h-28 animate-pulse rounded-2xl bg-muted" />
                <div className="h-28 animate-pulse rounded-2xl bg-muted" />
              </div>
              <div className="h-64 animate-pulse rounded-2xl bg-muted" />
            </div>
          ) : failed && !report ? (
            <div className="flex flex-col items-center gap-3 py-20 text-center">
              <div>
                <p className="text-sm font-medium">
                  No se pudo cargar el reporte
                </p>
                <p className="text-sm text-muted-foreground">
                  Revisa tu conexión e inténtalo de nuevo.
                </p>
              </div>
              <Button variant="outline" onClick={loadReport}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Reintentar
              </Button>
            </div>
          ) : report ? (
            <div
              className={cn(
                "space-y-6 transition-opacity",
                loading && "opacity-60",
              )}
            >
              {/* STATS */}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="col-span-2 rounded-2xl bg-primary p-5 text-primary-foreground shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-sm opacity-80">Ingresos</p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-foreground/15">
                      <Banknote className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
                    {formatCOP(report.TotalRevenue)}
                  </p>
                </div>

                <StatCard
                  label="Ventas"
                  value={String(report.TotalSales)}
                  icon={Receipt}
                />
                <StatCard
                  label="Ticket promedio"
                  value={formatCOP(avgTicket)}
                  icon={Coins}
                />
              </div>

              {/* PRODUCTS */}
              {products.length > 0 ? (
                <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
                  <div className="flex items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                      <h3 className="text-sm font-semibold">
                        Productos vendidos
                      </h3>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {products.length}{" "}
                      {products.length === 1 ? "producto" : "productos"}
                    </p>
                  </div>

                  <ol className="divide-y">
                    {products.map((p, i) => (
                      <li key={p.ProductId} className="px-4 py-3">
                        <div className="flex items-baseline justify-between gap-3">
                          <div className="flex min-w-0 items-baseline gap-3">
                            <span className="w-5 text-sm tabular-nums text-muted-foreground">
                              {i + 1}
                            </span>
                            <p className="truncate text-sm font-medium">
                              {p.ProductName}
                            </p>
                          </div>
                          <p className="shrink-0 text-sm font-semibold tabular-nums">
                            {formatCOP(p.TotalRevenue)}
                          </p>
                        </div>

                        <div className="mt-2 flex items-center gap-3 pl-8">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{
                                width: `${(p.TotalRevenue / maxRevenue) * 100}%`,
                              }}
                            />
                          </div>
                          <p className="shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                            {p.QuantitySold} vendidos
                            {report.TotalRevenue > 0 && (
                              <span className="ml-2 inline-block w-9 font-medium text-foreground">
                                {Math.round(
                                  (p.TotalRevenue / report.TotalRevenue) * 100,
                                )}
                                %
                              </span>
                            )}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                    <ShoppingBag className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium">
                    Sin ventas en este periodo
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Cambia la fecha para ver otro día.
                  </p>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </ScrollArea>
    </div>
  );
}
