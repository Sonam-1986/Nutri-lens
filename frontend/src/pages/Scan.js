import { useState } from "react";
import { Camera, Loader2, ScanLine, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AppLayout, Card, Eyebrow } from "@/components/AppLayout";
import { NutritionItemsEditor } from "@/components/NutritionItemsEditor";
import { Totals } from "@/components/AddMealDialog";
import { useAuth } from "@/context/AuthContext";
import { apiPost, createMeal, insertRow } from "@/lib/api";
import { MEAL_TYPES, sumItems, toMealRecord } from "@/lib/nutrition";

const toBase64 = (file) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result);
  r.onerror = rej;
  r.readAsDataURL(file);
});

export default function Scan() {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [items, setItems] = useState(null);
  const [meal, setMeal] = useState("lunch");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const pick = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) return setError("Photo must be under 5 MB.");
    setError(""); setItems(null); setFile(f); setPreview(URL.createObjectURL(f));
  };

  const analyze = async () => {
    setBusy("scan"); setError("");
    try {
      const { items: found } = await apiPost("/nutrition/scan", { image_base64: await toBase64(file) });
      if (!found.length) setError("No food was recognised in this photo. Try a clearer, closer picture.");
      setItems(found);
    } catch (e) { setError(e.response?.data?.detail || e.message); } finally { setBusy(""); }
  };

  const save = async () => {
    setBusy("save");
    try {
      const saved = await createMeal(user.id, { ...toMealRecord(items), meal_type: meal, entry_source: "scan", notes: "Scanned from photo", eaten_at: new Date().toISOString() }, file);
      await insertRow("food_image_analyses", { user_id: user.id, meal_id: saved.id, image_path: saved.image_path, items: toMealRecord(items).items, totals: sumItems(items.filter((i) => i.found)) });
      toast.success("Scanned meal saved to My Meals");
      setFile(null); setPreview(""); setItems(null);
    } catch (e) { toast.error(e.message); } finally { setBusy(""); }
  };

  return (
    <AppLayout title="Scan Your Food" subtitle="Snap or upload a photo. AI identifies the foods; nutrition comes from the food database">
      <div className="grid lg:grid-cols-[380px_1fr] gap-6">
        <Card className="space-y-4">
          <div className="aspect-square rounded-2xl overflow-hidden bg-emerald-950 grid place-items-center">
            {preview ? <img data-testid="scan-preview" src={preview} alt="Meal preview" className="h-full w-full object-cover" /> : <ScanLine className="h-16 w-16 text-lime-300" />}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="cursor-pointer"><span className="flex items-center justify-center gap-2 rounded-full border border-stone-300 py-2 text-sm font-semibold hover:border-emerald-600"><Camera className="h-4 w-4" />Camera</span>
              <input data-testid="scan-camera-input" type="file" accept="image/*" capture="environment" className="sr-only" onChange={pick} /></label>
            <label className="cursor-pointer"><span className="flex items-center justify-center gap-2 rounded-full border border-stone-300 py-2 text-sm font-semibold hover:border-emerald-600"><Upload className="h-4 w-4" />Upload</span>
              <input data-testid="scan-upload-input" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pick} /></label>
          </div>
          <Button data-testid="scan-analyze-button" onClick={analyze} disabled={!file || !!busy} className="w-full rounded-full bg-orange-500 hover:bg-orange-600 font-semibold">
            {busy === "scan" ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ScanLine className="h-4 w-4 mr-2" />}Analyze food
          </Button>
          {error && <p data-testid="scan-error" className="text-sm text-red-600">{error}</p>}
        </Card>
        <div className="space-y-4">
          {!items && <Card><Eyebrow>How it works</Eyebrow><p className="mt-2 text-sm text-stone-600">The AI vision model identifies each food and estimates its portion from the photo. Nutrition values are then looked up in the NutriLens food database (IFCT 2017, USDA). All photo-based values are <b>estimates</b>; review and edit them before saving.</p></Card>}
          {items?.length > 0 && (
            <>
              <p data-testid="scan-estimate-label" className="rounded-xl bg-yellow-100 text-yellow-900 text-sm font-semibold p-3">Estimated from photo: check each food and portion, then edit or remove anything that's wrong.</p>
              <NutritionItemsEditor items={items} setItems={setItems} />
              <Totals items={items} />
              <div className="flex flex-wrap items-center gap-3">
                <Select value={meal} onValueChange={setMeal}><SelectTrigger data-testid="scan-meal-select" className="w-44"><SelectValue /></SelectTrigger>
                  <SelectContent>{MEAL_TYPES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select>
                <Button data-testid="scan-save-button" onClick={save} disabled={!!busy || !items.some((i) => i.found)} className="rounded-full bg-emerald-700 hover:bg-emerald-800 font-semibold">
                  {busy === "save" && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Add to My Meals
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
