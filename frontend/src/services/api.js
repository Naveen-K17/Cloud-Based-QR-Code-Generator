import axios from "axios";
import { auth } from "./firebase";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use(async (config) => {
  if (auth?.currentUser) {
    const token = await auth.currentUser.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(error, fallback = "Something went wrong.") {
  if (error?.code === "ERR_NETWORK" || error?.message === "Network Error") {
    return `Cannot connect to the FastAPI backend at ${API_BASE_URL}. Double-click start-cloudqr.bat (or start uvicorn on port 8000) and try again.`;
  }
  if (error?.response?.data?.detail) {
    const detail = error.response.data.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  }
  if (error?.message) return error.message;
  return fallback;
}

export default api;
