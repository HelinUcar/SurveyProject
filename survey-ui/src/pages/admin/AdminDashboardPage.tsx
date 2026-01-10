import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import { getAdminDashboardCounts } from "../../app/admin.dashboard.api";

// reports api (senin projede zaten vardı)
import {
  getReportSurveyStats,
  getReportQuestionStats,
  listSurveySubmissions,
} from "../../app/admin.reports.api";

// admin list api (sende var olanlar)
import { listUsers } from "../../app/admin.users.api";
import { listAnswerTemplates } from "../../app/adminAnswerTemplates.api";
import { listQuestions } from "../../app/adminQuestions.api";
import { listAdminSurveys } from "../../app/adminSurveys.api";

// types
import type {
  ReportQuestionStatsDto,
  ReportSurveyStatsDto,
} from "../../types/report.types";

type Counts = {
  totalUsers: number;
  totalTemplates: number;
  totalQuestions: number;
  totalSurveys: number;
};

type SurveyListItem = {
  id: string;
  title: string;
  createdAtUtc?: string;
};

function StatCard({
  title,
  value,
  hint,
  to,
}: {
  title: string;
  value: number;
  hint: string;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="block rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm transition hover:bg-gray-50/50"
    >
      <div className="text-xs text-gray-500">{title}</div>
      <div className="mt-1 text-2xl font-semibold text-gray-900">{value}</div>
      <div className="mt-2 text-xs text-gray-500">{hint}</div>
    </Link>
  );
}

function Card({
  title,
  subtitle,
  children,
  right,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-gray-900">{title}</div>
          {subtitle ? (
            <div className="mt-1 text-xs text-gray-500">{subtitle}</div>
          ) : null}
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function formatDateShort(iso?: string) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit" });
}

function clamp01(n: number) {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function toDayKey(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  // YYYY-MM-DD
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function lastNDaysKeys(n: number) {
  const out: string[] = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    out.push(`${y}-${m}-${day}`);
  }
  return out;
}
function RoadmapCard({
  title,
  desc,
  steps,
  to,
  cta,
}: {
  title: string;
  desc: string;
  steps: string[];
  to: string;
  cta: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200/60 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-gray-900">{title}</div>
          <div className="mt-1 text-sm text-gray-600">{desc}</div>
        </div>
        <Link
          to={to}
          className="shrink-0 rounded-lg bg-gray-900 px-3 py-2 text-sm text-white hover:bg-gray-800"
        >
          {cta}
        </Link>
      </div>

      <div className="mt-4 space-y-2">
        {steps.map((s) => (
          <div
            key={s}
            className="flex items-start gap-2 rounded-xl border border-gray-200/60 bg-gray-50/60 p-3"
          >
            <span className="mt-0.5 inline-block h-2 w-2 rounded-full bg-gray-400" />
            <div className="text-sm text-gray-700">{s}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * NOT: Pie chart’ta renk belirtmemek normalde iyi ama Recharts varsayılanı çok “rastgele”.
 * Burada Cell rengi setlemezsek hepsi aynı renge dönebiliyor.
 * İstersen kaldırabilirsin.
 */
const PIE_COLORS = [
  "#6366f1",
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#a855f7",
];

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);

  // top KPI cards
  const [counts, setCounts] = useState<Counts | null>(null);

  // surveys for charts
  const [surveys, setSurveys] = useState<SurveyListItem[]>([]);
  const [selectedSurveyId, setSelectedSurveyId] = useState<string>("");

  // chart data
  const [surveyStats, setSurveyStats] = useState<
    Array<ReportSurveyStatsDto & { surveyId: string }>
  >([]);
  const [questionStats, setQuestionStats] = useState<ReportQuestionStatsDto[]>(
    []
  );
  const [submissionsByDay, setSubmissionsByDay] = useState<
    Array<{ day: string; count: number }>
  >([]);

  // activity (last 7 days)
  const [activity, setActivity] = useState<
    Array<{
      day: string;
      users: number;
      templates: number;
      questions: number;
      surveys: number;
    }>
  >([]);

  async function loadDashboard() {
    try {
      setLoading(true);

      // 1) counts
      const c = await getAdminDashboardCounts();
      setCounts(c);

      // 2) surveys list (admin)
      const sList = await listAdminSurveys(); // sende olmalı
      const mapped: SurveyListItem[] = sList.map((x: any) => ({
        id: String(x.id),
        title: String(x.title ?? "Survey"),
        createdAtUtc:
          typeof x.createdAtUtc === "string" ? x.createdAtUtc : undefined,
      }));
      setSurveys(mapped);

      // default selection
      const defaultId = mapped[0]?.id ?? "";
      setSelectedSurveyId(defaultId);

      // 3) Bar chart: son 5 anketin stats’ı
      const top5 = mapped.slice(0, 5);
      const statsArr = await Promise.all(
        top5.map(async (sv) => {
          const st = await getReportSurveyStats(sv.id);
          return { ...st, surveyId: sv.id };
        })
      );
      setSurveyStats(statsArr);

      // 4) Activity (7 gün): users/templates/questions/surveys createdAt’dan
      // Hepsi list endpointlerinden
      const [users, templates, questions] = await Promise.all([
        listUsers(),
        listAnswerTemplates(),
        listQuestions(),
      ]);

      const days = lastNDaysKeys(7);
      const init = days.map((day) => ({
        day,
        users: 0,
        templates: 0,
        questions: 0,
        surveys: 0,
      }));

      function bump(
        list: Array<{ createdAtUtc?: string }>,
        key: keyof (typeof init)[number]
      ) {
        for (const item of list) {
          if (!item.createdAtUtc) continue;
          const k = toDayKey(item.createdAtUtc);
          const row = init.find((x) => x.day === k);
          if (row) row[key] += 1;
        }
      }

      bump(users as Array<{ createdAtUtc?: string }>, "users");
      bump(templates as Array<{ createdAtUtc?: string }>, "templates");
      bump(questions as Array<{ createdAtUtc?: string }>, "questions");
      bump(mapped as Array<{ createdAtUtc?: string }>, "surveys");

      setActivity(init);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message ?? "Dashboard yüklenemedi");
    } finally {
      setLoading(false);
    }
  }

  async function loadSurveyDependent(surveyId: string) {
    if (!surveyId) return;
    try {
      // 1) donut (question stats)
      const qs = await getReportQuestionStats(surveyId);
      setQuestionStats(qs);

      // 2) line chart (submissions günlük)
      // submissions endpoint sadece cevaplayanları verir; bu normal.
      const page = await listSurveySubmissions(surveyId, {
        page: 1,
        pageSize: 5000,
      });
      const items: Array<{ submittedAtUtc?: string | null }> = page.items ?? [];
      const map = new Map<string, number>();

      for (const r of items) {
        const iso = r.submittedAtUtc;
        if (!iso) continue;
        const k = toDayKey(iso);
        if (!k) continue;
        map.set(k, (map.get(k) ?? 0) + 1);
      }

      // son 14 gün gösterelim
      const keys = lastNDaysKeys(14);
      const series = keys.map((k) => ({ day: k, count: map.get(k) ?? 0 }));
      setSubmissionsByDay(series);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message ?? "Grafik verileri alınamadı");
    }
  }

  useEffect(() => {
    void loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadSurveyDependent(selectedSurveyId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSurveyId]);

  const kpis = useMemo(() => {
    const c = counts ?? {
      totalUsers: 0,
      totalTemplates: 0,
      totalQuestions: 0,
      totalSurveys: 0,
    };
    return [
      {
        title: "Toplam Kullanıcı",
        value: c.totalUsers,
        hint: "Kullanıcı CRUD & roller",
        to: "/admin/users",
      },
      {
        title: "Toplam Şablon",
        value: c.totalTemplates,
        hint: "Answer Template CRUD",
        to: "/admin/answer-templates",
      },
      {
        title: "Toplam Soru",
        value: c.totalQuestions,
        hint: "Question CRUD",
        to: "/admin/questions",
      },
      {
        title: "Toplam Anket",
        value: c.totalSurveys,
        hint: "Survey CRUD & atama",
        to: "/admin/surveys",
      },
    ];
  }, [counts]);

  const barData = useMemo(() => {
    // Recharts için sade data
    return surveyStats.map((s) => ({
      name: (s.title ?? "Survey").slice(0, 18),
      assigned: s.assignedCount ?? 0,
      submitted: s.submittedCount ?? 0,
      rate: Math.round(clamp01(s.submissionRate ?? 0) * 100),
    }));
  }, [surveyStats]);

  const donut = useMemo(() => {
    const firstQ = questionStats[0];
    if (!firstQ) return null;

    const data = firstQ.options.map((o) => ({
      name: o.optionText,
      value: o.count,
      ratio: Math.round(clamp01(o.ratio) * 100),
    }));

    const total = data.reduce((acc, x) => acc + x.value, 0);

    return {
      questionText: firstQ.questionText,
      total,
      data,
    };
  }, [questionStats]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Özet metrikler ve hızlı rapor görünümü.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          <>
            <div className="h-[104px] rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm" />
            <div className="h-[104px] rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm" />
            <div className="h-[104px] rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm" />
            <div className="h-[104px] rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm" />
          </>
        ) : (
          kpis.map((x) => (
            <StatCard
              key={x.title}
              title={x.title}
              value={x.value}
              hint={x.hint}
              to={x.to}
            />
          ))
        )}
      </div>

      {/* Selector */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-gray-700">
          Grafikler için anket seç:
          <span className="ml-2 text-xs text-gray-500">
            (Line + Donut seçili ankete göre)
          </span>
        </div>
        <select
          value={selectedSurveyId}
          onChange={(e) => setSelectedSurveyId(e.target.value)}
          className="w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300 sm:w-[420px]"
        >
          <option value="">Seçiniz</option>
          {surveys.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </div>

      {/* Charts grid */}
      <div className="grid gap-3 lg:grid-cols-2">
        {/* 1) Bar chart: assignment vs submission */}
        <Card
          title="Anket Dönüş Oranları"
          subtitle="Son 5 anket için atanan ve cevaplayan kullanıcı sayıları"
          right={
            <Link
              to="/admin/reports"
              className="text-sm text-indigo-600 hover:text-indigo-500"
            >
              Raporlara git
            </Link>
          }
        >
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="assigned" name="Atanan" fill="#8884d8" />
                <Bar dataKey="submitted" name="Cevaplayan" fill="#82ca9d" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 2) Line chart: submissions over time */}
        <Card
          title="Zaman İçinde Cevaplama"
          subtitle="Seçili ankette son 14 günde günlük cevap sayısı"
        >
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={submissionsByDay}>
                <XAxis
                  dataKey="day"
                  tickFormatter={(v: string) => formatDateShort(v)}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="count"
                  name="Cevap Sayısı"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 3) Donut chart: first question distribution */}
        <Card
          title="Soru Dağılımı (Donut)"
          subtitle={
            donut
              ? `Seçili anket - İlk soru: ${donut.questionText}`
              : "Seçili ankette soru/cevap yok"
          }
        >
          <div className="h-[280px]">
            {donut && donut.data.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip />
                  <Legend />
                  <Pie
                    data={donut.data}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="55%"
                    outerRadius="80%"
                  >
                    {donut.data.map((_, idx) => (
                      <Cell
                        key={String(idx)}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-600">
                Gösterilecek dağılım yok.
              </div>
            )}
          </div>

          {donut ? (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {donut.data.map((x) => (
                <div
                  key={x.name}
                  className="rounded-xl border border-gray-200/60 bg-gray-50/60 p-3 text-sm"
                >
                  <div className="font-medium text-gray-900">{x.name}</div>
                  <div className="mt-1 text-xs text-gray-600">
                    {x.value} • %{x.ratio}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </Card>

        {/* 4) Mini activity chart (last 7 days) */}
        <Card
          title="Son 7 Gün Aktivite"
          subtitle="Yeni kayıtlar (kullanıcı/şablon/soru/anket)"
        >
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activity}>
                <XAxis
                  dataKey="day"
                  tickFormatter={(v: string) => formatDateShort(v)}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="users"
                  name="Kullanıcı"
                  stackId="a"
                  fill={PIE_COLORS[0]}
                />
                <Bar
                  dataKey="templates"
                  name="Şablon"
                  stackId="a"
                  fill={PIE_COLORS[1]}
                />
                <Bar
                  dataKey="questions"
                  name="Soru"
                  stackId="a"
                  fill={PIE_COLORS[2]}
                />
                <Bar
                  dataKey="surveys"
                  name="Anket"
                  stackId="a"
                  fill={PIE_COLORS[3]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Roadmap quick links */}
      <div className="grid gap-3 lg:grid-cols-2">
        <RoadmapCard
          title="1) Kullanıcı Yönetimi"
          desc="Sisteme kullanıcı ekle, rol ata, şifre güncelle."
          steps={[
            "Yeni kullanıcı oluştur (User/Admin).",
            "User rolündekileri anket atama ekranında kullan.",
            "Gerekiyorsa kullanıcı silme kısıtları ekle (atanmış anket varsa vb.).",
          ]}
          to="/admin/users"
          cta="Kullanıcılar"
        />

        <RoadmapCard
          title="2) Cevap Şablonları"
          desc="Evet/Hayır, Likert, Çoktan seçmeli gibi şablonları yönet."
          steps={[
            "Şablon + seçenekleri oluştur.",
            "Kullanılan şablon silinmesin (Conflict).",
            "Cevaplanan anket varsa güncelleme kısıtları uygula.",
          ]}
          to="/admin/answer-templates"
          cta="Şablonlar"
        />

        <RoadmapCard
          title="3) Soru Havuzu"
          desc="Soruları şablonla eşleştir ve tekrar kullanılabilir hale getir."
          steps={[
            "Soru oluştururken AnswerTemplate seç.",
            "Soru ankette kullanıldıysa silme engeli.",
            "Cevaplandıysa düzenleme engeli.",
          ]}
          to="/admin/questions"
          cta="Sorular"
        />

        <RoadmapCard
          title="4) Anket Oluşturma & Atama"
          desc="Soruları ankete ekle, tarih aralığı belirle ve kullanıcılara ata."
          steps={[
            "Survey oluştur: başlık, tarih, aktiflik.",
            "Soruları seç ve sıralamayı belirle.",
            "User rolündekilere ata, Admin’leri filtrele.",
          ]}
          to="/admin/surveys"
          cta="Anketler"
        />

        <RoadmapCard
          title="5) Raporlama"
          desc="Anket sonuçlarını ve kullanıcı bazlı cevapları incele."
          steps={[
            "Survey bazlı cevap oranı ve soru dağılımları.",
            "Cevaplayan / cevaplamayan listesi filtreleri.",
            "Kullanıcı cevap detay modalı.",
          ]}
          to="/admin/reports"
          cta="Raporlar"
        />
      </div>
    </div>
  );
}
