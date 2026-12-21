"use client";

import type { Section } from "@cv/schema";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { ChevronDown, ChevronUp, ChevronsUpDown, Plus, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Field, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { TextField } from "../form-fields";
import { ItemForm, itemLabel } from "../item-forms";
import { useEditorStore } from "../store";

const MAX_ITEMS: Record<Section["type"], number> = {
  experience: 30,
  education: 20,
  skills: 60,
  languages: 20,
  certificates: 30,
  projects: 30,
  custom: 30,
};

export function SectionStep({ section, onRemoved }: { section: Section; onRemoved: () => void }) {
  const t = useTranslations("Editor.section");
  const { addItem, updateItem, removeItem, moveItem, updateSection, removeSection } = useEditorStore.getState();
  const [openId, setOpenId] = useState<string | null>(section.items.at(-1)?.id ?? null);
  const visibleId = useId();
  const compact = section.type === "skills" || section.type === "languages";

  return (
    <div className="flex flex-col gap-5">
      <div className="grid items-end gap-4 sm:grid-cols-[1fr_auto]">
        <TextField label={t("titleLabel")} value={section.title} maxLength={120} onChange={(v) => updateSection(section.id, { title: v })} />
        <Field orientation="horizontal" className="h-9">
          <Switch id={visibleId} checked={section.visible} onCheckedChange={(v) => updateSection(section.id, { visible: v })} />
          <FieldLabel htmlFor={visibleId} className="font-normal whitespace-nowrap">
            {t("visible")}
          </FieldLabel>
        </Field>
      </div>

      {section.items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {section.items.map((item, index) => {
            const label = itemLabel(section.type, item) || t("untitled");
            const open = openId === item.id;
            return (
              <li key={item.id}>
                <Card className="gap-0 py-0">
                  <Collapsible open={open} onOpenChange={(o) => setOpenId(o ? item.id : null)}>
                    <div className="flex items-center gap-1 py-1 pr-2 pl-1">
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" className="min-w-0 flex-1 justify-start font-medium">
                          <ChevronsUpDown className="text-muted-foreground" />
                          <span className="truncate">{label}</span>
                        </Button>
                      </CollapsibleTrigger>
                      <Button variant="ghost" size="icon-sm" aria-label={t("moveUp")} disabled={index === 0} onClick={() => moveItem(section.id, item.id, -1)}>
                        <ChevronUp />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("moveDown")}
                        disabled={index === section.items.length - 1}
                        onClick={() => moveItem(section.id, item.id, 1)}
                      >
                        <ChevronDown />
                      </Button>
                      <Button variant="ghost" size="icon-sm" aria-label={t("remove")} onClick={() => removeItem(section.id, item.id)}>
                        <Trash2 />
                      </Button>
                    </div>
                    <CollapsibleContent className="border-t px-4 py-4">
                      <ItemForm type={section.type} item={item} onChange={(patch) => updateItem(section.id, item.id, patch)} />
                    </CollapsibleContent>
                  </Collapsible>
                </Card>
              </li>
            );
          })}
        </ol>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant={compact || section.items.length > 0 ? "outline" : "default"}
          disabled={section.items.length >= MAX_ITEMS[section.type]}
          onClick={() => setOpenId(addItem(section.id))}
        >
          <Plus />
          {t("add")}
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              <Trash2 />
              {t("removeSection")}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("removeSection")}</AlertDialogTitle>
              <AlertDialogDescription>{t("removeSectionConfirm")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  removeSection(section.id);
                  onRemoved();
                }}
              >
                {t("remove")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
