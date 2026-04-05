import axios from "axios";

export const coreApi = axios.create({ baseURL: "/api/core" });
export const contentApi = axios.create({ baseURL: "/api/content" });
export const aiApi = axios.create({ baseURL: "/api/ai" });

// Attach Clerk JWT to every request
export function setAuthToken(token: string | null) {
  for (const client of [coreApi, contentApi, aiApi]) {
    if (token) {
      client.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    } else {
      delete client.defaults.headers.common["Authorization"];
    }
  }
}
