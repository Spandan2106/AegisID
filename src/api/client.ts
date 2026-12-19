const API_BASE = import.meta.env.VITE_API_URL || "/api";

type ApiEnvelope<T> = { success?: boolean; data?: T; message?: string; error?: string };

async function request<T = any>(endpoint: string, options: RequestInit = {}, isFormData = false): Promise<T> {
  const token = localStorage.getItem("aegis_token");
  const token = sessionStorage.getItem("aegis_token");
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!isFormData && options.body !== undefined) headers.set("Content-Type", "application/json");
  headers.set("Accept", "application/json");

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Network request failed";
    throw new Error(`Cannot reach the AegisID API. Check that the Spring Boot backend is running. (${detail})`);
  }

  const text = await response.text();
  let body: any = null;
  if (text.trim()) {
    try { body = JSON.parse(text); }
    catch { body = text; }
  }

  if (!response.ok) {
    const message = typeof body === "object" && body
      ? body.message || body.error || body.detail
      : typeof body === "string" ? body : "";
    const defaults: Record<number, string> = {
      401: "Your session is not authenticated. Sign in again.",
      403: "Your account does not have permission to perform this action.",
      404: `The API endpoint ${endpoint} was not found.`,
      500: "The server could not complete the request. Check the backend logs.",
    };
    throw new Error(message || defaults[response.status] || `API request failed (HTTP ${response.status}).`);
  }
  if (body && typeof body === "object" && body.success === false) {
    throw new Error(body.message || body.error || "The API rejected the request.");
  }
  // Spring returns raw DTOs/lists, while the legacy Express mock used {success,data}.
  if (body && typeof body === "object" && body.success === true && "data" in body) return body.data as T;
  return body as T;
}

export const api = {
  get: <T = any>(endpoint: string) => request<T>(endpoint, { method: "GET" }),
  post: <T = any>(endpoint: string, body: any) => request<T>(endpoint, { method: "POST", body: JSON.stringify(body) }),
  postFormData: <T = any>(endpoint: string, formData: FormData) => request<T>(endpoint, { method: "POST", body: formData }, true),
  put: <T = any>(endpoint: string, body?: any) => request<T>(endpoint, { method: "PUT", body: body === undefined ? undefined : JSON.stringify(body) }),
  delete: <T = any>(endpoint: string) => request<T>(endpoint, { method: "DELETE" }),
};
