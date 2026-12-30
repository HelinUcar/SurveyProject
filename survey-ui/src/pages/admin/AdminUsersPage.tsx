import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { deleteUser, listUsers, type AdminUserDto } from "../../app/admin.users.api";
import { ConfirmDelete, FilterTabs, Pagination, RowActions, SearchInput, SortHeader } from "../../components/controls";
import { EmptyState, LoadError, PageHeader, PageSkeleton, Table } from "../../components/ui";
import { errorMessage } from "../../lib/errors";
import { formatDate, timeOf } from "../../lib/format";
import { matches } from "../../lib/search";
import { button } from "../../lib/styles";
import { usePaged } from "../../lib/usePaged";

type SortKey = "email" | "role" | "created";
type Filter = "all" | AdminUserDto["role"];

const ROLE_LABEL: Record<AdminUserDto["role"], string> = { Admin: "Yönetici", User: "Kullanıcı" };

const COMPARE: Record<SortKey, (a: AdminUserDto, b: AdminUserDto) => number> = {
  email: (a, b) => a.email.localeCompare(b.email, "tr"),
  role: (a, b) => ROLE_LABEL[a.role].localeCompare(ROLE_LABEL[b.role], "tr"),
  created: (a, b) => timeOf(a.createdAtUtc) - timeOf(b.createdAtUtc),
};

export default function AdminUsersPage() {
  const [items, setItems] = useState<AdminUserDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<{ key: SortKey; direction: "asc" | "desc" }>({ key: "created", direction: "desc" });
  const [deleting, setDeleting] = useState<AdminUserDto | null>(null);

  useEffect(() => {
    listUsers()
      .then(setItems)
      .catch((err: unknown) => {
        setFailed(true);
        toast.error(errorMessage(err, "Kullanıcılar alınamadı"));
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = items
    .filter((u) => (filter === "all" || u.role === filter) && matches(search, u.email))
    .sort((a, b) => COMPARE[sort.key](a, b) * (sort.direction === "asc" ? 1 : -1));
  const { rows, page, totalPages, setPage } = usePaged(filtered);

  function sortProps(key: SortKey) {
    const active = sort.key === key;
    return {
      direction: active ? sort.direction : undefined,
      onClick: () => {
        setSort({ key, direction: active && sort.direction === "asc" ? "desc" : "asc" });
        setPage(1);
      },
    } as const;
  }

  async function onDelete(user: AdminUserDto) {
    try {
      await deleteUser(user.id);
      setItems((prev) => prev.filter((x) => x.id !== user.id));
      toast.success("Kullanıcı silindi");
    } catch (err: unknown) {
      toast.error(errorMessage(err, "Kullanıcı silinemedi"));
    }
  }

  if (loading) return <PageSkeleton />;
  if (failed) return <LoadError />;

  const admins = items.filter((u) => u.role === "Admin").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kullanıcılar"
        description="Kullanıcılar anket doldurur, yöneticiler anket hazırlar."
        action={
          <Link to="/admin/users/new" className={button.primary}>
            Yeni kullanıcı
          </Link>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterTabs
          label="Role göre süz"
          value={filter}
          onChange={(value) => {
            setFilter(value);
            setPage(1);
          }}
          options={[
            { value: "all", label: "Tümü", count: items.length },
            { value: "User", label: "Kullanıcı", count: items.length - admins },
            { value: "Admin", label: "Yönetici", count: admins },
          ]}
        />
        <SearchInput
          label="E-posta ara"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState>Aramana uyan kullanıcı yok.</EmptyState>
      ) : (
        <Table
          head={
            <>
              <SortHeader {...sortProps("email")}>E-posta</SortHeader>
              <SortHeader {...sortProps("role")}>Rol</SortHeader>
              <SortHeader {...sortProps("created")}>Eklendi</SortHeader>
              <th>
                <span className="sr-only">İşlem</span>
              </th>
            </>
          }
        >
          {rows.map((u) => (
            <tr key={u.id}>
              <td>
                <div className="font-medium break-all">{u.email}</div>
                <div className="mt-0.5 text-xs text-muted sm:hidden">
                  {ROLE_LABEL[u.role]} · {formatDate(u.createdAtUtc)}
                </div>
              </td>
              <td className="hidden sm:table-cell">{ROLE_LABEL[u.role]}</td>
              <td className="hidden whitespace-nowrap sm:table-cell">{formatDate(u.createdAtUtc)}</td>
              <td>
                <RowActions name={u.email} editTo={`/admin/users/${u.id}`} onDelete={() => setDeleting(u)} />
              </td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />

      {deleting ? (
        <ConfirmDelete
          title="Kullanıcıyı sil"
          name={deleting.email}
          onClose={() => setDeleting(null)}
          onConfirm={() => void onDelete(deleting)}
        />
      ) : null}
    </div>
  );
}
