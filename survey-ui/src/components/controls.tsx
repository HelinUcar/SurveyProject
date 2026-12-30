import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeftIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";

import { button, field, iconButton } from "../lib/styles";

export function SearchInput({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  return (
    <div className="relative w-full sm:w-72">
      <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3 h-4.5 w-4.5 -translate-y-1/2 text-muted" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${field} pl-9.5`}
      />
    </div>
  );
}

export function FilterTabs<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: T; label: string; count?: number }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`min-h-10 rounded-lg px-3.5 text-sm font-medium transition-colors ${
            o.value === value ? "bg-accent-soft text-accent-strong" : "text-muted hover:bg-soft hover:text-ink"
          }`}
        >
          {o.label}
          {o.count === undefined ? null : <span className="ml-1.5 font-normal">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Sıralanabilir sütun başlığı */
export function SortHeader({
  children,
  direction,
  onClick,
  className = "",
}: {
  children: ReactNode;
  direction?: "asc" | "desc";
  onClick: () => void;
  className?: string;
}) {
  const Icon = direction === "asc" ? ChevronUpIcon : ChevronDownIcon;
  return (
    <th
      className={className}
      aria-sort={direction ? (direction === "asc" ? "ascending" : "descending") : "none"}
    >
      <button type="button" onClick={onClick} className="group inline-flex items-center gap-1 hover:text-ink">
        {children}
        <Icon className={`h-3.5 w-3.5 ${direction ? "" : "opacity-0 group-hover:opacity-60"}`} />
      </button>
    </th>
  );
}

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Sayfalar" className="flex items-center justify-between gap-3">
      <span className="text-sm text-muted">
        Sayfa {page} / {totalPages}
      </span>
      <div className="flex gap-2">
        <button type="button" className={button.secondary} disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Önceki
        </button>
        <button
          type="button"
          className={button.secondary}
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Sonraki
        </button>
      </div>
    </nav>
  );
}

export function RowActions({ name, editTo, onDelete }: { name: string; editTo: string; onDelete: () => void }) {
  return (
    <div className="-mr-2 flex justify-end">
      <Link to={editTo} className={iconButton} aria-label={`Düzenle: ${name}`} title="Düzenle">
        <PencilSquareIcon className="h-5 w-5" />
      </Link>
      <button
        type="button"
        onClick={onDelete}
        className={`${iconButton} hover:bg-danger-soft hover:text-danger`}
        aria-label={`Sil: ${name}`}
        title="Sil"
      >
        <TrashIcon className="h-5 w-5" />
      </button>
    </div>
  );
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
      <ArrowLeftIcon className="h-4 w-4" />
      {children}
    </Link>
  );
}

export function FormField({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function FormActions({ cancelTo, saving }: { cancelTo: string; saving: boolean }) {
  return (
    <div className="flex justify-end gap-2">
      <Link to={cancelTo} className={button.secondary}>
        Vazgeç
      </Link>
      <button type="submit" disabled={saving} className={button.primary}>
        {saving ? "Kaydediliyor…" : "Kaydet"}
      </button>
    </div>
  );
}

/** Yalnız açıkken ekrana konur; odak pencerede kalır, Esc ve dışına tıklama kapatır */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto max-h-[85dvh] w-[min(34rem,calc(100vw-2.5rem))] overflow-y-auto rounded-xl bg-white text-ink backdrop:bg-ink/40"
    >
      <div className="p-6">
        <h2 className="mb-4 text-lg font-semibold tracking-tight">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}

export function ConfirmDelete({
  title,
  name,
  onConfirm,
  onClose,
}: {
  title: string;
  name: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-muted">
        <span className="font-medium break-words text-ink">{name}</span> kalıcı olarak silinecek.
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className={button.secondary} onClick={onClose}>
          Vazgeç
        </button>
        <button
          type="button"
          className={button.danger}
          onClick={() => {
            onClose();
            onConfirm();
          }}
        >
          Sil
        </button>
      </div>
    </Modal>
  );
}
