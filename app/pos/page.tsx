"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  AlertCircle,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  Printer,
  Search,
  ShoppingCart,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";

import { productsApi, ordersApi, categoriesApi } from "@/lib/api-client";
import { printComanda, printFactura } from "@/lib/print-utils";
import { useAuthStore } from "@/lib/auth-store";
import { formatCOP } from "@/lib/format";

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

function CategoryChip({
  active,
  label,
  count,
  onClick,
}: {
  active: boolean;
  label: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "border-primary bg-primary text-primary-foreground shadow-sm"
          : "bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
      )}
    >
      {label}
      <span
        className={cn(
          "text-xs tabular-nums",
          active ? "opacity-75" : "opacity-60",
        )}
      >
        {count}
      </span>
    </button>
  );
}

export default function PosPage() {
  const { user } = useAuthStore();

  // CATALOG
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  // ORDER
  const [currentOrder, setCurrentOrder] = useState<SaleResponse | null>(null);
  // Siempre apunta a la última comanda; evita closures obsoletos en la cola async.
  const currentOrderRef = useRef<SaleResponse | null>(null);
  // Serializa las altas de productos para evitar condiciones de carrera.
  const addQueueRef = useRef<Promise<void>>(Promise.resolve());
  const pendingRef = useRef(0);

  const [isSyncing, setIsSyncing] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [removingItemId, setRemovingItemId] = useState<number | null>(null);

  const [orderNotes, setOrderNotes] = useState("");
  const [itemNotes, setItemNotes] = useState<Record<number, string>>({});
  const [expandedNoteId, setExpandedNoteId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  // UI
  const [error, setError] = useState<string | null>(null);

  // LOAD
  useEffect(() => {
    const load = async () => {
      try {
        const [cats, prods] = await Promise.all([
          categoriesApi.getActive(),
          productsApi.getAvailable(),
        ]);
        setCategories(cats);
        setProducts(prods);
      } catch (e) {
        console.error(e);
        setError("No se pudo cargar el catálogo. Recarga la página.");
      } finally {
        setLoadingCatalog(false);
      }
    };

    load();
  }, []);

  // DERIVED
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const catName =
      selectedCategory !== null
        ? categories.find((c) => c.Id === selectedCategory)?.Name
        : null;

    return products.filter(
      (p) =>
        (catName == null || p.CategoryName === catName) &&
        (!q || p.Name.toLowerCase().includes(q)),
    );
  }, [products, categories, selectedCategory, search]);

  const countByCategory = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) =>
      map.set(p.CategoryName, (map.get(p.CategoryName) ?? 0) + 1),
    );
    return map;
  }, [products]);

  const details = currentOrder?.Details ?? [];
  const hasItems = details.length > 0;
  const itemCount = details.reduce((acc, d) => acc + d.Quantity, 0);
  const total = currentOrder?.Total ?? 0;

  const qtyByProduct = useMemo(() => {
    const map = new Map<number, number>();
    details.forEach((d) => map.set(d.ProductId, d.Quantity));
    return map;
  }, [details]);

  const commitOrder = (order: SaleResponse | null) => {
    currentOrderRef.current = order;
    setCurrentOrder(order);
  };

  // ADD PRODUCT
  const handleAddProduct = (product: ProductResponse) => {
    if (!user) return;

    pendingRef.current += 1;
    setIsSyncing(true);
    setError(null);

    addQueueRef.current = addQueueRef.current.then(async () => {
      try {
        const order = currentOrderRef.current;

        const next = order
          ? await ordersApi.addItem(order.Id, {
              ProductId: product.Id,
              Quantity: 1,
            })
          : await ordersApi.create({
              UserId: user.Id,
              Notes: orderNotes || undefined,
              Items: [{ ProductId: product.Id, Quantity: 1 }],
            });

        commitOrder(next);
      } catch (e) {
        console.error(e);
        setError(`No se pudo agregar "${product.Name}". Inténtalo de nuevo.`);
      } finally {
        pendingRef.current -= 1;
        if (pendingRef.current === 0) setIsSyncing(false);
      }
    });
  };

  // UPDATE QTY (actualización local, igual que antes)
  const handleUpdateQuantity = async (
    detail: SaleDetailResponse,
    qty: number,
  ) => {
    if (!currentOrder) return;

    if (qty <= 0) {
      await handleRemoveItem(detail.Id);
      return;
    }

    const Details = currentOrder.Details.map((d) =>
      d.Id === detail.Id
        ? { ...d, Quantity: qty, Subtotal: d.UnitPrice * qty }
        : d,
    );

    commitOrder({
      ...currentOrder,
      Details,
      Total: Details.reduce((acc, d) => acc + d.Subtotal, 0),
    });
  };

  // ITEM NOTES
  const toggleNote = (detail: SaleDetailResponse) => {
    if (expandedNoteId === detail.Id) {
      setExpandedNoteId(null);
      return;
    }
    setNoteDraft(itemNotes[detail.Id] ?? detail.Notes ?? "");
    setExpandedNoteId(detail.Id);
  };

  const saveNote = (detail: SaleDetailResponse) => {
    setItemNotes((prev) => ({
      ...prev,
      [detail.Id]: noteDraft.trim().toUpperCase(),
    }));
    setExpandedNoteId(null);
  };

  // REMOVE ITEM
  const handleRemoveItem = async (detailId: number) => {
    if (!currentOrder) return;

    setRemovingItemId(detailId);
    setError(null);

    try {
      const updated = await ordersApi.removeItem(currentOrder.Id, detailId);

      if (updated.Details.length === 0) {
        await ordersApi.cancel(currentOrder.Id);
        commitOrder(null);
      } else {
        commitOrder(updated);
      }

      setItemNotes((prev) => {
        const copy = { ...prev };
        delete copy[detailId];
        return copy;
      });
    } catch (e) {
      console.error(e);
      setError("No se pudo quitar el producto. Inténtalo de nuevo.");
    } finally {
      setRemovingItemId(null);
    }
  };

  // PRINT COMANDA (opcional, no afecta el cobro)
  const handlePrintComanda = () => {
    if (!currentOrder) return;

    printComanda(
      {
        ...currentOrder,
        Notes: orderNotes.trim() || currentOrder.Notes,
        Details: currentOrder.Details.map((d) => ({
          ...d,
          Notes: itemNotes[d.Id]?.trim() || d.Notes || undefined,
        })),
      },
      user?.FullName ?? "",
    );
  };

  // PAY
  const handlePay = async () => {
    if (!currentOrder) return;

    setIsPaying(true);
    setError(null);

    try {
      const paid = await ordersApi.pay(currentOrder.Id);
      printFactura(paid, user?.FullName ?? "");

      commitOrder(null);
      setOrderNotes("");
      setItemNotes({});
      setExpandedNoteId(null);
    } catch (e) {
      console.error(e);
      setError("No se pudo registrar el cobro. Revisa la comanda e inténtalo de nuevo.");
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* ───────── CATÁLOGO ───────── */}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex flex-col gap-2 border-b bg-background px-4 py-2.5 sm:px-6 md:flex-row md:items-center md:gap-4">
          <div className="relative md:w-60 md:shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto"
              aria-label="Buscar producto"
              className="h-9 border-transparent bg-muted/50 pl-9 pr-9 focus-visible:bg-background"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              isSyncing && (
                <Loader2
                  aria-label="Guardando"
                  className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground"
                />
              )
            )}
          </div>

          <div className="-mx-4 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <CategoryChip
              active={selectedCategory === null}
              label="Todos"
              count={products.length}
              onClick={() => setSelectedCategory(null)}
            />

            {categories.map((cat) => (
              <CategoryChip
                key={cat.Id}
                active={selectedCategory === cat.Id}
                label={cat.Name}
                count={countByCategory.get(cat.Name) ?? 0}
                onClick={() => setSelectedCategory(cat.Id)}
              />
            ))}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mx-4 mt-3 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive sm:mx-6"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="flex-1">{error}</p>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Cerrar aviso"
              className="rounded p-0.5 hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <ScrollArea className="min-h-0 flex-1">
          <div className="px-4 py-3 sm:px-6">
            {loadingCatalog ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2.5">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-20 animate-pulse rounded-xl bg-muted"
                  />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center gap-1 text-center">
                <p className="text-sm font-medium">Sin resultados</p>
                <p className="text-sm text-muted-foreground">
                  Prueba con otro nombre o cambia de categoría.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2.5">
                {filtered.map((product) => {
                  const qty = qtyByProduct.get(product.Id);

                  return (
                    <button
                      key={product.Id}
                      type="button"
                      onClick={() => handleAddProduct(product)}
                      // Sin disabled durante la sincronización: la cola ya serializa.
                      className={cn(
                        "group flex min-h-20 select-none flex-col justify-between gap-2 rounded-xl border bg-card p-3 text-left shadow-sm transition",
                        "hover:border-primary/50 hover:shadow-md active:scale-[0.98]",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        qty && "border-primary/60 bg-primary/5",
                      )}
                    >
                      <p className="line-clamp-2 text-sm font-medium leading-snug">
                        {product.Name}
                      </p>

                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold tabular-nums">
                          {formatCOP(product.Price)}
                        </p>

                        {qty ? (
                          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold tabular-nums text-primary-foreground">
                            {qty}
                          </span>
                        ) : (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                            <Plus className="h-3.5 w-3.5" />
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
      </section>

      {/* ───────── COMANDA (debajo de los productos) ───────── */}
      <aside
        aria-label="Comanda actual"
        className="flex max-h-[46svh] shrink-0 flex-col border-t bg-background shadow-[0_-12px_28px_-18px_rgba(0,0,0,0.35)]"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2 sm:px-6">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">Comanda</h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums">
              {itemCount}
            </span>
          </div>

          <Input
            value={orderNotes}
            onChange={(e) => setOrderNotes(e.target.value.toUpperCase())}
            placeholder="Nota general (mesa, domicilio…)"
            aria-label="Nota general de la comanda"
            className="h-9 min-w-48 flex-1 border-transparent bg-muted/50 focus-visible:bg-background sm:max-w-md"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2.5 sm:px-6">
          {!hasItems ? (
            <p className="py-3 text-center text-sm text-muted-foreground">
              La comanda está vacía. Toca un producto para agregarlo.
            </p>
          ) : (
            <ul className="grid gap-2 lg:grid-cols-2 2xl:grid-cols-3">
              {details.map((detail) => {
                const isNoteOpen = expandedNoteId === detail.Id;
                const note = itemNotes[detail.Id] ?? detail.Notes ?? "";

                return (
                  <li
                    key={detail.Id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-muted/40 px-3 py-2"
                  >
                    <div className="flex shrink-0 items-center rounded-md border bg-background">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Quitar una unidad de ${detail.ProductName}`}
                        onClick={() =>
                          handleUpdateQuantity(detail, detail.Quantity - 1)
                        }
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums">
                        {detail.Quantity}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Agregar una unidad de ${detail.ProductName}`}
                        onClick={() =>
                          handleUpdateQuantity(detail, detail.Quantity + 1)
                        }
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="min-w-0 flex-1 basis-28">
                      <p className="truncate text-sm font-medium">
                        {detail.ProductName}
                      </p>
                      <p className="truncate text-xs tabular-nums text-muted-foreground">
                        {formatCOP(detail.UnitPrice)} c/u
                        {note && (
                          <span className="ml-2 font-medium text-foreground">
                            {note}
                          </span>
                        )}
                      </p>
                    </div>

                    <p className="shrink-0 text-sm font-semibold tabular-nums">
                      {formatCOP(detail.Subtotal)}
                    </p>

                    <div className="flex shrink-0 items-center">
                      <Button
                        variant={note ? "secondary" : "ghost"}
                        size="icon"
                        className="h-8 w-8"
                        aria-label="Nota del producto"
                        aria-expanded={isNoteOpen}
                        onClick={() => toggleNote(detail)}
                      >
                        <StickyNote className="h-4 w-4" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Quitar ${detail.ProductName}`}
                        disabled={removingItemId === detail.Id}
                        onClick={() => handleRemoveItem(detail.Id)}
                      >
                        {removingItemId === detail.Id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>

                    {isNoteOpen && (
                      <div className="flex basis-full gap-2">
                        <Input
                          autoFocus
                          value={noteDraft}
                          onChange={(e) =>
                            setNoteDraft(e.target.value.toUpperCase())
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveNote(detail);
                            if (e.key === "Escape") setExpandedNoteId(null);
                          }}
                          placeholder="Ej: SIN CEBOLLA"
                          aria-label="Nota del producto"
                          className="h-8"
                        />
                        <Button
                          size="sm"
                          className="h-8"
                          onClick={() => saveNote(detail)}
                        >
                          Guardar
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t bg-background px-4 py-3 sm:px-6">
          <div className="leading-tight">
            <p className="text-xs text-muted-foreground">Total a cobrar</p>
            <p className="text-2xl font-semibold tracking-tight tabular-nums">
              {formatCOP(total)}
            </p>
          </div>

          <div className="flex w-full gap-2 sm:ml-auto sm:w-auto">
            {hasItems && (
              <Button
                variant="outline"
                onClick={handlePrintComanda}
                className="h-12 flex-1 sm:flex-none"
              >
                <Printer className="mr-2 h-4 w-4" />
                Imprimir comanda
              </Button>
            )}

            <Button
              onClick={handlePay}
              disabled={!hasItems || isPaying || isSyncing}
              className="h-12 flex-1 text-base font-semibold shadow-sm sm:min-w-52 sm:flex-none"
            >
              {isPaying ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Cobrando...
                </>
              ) : (
                <>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Cobrar
                </>
              )}
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}