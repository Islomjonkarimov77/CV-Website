"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  /** Xato faqat foydalanuvchi maydondan chiqqandan keyin ko'rsatiladi */
  validate?: (value: string) => string | null;
  multiline?: boolean;
  rows?: number;
  type?: ComponentProps<"input">["type"];
  inputMode?: ComponentProps<"input">["inputMode"];
  autoComplete?: string;
  maxLength?: number;
  className?: string;
  /** Yorliq yonidagi qo'shimcha tugma (masalan, AI) */
  action?: ReactNode;
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  validate,
  multiline,
  rows = 4,
  type = "text",
  inputMode,
  autoComplete,
  maxLength,
  className,
  action,
}: TextFieldProps) {
  const id = useId();
  const [touched, setTouched] = useState(false);
  const error = touched && value ? (validate?.(value) ?? null) : null;
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  const common = {
    id,
    value,
    placeholder,
    maxLength,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    onBlur: () => setTouched(true),
  };

  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      {action ? (
        <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          {action}
        </div>
      ) : (
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
      )}
      {multiline ? (
        <Textarea {...common} rows={rows} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input
          {...common}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {hint && !error ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </Field>
  );
}

/** <input type="month"> qiymati "YYYY-MM" — sxemadagi format bilan bir xil. */
export function MonthField({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type="month"
        value={value}
        disabled={disabled}
        min="1960-01"
        max="2040-12"
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}
