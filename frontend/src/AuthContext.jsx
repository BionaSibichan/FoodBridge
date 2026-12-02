import { createContext, useContext, useEffect, useState } from "react";
import api from "./api";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = () => api.get("/auth/profile/").then((r) => setUser(r.data));

  useEffect(() => {
    if (localStorage.getItem("access")) loadProfile().catch(() => localStorage.clear()).finally(() => setLoading(false));
    else setLoading(false);
  }, []);

  const login = async (username, password) => {
    const { data } = await api.post("/auth/login/", { username, password });
    localStorage.setItem("access", data.access);
    localStorage.setItem("refresh", data.refresh);
    await loadProfile();
  };

  const logout = async () => {
    try { await api.post("/auth/logout/", { refresh: localStorage.getItem("refresh") }); } catch {}
    localStorage.clear();
    setUser(null);
  };

  return <Ctx.Provider value={{ user, loading, login, logout }}>{children}</Ctx.Provider>;
}
