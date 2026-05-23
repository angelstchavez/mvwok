/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";

import { productsApi, categoriesApi } from "@/lib/api-client";

import {
  ProductResponse,
  CategoryResponse,
  CreateProductRequest,
  UpdateProductRequest,
} from "@/types";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Loader2,
  Package,
  Check,
  X,
} from "lucide-react";

type Mode = "create" | "edit";

const emptyForm: CreateProductRequest = {
  Name: "",
  Description: "",
  Price: 0,
  CategoryId: 0,
};

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductResponse[]>([]);

  const [categories, setCategories] = useState<CategoryResponse[]>([]);

  const [search, setSearch] = useState("");

  const [filterCat, setFilterCat] = useState("all");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [toggleId, setToggleId] = useState<number | null>(null);

  const [open, setOpen] = useState(false);

  const [mode, setMode] = useState<Mode>("create");

  const [editing, setEditing] = useState<ProductResponse | null>(null);

  const [form, setForm] = useState<CreateProductRequest>(emptyForm);

  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);

    try {
      const [prods, cats] = await Promise.all([
        productsApi.getAll(),
        categoriesApi.getAll(),
      ]);

      setProducts(prods);
      setCategories(cats);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = products.filter((p) => {
    const q = search.toLowerCase();

    const matchSearch =
      p.Name.toLowerCase().includes(q) ||
      p.Description?.toLowerCase().includes(q);

    const matchCat = filterCat === "all" || p.CategoryName === filterCat;

    return matchSearch && matchCat;
  });

  const openCreate = () => {
    setMode("create");
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setOpen(true);
  };

  const openEdit = (p: ProductResponse) => {
    setMode("edit");

    setEditing(p);

    const cat = categories.find((c) => c.Name === p.CategoryName);

    setForm({
      Name: p.Name,
      Description: p.Description ?? "",
      Price: p.Price,
      CategoryId: cat?.Id ?? 0,
    });

    setError("");
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.Name.trim()) {
      return setError("El nombre es requerido");
    }

    if (form.Price <= 0) {
      return setError("El precio debe ser mayor a 0");
    }

    if (!form.CategoryId) {
      return setError("Selecciona una categoría");
    }

    setSaving(true);

    try {
      if (mode === "create") {
        await productsApi.create(form);
      } else if (editing) {
        await productsApi.update(editing.Id, form as UpdateProductRequest);
      }

      setOpen(false);

      await load();
    } catch (e: any) {
      setError(e.message ?? "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (p: ProductResponse) => {
    setToggleId(p.Id);

    try {
      await productsApi.setAvailability(p.Id, !p.IsAvailable);

      await load();
    } catch (e) {
      console.error(e);
    } finally {
      setToggleId(null);
    }
  };

  const handleDelete = async (p: ProductResponse) => {
    if (!confirm(`¿Eliminar "${p.Name}"?`)) {
      return;
    }

    setDeletingId(p.Id);

    try {
      await productsApi.delete(p.Id);

      await load();
    } catch (e: any) {
      alert(e.message ?? "Error al eliminar");
    } finally {
      setDeletingId(null);
    }
  };

  const catNames = [...new Set(products.map((p) => p.CategoryName))];

  return (
    <div className="flex flex-col h-full">
      {/* HEADER */}
      <div className="border-b px-6 py-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold">Productos</h1>

          <p className="text-sm text-muted-foreground">
            {products.length} productos
          </p>
        </div>

        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" />
          Nuevo
        </Button>
      </div>

      {/* FILTERS */}
      <div className="border-b px-6 py-3 flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-52">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />

          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar..."
            className="pl-9"
          />
        </div>

        <Select value={filterCat} onValueChange={setFilterCat}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Categoría" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>

            {catNames.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* LIST */}
      <ScrollArea className="flex-1">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Package className="w-10 h-10 text-muted-foreground mb-3" />

            <p className="text-sm text-muted-foreground">No hay productos</p>
          </div>
        ) : (
          <div className="divide-y">
            {filtered.map((p) => (
              <div
                key={p.Id}
                className="px-6 py-4 flex items-center justify-between gap-4"
              >
                {/* INFO */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium truncate">{p.Name}</p>

                    <span className="text-xs text-muted-foreground">
                      {p.CategoryName}
                    </span>
                  </div>

                  {p.Description && (
                    <p className="text-sm text-muted-foreground mt-1 truncate">
                      {p.Description}
                    </p>
                  )}
                </div>

                {/* PRICE */}
                <div className="text-sm font-medium whitespace-nowrap">
                  ${p.Price.toLocaleString("es-CO")}
                </div>

                {/* STATUS */}
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleToggle(p)}
                  disabled={toggleId === p.Id}
                >
                  {toggleId === p.Id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : p.IsAvailable ? (
                    <Check className="w-4 h-4 text-green-500" />
                  ) : (
                    <X className="w-4 h-4 text-muted-foreground" />
                  )}
                </Button>

                {/* ACTIONS */}
                <div className="flex items-center">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => openEdit(p)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>

                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDelete(p)}
                    disabled={deletingId === p.Id}
                  >
                    {deletingId === p.Id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* DIALOG */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {mode === "create" ? "Nuevo producto" : "Editar producto"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* NAME */}
            <div className="space-y-2">
              <Label>Nombre</Label>

              <Input
                value={form.Name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    Name: e.target.value,
                  })
                }
                placeholder="Nombre"
              />
            </div>

            {/* DESCRIPTION */}
            <div className="space-y-2">
              <Label>Descripción</Label>

              <Textarea
                rows={3}
                value={form.Description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    Description: e.target.value,
                  })
                }
                placeholder="Descripción"
              />
            </div>

            {/* PRICE + CATEGORY */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Precio</Label>

                <Input
                  type="number"
                  value={form.Price || ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      Price: Number(e.target.value),
                    })
                  }
                  placeholder="0"
                />
              </div>

              <div className="space-y-2">
                <Label>Categoría</Label>

                <Select
                  value={form.CategoryId ? String(form.CategoryId) : "none"}
                  onValueChange={(value) => {
                    if (value === "none") return;

                    setForm({
                      ...form,
                      CategoryId: Number(value),
                    });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar categoría" />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="none" disabled>
                      Seleccionar categoría
                    </SelectItem>

                    {categories
                      .filter((c) => c.IsActive)
                      .map((c) => (
                        <SelectItem key={c.Id} value={String(c.Id)}>
                          {c.Name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* ERROR */}
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>

            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === "create" ? (
                "Crear"
              ) : (
                "Guardar"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
