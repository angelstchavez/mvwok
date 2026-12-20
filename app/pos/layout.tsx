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
  CalendarDays,
} from "lucide-react";

import { useAuth } from "@/components/providers/auth-provider";
import { backupApi } from "@/lib/api-client";
import { formatLongDate, todayISO } from "@/lib/format";

import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarInset,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  useSidebar,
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
  { label: "POS", title: "Punto de venta", href: "/pos", icon: ShoppingCart },
  { label: "Ventas", title: "Ventas", href: "/pos/sales", icon: BarChart2 },
] as const;

const NAV_BTN = [
  "relative h-10 gap-3 rounded-lg px-3 font-medium transition-colors",
  "text-sidebar-foreground/80",
  "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
  "data-[active=true]:bg-sidebar-accent data-[active=true]:font-semibold",
  "data-[active=true]:text-sidebar-accent-foreground",
  "data-[active=true]:before:absolute data-[active=true]:before:inset-y-2",
  "data-[active=true]:before:left-0 data-[active=true]:before:w-0.5",
  "data-[active=true]:before:rounded-full data-[active=true]:before:bg-sidebar-foreground",
].join(" ");

/** Vive dentro del SidebarProvider para poder cerrar el menú en móvil al navegar. */
function NavItems({ onBackup }: { onBackup: () => void }) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  const closeOnMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <SidebarMenu className="gap-1">
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href;
        return (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              asChild
              className={NAV_BTN}
              tooltip={item.label}
              isActive={active}
            >
              <Link
                href={item.href}
                onClick={closeOnMobile}
                aria-current={active ? "page" : undefined}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}

      <SidebarMenuItem>
        <SidebarMenuButton
          className={NAV_BTN}
          tooltip="Generar backup"
          onClick={() => {
            closeOnMobile();
            onBackup();
          }}
        >
          <DatabaseBackup className="h-4 w-4 shrink-0" />
          <span className="truncate">Backup</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

export default function PosLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(() => todayISO());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pageTitle =
    NAV_ITEMS.find((item) => item.href === pathname)?.title ?? "MV Wok";

  const initial = user?.FullName?.trim().charAt(0).toUpperCase() ?? "?";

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
    <SidebarProvider defaultOpen={false}>
      <TooltipProvider>
        <Sidebar
          collapsible="icon"
          className="text-sidebar-foreground [color-scheme:dark]"
        >
          {/* HEADER SIDEBAR — logo ajustado a size-8 cuando está colapsado */}
          <SidebarHeader>
            <div className="flex h-12 items-center gap-3 px-1 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-foreground text-sidebar shadow-sm ring-1 ring-white/10 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:w-8">
                <UtensilsCrossed className="h-4 w-4 shrink-0" />
              </div>
              <div className="min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden">
                <p className="truncate text-sm font-semibold tracking-tight text-sidebar-foreground">
                  MV Wok
                </p>
                <p className="truncate text-xs text-sidebar-foreground/60">
                  Punto de venta
                </p>
              </div>
            </div>
          </SidebarHeader>

          <SidebarContent className="p-2">
            <NavItems
              onBackup={() => {
                setError(null);
                setOpen(true);
              }}
            />
          </SidebarContent>

          <SidebarFooter className="gap-2 border-t border-sidebar-border p-2">
            <div className="flex items-center gap-3 rounded-lg bg-sidebar-accent/50 p-2 group-data-[collapsible=icon]:hidden">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sidebar-foreground text-sm font-semibold text-sidebar">
                {initial}
              </div>
              <p className="min-w-0 flex-1 truncate text-sm font-medium text-sidebar-foreground">
                {user?.FullName}
              </p>
            </div>

            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={logout}
                  tooltip="Cerrar sesión"
                  className="h-10 gap-3 rounded-lg px-3 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span className="truncate">Cerrar sesión</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>

        <SidebarInset className="h-svh min-h-0 overflow-hidden">
          <header className="dark flex h-14 shrink-0 items-center gap-2 border-b border-sidebar-border bg-sidebar px-3 text-sidebar-foreground sm:gap-3 sm:px-4">
            <SidebarTrigger className="shrink-0 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" />
            <span
              className="hidden h-4 w-px bg-sidebar-border sm:block"
              aria-hidden
            />
            <h1 className="min-w-0 flex-1 truncate text-sm font-semibold text-sidebar-foreground sm:text-base">
              {pageTitle}
            </h1>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <span className="hidden items-center gap-2 rounded-full border border-sidebar-border bg-sidebar-accent/60 px-3 py-1 text-xs text-sidebar-foreground/80 md:inline-flex">
                <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                <span className="first-letter:uppercase">
                  {formatLongDate(todayISO())}
                </span>
              </span>
              <ThemeToggle />
            </div>
          </header>

          <main className="flex min-h-0 flex-1 flex-col bg-muted/30 text-foreground">
            {children}
          </main>
        </SidebarInset>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Generar backup</DialogTitle>
              <DialogDescription>
                Elige el día del que quieres descargar la copia.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2 py-2">
              <Label htmlFor="backup-date">Fecha del backup</Label>
              <Input
                id="backup-date"
                type="date"
                value={date}
                max={todayISO()}
                onChange={(e) => setDate(e.target.value)}
                className="h-11"
                disabled={loading}
              />
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={loading}
                className="w-full sm:w-auto"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleBackup}
                disabled={!date || loading}
                className="w-full sm:w-auto"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generando...
                  </>
                ) : (
                  <>
                    <DatabaseBackup className="mr-2 h-4 w-4" />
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
