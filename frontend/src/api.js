import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api" });

api.interceptors.request.use((c) => {
  const t = localStorage.getItem("access");
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});

// On 401, try to refresh the access token once, then retry the original request.
api.interceptors.response.use((r) => r, async (err) => {
  const orig = err.config;
  if (err.response?.status === 401 && !orig._retry && localStorage.getItem("refresh")) {
    orig._retry = true;
    try {
      const { data } = await axios.post(`${api.defaults.baseURL}/auth/token/refresh/`, { refresh: localStorage.getItem("refresh") });
      localStorage.setItem("access", data.access);
      if (data.refresh) localStorage.setItem("refresh", data.refresh);
      orig.headers.Authorization = `Bearer ${data.access}`;
      return api(orig);
    } catch {
      localStorage.clear();
      window.location = "/login";
    }
  }
  return Promise.reject(err);
});

export const errText = (e) => {
  const d = e.response?.data;
  return d ? d.detail || JSON.stringify(d) : e.message;
};
export default api;
