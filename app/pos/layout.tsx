"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import {
  ShoppingCart,
  BarChart2,
  LogOut,
  UtensilsCrossed,
  DatabaseBackup,
  Loader2,
} from "lucide-react";

import { useAuth } from "@/components/providers/auth-provider";
import { backupApi } from "@/lib/api-client";

import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarInset,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const NAV_ITEMS = [
  { label: "POS", href: "/pos", icon: ShoppingCart },
  { label: "Ventas", href: "/pos/sales", icon: BarChart2 },
];

export default function PosLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleBackup = async () => {
    setLoading(true);
    setError(null);
    try {
      await backupApi.download(date);
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al generar el backup.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SidebarProvider>
      <TooltipProvider>
        <Sidebar collapsible="icon">
          <SidebarContent className="p-2">
            {/* LOGO */}
            <div className="mb-4 flex h-10 items-center gap-2 px-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <UtensilsCrossed className="h-4 w-4" />
              </div>
              <span className="text-sm font-medium group-data-[collapsible=icon]:hidden">
                MV Wok
              </span>
            </div>

            {/* NAV */}
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      tooltip={item.label}
                      isActive={isActive}
                    >
                      <Link href={item.href}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}

              {/* BACKUP */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Generar backup"
                  onClick={() => {
                    setError(null);
                    setOpen(true);
                  }}
                >
                  <DatabaseBackup className="h-4 w-4" />
                  <span>Backup</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarContent>

          {/* FOOTER */}
          <SidebarFooter className="p-2">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={logout} tooltip="Cerrar sesión">
                  <LogOut className="h-4 w-4" />
                  <span>Cerrar sesión</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
            <div className="mt-2 border-t px-2 pt-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
              {user?.FullName}
            </div>
          </SidebarFooter>
        </Sidebar>

        {/* MAIN */}
        <SidebarInset>
          <header className="flex h-12 items-center border-b px-4 space-x-1">
            <SidebarTrigger />
            <ThemeToggle />
          </header>
          <main className="p-4">{children}</main>
        </SidebarInset>

        {/* DIALOG BACKUP */}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Generar backup</DialogTitle>
              <DialogDescription>
                Selecciona la fecha del backup que deseas generar.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2 py-2">
              <Label htmlFor="backup-date">Fecha del backup</Label>
              <Input
                id="backup-date"
                type="date"
                value={date}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setDate(e.target.value)}
              />
              {error && <p className="text-xs text-destructive">{error}</p>}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button onClick={handleBackup} disabled={!date || loading}>
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generando...
                  </>
                ) : (
                  <>
                    <DatabaseBackup className="w-4 h-4 mr-2" />
                    Descargar .bak
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </TooltipProvider>
    </SidebarProvider>
  );
}
