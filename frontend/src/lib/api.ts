import { useAuth } from "../store/auth";
import type { Activity, Comment, Document, Notification, Permission, User, Version, Workspace } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";

type TokenPair = {
  access_token: string;
  refresh_token: string;
  user: User;
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = useAuth.getState().accessToken;
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers
    }
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(error.detail ?? "Request failed");
  }

  return response.json() as Promise<T>;
}

export const api = {
  login: (email: string, password: string) => request<TokenPair>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (name: string, email: string, password: string) =>
    request<TokenPair>("/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) }),
  listDocuments: () => request<Document[]>("/documents"),
  searchDocuments: (q: string) => request<Document[]>(`/documents/search?q=${encodeURIComponent(q)}`),
  createDocument: (title: string) => request<Document>("/documents", { method: "POST", body: JSON.stringify({ title }) }),
  getDocument: (id: string) => request<Document>(`/documents/${id}`),
  updateDocument: (id: string, data: Partial<Pick<Document, "title" | "content" | "is_public">>) =>
    request<Document>(`/documents/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  shareDocument: (id: string, email: string, permission: Permission) =>
    request<{ message: string }>(`/documents/${id}/share`, { method: "POST", body: JSON.stringify({ email, permission }) }),
  listComments: (id: string) => request<Comment[]>(`/documents/${id}/comments`),
  createComment: (id: string, body: string) => request<Comment>(`/documents/${id}/comments`, { method: "POST", body: JSON.stringify({ body }) }),
  listVersions: (id: string) => request<Version[]>(`/documents/${id}/versions`),
  listActivity: (id: string) => request<Activity[]>(`/documents/${id}/activity`),
  listNotifications: () => request<Notification[]>("/notifications"),
  listWorkspaces: () => request<Workspace[]>("/workspaces"),
  createWorkspace: (name: string) => request<Workspace>("/workspaces", { method: "POST", body: JSON.stringify({ name }) }),
  aiAssist: (action: string, text: string) => request<{ action: string; result: string }>("/ai/assist", { method: "POST", body: JSON.stringify({ action, text }) })
};
