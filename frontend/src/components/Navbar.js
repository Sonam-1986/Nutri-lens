import { NavLink } from "react-router-dom";
import { Leaf, LogOut, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { NAV } from "@/constants/testIds";

const linkCls = ({ isActive }) =>
  `px-3 py-1.5 rounded-full text-sm transition-colors ${isActive ? "bg-emerald-50 text-emerald-800 font-semibold" : "text-stone-600 hover:text-stone-900"}`;

export const Navbar = ({ onAddMeal }) => {
  const { user, signOut } = useAuth();
  return (
    <header className="sticky top-0 z-30 backdrop-blur-md bg-white/90 border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center gap-6">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-emerald-700 grid place-items-center"><Leaf className="h-4 w-4 text-white" /></div>
          <span className="font-display text-lg font-bold text-stone-900">NutriLens</span>
        </div>
        <nav className="flex gap-1">
          <NavLink to="/" end className={linkCls} data-testid={NAV.dashboardLink}>Dashboard</NavLink>
          <NavLink to="/goals" className={linkCls} data-testid={NAV.goalsLink}>Goals</NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <span data-testid={NAV.userEmail} className="hidden md:inline text-xs text-stone-500">{user?.email}</span>
          {onAddMeal && (
            <Button data-testid={NAV.addMealButton} onClick={onAddMeal} className="rounded-full bg-emerald-700 hover:bg-emerald-800">
              <Plus className="h-4 w-4 mr-1" /> Log meal
            </Button>
          )}
          <Button data-testid={NAV.logoutButton} variant="ghost" size="icon" onClick={signOut} aria-label="Log out">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
};
