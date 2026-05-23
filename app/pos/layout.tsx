"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ShoppingCart, BarChart2, LogOut, UtensilsCrossed } from "lucide-react";

import { useAuth } from "@/components/providers/auth-provider";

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
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const NAV_ITEMS = [
  { label: "POS", href: "/pos", icon: ShoppingCart },
  { label: "Ventas", href: "/pos/sales", icon: BarChart2 },
];

export default function PosLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const { user, logout } = useAuth();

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
      </TooltipProvider>
    </SidebarProvider>
  );
}
