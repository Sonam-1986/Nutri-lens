import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Navigate } from "react-router-dom";
import { Plus, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AppLayout, Card } from "@/components/AppLayout";
import { useProfile } from "@/context/ProfileContext";
import { supabase } from "@/lib/supabase";
import { insertRow, listFoods, updateRow } from "@/lib/api";

const NUM = ["kcal", "protein", "carbs", "fat", "fibre", "sugar", "sodium"];
const EMPTY = { key: "", name: "", aliases: "", kcal: "", protein: "", carbs: "", fat: "", fibre: "", sugar: "", sodium: "", default_unit: "serving", serving_g: 100, source: "", diet: "veg" };

const FoodRow = ({ food, onSaved }) => {
  const [f, setF] = useState(food);
  const save = async () => {
    try {
      await updateRow("food_items", food.id, { name: f.name, is_active: f.is_active, ...Object.fromEntries(NUM.map((k) => [k, Number(f[k])])) });
      toast.success("Food updated"); onSaved();
    } catch (e) { toast.error(e.message); }
  };
  return (
    <tr className="border-b border-stone-100">
      <td className="py-1.5 pr-2"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="h-8 text-xs" /></td>
      {NUM.map((k) => <td key={k} className="px-1"><Input type="number" min="0" step="0.1" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="h-8 w-20 text-xs font-mono" /></td>)}
      <td className="px-1"><input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} /></td>
      <td><Button data-testid={`admin-food-save-${food.key}`} size="icon" variant="ghost" className="h-8 w-8" onClick={save}><Save className="h-4 w-4" /></Button></td>
    </tr>
  );
};

const Foods = () => {
  const [foods, setFoods] = useState([]);
  const [n, setN] = useState(EMPTY);
  const load = () => listFoods().then(setFoods).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);
  const add = async () => {
    try {
      await insertRow("food_items", { key: n.key, name: n.name, aliases: n.aliases, default_unit: n.default_unit, units: { [n.default_unit]: Number(n.serving_g) },
        source: n.source, diet: n.diet, ...Object.fromEntries(NUM.map((k) => [k, Number(n[k] || 0)])) });
      setN(EMPTY); load(); toast.success("Food added");
    } catch (e) { toast.error(e.message); }
  };
  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <p className="text-sm font-semibold">Add food (values per 100 g, with a cited source)</p>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
          {["key", "name", "aliases", "source", "default_unit", "serving_g", ...NUM].map((k) => (
            <Input key={k} data-testid={`admin-new-${k}`} placeholder={k === "serving_g" ? "grams per unit" : k} value={n[k]} onChange={(e) => setN({ ...n, [k]: e.target.value })} className="h-8 text-xs" />
          ))}
          <Select value={n.diet} onValueChange={(v) => setN({ ...n, diet: v })}><SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{["vegan", "veg", "egg", "fish", "meat"].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select>
        </div>
        <Button data-testid="admin-food-add" size="sm" onClick={add} disabled={!n.key || !n.name || !n.source} className="rounded-full bg-emerald-700"><Plus className="h-4 w-4 mr-1" />Add food</Button>
      </Card>
      <div className="overflow-x-auto"><table className="text-xs w-full"><thead><tr className="text-left text-stone-500"><th>Name</th>{NUM.map((k) => <th key={k}>{k}</th>)}<th>Active</th><th /></tr></thead>
        <tbody>{foods.map((f) => <FoodRow key={f.id} food={f} onSaved={load} />)}</tbody></table></div>
    </div>
  );
};

const Users = () => {
  const [rows, setRows] = useState([]);
  useEffect(() => { supabase.from("profiles").select("id, full_name, fitness_goal, daily_calorie_goal, is_admin, created_at").order("created_at", { ascending: false }).then(({ data }) => setRows(data || [])); }, []);
  return <Card><table className="w-full text-sm"><thead><tr className="text-left text-stone-500"><th>Name</th><th>Goal</th><th>kcal target</th><th>Role</th><th>Joined</th></tr></thead>
    <tbody>{rows.map((r) => <tr key={r.id} className="border-b border-stone-100"><td className="py-2">{r.full_name || "-"}</td><td>{r.fitness_goal || "-"}</td><td>{r.daily_calorie_goal}</td><td>{r.is_admin ? "Admin" : "User"}</td><td>{format(new Date(r.created_at), "d MMM yyyy")}</td></tr>)}</tbody></table></Card>;
};

const Consults = () => {
  const [rows, setRows] = useState([]);
  const load = () => supabase.from("consultation_requests").select("*").order("created_at", { ascending: false }).then(({ data }) => setRows(data || []));
  useEffect(() => { load(); }, []);
  return <Card className="divide-y divide-stone-100">{rows.map((r) => (
    <div key={r.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
      <div className="flex-1"><p className="font-semibold">{r.name} · {r.concern}</p><p className="text-xs text-stone-500">{r.email} · {r.category} · preferred {r.preferred_date || "any"}</p>{r.description && <p className="text-xs text-stone-600">{r.description}</p>}</div>
      <Select value={r.status} onValueChange={async (v) => { try { await updateRow("consultation_requests", r.id, { status: v }); load(); } catch (e) { toast.error(e.message); } }}>
        <SelectTrigger data-testid={`admin-consult-status-${r.id}`} className="h-8 w-32"><SelectValue /></SelectTrigger>
        <SelectContent>{["pending", "confirmed", "completed"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
    </div>
  ))}{!rows.length && <p className="text-sm text-stone-500 py-3">No requests.</p>}</Card>;
};

export default function Admin() {
  const { profile } = useProfile();
  if (profile && !profile.is_admin) return <Navigate to="/dashboard" replace />;
  return (
    <AppLayout title="Admin" subtitle="Users, food database and consultation requests">
      <Tabs defaultValue="foods">
        <TabsList><TabsTrigger value="foods" data-testid="admin-tab-foods">Food database</TabsTrigger><TabsTrigger value="users" data-testid="admin-tab-users">Users</TabsTrigger><TabsTrigger value="consults" data-testid="admin-tab-consults">Consultations</TabsTrigger></TabsList>
        <TabsContent value="foods"><Foods /></TabsContent>
        <TabsContent value="users"><Users /></TabsContent>
        <TabsContent value="consults"><Consults /></TabsContent>
      </Tabs>
      <p className="mt-6 text-xs text-stone-500">Premium plan prices and wellness content are edited in <code>frontend/src/lib/content.js</code>.</p>
    </AppLayout>
  );
}
