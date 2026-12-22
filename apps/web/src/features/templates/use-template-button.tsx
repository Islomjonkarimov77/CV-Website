"use client";

import type { TemplateId } from "@cv/schema";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEditorStore } from "@/features/editor/store";
import { useRouter } from "@/i18n/navigation";

export function UseTemplateButton({ id, label }: { id: TemplateId; label: string }) {
  const router = useRouter();
  return (
    <Button
      className="w-full"
      variant="secondary"
      onClick={() => {
        useEditorStore.getState().setTheme({ templateId: id });
        router.push("/editor");
      }}
    >
      {label}
      <ArrowRight />
    </Button>
  );
}
