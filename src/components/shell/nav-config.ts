import {
  BadgeDollarSign,
  BarChart3,
  CalendarDays,
  Camera,
  Clapperboard,
  FileText,
  Film,
  FolderOpen,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  Package,
  Palette,
  Settings,
  Shirt,
  Sparkles,
  UserSquare2,
  Handshake,
  Factory,
  type LucideIcon,
} from "lucide-react";
import type { WorkspaceKind } from "@/lib/types";

export interface NavLeaf {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavItem extends NavLeaf {
  workspace?: WorkspaceKind;
  children?: NavLeaf[];
}

export const PRIMARY_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  {
    label: "Personal Brand",
    href: "/personal-brand",
    icon: Camera,
    workspace: "personal_brand",
    children: [
      { label: "Overview", href: "/personal-brand", icon: Sparkles },
      { label: "Content", href: "/personal-brand/content", icon: Clapperboard },
      { label: "Scripts", href: "/personal-brand/scripts", icon: FileText },
      { label: "Production", href: "/personal-brand/production", icon: Film },
      { label: "Model Portfolio", href: "/personal-brand/portfolio", icon: UserSquare2 },
      { label: "Clients & collabs", href: "/personal-brand/clients", icon: Handshake },
      { label: "Analytics", href: "/personal-brand/analytics", icon: BarChart3 },
    ],
  },
  {
    label: "QATFA",
    href: "/qatfa",
    icon: Shirt,
    workspace: "qatfa",
    children: [
      { label: "Overview", href: "/qatfa", icon: Sparkles },
      { label: "Brand Identity", href: "/qatfa/brand", icon: Palette },
      { label: "Products", href: "/qatfa/products", icon: Package },
      { label: "Production", href: "/qatfa/production", icon: Factory },
      { label: "Marketing", href: "/qatfa/marketing", icon: Megaphone },
      { label: "Content", href: "/qatfa/content", icon: Clapperboard },
      { label: "Finance", href: "/qatfa/finance", icon: BadgeDollarSign },
    ],
  },
  { label: "Calendar", href: "/calendar", icon: CalendarDays },
  { label: "Tasks", href: "/tasks", icon: ListChecks },
  { label: "Assets", href: "/assets", icon: FolderOpen },
];

export const SETTINGS_NAV: NavLeaf = { label: "Settings", href: "/settings", icon: Settings };

export function isActive(pathname: string, href: string, exact = false): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
