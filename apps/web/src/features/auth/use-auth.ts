"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, type Providers, type PublicUser } from "@/lib/api";

export const meKey = ["auth", "me"] as const;

/** Joriy foydalanuvchi; kirmagan bo'lsa null (xato emas). */
export function useMe() {
  return useQuery({
    queryKey: meKey,
    queryFn: async () => {
      try {
        return (await api<{ user: PublicUser | null }>("/auth/me")).user;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
      }
    },
    staleTime: 60_000,
  });
}

export function useProviders() {
  return useQuery({ queryKey: ["auth", "providers"], queryFn: () => api<Providers>("/auth/providers"), staleTime: 5 * 60_000 });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<{ ok: true }>("/auth/logout", { method: "POST" }),
    onSettled: () => {
      qc.setQueryData(meKey, null);
      qc.removeQueries({ queryKey: ["resumes"] });
    },
  });
}
