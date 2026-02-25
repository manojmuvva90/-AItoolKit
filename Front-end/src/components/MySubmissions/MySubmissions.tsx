import { useEffect, useState } from "react";
import api from "../../api/axios";
import axios from "axios";
import "./MySubmissions.css";

type Tool = {
  _id: string;
  title: string;
  description: string;
  toolURL: string;
  status: "pending" | "approved" | "rejected";
  createdAt?: string;

  category?: string;
  keyWords?: string;
  primaryUser?: string;
};

type EditForm = {
  title: string;
  description: string;
  toolURL: string;
  category: string;
  keyWords: string;
  primaryUser: string;
};

type ApiErrorResponse = { message?: string };

function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorResponse>(err)) {
    return err.response?.data?.message || err.message || fallback;
  }
  if (err instanceof Error) return err.message || fallback;
  return fallback;
}

export default function MySubmissions() {
  const [items, setItems] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // edit modal state
  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditForm>({
    title: "",
    description: "",
    toolURL: "",
    category: "",
    keyWords: "",
    primaryUser: "",
  });

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await api.get<Tool[]>("/tools/mine");
      setItems(res.data || []);
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to load submissions."));
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openEdit = (t: Tool) => {
    setEditId(t._id);
    setEditForm({
      title: t.title,
      description: t.description,
      toolURL: t.toolURL,
      category: t.category || "",
      keyWords: t.keyWords || "",
      primaryUser: t.primaryUser || "",
    });
    setEditOpen(true);
  };

  const closeEdit = () => {
    if (saving) return;
    setEditOpen(false);
    setEditId(null);
  };

  const saveEdit = async () => {
    if (!editId) return;

    // basic validation
    if (
      !editForm.title.trim() ||
      !editForm.description.trim() ||
      !editForm.toolURL.trim()
    ) {
      alert("Title, Description, and Tool URL are required.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        title: editForm.title,
        description: editForm.description,
        toolURL: editForm.toolURL,
        category: editForm.category,
        keyWords: editForm.keyWords,
        primaryUser: editForm.primaryUser,
      };

      const res = await api.patch<{ tool: Tool }>(`/tools/${editId}`, payload);
      const updated = res.data.tool;

      setItems((prev) =>
        prev.map((x) => (x._id === updated._id ? updated : x)),
      );
      closeEdit();
    } catch (err: unknown) {
      alert(getErrorMessage(err, "Failed to update submission."));
    } finally {
      setSaving(false);
    }
  };

  const deleteSubmission = async (id: string) => {
    const ok = window.confirm(
      "Delete this pending submission? This cannot be undone.",
    );
    if (!ok) return;

    try {
      setDeletingId(id);
      await api.delete(`/tools/${id}/user`);
      setItems((prev) => prev.filter((x) => x._id !== id));
    } catch (err: unknown) {
      alert(getErrorMessage(err, "Failed to delete submission."));
    } finally {
      setDeletingId(null); // ✅ FIX
    }
  };

  if (loading) return <p style={{ padding: 20 }}>Loading...</p>;

  return (
    <div className="my-submissions-container">
      <h2 className="my-submissions-title">My Submissions</h2>

      {error && <p className="my-submissions-error">{error}</p>}

      {!error && items.length === 0 && (
        <p className="my-submissions-empty">
          You haven’t submitted any tools yet.
        </p>
      )}

      {!error && items.length > 0 && (
        <div className="submissions-grid">
          {items.map((t) => {
            const isDeleting = deletingId === t._id;

            return (
              <div key={t._id} className="submission-card">
                <div className="submission-header">
                  <h3 className="submission-title">{t.title}</h3>
                  <span className={`submission-status ${t.status}`}>
                    {t.status}
                  </span>
                </div>

                <p className="submission-description">{t.description}</p>

                <div className="submission-link">
                  <strong>URL:</strong>{" "}
                  <a href={t.toolURL} target="_blank" rel="noreferrer">
                    {t.toolURL}
                  </a>
                </div>

                <div className="submission-meta">
                  <span>
                    <strong>Category:</strong> {t.category || "—"}
                  </span>
                  <span>
                    <strong>Date:</strong>{" "}
                    {t.createdAt
                      ? new Date(t.createdAt).toLocaleDateString()
                      : "—"}
                  </span>
                </div>

                {t.status === "pending" && (
                  <div className="submission-actions">
                    <button
                      className="submission-btn edit"
                      onClick={() => openEdit(t)}
                      disabled={saving || !!deletingId}
                    >
                      Edit
                    </button>

                    <button
                      className="submission-btn delete"
                      onClick={() => deleteSubmission(t._id)}
                      disabled={saving || isDeleting}
                    >
                      {isDeleting ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {editOpen && (
        <div className="edit-modal-overlay" onClick={closeEdit}>
          <div className="edit-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="edit-modal-title">Edit Pending Submission</h3>

            <label className="edit-label">Title</label>
            <input
              className="edit-input"
              value={editForm.title}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, title: e.target.value }))
              }
              disabled={saving}
            />

            <label className="edit-label">Description</label>
            <textarea
              className="edit-textarea"
              value={editForm.description}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, description: e.target.value }))
              }
              disabled={saving}
            />

            <label className="edit-label">Tool URL</label>
            <input
              className="edit-input"
              value={editForm.toolURL}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, toolURL: e.target.value }))
              }
              disabled={saving}
            />

            <label className="edit-label">Category</label>
            <input
              className="edit-input"
              value={editForm.category}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, category: e.target.value }))
              }
              disabled={saving}
            />

            <label className="edit-label">Keywords</label>
            <input
              className="edit-input"
              value={editForm.keyWords}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, keyWords: e.target.value }))
              }
              disabled={saving}
            />

            <label className="edit-label">Primary User</label>
            <input
              className="edit-input"
              value={editForm.primaryUser}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, primaryUser: e.target.value }))
              }
              disabled={saving}
            />

            <div className="edit-modal-actions">
              <button
                className="submission-btn"
                onClick={saveEdit}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save"}
              </button>
              <button
                className="submission-btn secondary"
                onClick={closeEdit}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
