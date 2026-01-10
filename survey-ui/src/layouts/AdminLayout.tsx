import { NavLink, Outlet } from 'react-router-dom';

const base = 'rounded-lg px-3 py-2 text-sm';
const active = `${base} bg-gray-900 text-white`;
const idle = `${base} text-gray-700 hover:bg-gray-100`;

export default function AdminLayout() {
  return (
    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
      <aside className="rounded-2xl border bg-white p-3">
        <nav className="flex flex-col gap-1">
          <NavLink to="/admin" end className={({ isActive }) => (isActive ? active : idle)}>
            Dashboard
          </NavLink>
        </nav>
      </aside>

      <section className="rounded-2xl border bg-white p-4">
        <Outlet />
      </section>
    </div>
  );
}
