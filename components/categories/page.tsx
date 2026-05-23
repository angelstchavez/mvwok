/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import { categoriesApi } from "@/lib/api-client";
import { CategoryResponse } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Loader2, Tag, Search } from "lucide-react";

type Mode = "create" | "edit";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("create");
  const [editing, setEditing] = useState<CategoryResponse | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const cats = await categoriesApi.getAll();
      setCategories(cats);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = categories.filter((c) =>
    c.Name.toLowerCase().includes(search.toLowerCase()),
  );

  const active = categories.filter((c) => c.IsActive).length;
  const inactive = categories.length - active;

  const openCreate = () => {
    setMode("create");
    setEditing(null);
    setName("");
    setError("");
    setOpen(true);
  };

  const openEdit = (c: CategoryResponse) => {
    setMode("edit");
    setEditing(c);
    setName(c.Name);
    setError("");
    setOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) return setError("El nombre es requerido.");
    setSaving(true);
    try {
      if (mode === "create") {
        await categoriesApi.create({ Name: name.trim() });
      } else if (editing) {
        await categoriesApi.update(editing.Id, { Name: name.trim() });
      }
      setOpen(false);
      await load();
    } catch (e: any) {
      setError(e.message ?? "Error al guardar.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (c: CategoryResponse) => {
    if (!confirm(`¿Desactivar la categoría "${c.Name}"?`)) return;
    try {
      await categoriesApi.deactivate(c.Id);
      await load();
    } catch (e: any) {
      alert(e.message ?? "Error.");
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-white">Categorías</h1>
          <p className="text-xs text-zinc-500">
            {active} activas · {inactive} inactivas
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="bg-amber-500 hover:bg-amber-600 text-white h-9 text-sm"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nueva categoría
        </Button>
      </div>

      {/* Search */}
      <div className="px-6 py-3 border-b border-zinc-800">
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar categoría..."
            className="pl-8 h-8 text-xs bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-600 focus-visible:ring-amber-500"
          />
        </div>
      </div>

      {/* Grid */}
      <ScrollArea className="flex-1 px-6 py-5">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Tag className="w-10 h-10 text-zinc-700 mb-3" />
            <p className="text-zinc-500 text-sm">
              No se encontraron categorías
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {filtered.map((cat) => (
              <div
                key={cat.Id}
                className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between">
                  <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center">
                    <Tag className="w-4 h-4 text-amber-400" />
                  </div>
                  <Badge
                    className={
                      cat.IsActive
                        ? "bg-green-500/10 text-green-400 border-0 text-[10px]"
                        : "bg-zinc-800 text-zinc-500 border-0 text-[10px]"
                    }
                  >
                    {cat.IsActive ? "Activa" : "Inactiva"}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{cat.Name}</p>
                  <p className="text-xs text-zinc-600 mt-0.5">ID #{cat.Id}</p>
                </div>
                <div className="flex gap-2 mt-auto pt-2 border-t border-zinc-800">
                  <button
                    onClick={() => openEdit(cat)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all"
                  >
                    <Pencil className="w-3 h-3" />
                    Editar
                  </button>
                  {cat.IsActive && (
                    <button
                      onClick={() => handleDeactivate(cat)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 className="w-3 h-3" />
                      Desactivar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-white">
              {mode === "create" ? "Nueva categoría" : "Editar categoría"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-zinc-400">Nombre *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSave()}
                className="bg-zinc-800 border-zinc-700 text-white focus-visible:ring-amber-500"
                placeholder="Ej: Woks, Entradas, Bebidas..."
                autoFocus
              />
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
