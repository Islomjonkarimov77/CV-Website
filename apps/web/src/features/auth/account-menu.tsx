"use client";

import { Crown, LayoutDashboard, LogOut, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useRouter } from "@/i18n/navigation";
import { useLogout, useMe } from "./use-auth";

export function AccountMenu({ loginLabel }: { loginLabel: string }) {
  const t = useTranslations("Auth");
  const td = useTranslations("Dashboard");
  const router = useRouter();
  const { data: me, isLoading } = useMe();
  const logout = useLogout();

  if (isLoading) return <Skeleton className="hidden size-8 rounded-full sm:block" />;
  if (!me) {
    return (
      <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
        <Link href="/login">{loginLabel}</Link>
      </Button>
    );
  }
  const initials = me.name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "U";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label={t("account")}>
          <Avatar className="size-8">
            {me.avatarUrl && <AvatarImage src={me.avatarUrl} alt="" />}
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex flex-col gap-1">
          <span className="truncate">{me.name}</span>
          <Badge variant={me.plan === "premium" ? "default" : "secondary"} className="w-fit">
            {td(`plan.${me.plan}`)}
          </Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard">
            <LayoutDashboard />
            {td("title")}
          </Link>
        </DropdownMenuItem>
        {me.plan !== "premium" && (
          <DropdownMenuItem asChild>
            <Link href="/premium">
              <Crown />
              {t("getPremium")}
            </Link>
          </DropdownMenuItem>
        )}
        {me.role === "admin" && (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <ShieldCheck />
              {t("admin")}
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => logout.mutate(undefined, { onSettled: () => router.push("/") })}>
          <LogOut />
          {t("logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
