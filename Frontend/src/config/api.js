const rawBackendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";
export const BACKEND_URL = rawBackendUrl.replace(/\/+$/, "");

const rawFrontendUrl =
  import.meta.env.VITE_FRONTEND_URL ||
  (typeof window !== "undefined" ? window.location.origin : "http://localhost:5173");
export const FRONTEND_URL = rawFrontendUrl.replace(/\/+$/, "");
