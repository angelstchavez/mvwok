/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import { usersApi } from "@/lib/api-client";
import { UserResponse, CreateUserRequest, UpdateUserRequest } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Plus,
  Search,
  Pencil,
  UserX,
  Loader2,
  Users,
  Mail,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Mode = "create" | "edit";

const emptyCreate: CreateUserRequest = {
  FirstName: "",
  LastName: "",
  Email: "",
  Password: "",
  PhoneNumber: "",
};

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("create");
  const [editing, setEditing] = useState<UserResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateUserRequest>(emptyCreate);
  const [editForm, setEditForm] = useState<UpdateUserRequest>({
    FirstName: "",
    LastName: "",
    PhoneNumber: "",
  });
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const u = await usersApi.getAll();
      setUsers(u);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = users.filter(
    (u) =>
      u.FullName.toLowerCase().includes(search.toLowerCase()) ||
      u.Email.toLowerCase().includes(search.toLowerCase()),
  );

  const active = users.filter((u) => u.IsActive).length;

  const openCreate = () => {
    setMode("create");
    setEditing(null);
    setCreateForm(emptyCreate);
    setError("");
    setOpen(true);
  };

  const openEdit = (u: UserResponse) => {
    setMode("edit");
    setEditing(u);
    const [firstName = "", ...rest] = u.FullName.split(" ");
    setEditForm({
      FirstName: firstName,
      LastName: rest.join(" "),
      PhoneNumber: u.PhoneNumber,
    });
    setError("");
    setOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (mode === "create") {
        const f = createForm;
        if (
          !f.FirstName.trim() ||
          !f.LastName.trim() ||
          !f.Email.trim() ||
          !f.Password.trim()
        )
          return setError("Todos los campos marcados son requeridos.");
        await usersApi.create(f);
      } else if (editing) {
        if (!editForm.FirstName.trim() || !editForm.LastName.trim())
          return setError("Nombre y apellido son requeridos.");
        await usersApi.update(editing.Id, editForm);
      }
      setOpen(false);
      await load();
    } catch (e: any) {
      setError(e.message ?? "Error al guardar.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (u: UserResponse) => {
    if (!confirm(`¿Desactivar a "${u.FullName}"?`)) return;
    try {
      await usersApi.deactivate(u.Id);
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
          <h1 className="text-lg font-bold text-white">Usuarios</h1>
          <p className="text-xs text-zinc-500">
            {active} activos de {users.length} registrados
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="bg-amber-500 hover:bg-amber-600 text-white h-9 text-sm"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nuevo usuario
        </Button>
      </div>

      {/* Search */}
      <div className="px-6 py-3 border-b border-zinc-800">
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar usuario..."
            className="pl-8 h-8 text-xs bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-600 focus-visible:ring-amber-500"
          />
        </div>
      </div>

      {/* Table */}
      <ScrollArea className="flex-1">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Users className="w-10 h-10 text-zinc-700 mb-3" />
            <p className="text-zinc-500 text-sm">No se encontraron usuarios</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-500">
                  Usuario
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500">
                  Contacto
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500">
                  Registrado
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
              {filtered.map((u) => (
                <tr
                  key={u.Id}
                  className="border-b border-zinc-800/50 hover:bg-zinc-900/50 transition-colors"
                >
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0">
                        <span className="text-xs font-bold text-amber-400">
                          {u.FullName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">
                          {u.FullName}
                        </p>
                        <p className="text-xs text-zinc-600">ID #{u.Id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                        <Mail className="w-3 h-3 text-zinc-600" />
                        {u.Email}
                      </div>
                      {u.PhoneNumber && (
                        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                          <Phone className="w-3 h-3 text-zinc-600" />
                          {u.PhoneNumber}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="text-xs text-zinc-500">
                      {new Date(u.CreatedAt).toLocaleDateString("es-CO")}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge
                      className={cn(
                        "text-xs border-0",
                        u.IsActive
                          ? "bg-green-500/10 text-green-400"
                          : "bg-zinc-800 text-zinc-500",
                      )}
                    >
                      {u.IsActive ? "Activo" : "Inactivo"}
                    </Badge>
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(u)}
                        className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-white transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {u.IsActive && (
                        <button
                          onClick={() => handleDeactivate(u)}
                          className="p-1.5 rounded-lg hover:bg-red-500/10 text-zinc-500 hover:text-red-400 transition-colors"
                          title="Desactivar"
                        >
                          <UserX className="w-3.5 h-3.5" />
                        </button>
                      )}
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
              {mode === "create"
                ? "Nuevo usuario"
                : `Editar: ${editing?.FullName}`}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {mode === "create" ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-400">Nombre *</Label>
                    <Input
                      value={createForm.FirstName}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          FirstName: e.target.value,
                        })
                      }
                      className="bg-zinc-800 border-zinc-700 text-white focus-visible:ring-amber-500"
                      placeholder="Juan"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-400">Apellido *</Label>
                    <Input
                      value={createForm.LastName}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          LastName: e.target.value,
                        })
                      }
                      className="bg-zinc-800 border-zinc-700 text-white focus-visible:ring-amber-500"
                      placeholder="Pérez"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-zinc-400">Email *</Label>
                  <Input
                    type="email"
                    value={createForm.Email}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, Email: e.target.value })
                    }
                    className="bg-zinc-800 border-zinc-700 text-white focus-visible:ring-amber-500"
                    placeholder="juan@mvwok.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-zinc-400">Contraseña *</Label>
                  <Input
                    type="password"
                    value={createForm.Password}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, Password: e.target.value })
                    }
                    className="bg-zinc-800 border-zinc-700 text-white focus-visible:ring-amber-500"
                    placeholder="••••••••"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-zinc-400">Teléfono</Label>
                  <Input
                    value={createForm.PhoneNumber}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        PhoneNumber: e.target.value,
                      })
                    }
                    className="bg-zinc-800 border-zinc-700 text-white focus-visible:ring-amber-500"
                    placeholder="300 000 0000"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-400">Nombre *</Label>
                    <Input
                      value={editForm.FirstName}
                      onChange={(e) =>
                        setEditForm({ ...editForm, FirstName: e.target.value })
                      }
                      className="bg-zinc-800 border-zinc-700 text-white focus-visible:ring-amber-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-400">Apellido *</Label>
                    <Input
                      value={editForm.LastName}
                      onChange={(e) =>
                        setEditForm({ ...editForm, LastName: e.target.value })
                      }
                      className="bg-zinc-800 border-zinc-700 text-white focus-visible:ring-amber-500"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-zinc-400">Teléfono</Label>
                  <Input
                    value={editForm.PhoneNumber}
                    onChange={(e) =>
                      setEditForm({ ...editForm, PhoneNumber: e.target.value })
                    }
                    className="bg-zinc-800 border-zinc-700 text-white focus-visible:ring-amber-500"
                  />
                </div>
              </>
            )}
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
