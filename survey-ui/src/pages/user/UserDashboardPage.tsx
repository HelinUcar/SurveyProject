import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

import { getAssignedSurveys } from '../../app/surveys.api';
import type { AssignedSurvey } from '../../types/survey.types';

function isNowBetween(startIso: string, endIso: string) {
  const now = Date.now();
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  if (Number.isNaN(s) || Number.isNaN(e)) return true;
  return now >= s && now <= e;
}

function StatCard({
  title,
  value,
  hint,
}: {
  title: string;
  value: number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
      <div className="text-sm font-medium text-gray-700">{title}</div>
      <div className="mt-2 text-3xl font-semibold text-gray-900">{value}</div>
      {hint && <div className="mt-2 text-xs text-gray-500">{hint}</div>}
    </div>
  );
}

export default function UserDashboardPage() {
  const [items, setItems] = useState<AssignedSurvey[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await getAssignedSurveys();
        setItems(data);
      } catch (err: unknown) {
        const e = err as { response?: { data?: { message?: string } }; message?: string };
        toast.error(e?.response?.data?.message ?? e?.message ?? 'Anketler alınamadı');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const stats = useMemo(() => {
    const total = items.length;

    const completed = items.filter((x) => x.isCompleted).length;

    const active = items.filter(
      (x) => x.isActive && !x.isCompleted && isNowBetween(x.startAtUtc, x.endAtUtc),
    ).length;

    return { total, active, completed };
  }, [items]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-600">
            Anket durumunu buradan takip edebilirsin.
          </p>
        </div>

        <Link
          to="/surveys"
          className="shrink-0 rounded-lg bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-800"
        >
          Anketlerim
        </Link>
      </div>

      {loading ? (
        <div className="text-sm text-gray-600">Yükleniyor...</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Sahip olduğun anketler"
            value={stats.total}
            hint="Sana atanmış tüm anketler"
          />
          <StatCard
            title="Aktif anket"
            value={stats.active}
            hint="Şu an doldurulabilir olanlar"
          />
          <StatCard
            title="Bitirilen anket"
            value={stats.completed}
            hint="Tamamladığın anketler"
          />
        </div>
      )}

      <div className="rounded-2xl border border-gray-200/60 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              Atanan anketlere nasıl ulaşırım?
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Kısa yol haritası:
            </p>
          </div>

          <Link
            to="/surveys"
            className="shrink-0 rounded-lg border border-gray-200/60 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            Atanan Anketler
          </Link>
        </div>

        <ol className="mt-4 space-y-3 text-sm text-gray-700">
          <li className="flex gap-3">
            <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">
              1
            </span>
            <div>
              Sol menüden <span className="font-medium">Anketler</span> bölümüne gir.
            </div>
          </li>

          <li className="flex gap-3">
            <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">
              2
            </span>
            <div>
              <span className="font-medium">Aktif</span> ve{' '}
              <span className="font-medium">Bekliyor</span> olanlarda{' '}
              <span className="font-medium">Doldur</span> butonu aktif olur.
            </div>
          </li>

          <li className="flex gap-3">
            <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">
              3
            </span>
            <div>
              Ankete girip soruları cevapla ve <span className="font-medium">Gönder</span> ile tamamla.
            </div>
          </li>

          <li className="flex gap-3">
            <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">
              4
            </span>
            <div>
              Tamamlayınca durum <span className="font-medium">Dolduruldu</span> olur.
            </div>
          </li>
        </ol>
      </div>
    </div>
  );
}
