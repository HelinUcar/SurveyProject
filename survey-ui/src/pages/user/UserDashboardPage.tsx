import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { getAssignedSurveys } from "../../app/surveys.api";
import { EmptyState, LoadError, PageHeader, PageSkeleton, StatStrip } from "../../components/ui";
import { errorMessage } from "../../lib/errors";
import { formatDay, timeOf } from "../../lib/format";
import { button, panel } from "../../lib/styles";
import { surveyStatus } from "../../lib/survey-status";
import type { AssignedSurvey } from "../../types/survey.types";

export default function UserDashboardPage() {
  const [items, setItems] = useState<AssignedSurvey[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getAssignedSurveys()
      .then(setItems)
      .catch((err: unknown) => {
        setFailed(true);
        toast.error(errorMessage(err, "Anketler alınamadı"));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (failed) return <LoadError />;

  const waiting = items
    .filter((s) => !s.isCompleted && surveyStatus(s) === "open")
    .sort((a, b) => timeOf(a.endAtUtc) - timeOf(b.endAtUtc));

  return (
    <div className="space-y-10">
      <PageHeader
        title="Genel bakış"
        description={
          waiting.length > 0 ? `Doldurmanı bekleyen ${waiting.length} anket var.` : "Şu an doldurman gereken anket yok."
        }
      />

      <StatStrip
        columns="grid-cols-3"
        stats={[
          { label: "Bekleyen", value: waiting.length },
          { label: "Doldurulan", value: items.filter((s) => s.isCompleted).length },
          { label: "Toplam", value: items.length },
        ]}
      />

      <section>
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight">Seni bekleyenler</h2>
          <Link to="/surveys" className="text-sm font-medium text-accent hover:text-accent-strong hover:underline">
            Tüm anketlerim
          </Link>
        </div>
        {waiting.length === 0 ? (
          <EmptyState>Yeni bir anket atandığında burada görünür.</EmptyState>
        ) : (
          <ul className={`divide-y divide-line ${panel}`}>
            {waiting.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-5">
                <div className="min-w-0 flex-1 basis-56">
                  <div className="font-medium break-words">{s.title}</div>
                  {s.description ? <p className="mt-0.5 text-sm break-words text-muted">{s.description}</p> : null}
                  <div className="mt-1.5 text-xs text-muted">Bitiş: {formatDay(s.endAtUtc)}</div>
                </div>
                <Link to={`/surveys/${s.id}/fill`} className={button.primary}>
                  Doldur
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
