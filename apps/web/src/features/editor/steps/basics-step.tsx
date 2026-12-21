"use client";

import { createId } from "@cv/schema";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FieldDescription, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";
import { TextField } from "../form-fields";
import { photoFileToDataUrl } from "../photo";
import { useEditorStore } from "../store";
import { isEmail, isHttpUrl } from "../validators";

export function BasicsStep() {
  const t = useTranslations("Editor.basics");
  const basics = useEditorStore((s) => s.resume.content.basics);
  const update = useEditorStore((s) => s.updateBasics);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    try {
      update({ photo: await photoFileToDataUrl(file) });
    } catch {
      toast.error(t("photoError"));
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <FieldGroup>
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label={t("fullName")} placeholder={t("fullNamePh")} value={basics.fullName} onChange={(v) => update({ fullName: v })} autoComplete="name" maxLength={120} />
        <TextField label={t("headline")} placeholder={t("headlinePh")} value={basics.headline} onChange={(v) => update({ headline: v })} autoComplete="organization-title" maxLength={120} />
        <TextField
          label={t("email")}
          placeholder={t("emailPh")}
          value={basics.email}
          onChange={(v) => update({ email: v.trim() })}
          type="email"
          inputMode="email"
          autoComplete="email"
          validate={(v) => (isEmail(v) ? null : t("emailError"))}
          maxLength={120}
        />
        <TextField label={t("phone")} placeholder={t("phonePh")} value={basics.phone} onChange={(v) => update({ phone: v })} type="tel" inputMode="tel" autoComplete="tel" maxLength={40} />
        <TextField className="sm:col-span-2" label={t("location")} placeholder={t("locationPh")} value={basics.location} onChange={(v) => update({ location: v })} autoComplete="address-level2" maxLength={120} />
      </div>

      <FieldSet>
        <FieldLegend variant="label">{t("photo")}</FieldLegend>
        <div className="flex items-center gap-4">
          {basics.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- data URL, optimallashtirish kerak emas
            <img src={basics.photo} alt="" className="size-16 rounded-full object-cover ring-1 ring-border" />
          ) : (
            <div className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ImagePlus className="size-6" aria-hidden />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              {t("photoUpload")}
            </Button>
            {basics.photo ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => update({ photo: "" })}>
                {t("photoRemove")}
              </Button>
            ) : null}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => onPhoto(e.target.files?.[0])}
          />
        </div>
        <FieldDescription>{t("photoHint")}</FieldDescription>
      </FieldSet>

      <FieldSet>
        <FieldLegend variant="label">{t("links")}</FieldLegend>
        <div className="flex flex-col gap-3">
          {basics.links.map((link) => (
            <div key={link.id} className="grid grid-cols-[1fr_2fr_auto] items-end gap-2">
              <TextField
                label={t("linkLabel")}
                placeholder={t("linkLabelPh")}
                value={link.label}
                maxLength={120}
                onChange={(v) => update({ links: basics.links.map((l) => (l.id === link.id ? { ...l, label: v } : l)) })}
              />
              <TextField
                label={t("linkUrl")}
                placeholder={t("linkUrlPh")}
                value={link.url}
                type="url"
                inputMode="url"
                maxLength={500}
                validate={(v) => (isHttpUrl(v) ? null : t("urlError"))}
                onChange={(v) => update({ links: basics.links.map((l) => (l.id === link.id ? { ...l, url: v.trim() } : l)) })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("photoRemove")}
                onClick={() => update({ links: basics.links.filter((l) => l.id !== link.id) })}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          {basics.links.length < 10 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => update({ links: [...basics.links, { id: createId(), label: "", url: "" }] })}
            >
              <Plus />
              {t("linkAdd")}
            </Button>
          ) : null}
        </div>
      </FieldSet>
    </FieldGroup>
  );
}
