import { api } from "./api";

export type AdminUserDto = {
  id: string;
  email: string;
  role: "Admin" | "User";
  createdAtUtc: string;
};

export type CreateUserRequest = {
  email: string;
  password: string;
  role: "Admin" | "User";
};

export type UpdateUserRequest = {
  email: string;
  password?: string | null;
  role: "Admin" | "User";
};

function unwrap<T>(res: unknown): T {
  // axios => {data}, fetch wrapper => direkt data
  if (res && typeof res === "object" && "data" in res) return (res as { data: T }).data;
  return res as T;
}

export async function listUsers(): Promise<AdminUserDto[]> {
  const res = await api.get("/admin/users");
  return unwrap<AdminUserDto[]>(res);
}

export async function getUser(id: string): Promise<AdminUserDto> {
  const res = await api.get(`/admin/users/${id}`);
  return unwrap<AdminUserDto>(res);
}

export async function createUser(payload: CreateUserRequest): Promise<{ id: string }> {
  const res = await api.post("/admin/users", payload);
  return unwrap<{ id: string }>(res);
}

export async function updateUser(id: string, payload: UpdateUserRequest): Promise<{ id: string }> {
  const res = await api.put(`/admin/users/${id}`, payload);
  return unwrap<{ id: string }>(res);
}

export async function deleteUser(id: string): Promise<void> {
  await api.delete(`/admin/users/${id}`);
}
