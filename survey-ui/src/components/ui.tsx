import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { formatDay, toPercent } from "../lib/format";
import { button } from "../lib/styles";
import { surveyStatus, type SurveyStatus } from "../lib/survey-status";
import type { ReportOptionStatDto, ReportSurveyListItemDto } from "../types/report.types";

export function PageHeader({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-[26px] leading-tight font-semibold tracking-tight text-ink">{title}</h1>
        {description ? <p className="mt-1.5 text-sm text-muted">{description}</p> : null}
      </div>
      {action}
    </header>
  );
}

const STATUS: Record<SurveyStatus | "done", { label: string; className: string }> = {
  done: { label: "Dolduruldu", className: "bg-soft text-ink" },
  open: { label: "Açık", className: "bg-accent-soft text-accent-strong" },
  upcoming: { label: "Başlamadı", className: "bg-warn-soft text-warn" },
  ended: { label: "Bitti", className: "bg-soft text-muted" },
  passive: { label: "Pasif", className: "bg-soft text-muted" },
};

export function StatusBadge({ status }: { status: SurveyStatus | "done" }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${s.className}`}>
      {s.label}
    </span>
  );
}

/** Oran çubuğu; sayısı yanında yazıldığı için ekran okuyucudan gizli */
export function Meter({ percent }: { percent: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-accent-soft" aria-hidden="true">
      <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-lg bg-soft ${className}`} aria-hidden="true" />;
}

export function PageSkeleton() {
  return (
    <div role="status" aria-label="Yükleniyor" className="space-y-8">
      <Skeleton className="h-14 max-w-72" />
      <Skeleton className="h-80" />
    </div>
  );
}

export type Stat = { label: string; value: ReactNode; hint?: ReactNode; to?: string };

/** Yan yana sayılar; ayrım yalnız ince çizgiyle */
export function StatStrip({ stats, columns }: { stats: Stat[]; columns: string }) {
  return (
    <ul className={`grid gap-px overflow-hidden rounded-xl border border-line bg-line ${columns}`}>
      {stats.map(({ label, value, hint, to }) => {
        const content = (
          <>
            <div className="text-xs text-muted sm:text-sm">{label}</div>
            <div className="mt-1 text-3xl font-semibold tracking-tight">{value}</div>
            {hint ? <div className="mt-1 text-xs text-muted">{hint}</div> : null}
          </>
        );
        return (
          <li key={label} className="bg-white">
            {to ? (
              <Link to={to} className="block h-full px-3 py-4 transition-colors hover:bg-soft sm:px-5">
                {content}
              </Link>
            ) : (
              <div className="px-3 py-4 sm:px-5">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-line px-5 py-10 text-center text-sm text-muted">{children}</p>;
}

/** Telefonda ikincil sütunlar gizlenir; satırlar bilgiyi başlığın altında gösterir */
export function Table({ head, children }: { head: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <table className="w-full text-left text-sm [&_td]:px-3 [&_td]:py-3 [&_td:first-child]:pl-5 [&_td:last-child]:pr-5 [&_th]:px-3 [&_th]:py-3 [&_th]:font-medium [&_th:first-child]:pl-5 [&_th:last-child]:pr-5">
        <thead className="hidden border-b border-line bg-soft text-xs text-muted sm:table-header-group">
          <tr>{head}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function SurveyResultRow({ survey }: { survey: ReportSurveyListItemDto }) {
  const percent = toPercent(survey.submissionRate);
  return (
    <li>
      <Link
        to={`/admin/reports/${survey.id}`}
        className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2.5 px-5 py-4 transition-colors hover:bg-soft sm:grid-cols-[minmax(0,1fr)_6rem_12rem_7.5rem]"
      >
        <div className="min-w-0">
          <div className="font-medium break-words">{survey.title}</div>
          <div className="mt-0.5 text-xs text-muted">
            {formatDay(survey.startAtUtc)} – {formatDay(survey.endAtUtc)}
          </div>
        </div>
        <div className="justify-self-end sm:justify-self-start">
          <StatusBadge status={surveyStatus(survey)} />
        </div>
        <Meter percent={percent} />
        <div className="text-right text-sm whitespace-nowrap">
          <span className="font-semibold">%{percent}</span>
          <span className="ml-2.5 text-muted">
            {survey.submittedCount} / {survey.assignedCount}
          </span>
        </div>
      </Link>
    </li>
  );
}

export function OptionBars({ options }: { options: ReportOptionStatDto[] }) {
  return (
    <ul className="space-y-4">
      {options.map((o) => (
        <li key={o.optionId}>
          <div className="mb-1.5 flex justify-between gap-4 text-sm">
            <span className="min-w-0 break-words">{o.optionText}</span>
            <span className="whitespace-nowrap">
              <span className="font-semibold">%{toPercent(o.ratio)}</span>
              <span className="ml-2.5 text-muted">{o.count} kişi</span>
            </span>
          </div>
          <Meter percent={toPercent(o.ratio)} />
        </li>
      ))}
    </ul>
  );
}

/** Veri alınamadığında; boş liste gibi görünüp yanıltmasın */
export function LoadError() {
  return (
    <div role="alert" className="rounded-xl border border-line px-5 py-10 text-center">
      <p className="font-medium">Bilgiler alınamadı</p>
      <p className="mt-1 mb-5 text-sm text-muted">Bağlantını kontrol edip yeniden dene.</p>
      <button type="button" className={button.secondary} onClick={() => window.location.reload()}>
        Yeniden dene
      </button>
    </div>
  );
}
