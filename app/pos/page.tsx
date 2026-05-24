"use client";

import { useEffect, useState, useCallback, useRef } from "react";

import {
  Minus,
  Plus,
  Trash2,
  ShoppingCart,
  CreditCard,
  Loader2,
  Printer,
  Search,
  X,
  StickyNote,
} from "lucide-react";

import { productsApi, ordersApi, categoriesApi } from "@/lib/api-client";
import { printComanda, printFactura } from "@/lib/print-utils";
import { useAuthStore } from "@/lib/auth-store";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

import { cn } from "@/lib/utils";

import {
  CategoryResponse,
  ProductResponse,
  SaleResponse,
  SaleDetailResponse,
} from "@/types";

export default function PosPage() {
  const { user } = useAuthStore();

  // DATA
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [filtered, setFiltered] = useState<ProductResponse[]>([]);

  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  // ORDER
  const [currentOrder, setCurrentOrder] = useState<SaleResponse | null>(null);
  // Ref to always access the latest order in async callbacks without stale closures
  const currentOrderRef = useRef<SaleResponse | null>(null);
  useEffect(() => {
    currentOrderRef.current = currentOrder;
  }, [currentOrder]);

  // Queue to serialize product additions and prevent race conditions
  const addQueueRef = useRef<Promise<void>>(Promise.resolve());

  const [isCreating, setIsCreating] = useState(false);
  const [isPaying, setIsPaying] = useState(false);

  const [orderNotes, setOrderNotes] = useState("");

  const [itemNotes, setItemNotes] = useState<Record<number, string>>({});
  const [expandedNoteId, setExpandedNoteId] = useState<number | null>(null);

  const [removingItemId, setRemovingItemId] = useState<number | null>(null);

  // LOAD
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

  // FILTER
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

  const handleAddProduct = (product: ProductResponse) => {
    setIsCreating(true);

    addQueueRef.current = addQueueRef.current
      .then(async () => {
        try {
          const order = currentOrderRef.current;

          if (!order) {
            const newOrder = await ordersApi.create({
              UserId: user!.Id,
              Notes: orderNotes || undefined,
              Items: [{ ProductId: product.Id, Quantity: 1 }],
            });
            setCurrentOrder(newOrder);
          } else {
            const updated = await ordersApi.addItem(order.Id, {
              ProductId: product.Id,
              Quantity: 1,
            });
            setCurrentOrder(updated);
          }
        } catch (e) {
          console.error(e);
        }
      })
      .finally(() => {
        addQueueRef.current.then(() => setIsCreating(false));
      });
  };

  // UPDATE QTY (optimistic local update — no API call needed here unless your backend requires it)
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

  // SAVE NOTE
  const handleSaveItemNote = (detail: SaleDetailResponse) => {
    if (!currentOrder) return;

    const note = (itemNotes[detail.Id] ?? detail.Notes ?? "")
      .trim()
      .toUpperCase();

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
  };

  // REMOVE ITEM
  const handleRemoveItem = async (detailId: number) => {
    if (!currentOrder) return;

    setRemovingItemId(detailId);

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
    } catch (e) {
      console.error(e);
    } finally {
      setRemovingItemId(null);
    }
  };

  // PRINT COMANDA — purely optional, does not affect payment flow
  const handlePrintComanda = () => {
    if (!currentOrder) return;

    const orderWithNotes = {
      ...currentOrder,
      Notes: orderNotes.trim() || currentOrder.Notes,
      Details: currentOrder.Details.map((d) => ({
        ...d,
        Notes: itemNotes[d.Id]?.trim() || d.Notes || undefined,
      })),
    };

    printComanda(orderWithNotes, user?.FullName ?? "");
  };

  // PAY — marks as paid immediately, then optionally prints the receipt
  const handlePay = async () => {
    if (!currentOrder) return;

    setIsPaying(true);

    try {
      // Always mark as paid regardless of whether a comanda was printed
      const paid = await ordersApi.pay(currentOrder.Id);

      // Print the receipt (factura) after payment is confirmed
      printFactura(paid, user?.FullName ?? "");

      // Reset local state
      setCurrentOrder(null);
      setOrderNotes("");
      setItemNotes({});
      setExpandedNoteId(null);
    } catch (e) {
      console.error(e);
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <div className="flex h-full">
      {/* LEFT */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* HEADER */}
        <div className="border-b px-6 py-4 flex items-center gap-4">
          <div className="flex-1">
            <h1 className="text-base font-semibold">Punto de venta</h1>
          </div>

          <div className="relative w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />

            <Input
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Buscar..."
              className="pl-9"
            />

            {search && (
              <button
                onClick={() => handleSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
          </div>

          {isCreating && (
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
          )}
        </div>

        {/* CATEGORIES */}
        <div className="border-b px-6 py-3 flex gap-2 overflow-x-auto">
          <Button
            size="sm"
            variant={selectedCategory === null ? "default" : "outline"}
            onClick={() => handleCategory(null)}
            className="rounded-full"
          >
            Todos
          </Button>

          {categories.map((cat) => (
            <Button
              key={cat.Id}
              size="sm"
              variant={selectedCategory === cat.Id ? "default" : "outline"}
              onClick={() => handleCategory(cat.Id)}
              className="rounded-full"
            >
              {cat.Name}
            </Button>
          ))}
        </div>

        {/* PRODUCTS */}
        <ScrollArea className="flex-1">
          <div className="p-6">
            {filtered.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-sm text-muted-foreground">
                No hay productos
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {filtered.map((product) => {
                  const inOrder = currentOrder?.Details.find(
                    (d) => d.ProductId === product.Id,
                  );

                  return (
                    <button
                      key={product.Id}
                      onClick={() => handleAddProduct(product)}
                      // Do NOT disable during isCreating — the queue handles concurrency
                      className={cn(
                        "border rounded-xl p-4 text-left transition-all hover:border-primary",
                        inOrder && "border-primary",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {product.Name}
                          </p>

                          <p className="text-xs text-muted-foreground mt-1">
                            ${product.Price.toLocaleString("es-CO")}
                          </p>
                        </div>

                        {inOrder && (
                          <span className="text-xs font-medium text-primary">
                            ×{inOrder.Quantity}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* RIGHT */}
      <div className="w-80 border-l bg-background flex flex-col">
        {/* NOTES */}
        <div className="border-b p-4">
          <Input
            value={orderNotes}
            onChange={(e) => setOrderNotes(e.target.value.toUpperCase())}
            placeholder="Nota general..."
          />
        </div>

        {/* ITEMS */}
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-2">
            {!currentOrder || currentOrder.Details.length === 0 ? (
              <div className="h-40 flex flex-col items-center justify-center text-muted-foreground">
                <ShoppingCart className="w-6 h-6 mb-2" />
                <p className="text-sm">Comanda vacía</p>
              </div>
            ) : (
              currentOrder.Details.map((detail) => {
                const isNoteOpen = expandedNoteId === detail.Id;

                return (
                  <div key={detail.Id} className="border rounded-xl p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {detail.ProductName}
                        </p>

                        <p className="text-xs text-muted-foreground mt-1">
                          ${detail.Subtotal.toLocaleString("es-CO")}
                        </p>

                        {detail.Notes && (
                          <p className="text-xs text-muted-foreground mt-2">
                            {detail.Notes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-7 w-7"
                          onClick={() =>
                            setExpandedNoteId(isNoteOpen ? null : detail.Id)
                          }
                        >
                          <StickyNote className="w-3 h-3" />
                        </Button>

                        <Button
                          size="icon"
                          variant="outline"
                          className="h-7 w-7"
                          onClick={() =>
                            handleUpdateQuantity(detail, detail.Quantity - 1)
                          }
                        >
                          <Minus className="w-3 h-3" />
                        </Button>

                        <span className="w-5 text-center text-sm">
                          {detail.Quantity}
                        </span>

                        <Button
                          size="icon"
                          variant="outline"
                          className="h-7 w-7"
                          onClick={() =>
                            handleUpdateQuantity(detail, detail.Quantity + 1)
                          }
                        >
                          <Plus className="w-3 h-3" />
                        </Button>

                        <Button
                          size="icon"
                          className="h-7 w-7"
                          disabled={removingItemId === detail.Id}
                          onClick={() => handleRemoveItem(detail.Id)}
                        >
                          {removingItemId === detail.Id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Trash2 className="w-3 h-3" />
                          )}
                        </Button>
                      </div>
                    </div>

                    {isNoteOpen && (
                      <div className="mt-3 flex gap-2">
                        <Input
                          value={itemNotes[detail.Id] ?? detail.Notes ?? ""}
                          onChange={(e) =>
                            setItemNotes((prev) => ({
                              ...prev,
                              [detail.Id]: e.target.value.toUpperCase(),
                            }))
                          }
                          placeholder="Nota..."
                          className="h-7"
                        />

                        <Button
                          size="sm"
                          onClick={() => handleSaveItemNote(detail)}
                        >
                          OK
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>

        {/* FOOTER */}
        <div className="border-t p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Total</span>

            <span className="text-lg font-semibold">
              ${(currentOrder?.Total ?? 0).toLocaleString("es-CO")}
            </span>
          </div>

          {currentOrder && currentOrder.Details.length > 0 && (
            <Button
              variant="outline"
              onClick={handlePrintComanda}
              className="w-full"
            >
              <Printer className="w-4 h-4 mr-2" />
              Imprimir comanda
            </Button>
          )}

          <Button
            onClick={handlePay}
            disabled={
              !currentOrder || currentOrder.Details.length === 0 || isPaying
            }
            className="w-full"
          >
            {isPaying ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Cobrando...
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4 mr-2" />
                Cobrar
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
