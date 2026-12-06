import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ProfileProvider } from "@/context/ProfileContext";
import Landing from "@/pages/Landing";
import AuthPage from "@/pages/AuthPage";
import ResetPassword from "@/pages/ResetPassword";
import Dashboard from "@/pages/Dashboard";
import Profile from "@/pages/Profile";
import BMI from "@/pages/BMI";
import Meals from "@/pages/Meals";
import Scan from "@/pages/Scan";
import Analysis from "@/pages/Analysis";
import DietPlan from "@/pages/DietPlan";
import HealthConcerns from "@/pages/HealthConcerns";
import Wellness from "@/pages/Wellness";
import History from "@/pages/History";
import Consultation from "@/pages/Consultation";
import Premium from "@/pages/Premium";
import Settings from "@/pages/Settings";
import Admin from "@/pages/Admin";

const Protected = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen grid place-items-center"><Loader2 className="h-6 w-6 animate-spin text-stone-400" /></div>;
  return user ? <ProfileProvider><Outlet /></ProfileProvider> : <Navigate to="/auth" replace />;
};

const PAGES = [["dashboard", Dashboard], ["profile", Profile], ["bmi", BMI], ["meals", Meals], ["scan", Scan], ["analysis", Analysis],
  ["diet-plan", DietPlan], ["health", HealthConcerns], ["wellness", Wellness], ["history", History], ["consultation", Consultation],
  ["premium", Premium], ["settings", Settings], ["admin", Admin]];

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route element={<Protected />}>
            {PAGES.map(([p, C]) => <Route key={p} path={`/${p}`} element={<C />} />)}
            <Route path="/goals" element={<Navigate to="/profile" replace />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors />
    </AuthProvider>
  );
}

export default App;
