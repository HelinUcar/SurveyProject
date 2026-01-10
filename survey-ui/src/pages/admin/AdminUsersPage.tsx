import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { deleteUser, listUsers, type AdminUserDto } from "../../app/admin.users.api";

type SortKey = "email" | "role" | "createdAtUtc";
type SortDir = "asc" | "desc";

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function AdminUsersPage() {
  const [items, setItems] = useState<AdminUserDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [filterRole, setFilterRole] = useState<"all" | "Admin" | "User">("all");
  const [sortKey, setSortKey] = useState<SortKey>("createdAtUtc");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const [page, setPage] = useState(1);
  const pageSize = 5;

  function reload() {
    setLoading(true);
    listUsers()
      .then(setItems)
      .catch((err: unknown) => {
        const e = err as {
          response?: { data?: { message?: string } };
          api?: { message?: string };
          message?: string;
        };
        toast.error(e.response?.data?.message ?? e.api?.message ?? e.message ?? "Kullanıcılar alınamadı");
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    let data = items;

    if (filterRole !== "all") data = data.filter((x) => x.role === filterRole);

    if (query) {
      data = data.filter((x) => (x.email ?? "").toLowerCase().includes(query));
    }

    const dir = sortDir === "asc" ? 1 : -1;

    return [...data].sort((a, b) => {
      switch (sortKey) {
        case "email":
          return (a.email ?? "").localeCompare(b.email ?? "") * dir;
        case "role":
          return (a.role ?? "").localeCompare(b.role ?? "") * dir;
        case "createdAtUtc":
          return (new Date(a.createdAtUtc).getTime() - new Date(b.createdAtUtc).getTime()) * dir;
        default:
          return 0;
      }
    });
  }, [items, q, filterRole, sortKey, sortDir]);

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageSafe = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (pageSafe - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, pageSafe]);

  useEffect(() => {
    setPage(1);
  }, [q, filterRole, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir("asc");
      return;
    }
    setSortDir((d) => (d === "asc" ? "desc" : "asc"));
  }

  async function onDelete(u: AdminUserDto) {
    const ok = window.confirm(`"${u.email}" kullanıcısı silinsin mi?`);
    if (!ok) return;

    try {
      await deleteUser(u.id);
      toast.success("Kullanıcı silindi");
      reload();
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string } };
        api?: { message?: string };
        message?: string;
      };
      toast.error(e.response?.data?.message ?? e.api?.message ?? e.message ?? "Silme başarısız");
    }
  }

  if (loading) return <div className="text-sm text-gray-600">Yükleniyor...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Kullanıcılar</h1>
          <p className="mt-1 text-sm text-gray-600">
            Toplam: <span className="font-medium">{total}</span>
          </p>
        </div>

        <Link
          to="/admin/users/new"
          className="inline-flex items-center rounded-lg bg-gray-900 px-3 py-2 text-sm text-white hover:bg-gray-800"
        >
          Yeni Kullanıcı
        </Link>
      </div>

      <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2">
            {(["all", "Admin", "User"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setFilterRole(r)}
                className={`rounded-lg px-3 py-2 text-sm ${
                  filterRole === r
                    ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100"
                    : "bg-white text-gray-700 hover:bg-gray-50 ring-1 ring-gray-100"
                }`}
              >
                {r === "all" ? "Tümü" : r}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-80">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ara: email"
              className="w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
            />
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200/60 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr className="border-b border-gray-200/60">
                <th className="px-4 py-3 text-left font-medium">
                  <button type="button" onClick={() => toggleSort("email")} className="hover:text-gray-900">
                    Email
                  </button>
                </th>
                <th className="px-4 py-3 text-left font-medium">
                  <button type="button" onClick={() => toggleSort("role")} className="hover:text-gray-900">
                    Role
                  </button>
                </th>
                <th className="px-4 py-3 text-left font-medium">
                  <button type="button" onClick={() => toggleSort("createdAtUtc")} className="hover:text-gray-900">
                    Oluşturma
                  </button>
                </th>
                <th className="px-4 py-3 text-right font-medium">İşlem</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200/60">
              {pagedRows.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-gray-600" colSpan={4}>
                    Kriterlere uygun kullanıcı bulunamadı.
                  </td>
                </tr>
              ) : (
                pagedRows.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{u.email}</div>
                      <div className="mt-1 text-xs text-gray-500">ID: {u.id}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{u.role}</td>
                    <td className="px-4 py-3 text-gray-700">{formatDate(u.createdAtUtc)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <Link
                          to={`/admin/users/${u.id}`}
                          className="rounded-lg bg-white px-3 py-2 text-sm text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"
                        >
                          Düzenle
                        </Link>
                        <button
                          type="button"
                          onClick={() => onDelete(u)}
                          className="rounded-lg bg-white px-3 py-2 text-sm text-red-700 ring-1 ring-red-200 hover:bg-red-50"
                        >
                          Sil
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-gray-200/60 px-4 py-3 text-sm">
          <div className="text-gray-600">
            Sayfa <span className="font-medium">{pageSafe}</span> /{" "}
            <span className="font-medium">{totalPages}</span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={pageSafe <= 1}
              className="rounded-lg bg-white px-3 py-2 text-sm text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-40"
            >
              Önceki
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={pageSafe >= totalPages}
              className="rounded-lg bg-white px-3 py-2 text-sm text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-40"
            >
              Sonraki
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
