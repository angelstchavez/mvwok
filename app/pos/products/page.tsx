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
import { Badge } from "@/components/ui/badge";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Loader2,
  Package,
  ToggleLeft,
  ToggleRight,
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
  const [filterCat, setFilterCat] = useState<string>("all");
  const [filterAvail, setFilterAvail] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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
    const matchSearch =
      p.Name.toLowerCase().includes(search.toLowerCase()) ||
      p.Description?.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === "all" || p.CategoryName === filterCat;
    const matchAvail =
      filterAvail === "all" ||
      (filterAvail === "active" ? p.IsAvailable : !p.IsAvailable);
    return matchSearch && matchCat && matchAvail;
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
    if (!form.Name.trim()) return setError("El nombre es requerido.");
    if (form.Price <= 0) return setError("El precio debe ser mayor a 0.");
    if (!form.CategoryId) return setError("Selecciona una categoría.");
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
      setError(e.message ?? "Error al guardar.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvail = async (p: ProductResponse) => {
    try {
      await productsApi.setAvailability(p.Id, !p.IsAvailable);
      await load();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (p: ProductResponse) => {
    if (!confirm(`¿Eliminar "${p.Name}"?`)) return;
    try {
      await productsApi.delete(p.Id);
      await load();
    } catch (e: any) {
      alert(e.message ?? "Error al eliminar.");
    }
  };

  const catNames = [...new Set(products.map((p) => p.CategoryName))];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-white">Productos</h1>
          <p className="text-xs text-zinc-500">
            {products.length} productos registrados
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="bg-amber-500 hover:bg-amber-600 text-white h-9 text-sm"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nuevo producto
        </Button>
      </div>

      {/* Filters */}
      <div className="px-6 py-3 border-b border-zinc-800 flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto..."
            className="pl-8 h-8 text-xs bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-600 focus-visible:ring-amber-500"
          />
        </div>
        <Select value={filterCat} onValueChange={setFilterCat}>
          <SelectTrigger className="h-8 text-xs bg-zinc-800 border-zinc-700 text-zinc-300 w-40 focus:ring-amber-500">
            <SelectValue placeholder="Categoría" />
          </SelectTrigger>
          <SelectContent className="bg-zinc-800 border-zinc-700 text-zinc-200">
            <SelectItem value="all">Todas las categorías</SelectItem>
            {catNames.map((n) => (
              <SelectItem key={n} value={n}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterAvail} onValueChange={setFilterAvail}>
          <SelectTrigger className="h-8 text-xs bg-zinc-800 border-zinc-700 text-zinc-300 w-36 focus:ring-amber-500">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent className="bg-zinc-800 border-zinc-700 text-zinc-200">
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="active">Disponibles</SelectItem>
            <SelectItem value="inactive">No disponibles</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <ScrollArea className="flex-1">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Package className="w-10 h-10 text-zinc-700 mb-3" />
            <p className="text-zinc-500 text-sm">No se encontraron productos</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-500">
                  Producto
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500">
                  Categoría
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500">
                  Precio
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500">
                  Estado
                </th>
                <th className="text-right px-6 py-3 text-xs font-medium text-zinc-500">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr
                  key={p.Id}
                  className="border-b border-zinc-800/50 hover:bg-zinc-900/50 transition-colors"
                >
                  <td className="px-6 py-3.5">
                    <p className="text-sm font-medium text-white">{p.Name}</p>
                    {p.Description && (
                      <p className="text-xs text-zinc-500 mt-0.5 truncate max-w-xs">
                        {p.Description}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge className="bg-zinc-800 text-zinc-300 border-0 text-xs">
                      {p.CategoryName}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="text-sm font-semibold text-amber-400">
                      ${p.Price.toLocaleString("es-CO")}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      onClick={() => handleToggleAvail(p)}
                      className="flex items-center gap-2"
                    >
                      {p.IsAvailable ? (
                        <>
                          <ToggleRight className="w-5 h-5 text-green-400" />
                          <span className="text-xs text-green-400">
                            Disponible
                          </span>
                        </>
                      ) : (
                        <>
                          <ToggleLeft className="w-5 h-5 text-zinc-600" />
                          <span className="text-xs text-zinc-500">
                            No disponible
                          </span>
                        </>
                      )}
                    </button>
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(p)}
                        className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-white transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(p)}
                        className="p-1.5 rounded-lg hover:bg-red-500/10 text-zinc-500 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </ScrollArea>

      {/* Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white">
              {mode === "create" ? "Nuevo producto" : "Editar producto"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-zinc-400">Nombre *</Label>
              <Input
                value={form.Name}
                onChange={(e) => setForm({ ...form, Name: e.target.value })}
                className="bg-zinc-800 border-zinc-700 text-white focus-visible:ring-amber-500"
                placeholder="Ej: Arroz chaufa"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-zinc-400">Descripción</Label>
              <Textarea
                value={form.Description}
                onChange={(e) =>
                  setForm({ ...form, Description: e.target.value })
                }
                className="bg-zinc-800 border-zinc-700 text-white focus-visible:ring-amber-500 resize-none"
                placeholder="Descripción del producto..."
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs text-zinc-400">Precio *</Label>
                <Input
                  type="number"
                  value={form.Price || ""}
                  onChange={(e) =>
                    setForm({ ...form, Price: Number(e.target.value) })
                  }
                  className="bg-zinc-800 border-zinc-700 text-white focus-visible:ring-amber-500"
                  placeholder="0"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-zinc-400">Categoría *</Label>
                <Select
                  value={form.CategoryId ? String(form.CategoryId) : ""}
                  onValueChange={(v) =>
                    setForm({ ...form, CategoryId: Number(v) })
                  }
                >
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-zinc-300 focus:ring-amber-500">
                    <SelectValue placeholder="Seleccionar" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-zinc-700 text-zinc-200">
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
            {error && <p className="text-xs text-red-400">{error}</p>}
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              className="border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-amber-500 hover:bg-amber-600 text-white"
            >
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
