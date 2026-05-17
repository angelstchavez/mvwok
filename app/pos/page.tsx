/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState, useCallback } from "react";
import { productsApi, ordersApi, categoriesApi } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import {
  Minus,
  Plus,
  Trash2,
  ShoppingCart,
  CreditCard,
  Loader2,
  CheckCircle2,
  Printer,
  Search,
  X,
  FileText,
  Clock,
  StickyNote,
  ChevronUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/auth-store";
import {
  CategoryResponse,
  ProductResponse,
  SaleResponse,
  SaleDetailResponse,
  SaleSummaryResponse,
} from "@/types";
import { printComanda, printFactura } from "@/lib/print-utils";

type Tab = "nueva" | "pendientes";

export default function PosPage() {
  const { user } = useAuthStore();

  // Data
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [filtered, setFiltered] = useState<ProductResponse[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  // Order state
  const [currentOrder, setCurrentOrder] = useState<SaleResponse | null>(null);
  const [pendingOrders, setPendingOrders] = useState<SaleSummaryResponse[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [paidOrder, setPaidOrder] = useState<SaleResponse | null>(null);
  const [tab, setTab] = useState<Tab>("nueva");
  const [orderNotes, setOrderNotes] = useState("");

  // Per-item note editing: stores { [detailId]: noteText }
  const [itemNotes, setItemNotes] = useState<Record<number, string>>({});
  // Which item has note input expanded
  const [expandedNoteId, setExpandedNoteId] = useState<number | null>(null);

  // Load
  useEffect(() => {
    const load = async () => {
      const [cats, prods] = await Promise.all([
        categoriesApi.getActive(),
        productsApi.getAvailable(),
      ]);
      setCategories(cats);
      setProducts(prods);
      setFiltered(prods);
    };
    load();
  }, []);

  const loadPending = useCallback(async () => {
    const pending = await ordersApi.getPending();
    setPendingOrders(pending);
  }, []);

  useEffect(() => {
    if (tab === "pendientes") loadPending();
  }, [tab, loadPending]);

  // Filter
  const applyFilter = useCallback(
    (catId: number | null, q: string) => {
      let list = products;
      if (catId !== null) {
        const catName = categories.find((c) => c.Id === catId)?.Name;
        list = list.filter((p) => p.CategoryName === catName);
      }
      if (q.trim()) {
        const lower = q.toLowerCase();
        list = list.filter((p) => p.Name.toLowerCase().includes(lower));
      }
      setFiltered(list);
    },
    [products, categories],
  );

  const handleCategory = (id: number | null) => {
    setSelectedCategory(id);
    applyFilter(id, search);
  };

  const handleSearch = (q: string) => {
    setSearch(q);
    applyFilter(selectedCategory, q);
  };

  // Add product
  const handleAddProduct = async (product: ProductResponse) => {
    setIsCreating(true);
    try {
      if (!currentOrder) {
        const order = await ordersApi.create({
          UserId: user!.Id,
          Notes: orderNotes || undefined,
          Items: [{ ProductId: product.Id, Quantity: 1 }],
        });
        setCurrentOrder(order);
      } else {
        const existing = currentOrder.Details.find(
          (d) => d.ProductId === product.Id,
        );
        if (existing) {
          const withQty = await ordersApi.addItem(currentOrder.Id, {
            ProductId: product.Id,
            Quantity: existing.Quantity + 1,
          });
          setCurrentOrder(withQty);
        } else {
          const updated = await ordersApi.addItem(currentOrder.Id, {
            ProductId: product.Id,
            Quantity: 1,
          });
          setCurrentOrder(updated);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsCreating(false);
    }
  };

  // Update quantity
  const handleUpdateQuantity = async (
    detail: SaleDetailResponse,
    qty: number,
  ) => {
    if (!currentOrder) return;
    if (qty <= 0) {
      await handleRemoveItem(detail.Id);
      return;
    }
    setCurrentOrder((prev) =>
      prev
        ? {
            ...prev,
            Details: prev.Details.map((d) =>
              d.Id === detail.Id
                ? { ...d, Quantity: qty, Subtotal: d.UnitPrice * qty }
                : d,
            ),
            Total: prev.Details.reduce(
              (acc, d) =>
                acc + (d.Id === detail.Id ? d.UnitPrice * qty : d.Subtotal),
              0,
            ),
          }
        : prev,
    );
  };

  // Save item note
  const handleSaveItemNote = async (detail: SaleDetailResponse) => {
    if (!currentOrder) return;
    const note = (itemNotes[detail.Id] ?? "").trim().toUpperCase();
    try {
      // Update the detail note via API if your backend supports it
      // e.g.: await ordersApi.updateItemNote(currentOrder.Id, detail.Id, note);
      // For now, optimistically update local state:
      setCurrentOrder((prev) =>
        prev
          ? {
              ...prev,
              Details: prev.Details.map((d) =>
                d.Id === detail.Id ? { ...d, Notes: note } : d,
              ),
            }
          : prev,
      );
      setExpandedNoteId(null);
    } catch (e) {
      console.error(e);
    }
  };

  // Remove item
  const handleRemoveItem = async (detailId: number) => {
    if (!currentOrder) return;
    try {
      const updated = await ordersApi.removeItem(currentOrder.Id, detailId);
      if (updated.Details.length === 0) {
        await ordersApi.cancel(currentOrder.Id);
        setCurrentOrder(null);
      } else {
        setCurrentOrder(updated);
      }
      setItemNotes((prev) => {
        const copy = { ...prev };
        delete copy[detailId];
        return copy;
      });
      if (expandedNoteId === detailId) setExpandedNoteId(null);
    } catch (e) {
      console.error(e);
    }
  };

  // Print comanda — inyecta las notas del frontend en los detalles
  const handlePrintComanda = () => {
    if (!currentOrder) return;
    const orderWithNotes = {
      ...currentOrder,
      Notes: orderNotes.trim() || currentOrder.Notes, // ← inyecta la nota del front
      Details: currentOrder.Details.map((d) => ({
        ...d,
        Notes: itemNotes[d.Id]?.trim() || d.Notes || undefined,
      })),
    };
    printComanda(orderWithNotes, user?.FullName ?? "");
  };

  // Pay
  const handlePay = async (order?: SaleResponse) => {
    const target = order ?? currentOrder;
    if (!target) return;
    setIsPaying(true);
    try {
      const paid = await ordersApi.pay(target.Id);
      printFactura(paid, user?.FullName ?? "");
      if (!order) {
        setPaidOrder(paid);
        setCurrentOrder(null);
        setOrderNotes("");
        setItemNotes({});
        setExpandedNoteId(null);
        setTimeout(() => setPaidOrder(null), 5000);
      } else {
        await loadPending();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsPaying(false);
    }
  };

  // Load pending order detail
  const handleLoadPendingOrder = async (id: number) => {
    try {
      const order = await ordersApi.getById(id);
      setCurrentOrder(order);
      setTab("nueva");
    } catch (e) {
      console.error(e);
    }
  };

  const totalItems =
    currentOrder?.Details.reduce((a, d) => a + d.Quantity, 0) ?? 0;

  return (
    <div className="flex h-full">
      {/* ── Left: Products ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center gap-4">
          <div className="flex-1">
            <h1 className="text-lg font-bold text-white">Punto de Venta</h1>
            <p className="text-xs text-zinc-500">
              Toca un producto para agregarlo a la comanda
            </p>
          </div>
          {/* Search */}
          <div className="relative w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
            <Input
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Buscar producto..."
              className="pl-8 h-8 text-xs bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-600 focus-visible:ring-amber-500"
            />
            {search && (
              <button
                onClick={() => handleSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2"
              >
                <X className="w-3 h-3 text-zinc-500" />
              </button>
            )}
          </div>
          {isCreating && (
            <Loader2 className="w-4 h-4 animate-spin text-amber-400 shrink-0" />
          )}
        </div>

        {/* Categories */}
        <div className="flex gap-2 px-6 py-3 border-b border-zinc-800 overflow-x-auto scrollbar-hide">
          <button
            onClick={() => handleCategory(null)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all",
              selectedCategory === null
                ? "bg-amber-500 text-white"
                : "bg-zinc-800 text-zinc-400 hover:text-white",
            )}
          >
            Todos
          </button>
          {categories.map((cat) => (
            <button
              key={cat.Id}
              onClick={() => handleCategory(cat.Id)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all",
                selectedCategory === cat.Id
                  ? "bg-amber-500 text-white"
                  : "bg-zinc-800 text-zinc-400 hover:text-white",
              )}
            >
              {cat.Name}
            </button>
          ))}
        </div>

        {/* Products grid */}
        <ScrollArea className="flex-1 px-6 py-4">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-center">
              <p className="text-zinc-500 text-sm">
                No se encontraron productos
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {filtered.map((product) => {
                const inOrder = currentOrder?.Details.find(
                  (d) => d.ProductId === product.Id,
                );
                return (
                  <button
                    key={product.Id}
                    onClick={() => handleAddProduct(product)}
                    disabled={isCreating}
                    className={cn(
                      "group relative bg-zinc-900 border rounded-xl p-4 text-left transition-all",
                      inOrder
                        ? "border-amber-500/60 bg-amber-500/5"
                        : "border-zinc-800 hover:border-amber-500/50 hover:bg-zinc-800",
                    )}
                  >
                    {inOrder && (
                      <span className="absolute top-2.5 right-2.5 bg-amber-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                        {inOrder.Quantity}
                      </span>
                    )}
                    <div
                      className={cn(
                        "w-10 h-10 rounded-lg flex items-center justify-center mb-3 transition-colors",
                        inOrder
                          ? "bg-amber-500/20"
                          : "bg-amber-500/10 group-hover:bg-amber-500/20",
                      )}
                    >
                      <ShoppingCart className="w-5 h-5 text-amber-400" />
                    </div>
                    <p className="text-sm font-medium text-white leading-tight">
                      {product.Name}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {product.CategoryName}
                    </p>
                    <p className="text-sm font-bold text-amber-400 mt-2">
                      ${product.Price.toLocaleString("es-CO")}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* ── Right: Order Panel ── */}
      <div className="w-80 flex flex-col bg-zinc-900 border-l border-zinc-800 shrink-0">
        {/* Tabs */}
        <div className="flex border-b border-zinc-800">
          <button
            onClick={() => setTab("nueva")}
            className={cn(
              "flex-1 py-3.5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all",
              tab === "nueva"
                ? "text-amber-400 border-b-2 border-amber-500"
                : "text-zinc-500 hover:text-zinc-300",
            )}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Nueva comanda
          </button>
          <button
            onClick={() => setTab("pendientes")}
            className={cn(
              "flex-1 py-3.5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all",
              tab === "pendientes"
                ? "text-amber-400 border-b-2 border-amber-500"
                : "text-zinc-500 hover:text-zinc-300",
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            Pendientes
            {pendingOrders.length > 0 && (
              <span className="bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {pendingOrders.length}
              </span>
            )}
          </button>
        </div>

        {tab === "nueva" ? (
          <>
            {/* Order header */}
            <div className="px-5 py-3 border-b border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">
                  Comanda
                </span>
                {currentOrder && (
                  <span className="text-xs text-zinc-600">
                    #{currentOrder.Id}
                  </span>
                )}
              </div>
              {totalItems > 0 && (
                <Badge className="bg-amber-500/20 text-amber-400 border-0 text-xs">
                  {totalItems} items
                </Badge>
              )}
            </div>

            {/* Order-level notes */}
            <div className="px-5 py-2.5 border-b border-zinc-800">
              <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block mb-1.5">
                Nota general (mesa, cliente...)
              </label>
              <Input
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value.toUpperCase())}
                placeholder="Ej: MESA 4 · SIN CEBOLLA"
                className="h-7 text-xs bg-zinc-800 border-zinc-700 text-white uppercase placeholder:text-zinc-600 placeholder:normal-case focus-visible:ring-amber-500"
              />
            </div>

            {/* Items */}
            <ScrollArea className="flex-1 px-5 py-3">
              {!currentOrder || currentOrder.Details.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-center">
                  <ShoppingCart className="w-8 h-8 text-zinc-700 mb-2" />
                  <p className="text-zinc-600 text-sm">La comanda está vacía</p>
                  <p className="text-zinc-700 text-xs mt-1">
                    Toca un producto del menú para agregarlo
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {currentOrder.Details.map((detail) => {
                    const isNoteOpen = expandedNoteId === detail.Id;
                    const draftNote =
                      itemNotes[detail.Id] ?? detail.Notes ?? "";
                    const hasNote = !!detail.Notes;

                    return (
                      <div
                        key={detail.Id}
                        className="bg-zinc-800 rounded-xl overflow-hidden"
                      >
                        {/* Main row */}
                        <div className="p-3 flex gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white truncate">
                              {detail.ProductName}
                            </p>
                            <p className="text-xs text-zinc-500 mt-0.5">
                              ${detail.UnitPrice.toLocaleString("es-CO")} c/u
                            </p>
                            {/* Show saved note as pill */}
                            {hasNote && !isNoteOpen && (
                              <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] font-medium text-amber-400 uppercase">
                                <StickyNote className="w-2.5 h-2.5" />
                                {detail.Notes}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-2 shrink-0">
                            <p className="text-sm font-bold text-amber-400">
                              ${detail.Subtotal.toLocaleString("es-CO")}
                            </p>
                            <div className="flex items-center gap-1">
                              {/* Note toggle */}
                              <button
                                onClick={() =>
                                  setExpandedNoteId(
                                    isNoteOpen ? null : detail.Id,
                                  )
                                }
                                title={
                                  isNoteOpen ? "Cerrar nota" : "Agregar nota"
                                }
                                className={cn(
                                  "w-6 h-6 rounded-md flex items-center justify-center transition-colors",
                                  isNoteOpen || hasNote
                                    ? "bg-amber-500/20 text-amber-400"
                                    : "bg-zinc-700 text-zinc-400 hover:bg-zinc-600",
                                )}
                              >
                                {isNoteOpen ? (
                                  <ChevronUp className="w-3 h-3" />
                                ) : (
                                  <StickyNote className="w-3 h-3" />
                                )}
                              </button>
                              <button
                                onClick={() =>
                                  handleUpdateQuantity(
                                    detail,
                                    detail.Quantity - 1,
                                  )
                                }
                                className="w-6 h-6 rounded-md bg-zinc-700 hover:bg-zinc-600 flex items-center justify-center transition-colors"
                              >
                                <Minus className="w-3 h-3 text-white" />
                              </button>
                              <span className="text-xs text-white font-medium w-4 text-center">
                                {detail.Quantity}
                              </span>
                              <button
                                onClick={() =>
                                  handleUpdateQuantity(
                                    detail,
                                    detail.Quantity + 1,
                                  )
                                }
                                className="w-6 h-6 rounded-md bg-zinc-700 hover:bg-zinc-600 flex items-center justify-center transition-colors"
                              >
                                <Plus className="w-3 h-3 text-white" />
                              </button>
                              <button
                                onClick={() => handleRemoveItem(detail.Id)}
                                className="w-6 h-6 rounded-md bg-zinc-700 hover:bg-red-500/20 flex items-center justify-center transition-colors ml-0.5"
                              >
                                <Trash2 className="w-3 h-3 text-zinc-400 hover:text-red-400" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Note input (expandable) */}
                        {isNoteOpen && (
                          <div className="px-3 pb-3 pt-0 border-t border-zinc-700/50">
                            <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block mb-1.5 mt-2">
                              Nota para este ítem
                            </label>
                            <div className="flex gap-2">
                              <Input
                                autoFocus
                                value={draftNote}
                                onChange={(e) =>
                                  setItemNotes((prev) => ({
                                    ...prev,
                                    [detail.Id]: e.target.value.toUpperCase(),
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter")
                                    handleSaveItemNote(detail);
                                  if (e.key === "Escape")
                                    setExpandedNoteId(null);
                                }}
                                placeholder="SIN SAL, EXTRA PICANTE..."
                                className="h-7 text-xs bg-zinc-900 border-zinc-600 text-white uppercase placeholder:text-zinc-600 placeholder:normal-case focus-visible:ring-amber-500 flex-1"
                              />
                              <button
                                onClick={() => handleSaveItemNote(detail)}
                                className="px-3 h-7 rounded-md bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition-colors shrink-0"
                              >
                                OK
                              </button>
                            </div>
                            <p className="text-[10px] text-zinc-600 mt-1">
                              Enter para guardar · Esc para cerrar
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-zinc-800 space-y-3">
              {paidOrder && (
                <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-xl px-3 py-2.5">
                  <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
                  <p className="text-xs text-green-400 font-medium">
                    Venta #{paidOrder.Id} cobrada — $
                    {paidOrder.Total.toLocaleString("es-CO")}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-400">Total</span>
                <span className="text-xl font-bold text-white">
                  ${(currentOrder?.Total ?? 0).toLocaleString("es-CO")}
                </span>
              </div>

              {currentOrder && currentOrder.Details.length > 0 && (
                <Button
                  variant="outline"
                  onClick={handlePrintComanda}
                  className="w-full border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white h-9 text-xs"
                >
                  <Printer className="w-3.5 h-3.5 mr-2" />
                  Imprimir comanda
                </Button>
              )}

              <Button
                onClick={() => handlePay()}
                disabled={
                  !currentOrder || currentOrder.Details.length === 0 || isPaying
                }
                className="w-full bg-amber-500 hover:bg-amber-600 text-white font-semibold h-11 transition-colors disabled:opacity-40"
              >
                {isPaying ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Cobrando...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4 mr-2" />
                    Cobrar y facturar
                  </>
                )}
              </Button>
            </div>
          </>
        ) : (
          /* Pending orders */
          <ScrollArea className="flex-1 px-4 py-3">
            {pendingOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 text-center">
                <Clock className="w-8 h-8 text-zinc-700 mb-2" />
                <p className="text-zinc-600 text-sm">
                  No hay comandas pendientes
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {pendingOrders.map((order) => (
                  <div
                    key={order.Id}
                    className="bg-zinc-800 rounded-xl p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-sm font-semibold text-white">
                          Comanda #{order.Id}
                        </span>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {new Date(order.CreatedAt).toLocaleTimeString(
                            "es-CO",
                            {
                              hour: "2-digit",
                              minute: "2-digit",
                            },
                          )}{" "}
                          · {order.ItemCount} items
                        </p>
                      </div>
                      <span className="text-sm font-bold text-amber-400">
                        ${order.Total.toLocaleString("es-CO")}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleLoadPendingOrder(order.Id)}
                        className="flex-1 h-8 text-xs border-zinc-700 bg-zinc-700 hover:bg-zinc-600 text-zinc-200"
                      >
                        <FileText className="w-3 h-3 mr-1.5" />
                        Ver
                      </Button>
                      <Button
                        size="sm"
                        onClick={async () => {
                          const full = await ordersApi.getById(order.Id);
                          await handlePay(full);
                          if (currentOrder?.Id === order.Id) {
                            setCurrentOrder(null);
                            setOrderNotes("");
                            setItemNotes({});
                            setExpandedNoteId(null);
                          }
                        }}
                        disabled={isPaying}
                        className="flex-1 h-8 text-xs bg-amber-500 hover:bg-amber-600 text-white"
                      >
                        <CreditCard className="w-3 h-3 mr-1.5" />
                        Cobrar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        )}
      </div>
    </div>
  );
}
