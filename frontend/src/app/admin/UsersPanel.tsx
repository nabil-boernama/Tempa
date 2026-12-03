"use client";

import { useEffect, useState } from "react";
import type { Role } from "@/lib/auth";
import { ROLE_LABELS, changeRole, errorText, listUsers, type UserRow } from "@/lib/admin";

const ROLES = Object.keys(ROLE_LABELS) as Role[];

export function UsersPanel({ token, selfId }: { token: string; selfId: string }) {
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "">("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    // Jeda singkat supaya pencarian tidak memanggil API di setiap ketikan.
    const timer = setTimeout(() => {
      listUsers(token, query, roleFilter)
        .then((list) => {
          if (!active) return;
          setUsers(list);
          setError("");
        })
        .catch((caught) => active && setError(errorText(caught)));
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [token, query, roleFilter]);

  async function update(user: UserRow, role: Role) {
    if (role === user.role) return;
    setBusyId(user.id);
    setNotice("");
    setError("");
    try {
      const saved = await changeRole(token, user.id, role);
      setUsers((current) =>
        current ? current.map((item) => (item.id === saved.id ? saved : item)) : current,
      );
      setNotice(`Role ${saved.email} sekarang ${ROLE_LABELS[saved.role]}.`);
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="admin-card">
      <div className="admin-toolbar">
        <div>
          <h2>Pengguna & role</h2>
          <p className="admin-muted">
            Admin mengurus lowongan. Super admin juga mengatur role dan membaca audit log. Setiap
            perubahan role tercatat di audit log.
          </p>
        </div>
      </div>

      <div className="admin-filters">
        <input
          type="search"
          className="admin-search"
          placeholder="Cari email"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Cari pengguna"
        />
        <div className="admin-segment" role="group" aria-label="Filter role">
          {(["", ...ROLES] as const).map((role) => (
            <button
              key={role || "all"}
              type="button"
              aria-pressed={roleFilter === role}
              onClick={() => setRoleFilter(role)}
            >
              {role ? ROLE_LABELS[role] : "Semua"}
            </button>
          ))}
        </div>
      </div>

      {notice ? (
        <p className="admin-notice" role="status">
          {notice}
        </p>
      ) : null}
      {error ? <p className="login-message error admin-error">{error}</p> : null}

      {users === null ? <p className="admin-muted admin-empty">Memuat pengguna…</p> : null}
      {users && users.length === 0 ? (
        <p className="admin-muted admin-empty">Tidak ada pengguna yang cocok.</p>
      ) : null}
      {users && users.length === 200 ? (
        <p className="admin-muted">Menampilkan 200 akun pertama. Persempit pencarian.</p>
      ) : null}

      {users && users.length > 0 ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <strong>{user.email}</strong>
                    {user.id === selfId ? <span className="admin-muted">Akun kamu</span> : null}
                  </td>
                  <td className="admin-role-cell">
                    <select
                      className="admin-select"
                      value={user.role}
                      disabled={user.id === selfId || busyId === user.id}
                      title={
                        user.id === selfId ? "Role akunmu sendiri tidak bisa diubah." : undefined
                      }
                      aria-label={`Role ${user.email}`}
                      onChange={(event) => update(user, event.target.value as Role)}
                    >
                      {ROLES.map((role) => (
                        <option key={role} value={role}>
                          {ROLE_LABELS[role]}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
