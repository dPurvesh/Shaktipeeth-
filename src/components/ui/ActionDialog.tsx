import { useEffect, useState } from "react";
import { X } from "lucide-react";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E59]/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-md rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-modal"
      >
        <div className="flex items-start justify-between gap-3">
          <h3 id="confirm-dialog-title" className="text-base font-bold text-[#0B2E59]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-[#5B7083] hover:bg-[#EEF7F8] hover:text-[#0B2E59]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-2 text-sm text-[#42576A] leading-relaxed">{description}</p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="focus-ring rounded-xl border border-[#D7E3EC] bg-white px-4 py-2 text-xs font-semibold text-[#0B2E59] hover:bg-[#EEF7F8]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`focus-ring rounded-xl px-4 py-2 text-xs font-semibold text-white ${
              destructive ? "bg-[#A64B44] hover:bg-[#873A34]" : "bg-[#0B2E59] hover:bg-[#173B5D]"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

type PromptDialogProps = {
  open: boolean;
  title: string;
  description: string;
  placeholder?: string;
  submitLabel?: string;
  cancelLabel?: string;
  required?: boolean;
  onSubmit: (value: string) => void;
  onCancel: () => void;
};

export function PromptDialog({
  open,
  title,
  description,
  placeholder = "Enter details...",
  submitLabel = "Submit",
  cancelLabel = "Cancel",
  required = true,
  onSubmit,
  onCancel,
}: PromptDialogProps) {
  const [value, setValue] = useState("");

  useEffect(() => {
    if (!open) {
      setValue("");
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E59]/50 p-4 backdrop-blur-sm">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="prompt-dialog-title"
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = value.trim();
          if (required && !trimmed) return;
          onSubmit(trimmed);
          setValue("");
        }}
        className="w-full max-w-md rounded-2xl border border-[#D7E3EC] bg-white p-6 shadow-modal"
      >
        <div className="flex items-start justify-between gap-3">
          <h3 id="prompt-dialog-title" className="text-base font-bold text-[#0B2E59]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-[#5B7083] hover:bg-[#EEF7F8] hover:text-[#0B2E59]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-2 text-sm text-[#42576A] leading-relaxed">{description}</p>
        <textarea
          autoFocus
          rows={3}
          required={required}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          className="form-field mt-4"
        />
        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="focus-ring rounded-xl border border-[#D7E3EC] bg-white px-4 py-2 text-xs font-semibold text-[#0B2E59] hover:bg-[#EEF7F8]"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            className="focus-ring rounded-xl bg-[#A64B44] px-4 py-2 text-xs font-semibold text-white hover:bg-[#873A34]"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
