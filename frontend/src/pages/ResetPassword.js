import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";

export default function ResetPassword() {
  const nav = useNavigate();
  const [ready, setReady] = useState(false);
  const [pw, setPw] = useState({ a: "", b: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setReady(!!data.session));
    const { data } = supabase.auth.onAuthStateChange((e, s) => { if (e === "PASSWORD_RECOVERY" || s) setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (pw.a !== pw.b) return setMsg("Passwords do not match.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw.a });
    setBusy(false);
    if (error) return setMsg(error.message);
    nav("/dashboard", { replace: true });
  };

  return (
    <div className="min-h-screen grid place-items-center bg-[#F7FAF7] px-6">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-2xl border border-stone-200 shadow-sm p-6 space-y-4">
        <h1 className="font-display text-2xl font-bold">Set a new password</h1>
        {!ready ? <p data-testid="reset-invalid" className="text-sm text-stone-600">Open this page from the reset link in your email. Links expire after a while; request a new one from the login page if needed.</p> : (
          <>
            <div className="space-y-1.5"><Label>New password</Label><Input data-testid="reset-password-input" type="password" minLength={6} required value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Confirm password</Label><Input data-testid="reset-password-confirm-input" type="password" minLength={6} required value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} /></div>
            <Button data-testid="reset-password-submit" type="submit" disabled={busy} className="w-full rounded-full bg-emerald-700 hover:bg-emerald-800">{busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Update password</Button>
          </>
        )}
        {msg && <p className="text-sm text-red-600">{msg}</p>}
      </form>
    </div>
  );
}
