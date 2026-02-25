import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import axios from "axios";
import "./Users.css";

type Role = "student" | "staff" | "faculty" | "admin" | "superadmin";
type Status = "active" | "suspended";

type User = {
  _id: string;
  name: string;
  email: string;
  role: Role;
  status: Status;
};

type ApiErrorData = {
  message?: string;
};

function getErrMsg(err: unknown, fallback = "Something went wrong."): string {
  if (axios.isAxiosError<ApiErrorData>(err)) {
    return err.response?.data?.message || err.message || fallback;
  }
  if (err instanceof Error) return err.message || fallback;
  return fallback;
}

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ users: User[] }>("/users", {
        params: searchTerm ? { q: searchTerm } : undefined,
      });
      setUsers(res.data.users);
    } catch (err) {
      setError(getErrMsg(err, "Failed to load users."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    if (!searchTerm) return users;
    const s = searchTerm.toLowerCase();
    return users.filter((u) =>
      `${u.name} ${u.email} ${u.role} ${u.status}`.toLowerCase().includes(s),
    );
  }, [users, searchTerm]);

  const cycleRole = (role: Role): Role => {
    const order: Role[] = [
      "student",
      "staff",
      "faculty",
      "admin",
      "superadmin",
    ];
    const idx = order.indexOf(role);
    return order[(idx + 1) % order.length];
  };

  const toggleStatus = (status: Status): Status =>
    status === "active" ? "suspended" : "active";

  const updateUser = async (
    id: string,
    patch: Partial<Pick<User, "role" | "status">>,
  ) => {
    setSavingId(id);
    setError(null);
    try {
      const res = await api.patch<{ user: User }>(`/users/${id}`, patch);
      setUsers((prev) => prev.map((u) => (u._id === id ? res.data.user : u)));
    } catch (err) {
      setError(getErrMsg(err, "Update failed."));
    } finally {
      setSavingId(null);
    }
  };

  const deleteUser = async (id: string) => {
    if (!confirm("Are you sure you want to delete this user?")) return;

    setSavingId(id);
    setError(null);
    try {
      await api.delete(`/users/${id}`);
      setUsers((prev) => prev.filter((u) => u._id !== id));
    } catch (err) {
      setError(getErrMsg(err, "Delete failed."));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="users-container">
      <h2>Manage Users</h2>

      <input
        type="text"
        placeholder="Search users..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="user-search-input"
      />

      <div style={{ marginTop: 10, display: "flex", gap: 10 }}>
        <button onClick={fetchUsers} className="toggle-btn">
          Refresh
        </button>
        {loading ? <span>Loading...</span> : null}
      </div>

      {error ? (
        <p style={{ color: "crimson", marginTop: 10 }}>{error}</p>
      ) : null}

      <table className="users-table" style={{ marginTop: 12 }}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Status</th>
            <th style={{ width: 260 }}>Actions</th>
          </tr>
        </thead>

        <tbody>
          {filtered.map((user) => {
            const isBusy = savingId === user._id;

            return (
              <tr
                key={user._id}
                className={user.status === "suspended" ? "inactive" : ""}
              >
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{user.role}</td>
                <td>{user.status}</td>
                <td>
                  <button
                    onClick={() =>
                      updateUser(user._id, { role: cycleRole(user.role) })
                    }
                    className="promote-btn"
                    disabled={isBusy}
                  >
                    Change Role
                  </button>

                  <button
                    onClick={() =>
                      updateUser(user._id, {
                        status: toggleStatus(user.status),
                      })
                    }
                    className="toggle-btn"
                    disabled={isBusy}
                  >
                    {user.status === "active" ? "Suspend" : "Activate"}
                  </button>

                  <button
                    onClick={() => deleteUser(user._id)}
                    className="delete-btn"
                    disabled={isBusy}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            );
          })}

          {!loading && filtered.length === 0 ? (
            <tr>
              <td colSpan={5} style={{ textAlign: "center", padding: 16 }}>
                No users found.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
