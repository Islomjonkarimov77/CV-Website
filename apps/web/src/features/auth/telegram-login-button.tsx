"use client";

import { useEffect, useEffectEvent, useRef } from "react";

export interface TelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

declare global {
  interface Window {
    __cvTelegramAuth?: (user: TelegramUser) => void;
  }
}

/** Rasmiy Telegram Login Widget (bot domeni BotFather'da /setdomain orqali ulangan bo'lishi kerak). */
export function TelegramLoginButton({ bot, lang, onAuth }: { bot: string; lang: string; onAuth: (u: TelegramUser) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const handle = useEffectEvent((u: TelegramUser) => onAuth(u));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    window.__cvTelegramAuth = (u) => handle(u);
    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.async = true;
    script.setAttribute("data-telegram-login", bot);
    script.setAttribute("data-size", "large");
    script.setAttribute("data-radius", "8");
    script.setAttribute("data-lang", lang);
    script.setAttribute("data-request-access", "write");
    script.setAttribute("data-onauth", "__cvTelegramAuth(user)");
    el.appendChild(script);
    return () => {
      el.innerHTML = "";
      delete window.__cvTelegramAuth;
    };
  }, [bot, lang]);

  return <div ref={ref} className="flex min-h-10 justify-center" />;
}
