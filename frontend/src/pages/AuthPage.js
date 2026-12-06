import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Leaf, MailCheck, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AUTH, LOGIN, REGISTER } from "@/constants/testIds";

const HERO = "https://images.unsplash.com/photo-1611599537845-1c7aca0091c0?auto=format&fit=crop&w=1400&q=80";

const Field = ({ id, label, ...props }) => (
  <div className="space-y-1.5">
    <Label htmlFor={id} className="text-stone-700">{label}</Label>
    <Input id={id} className="h-11 rounded-xl bg-white" {...props} />
  </div>
);

const ConfirmBanner = ({ email, onBack }) => {
  const [msg, setMsg] = useState("");
  const resend = async () => {
    const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: window.location.origin } });
    setMsg(error ? error.message : "Confirmation email sent again.");
  };
  return (
    <div data-testid={AUTH.confirmBanner} className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 space-y-4 nl-rise">
      <MailCheck className="h-8 w-8 text-emerald-700" />
      <h3 className="font-display text-xl font-semibold text-stone-900">Check your email</h3>
      <p className="text-sm text-stone-600">We sent a confirmation link to <b>{email}</b>. Confirm it, then log in.</p>
      {msg && <p className="text-sm text-emerald-800">{msg}</p>}
      <div className="flex gap-3">
        <Button data-testid={AUTH.resendButton} variant="outline" className="rounded-full" onClick={resend}>Resend email</Button>
        <Button data-testid={AUTH.backToLogin} className="rounded-full bg-emerald-700 hover:bg-emerald-800" onClick={onBack}>Back to login</Button>
      </div>
    </div>
  );
};

export default function AuthPage() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState(new URLSearchParams(window.location.search).get("mode") === "register" ? "register" : "login");
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [forgot, setForgot] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  if (!loading && user) return <Navigate to="/dashboard" replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const sendReset = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    const { error: err } = await supabase.auth.resetPasswordForEmail(form.email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (err) return setError(err.message);
    setResetSent(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (tab === "register" && form.password !== form.confirm) return setError("Passwords do not match.");
    setBusy(true);
    const email = form.email.trim();
    const res = tab === "login"
      ? await supabase.auth.signInWithPassword({ email, password: form.password })
      : await supabase.auth.signUp({ email, password: form.password, options: { data: { full_name: form.name.trim() }, emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (res.error) {
      if (res.error.code === "email_not_confirmed") return setPendingEmail(email);
      return setError(res.error.message);
    }
    if (tab === "register" && !res.data.session) setPendingEmail(email);
  };

  const submitBtn = (id, text) => (
    <Button data-testid={id} type="submit" disabled={busy} className="w-full h-11 rounded-full bg-emerald-700 hover:bg-emerald-800 transition-colors">
      {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}{text}
    </Button>
  );

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.1fr_1fr] bg-[#F7FAF7]">
      <div className="relative hidden lg:block">
        <img src={HERO} alt="Healthy bowl" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/85 via-emerald-950/20 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-white nl-rise">
          <p className="text-xs tracking-[0.2em] uppercase text-emerald-200">Mindful nutrition</p>
          <h1 className="font-display text-5xl font-extrabold mt-3 leading-tight">See what you eat.<br />Every plate, every gram.</h1>
        </div>
      </div>
      <div className="flex items-center px-6 sm:px-16 py-12">
        <div className="w-full max-w-md space-y-8">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-emerald-700 grid place-items-center"><Leaf className="h-5 w-5 text-white" /></div>
            <span className="font-display text-2xl font-bold text-stone-900">NutriLens</span>
          </div>
          {forgot ? (
            <form onSubmit={sendReset} className="space-y-5">
              <h3 className="font-display text-xl font-semibold">Reset your password</h3>
              {resetSent ? <p data-testid="forgot-sent" className="text-sm text-emerald-800 bg-emerald-50 rounded-xl p-4">If an account exists for that email, a reset link is on its way.</p> : (
                <>
                  <Field id="f-email" label="Email" type="email" required value={form.email} onChange={set("email")} data-testid="forgot-email-input" />
                  {submitBtn("forgot-submit-button", "Send reset link")}
                </>
              )}
              {error && <p data-testid={AUTH.error} className="text-sm text-red-600">{error}</p>}
              <button type="button" data-testid="forgot-back-button" onClick={() => { setForgot(false); setResetSent(false); setError(""); }} className="text-sm font-semibold text-emerald-700 hover:underline">Back to login</button>
            </form>
          ) : pendingEmail ? (
            <ConfirmBanner email={pendingEmail} onBack={() => { setPendingEmail(""); setTab("login"); }} />
          ) : (
            <Tabs value={tab} onValueChange={(v) => { setTab(v); setError(""); }}>
              <TabsList className="grid grid-cols-2 rounded-full h-11 bg-stone-100 p-1">
                <TabsTrigger data-testid={AUTH.tabLogin} value="login" className="rounded-full">Log in</TabsTrigger>
                <TabsTrigger data-testid={AUTH.tabRegister} value="register" className="rounded-full">Create account</TabsTrigger>
              </TabsList>
              <form onSubmit={submit} className="mt-8 space-y-5">
                <TabsContent value="login" className="space-y-5 mt-0">
                  <Field id="l-email" label="Email" type="email" required value={form.email} onChange={set("email")} data-testid={LOGIN.emailInput} />
                  <Field id="l-pass" label="Password" type="password" required value={form.password} onChange={set("password")} data-testid={LOGIN.passwordInput} />
                  {submitBtn(LOGIN.submitButton, "Log in")}
                  <button type="button" data-testid={LOGIN.forgotPasswordLink} onClick={() => { setForgot(true); setError(""); }} className="text-sm font-semibold text-emerald-700 hover:underline">Forgot password?</button>
                </TabsContent>
                <TabsContent value="register" className="space-y-5 mt-0">
                  <Field id="r-name" label="Name" required value={form.name} onChange={set("name")} data-testid={REGISTER.nameInput} />
                  <Field id="r-email" label="Email" type="email" required value={form.email} onChange={set("email")} data-testid={REGISTER.emailInput} />
                  <Field id="r-pass" label="Password" type="password" minLength={6} required value={form.password} onChange={set("password")} data-testid={REGISTER.passwordInput} />
                  <Field id="r-conf" label="Confirm password" type="password" minLength={6} required value={form.confirm} onChange={set("confirm")} data-testid={REGISTER.passwordConfirmInput} />
                  {submitBtn(REGISTER.submitButton, "Create account")}
                </TabsContent>
                {error && <p data-testid={AUTH.error} className="text-sm text-red-600">{error}</p>}
              </form>
            </Tabs>
          )}
        </div>
      </div>
    </div>
  );
}
