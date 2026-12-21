"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Serverda false, brauzerda true: localStorage'ga bog'liq UI'ni gidratatsiyadan keyin ko'rsatish uchun. */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
