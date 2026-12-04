// Small helper for calling the Anamil API from React.
//
// Usage in a page or context:
//   import { api, ApiError } from "../api/client";
//   const crafts = await api.get("/crafts");
//   await api.post("/bookings", { lessonId, date, time });
//
// Where requests go:
//   - Development: "/api/..." is forwarded by Vite to http://localhost:4000 (see vite.config.js)
//   - Production:  VITE_API_URL is set to the live API address on Render
const BASE_URL = `${import.meta.env.VITE_API_URL || ""}/api`;

const TOKEN_KEY = "anamil-token";
const DEV_USER_KEY = "anamil-dev-user";

// Login token (Walaa saves it after login and clears it on logout)
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Error with the HTTP status and the server's field errors, so pages can show them
export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

async function request(method, path, body) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  // Development only, until real login is merged: act as a seeded user.
  // In the browser console:
  //   localStorage.setItem("anamil-dev-user", JSON.stringify({ id: "<user _id>", role: "learner" }))
  if (import.meta.env.DEV && !token) {
    try {
      const devUser = JSON.parse(localStorage.getItem(DEV_USER_KEY));
      if (devUser?.id && devUser?.role) {
        headers["x-user-id"] = devUser.id;
        headers["x-user-role"] = devUser.role;
      }
    } catch {
      // No dev user set
    }
  }

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Please check your connection and try again.", 0);
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(data?.message || `Request failed (${response.status})`, response.status, data?.details || []);
  }

  // A successful answer that is not JSON usually means the request reached the
  // wrong server (e.g. VITE_API_URL missing on the live site), so fail clearly
  if (data === null) {
    throw new ApiError("Unexpected response from the server. Please try again later.", response.status);
  }

  // The API answers { success: true, data: ... }; return just the data
  return data && "data" in data ? data.data : data;
}

export const api = {
  get: (path) => request("GET", path),
  post: (path, body = {}) => request("POST", path, body),
  put: (path, body = {}) => request("PUT", path, body),
  patch: (path, body = {}) => request("PATCH", path, body),
  delete: (path) => request("DELETE", path),
};
