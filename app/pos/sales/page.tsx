/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";

import { ordersApi } from "@/lib/api-client";
import { printFactura } from "@/lib/print-utils";
import { useAuthStore } from "@/lib/auth-store";

import { SalesReportResponse, SaleResponse } from "@/types";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  Loader2,
  RefreshCw,
  Printer,
  TrendingUp,
  ShoppingBag,
} from "lucide-react";

import { cn } from "@/lib/utils";

type RangeType = "today" | "date" | "range";

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="border rounded-xl p-4">
      <p className="text-xs text-muted-foreground">{label}</p>

      <p className="text-2xl font-semibold mt-2">{value}</p>
    </div>
  );
}

export default function SalesPage() {
  const { user } = useAuthStore();

  const [report, setReport] = useState<SalesReportResponse | null>(null);

  const [loading, setLoading] = useState(true);

  const [rangeType, setRangeType] = useState<RangeType>("today");

  const [dateInput, setDateInput] = useState(
    new Date().toISOString().split("T")[0],
  );

  const [fromInput, setFromInput] = useState(
    new Date().toISOString().split("T")[0],
  );

  const [toInput, setToInput] = useState(
    new Date().toISOString().split("T")[0],
  );

  const [detailOrder, setDetailOrder] = useState<SaleResponse | null>(null);

  const loadReport = async () => {
    setLoading(true);

    try {
      let r: SalesReportResponse;

      if (rangeType === "today") {
        r = await ordersApi.reportToday();
      } else if (rangeType === "date") {
        r = await ordersApi.reportByDate(dateInput);
      } else {
        r = await ordersApi.reportByRange(fromInput, toInput);
      }

      setReport(r);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, []);

  const avgTicket =
    report && report.TotalSales > 0
      ? report.TotalRevenue / report.TotalSales
      : 0;

  const topProduct = report?.ProductsSold?.[0];

  return (
    <div className="flex flex-col h-full">
      {/* HEADER */}
      <div className="border-b px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold">Ventas</h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* RANGE */}
          <div className="flex gap-1">
            {(["today", "date", "range"] as RangeType[]).map((t) => (
              <Button
                key={t}
                size="sm"
                variant={rangeType === t ? "default" : "outline"}
                onClick={() => setRangeType(t)}
                className="capitalize"
              >
                {t === "today" ? "Hoy" : t === "date" ? "Fecha" : "Rango"}
              </Button>
            ))}
          </div>

          {/* DATE */}
          {rangeType === "date" && (
            <Input
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="w-40"
            />
          )}

          {/* RANGE */}
          {rangeType === "range" && (
            <>
              <Input
                type="date"
                value={fromInput}
                onChange={(e) => setFromInput(e.target.value)}
                className="w-40"
              />

              <Input
                type="date"
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                className="w-40"
              />
            </>
          )}

          {/* REFRESH */}
          <Button size="icon" onClick={loadReport} disabled={loading}>
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      {/* CONTENT */}
      <ScrollArea className="flex-1">
        <div className="p-6">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : !report ? (
            <div className="text-sm text-muted-foreground text-center py-20">
              No se pudo cargar el reporte
            </div>
          ) : (
            <div className="space-y-6 max-w-5xl">
              {/* STATS */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <StatCard
                  label="Ingresos"
                  value={`$${report.TotalRevenue.toLocaleString("es-CO")}`}
                />

                <StatCard label="Ventas" value={String(report.TotalSales)} />

                <StatCard
                  label="Promedio"
                  value={`$${avgTicket.toLocaleString("es-CO", {
                    maximumFractionDigits: 0,
                  })}`}
                />

                <StatCard
                  label="Top producto"
                  value={topProduct?.ProductName ?? "—"}
                />
              </div>

              {/* PRODUCTS */}
              {report.ProductsSold.length > 0 ? (
                <div className="border rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" />

                    <h2 className="text-sm font-medium">Productos vendidos</h2>
                  </div>

                  <div className="divide-y">
                    {report.ProductsSold.map((p) => (
                      <div
                        key={p.ProductId}
                        className="px-4 py-3 flex items-center justify-between"
                      >
                        <div>
                          <p className="text-sm font-medium">{p.ProductName}</p>

                          <p className="text-xs text-muted-foreground mt-1">
                            {p.QuantitySold} vendidos
                          </p>
                        </div>

                        <p className="text-sm font-medium">
                          ${p.TotalRevenue.toLocaleString("es-CO")}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <ShoppingBag className="w-8 h-8 text-muted-foreground mb-3" />

                  <p className="text-sm text-muted-foreground">No hay ventas</p>
                </div>
              )}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* DETAIL MODAL */}
      <Dialog open={!!detailOrder} onOpenChange={() => setDetailOrder(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Venta #{detailOrder?.Id}</DialogTitle>
          </DialogHeader>

          {detailOrder && (
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground space-y-1">
                <p>{new Date(detailOrder.CreatedAt).toLocaleString("es-CO")}</p>

                {detailOrder.Notes && <p>{detailOrder.Notes}</p>}
              </div>

              <div className="border rounded-xl overflow-hidden divide-y">
                {detailOrder.Details.map((d) => (
                  <div
                    key={d.Id}
                    className="px-4 py-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-medium">{d.ProductName}</p>

                      <p className="text-xs text-muted-foreground mt-1">
                        x{d.Quantity}
                      </p>
                    </div>

                    <p className="text-sm font-medium">
                      ${d.Subtotal.toLocaleString("es-CO")}
                    </p>
                  </div>
                ))}

                <div className="px-4 py-3 flex items-center justify-between">
                  <p className="font-medium">Total</p>

                  <p className="font-semibold">
                    ${detailOrder.Total.toLocaleString("es-CO")}
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => printFactura(detailOrder, user?.FullName ?? "")}
              >
                <Printer className="w-4 h-4 mr-2" />
                Reimprimir
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
