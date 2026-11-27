const rawBackendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";
export const BACKEND_URL = rawBackendUrl.replace(/\/+$/, "");

const rawFrontendUrl =
  import.meta.env.VITE_FRONTEND_URL ||
  (typeof window !== "undefined" ? window.location.origin : "http://localhost:5173");
export const FRONTEND_URL = rawFrontendUrl.replace(/\/+$/, "");

export function getAuthToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("token") || localStorage.getItem("userid") || "";
}

export function getAdminToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("admin_token") || "";
}

export function getAuthHeaders(extra = {}, isAdminReq = false) {
  const token = isAdminReq ? getAdminToken() : getAuthToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
}

const PUBLIC_AUTH_PATHS = [
  "/user/login",
  "/register/user",
  "/freelancehub/admin/login"
];

export function installAuthFetchInterceptor() {
  if (typeof window === "undefined" || window.__fhAuthFetchInstalled) return;
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input, init = {}) => {
    const urlStr = typeof input === "string" ? input : (input?.url || "");
    const isBackendCall = urlStr.startsWith(BACKEND_URL);
    const isPublicAuth = PUBLIC_AUTH_PATHS.some((p) => urlStr.includes(p));

    if (!isBackendCall || isPublicAuth) {
      return originalFetch(input, init);
    }

    const isAdminEndpoint = urlStr.includes("/freelancehub/admin/");
    const token = isAdminEndpoint ? getAdminToken() : getAuthToken();

    let nextInit = { ...init };
    if (token) {
      if (init.headers instanceof Headers) {
        const hdrs = new Headers(init.headers);
        if (!hdrs.has("Authorization")) {
          hdrs.set("Authorization", `Bearer ${token}`);
        }
        nextInit.headers = hdrs;
      } else if (Array.isArray(init.headers)) {
        const hasAuth = init.headers.some(([k]) => String(k).toLowerCase() === "authorization");
        nextInit.headers = hasAuth
          ? init.headers
          : [...init.headers, ["Authorization", `Bearer ${token}`]];
      } else {
        const plain = { ...(init.headers || {}) };
        if (!plain.Authorization && !plain.authorization) {
          plain.Authorization = `Bearer ${token}`;
        }
        nextInit.headers = plain;
      }
    }

    const response = await originalFetch(input, nextInit);
    if (response.status === 401) {
      if (isAdminEndpoint) {
        localStorage.removeItem("admin_token");
        localStorage.removeItem("admin_name");
        localStorage.removeItem("admin_email");
        window.dispatchEvent(new CustomEvent("fh-auth-expired", { detail: { isAdmin: true } }));
      } else {
        window.dispatchEvent(new CustomEvent("fh-auth-expired", { detail: { isAdmin: false } }));
      }
    }
    return response;
  };

  window.__fhAuthFetchInstalled = true;
}

if (typeof window !== "undefined") {
  installAuthFetchInterceptor();
}
