import { useState } from "react";
import { Loader2, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AppLayout, Card, Eyebrow } from "@/components/AppLayout";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

export default function Settings() {
  const { user, signOut } = useAuth();
  const [pw, setPw] = useState({ a: "", b: "" });
  const [busy, setBusy] = useState(false);
  const change = async (e) => {
    e.preventDefault();
    if (pw.a !== pw.b) return toast.error("Passwords do not match");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw.a });
    setBusy(false);
    if (error) return toast.error(error.message);
    setPw({ a: "", b: "" });
    toast.success("Password updated");
  };
  return (
    <AppLayout title="Settings">
      <div className="grid lg:grid-cols-2 gap-6 max-w-4xl">
        <Card className="space-y-2"><Eyebrow>Account</Eyebrow>
          <p data-testid="settings-email" className="text-sm">Signed in as <b>{user.email}</b></p>
          <p className="text-xs text-stone-500">Your data is stored in your Supabase project and protected by row-level security. Only you can read it.</p>
          <Button data-testid="settings-logout-button" variant="outline" onClick={signOut} className="rounded-full mt-2"><LogOut className="h-4 w-4 mr-2" />Log out</Button>
        </Card>
        <Card><Eyebrow>Change password</Eyebrow>
          <form onSubmit={change} className="mt-3 space-y-3">
            <div className="space-y-1.5"><Label>New password</Label><Input data-testid="settings-password-input" type="password" minLength={6} required value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Confirm password</Label><Input data-testid="settings-password-confirm-input" type="password" minLength={6} required value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} /></div>
            <Button data-testid="settings-password-save" type="submit" disabled={busy} className="rounded-full bg-emerald-700 hover:bg-emerald-800">{busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Update password</Button>
          </form>
        </Card>
      </div>
    </AppLayout>
  );
}
