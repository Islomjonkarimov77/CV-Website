"use client";

import type { Resume } from "@cv/schema";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

let refreshing: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  refreshing ??= fetch("/api/v1/auth/refresh", { method: "POST", credentials: "same-origin" })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => setTimeout(() => (refreshing = null), 0));
  return refreshing;
}

/** API'ga so'rov: access token muddati tugasa, bir marta jimgina yangilab qayta urinadi. */
export async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    ...init,
    credentials: "same-origin",
    headers: { ...(init.body ? { "content-type": "application/json" } : {}), ...init.headers },
  });
  if (res.status === 401 && retry && !path.startsWith("/auth/refresh")) {
    if (await refreshSession()) return api<T>(path, init, false);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
    throw new ApiError(res.status, body?.error?.code ?? "HTTP_ERROR", body?.error?.message ?? res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export async function apiBlob(path: string, retry = true): Promise<Blob> {
  const res = await fetch(`/api/v1${path}`, { credentials: "same-origin" });
  if (res.status === 401 && retry && (await refreshSession())) return apiBlob(path, false);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
    throw new ApiError(res.status, body?.error?.code ?? "HTTP_ERROR", body?.error?.message ?? res.statusText);
  }
  return res.blob();
}

export interface PublicUser {
  id: string;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  telegramUsername: string | null;
  hasTelegram: boolean;
  plan: "free" | "premium";
  role: "user" | "admin";
}

export interface ResumeDto {
  id: string;
  version: number;
  updatedAt: string;
  resume: Resume;
}

export interface ResumeSummary {
  id: string;
  title: string;
  templateId: string;
  locale: string;
  updatedAt: string;
}

export interface Providers {
  google: boolean;
  telegram: { bot: string } | null;
}

export const json = (body: unknown) => JSON.stringify(body);
