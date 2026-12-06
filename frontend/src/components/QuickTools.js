import { Link } from "react-router-dom";
import { Calculator, Camera, CalendarDays, Flower2, HeartPulse, LayoutGrid, PieChart, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const TOOLS = [
  ["/meals", "Nutrient Estimation", "Type a meal, get its nutrition", Calculator, "bg-emerald-700"],
  ["/scan", "Snap Your Food", "Scan a meal photo", Camera, "bg-orange-500"],
  ["/analysis", "Nutrient Analysis", "Gaps and Improve My Diet", PieChart, "bg-cyan-500"],
  ["/health", "Health Concerns", "Personal wellness report", HeartPulse, "bg-pink-500"],
  ["/bmi", "BMI Calculator", "BMI and weight tracking", Scale, "bg-yellow-500"],
  ["/wellness", "Yoga & Meditation", "Daily routines", Flower2, "bg-lime-600"],
  ["/diet-plan", "My Diet Plan", "One-day diet chart", CalendarDays, "bg-indigo-500"],
];

export const QuickTools = () => (
  <Popover>
    <PopoverTrigger asChild>
      <Button data-testid="quick-tools-button" className="rounded-full bg-emerald-950 hover:bg-emerald-900 font-semibold">
        <LayoutGrid className="h-4 w-4 mr-1" />NutriLens Tools
      </Button>
    </PopoverTrigger>
    <PopoverContent align="end" className="w-[min(92vw,420px)] p-3 rounded-2xl">
      <div data-testid="quick-tools-menu" className="grid grid-cols-2 gap-2">
        {TOOLS.map(([to, title, sub, Icon, color]) => (
          <Link key={to} to={to} data-testid={`quick-tool-${to.slice(1)}`} className="rounded-xl border border-stone-200 p-3 hover:border-emerald-600 hover:bg-emerald-50 transition-colors">
            <div className={`h-8 w-8 rounded-lg grid place-items-center text-white ${color}`}><Icon className="h-4 w-4" /></div>
            <p className="mt-2 text-sm font-semibold text-stone-900">{title}</p>
            <p className="text-xs text-stone-500">{sub}</p>
          </Link>
        ))}
      </div>
    </PopoverContent>
  </Popover>
);
