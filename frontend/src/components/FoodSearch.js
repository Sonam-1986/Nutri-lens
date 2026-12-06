import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { listFoods } from "@/lib/api";
import { foodToItem } from "@/lib/nutrition";

export const FoodSearch = ({ onPick }) => {
  const [foods, setFoods] = useState([]);
  const [q, setQ] = useState("");
  useEffect(() => { listFoods().then(setFoods).catch(() => setFoods([])); }, []);
  const s = q.trim().toLowerCase();
  const hits = s.length < 2 ? [] : foods.filter((f) => f.name.toLowerCase().includes(s) || f.aliases.toLowerCase().includes(s)).slice(0, 8);
  return (
    <div className="relative">
      <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
      <Input data-testid="food-search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the food database (e.g. idli, paneer, dal)" className="h-9 pl-9" />
      {hits.length > 0 && (
        <div className="absolute z-50 mt-1 w-full rounded-xl border border-stone-200 bg-white shadow-lg overflow-hidden">
          {hits.map((f) => (
            <button key={f.key} type="button" data-testid={`food-search-result-${f.key}`} onClick={() => { onPick(foodToItem(f)); setQ(""); }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-emerald-50 flex justify-between gap-3">
              <span className="font-medium text-stone-800">{f.name}</span>
              <span className="text-xs text-stone-500 font-mono">{Math.round(f.kcal)} kcal/100g</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
