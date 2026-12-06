import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Loader2, Send, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { AppLayout, Card, Eyebrow } from "@/components/AppLayout";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { insertRow, listOwn } from "@/lib/api";
import { FAQ } from "@/lib/content";

const CATS = ["General Nutrition", "Weight Management", "Diet Planning", "Wellness & Lifestyle", "Other"];
const STATUS = { pending: "bg-yellow-100 text-yellow-800", confirmed: "bg-cyan-100 text-cyan-800", completed: "bg-emerald-100 text-emerald-800" };
const TIPS = ["Fill half your plate with vegetables and salad.", "Include a protein source (dal, paneer, eggs, curd, legumes) in every meal.",
  "Choose whole grains like whole-wheat roti, brown rice or millets more often.", "Drink water through the day; limit sugary drinks.",
  "Keep fried snacks and sweets occasional.", "Aim for 7-9 hours of sleep and 150 minutes of activity a week."];

export default function Consultation() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const [f, setF] = useState({ name: "", email: user.email, concern: "", category: CATS[0], preferred_date: "", description: "" });
  const [list, setList] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (profile?.full_name) setF((x) => ({ ...x, name: x.name || profile.full_name })); }, [profile]);
  const load = () => listOwn("consultation_requests", { userId: user.id }).then(setList).catch(() => setList([]));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await insertRow("consultation_requests", { ...f, user_id: user.id, preferred_date: f.preferred_date || null, description: f.description.trim() || null });
      toast.success("Request submitted. Status: Pending");
      setF({ ...f, concern: "", description: "", preferred_date: "" });
      load();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  return (
    <AppLayout title="Free Consultation" subtitle="General nutrition guidance and consultation requests">
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Card><Eyebrow>Free general nutrition guidance</Eyebrow>
            <ul className="mt-2 list-disc pl-5 text-sm text-stone-600 space-y-1">{TIPS.map((t) => <li key={t}>{t}</li>)}</ul></Card>
          <Card data-testid="professionals-section"><Eyebrow>Doctors & nutritionists</Eyebrow>
            <p className="mt-2 text-sm text-stone-600 flex gap-2"><UserCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />No verified professionals are listed yet. NutriLens will only show doctors and registered dietitians after their credentials are verified. Until then, your request is reviewed by the NutriLens team and you'll see status updates below.</p></Card>
          <Card><Eyebrow>Frequently asked questions</Eyebrow>
            <Accordion type="single" collapsible className="mt-1">{FAQ.map(([q, a], i) => (
              <AccordionItem key={q} value={`f${i}`}><AccordionTrigger data-testid={`faq-${i}`} className="text-sm text-left">{q}</AccordionTrigger><AccordionContent className="text-sm text-stone-600">{a}</AccordionContent></AccordionItem>
            ))}</Accordion></Card>
        </div>
        <div className="space-y-6">
          <Card>
            <Eyebrow>Request a consultation</Eyebrow>
            <form onSubmit={submit} className="mt-3 grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label>Name</Label><Input data-testid="consult-name-input" required maxLength={120} value={f.name} onChange={set("name")} /></div>
              <div className="space-y-1.5"><Label>Email</Label><Input data-testid="consult-email-input" type="email" required value={f.email} onChange={set("email")} /></div>
              <div className="space-y-1.5"><Label>Concern</Label><Input data-testid="consult-concern-input" required maxLength={200} value={f.concern} onChange={set("concern")} /></div>
              <div className="space-y-1.5"><Label>Category</Label>
                <Select value={f.category} onValueChange={set("category")}><SelectTrigger data-testid="consult-category-select"><SelectValue /></SelectTrigger>
                  <SelectContent>{CATS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><Label>Preferred date</Label><Input data-testid="consult-date-input" type="date" min={format(new Date(), "yyyy-MM-dd")} value={f.preferred_date} onChange={set("preferred_date")} /></div>
              <div className="space-y-1.5 sm:col-span-2"><Label>Description</Label><Textarea data-testid="consult-description-input" maxLength={2000} value={f.description} onChange={set("description")} /></div>
              <Button data-testid="consult-submit-button" type="submit" disabled={busy} className="sm:col-span-2 rounded-full bg-orange-500 hover:bg-orange-600 font-bold">
                {busy ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}Submit request
              </Button>
            </form>
          </Card>
          <Card><Eyebrow>My requests</Eyebrow>
            <div data-testid="consult-list" className="mt-2 divide-y divide-stone-100">
              {!list.length && <p className="text-sm text-stone-500 py-3">No requests yet.</p>}
              {list.map((r) => (
                <div key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div><p className="font-semibold">{r.concern}</p><p className="text-xs text-stone-500">{r.category} · {format(new Date(r.created_at), "d MMM yyyy")}</p></div>
                  <span data-testid={`consult-status-${r.id}`} className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${STATUS[r.status]}`}>{r.status}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
