/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import { ordersApi } from "@/lib/api-client";
import { SalesReportResponse, SaleResponse } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  TrendingUp,
  ShoppingBag,
  Loader2,
  Calendar,
  RefreshCw,
  Printer,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { printFactura } from "@/lib/print-utils";
import { useAuthStore } from "@/lib/auth-store";

type RangeType = "today" | "date" | "range";

function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl p-4 border",
        accent
          ? "bg-amber-500/10 border-amber-500/20"
          : "bg-zinc-900 border-zinc-800",
      )}
    >
      <p className="text-xs text-zinc-500">{label}</p>
      <p
        className={cn(
          "text-2xl font-bold mt-1",
          accent ? "text-amber-400" : "text-white",
        )}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-zinc-600 mt-0.5">{sub}</p>}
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

  // Order detail modal
  const [detailOrder, setDetailOrder] = useState<SaleResponse | null>(null);

  const loadReport = async () => {
    setLoading(true);
    try {
      let r: SalesReportResponse;
      if (rangeType === "today") r = await ordersApi.reportToday();
      else if (rangeType === "date")
        r = await ordersApi.reportByDate(dateInput);
      else r = await ordersApi.reportByRange(fromInput, toInput);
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
      {/* Header */}
      <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-lg font-bold text-white">Ventas & Reportes</h1>
          <p className="text-xs text-zinc-500">
            Historial y análisis de ventas
          </p>
        </div>

        {/* Range selector */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex rounded-lg bg-zinc-800 p-0.5">
            {(["today", "date", "range"] as RangeType[]).map((t) => (
              <button
                key={t}
                onClick={() => setRangeType(t)}
                className={cn(
                  "px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                  rangeType === t
                    ? "bg-zinc-700 text-white"
                    : "text-zinc-500 hover:text-zinc-300",
                )}
              >
                {t === "today" ? "Hoy" : t === "date" ? "Fecha" : "Rango"}
              </button>
            ))}
          </div>

          {rangeType === "date" && (
            <Input
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="h-8 text-xs w-36 bg-zinc-800 border-zinc-700 text-zinc-300 focus-visible:ring-amber-500"
            />
          )}
          {rangeType === "range" && (
            <>
              <Input
                type="date"
                value={fromInput}
                onChange={(e) => setFromInput(e.target.value)}
                className="h-8 text-xs w-36 bg-zinc-800 border-zinc-700 text-zinc-300 focus-visible:ring-amber-500"
              />
              <span className="text-zinc-600 text-xs">—</span>
              <Input
                type="date"
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                className="h-8 text-xs w-36 bg-zinc-800 border-zinc-700 text-zinc-300 focus-visible:ring-amber-500"
              />
            </>
          )}

          <Button
            onClick={loadReport}
            disabled={loading}
            size="sm"
            className="h-8 bg-amber-500 hover:bg-amber-600 text-white text-xs"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1 px-6 py-5">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
          </div>
        ) : !report ? (
          <p className="text-zinc-500 text-sm text-center py-20">
            No se pudo cargar el reporte.
          </p>
        ) : (
          <div className="space-y-6 max-w-4xl">
            {/* Period label */}
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {new Date(report.From).toLocaleDateString("es-CO")}
                {report.From !== report.To &&
                  ` — ${new Date(report.To).toLocaleDateString("es-CO")}`}
              </span>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard
                label="Total ingresos"
                value={`$${report.TotalRevenue.toLocaleString("es-CO")}`}
                accent
              />
              <StatCard
                label="Ventas realizadas"
                value={String(report.TotalSales)}
                sub="pedidos cobrados"
              />
              <StatCard
                label="Ticket promedio"
                value={`$${avgTicket.toLocaleString("es-CO", { maximumFractionDigits: 0 })}`}
              />
              <StatCard
                label="Producto estrella"
                value={topProduct?.ProductName ?? "—"}
                sub={
                  topProduct ? `${topProduct.QuantitySold} unidades` : undefined
                }
              />
            </div>

            {/* Products table */}
            {report.ProductsSold.length > 0 && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-amber-400" />
                  <h2 className="text-sm font-semibold text-white">
                    Productos vendidos
                  </h2>
                </div>
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-zinc-800">
                      <th className="text-left px-5 py-2.5 text-xs text-zinc-500 font-medium">
                        #
                      </th>
                      <th className="text-left px-4 py-2.5 text-xs text-zinc-500 font-medium">
                        Producto
                      </th>
                      <th className="text-right px-4 py-2.5 text-xs text-zinc-500 font-medium">
                        Cantidad
                      </th>
                      <th className="text-right px-5 py-2.5 text-xs text-zinc-500 font-medium">
                        Ingresos
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.ProductsSold.map((p, i) => (
                      <tr
                        key={p.ProductId}
                        className="border-b border-zinc-800/50"
                      >
                        <td className="px-5 py-3 text-xs text-zinc-600">
                          {i + 1}
                        </td>
                        <td className="px-4 py-3 text-sm text-white">
                          {p.ProductName}
                        </td>
                        <td className="px-4 py-3 text-sm text-right">
                          <Badge className="bg-zinc-800 text-zinc-300 border-0 text-xs">
                            {p.QuantitySold} uds.
                          </Badge>
                        </td>
                        <td className="px-5 py-3 text-sm font-semibold text-amber-400 text-right">
                          ${p.TotalRevenue.toLocaleString("es-CO")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {report.TotalSales === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <ShoppingBag className="w-10 h-10 text-zinc-700 mb-3" />
                <p className="text-zinc-500 text-sm">
                  No hay ventas en este período
                </p>
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      {/* Order detail modal */}
      <Dialog open={!!detailOrder} onOpenChange={() => setDetailOrder(null)}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              Venta #{detailOrder?.Id}
              <Badge
                className={cn(
                  "text-xs border-0",
                  detailOrder?.Status === "Paid"
                    ? "bg-green-500/10 text-green-400"
                    : "bg-zinc-800 text-zinc-400",
                )}
              >
                {detailOrder?.Status}
              </Badge>
            </DialogTitle>
          </DialogHeader>
          {detailOrder && (
            <div className="space-y-3">
              <div className="text-xs text-zinc-500 space-y-1">
                <div>
                  Creada:{" "}
                  {new Date(detailOrder.CreatedAt).toLocaleString("es-CO")}
                </div>
                {detailOrder.PaidAt && (
                  <div>
                    Cobrada:{" "}
                    {new Date(detailOrder.PaidAt).toLocaleString("es-CO")}
                  </div>
                )}
                {detailOrder.Notes && <div>Nota: {detailOrder.Notes}</div>}
              </div>
              <div className="border border-zinc-800 rounded-lg overflow-hidden">
                {detailOrder.Details.map((d) => (
                  <div
                    key={d.Id}
                    className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800/50"
                  >
                    <div>
                      <span className="text-sm text-white">
                        {d.ProductName}
                      </span>
                      <span className="text-xs text-zinc-600 ml-2">
                        x{d.Quantity}
                      </span>
                    </div>
                    <span className="text-sm text-amber-400 font-medium">
                      ${d.Subtotal.toLocaleString("es-CO")}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-800/30">
                  <span className="text-sm font-semibold text-white">
                    Total
                  </span>
                  <span className="text-base font-bold text-amber-400">
                    ${detailOrder.Total.toLocaleString("es-CO")}
                  </span>
                </div>
              </div>
              <Button
                onClick={() => printFactura(detailOrder, user?.FullName ?? "")}
                variant="outline"
                className="w-full border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              >
                <Printer className="w-4 h-4 mr-2" />
                Reimprimir factura
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
