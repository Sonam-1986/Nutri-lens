import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, User, Scale, UtensilsCrossed, Camera, PieChart, CalendarDays, HeartPulse, Flower2, History,
  Stethoscope, Crown, Settings, LogOut, Leaf, Menu, ShieldCheck,
} from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { cn } from "@/lib/utils";

const NAV = [
  ["/dashboard", "Dashboard", LayoutDashboard], ["/profile", "My Profile", User], ["/bmi", "BMI Calculator", Scale],
  ["/meals", "My Meals", UtensilsCrossed], ["/scan", "Scan Your Food", Camera], ["/analysis", "Nutrition Analysis", PieChart],
  ["/diet-plan", "My Diet Plan", CalendarDays], ["/health", "My Health Concerns", HeartPulse], ["/wellness", "Yoga & Meditation", Flower2],
  ["/history", "My History", History], ["/consultation", "Free Consultation", Stethoscope], ["/premium", "Premium Plans", Crown],
  ["/settings", "Settings", Settings],
];

const SideNav = ({ onNavigate }) => {
  const { signOut, user } = useAuth();
  const { profile } = useProfile();
  const items = profile?.is_admin ? [...NAV, ["/admin", "Admin", ShieldCheck]] : NAV;
  const slug = (p) => p.slice(1);
  return (
    <div className="flex h-full flex-col bg-emerald-950 text-emerald-50">
      <div className="flex items-center gap-2 px-6 h-16 border-b border-white/10">
        <div className="h-8 w-8 rounded-lg bg-lime-300 grid place-items-center"><Leaf className="h-4 w-4 text-emerald-950" /></div>
        <span className="font-display text-xl font-bold text-white">NutriLens</span>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {items.map(([to, text, Icon]) => (
          <NavLink key={to} to={to} onClick={onNavigate} data-testid={`sidebar-${slug(to)}-link`}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${isActive ? "bg-lime-300 text-emerald-950 font-semibold" : "text-emerald-100/80 hover:bg-white/10 hover:text-white"}`}>
            <Icon className="h-4 w-4" />{text}
          </NavLink>
        ))}
        <button data-testid="sidebar-logout-button" onClick={signOut} className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-emerald-100/80 hover:bg-red-500/20 hover:text-white">
          <LogOut className="h-4 w-4" />Logout
        </button>
      </nav>
      <p data-testid="sidebar-user-email" className="px-6 py-4 text-xs text-emerald-200/70 truncate border-t border-white/10">{user?.email}</p>
    </div>
  );
};

export const AppLayout = ({ title, subtitle, action, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-[#F7FAF7] lg:pl-64">
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64"><SideNav /></aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="p-0 w-64 border-0"><SideNav onNavigate={() => setOpen(false)} /></SheetContent>
      </Sheet>
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-stone-200">
        <div className="flex items-center gap-3 px-4 sm:px-8 h-16">
          <Button data-testid="mobile-menu-button" variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></Button>
          <div className="min-w-0">
            <h1 data-testid="page-title" className="font-display text-xl sm:text-2xl font-bold text-stone-900 truncate">{title}</h1>
            {subtitle && <p className="text-xs text-stone-500 truncate">{subtitle}</p>}
          </div>
          <div className="ml-auto">{action}</div>
        </div>
      </header>
      <main className="px-4 sm:px-8 py-6 max-w-7xl">{children}</main>
    </div>
  );
};

export const Card = ({ className = "", children, ...rest }) => (
  <section className={cn("bg-white rounded-2xl border border-stone-200/80 shadow-sm p-5 sm:p-6", className)} {...rest}>{children}</section>
);

export const Eyebrow = ({ children }) => <p className="text-xs font-semibold tracking-[0.18em] uppercase text-stone-500">{children}</p>;
