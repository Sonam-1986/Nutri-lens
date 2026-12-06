import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { getPreferences, getProfile } from "@/lib/api";

const ProfileContext = createContext(null);

export const ProfileProvider = ({ children }) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setError("");
      const [p, prefs] = await Promise.all([getProfile(user.id), getPreferences(user.id)]);
      setProfile({ ...p, diet_type: prefs?.diet_type ?? null, restrictions: prefs?.restrictions ?? [], other_allergies: prefs?.other_allergies ?? "" });
    } catch (e) {
      setError(e.message);
    }
  }, [user.id]);

  useEffect(() => { refresh(); }, [refresh]);
  return <ProfileContext.Provider value={{ profile, refresh, error }}>{children}</ProfileContext.Provider>;
};

export const useProfile = () => useContext(ProfileContext);
