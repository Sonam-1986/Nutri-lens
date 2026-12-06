import { Link, Navigate } from "react-router-dom";
import { Camera, HeartPulse, Leaf, PieChart, Scale, Sparkles, UtensilsCrossed, Flower2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const HERO = "https://images.unsplash.com/photo-1611599537845-1c7aca0091c0?auto=format&fit=crop&w=1600&q=80";
const FEATURES = [
  [UtensilsCrossed, "Type it, we calculate it", "Write \"2 roti and 1 katori dal\" and get energy, protein, carbs, fat, fibre, sugar and sodium instantly."],
  [Camera, "Scan Your Food", "Snap a photo. AI identifies each food and estimates portions you can edit before saving."],
  [PieChart, "Nutrition Analysis", "See today's gaps against personal targets and tap Improve My Diet for suited foods."],
  [Scale, "BMI & weight tracking", "Calculate BMI, track weight trends and see your healthy-weight range."],
  [HeartPulse, "Health concerns", "Get a careful, food-first wellness report. Never a diagnosis."],
  [Flower2, "Yoga & meditation", "Short routines for strength, flexibility, sleep and stress."],
];

export default function Landing() {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to="/dashboard" replace />;
  return (
    <div className="min-h-screen bg-[#F7FAF7]">
      <header className="flex items-center justify-between px-6 sm:px-12 h-20">
        <div className="flex items-center gap-2"><div className="h-9 w-9 rounded-xl bg-emerald-700 grid place-items-center"><Leaf className="h-5 w-5 text-lime-300" /></div><span className="font-display text-2xl font-bold text-emerald-950">NutriLens</span></div>
        <Link to="/auth" data-testid="landing-login-link" className="rounded-full border border-emerald-700 px-5 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">Log in</Link>
      </header>
      <section className="px-6 sm:px-12 pb-16 grid lg:grid-cols-2 gap-10 items-center">
        <div className="nl-rise">
          <span className="inline-flex items-center gap-1 rounded-full bg-lime-300 text-emerald-950 px-3 py-1 text-xs font-bold"><Sparkles className="h-3.5 w-3.5" />Your Personal AI Nutrition & Wellness Companion</span>
          <h1 className="mt-5 font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-emerald-950 leading-[1.05]">Eat Smart.<br />Live Healthy.<br /><span className="text-orange-500">Understand Your Nutrition.</span></h1>
          <p className="mt-5 text-base text-stone-600 max-w-lg">NutriLens turns everyday meals, from roti and dal to idli, poha and paneer, into clear nutrition numbers and personal guidance.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/auth?mode=register" data-testid="landing-get-started" className="rounded-full bg-orange-500 hover:bg-orange-600 px-7 py-3 text-white font-bold shadow-lg">Get started free</Link>
            <Link to="/auth" className="rounded-full bg-emerald-950 hover:bg-emerald-900 px-7 py-3 text-white font-semibold">I have an account</Link>
          </div>
        </div>
        <div className="relative rounded-[2rem] overflow-hidden shadow-2xl aspect-[4/3]">
          <img src={HERO} alt="Healthy meal bowl" className="h-full w-full object-cover" />
          <div className="absolute bottom-5 left-5 right-5 rounded-2xl bg-emerald-950/90 text-white p-4 backdrop-blur">
            <p className="text-xs text-emerald-300 font-semibold uppercase tracking-wider">Try typing: "2 boiled eggs + 2 slices brown bread"</p>
            <p className="mt-1 font-mono text-sm">313 kcal · P 21g · C 28g · F 13g · Fibre 4g</p>
          </div>
        </div>
      </section>
      <section className="bg-emerald-950 px-6 sm:px-12 py-16">
        <h2 className="font-display text-3xl font-bold text-white">Everything for mindful eating</h2>
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map(([Icon, t, d]) => (
            <div key={t} className="rounded-2xl bg-white/5 border border-white/10 p-6 hover:bg-white/10 transition-colors">
              <div className="h-10 w-10 rounded-xl bg-lime-300 grid place-items-center"><Icon className="h-5 w-5 text-emerald-950" /></div>
              <p className="mt-4 font-semibold text-white text-lg">{t}</p><p className="mt-1 text-sm text-emerald-100/80">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <footer className="px-6 sm:px-12 py-8 text-xs text-stone-500">NutriLens provides general nutrition information and is not a substitute for professional medical advice.</footer>
    </div>
  );
}
