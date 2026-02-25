import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import axios from "axios";
import "./Submissions.css";

type Submitter = { _id: string; name: string; email: string; role: string };
type ToolStatus = "pending" | "approved" | "rejected";

type Tool = {
  _id: string;
  title: string;
  description: string;
  toolURL: string;
  keyWords?: string;
  aiToolUsed?: string;
  category?: string;
  primaryUser?: string;
  exampleInput?: string;
  exampleOutput?: string;
  strengths?: string;
  weaknesses?: string;
  otherComments?: string;
  submittedBy: string | Submitter;
  status: ToolStatus;
  createdAt?: string;
};

type EditForm = Pick<
  Tool,
  | "title"
  | "description"
  | "toolURL"
  | "keyWords"
  | "aiToolUsed"
  | "category"
  | "primaryUser"
  | "exampleInput"
  | "exampleOutput"
  | "strengths"
  | "weaknesses"
  | "otherComments"
  | "status"
>;

type ApiError = { message?: string };

function getErrMsg(err: unknown, fallback: string) {
  if (axios.isAxiosError<ApiError>(err)) {
    return err.response?.data?.message || err.message || fallback;
  }
  if (err instanceof Error) return err.message || fallback;
  return fallback;
}

export default function AllTools() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filter, setFilter] = useState<"all" | ToolStatus>("all");
  const [query, setQuery] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [editForm, setEditForm] = useState<EditForm>({
    title: "",
    description: "",
    toolURL: "",
    keyWords: "",
    aiToolUsed: "",
    category: "",
    primaryUser: "",
    exampleInput: "",
    exampleOutput: "",
    strengths: "",
    weaknesses: "",
    otherComments: "",
    status: "pending",
  });

  const loadAll = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const res = await api.get<Tool[]>("/tools/all");
      setTools(res.data || []);
    } catch (err: unknown) {
      setError(getErrMsg(err, "Failed to load tools."));
      setTools([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredTools = useMemo(() => {
    let list = tools;

    if (filter !== "all") list = list.filter((t) => t.status === filter);

    const s = query.trim().toLowerCase();
    if (!s) return list;

    return list.filter((t) => {
      const submitter =
        typeof t.submittedBy === "string"
          ? ""
          : `${t.submittedBy.name} ${t.submittedBy.email} ${t.submittedBy.role}`;

      return `${t.title} ${t.description} ${t.toolURL} ${t.category || ""} ${
        t.keyWords || ""
      } ${t.primaryUser || ""} ${t.status} ${submitter}`
        .toLowerCase()
        .includes(s);
    });
  }, [tools, filter, query]);

  const openEdit = (t: Tool) => {
    setEditId(t._id);
    setEditForm({
      title: t.title || "",
      description: t.description || "",
      toolURL: t.toolURL || "",
      keyWords: t.keyWords || "",
      aiToolUsed: t.aiToolUsed || "",
      category: t.category || "",
      primaryUser: t.primaryUser || "",
      exampleInput: t.exampleInput || "",
      exampleOutput: t.exampleOutput || "",
      strengths: t.strengths || "",
      weaknesses: t.weaknesses || "",
      otherComments: t.otherComments || "",
      status: t.status,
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

      // NOTE: This endpoint must exist in your backend (admin edit route)
      const res = await api.patch<{ tool: Tool }>(
        `/tools/${editId}/admin`,
        editForm,
      );

      const updated = res.data.tool;
      setTools((prev) =>
        prev.map((x) => (x._id === updated._id ? updated : x)),
      );
      closeEdit();
    } catch (err: unknown) {
      alert(getErrMsg(err, "Failed to update tool."));
    } finally {
      setSaving(false);
    }
  };

  const deleteTool = async (id: string) => {
    const ok = window.confirm("Delete this tool? This cannot be undone.");
    if (!ok) return;

    try {
      await api.delete(`/tools/${id}`);
      setTools((prev) => prev.filter((t) => t._id !== id));
    } catch (err: unknown) {
      alert(getErrMsg(err, "Failed to delete tool."));
    }
  };

  return (
    <div className="submissions-container">
      <h2>All Submitted Tools</h2>

      <div
        style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tools..."
          style={{
            padding: "8px 10px",
            borderRadius: 8,
            border: "1px solid #ccc",
            minWidth: 240,
          }}
        />

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as "all" | ToolStatus)}
          style={{
            padding: "8px 10px",
            borderRadius: 8,
            border: "1px solid #ccc",
          }}
        >
          <option value="all">All</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>

        <button className="approve-btn" onClick={loadAll}>
          Refresh
        </button>
      </div>

      {loading && <p style={{ marginTop: 12 }}>Loading tools...</p>}
      {!loading && error && (
        <p style={{ color: "crimson", marginTop: 12 }}>{error}</p>
      )}

      {!loading && !error && filteredTools.length === 0 && (
        <p style={{ marginTop: 12 }}>No tools found.</p>
      )}

      {!loading && !error && filteredTools.length > 0 && (
        <div className="submission-list">
          {filteredTools.map((tool) => {
            const submitter =
              typeof tool.submittedBy === "string" ? null : tool.submittedBy;

            return (
              <div key={tool._id} className="submission-card">
                <div className="submission-header">
                  <h3>{tool.title}</h3>
                  <span className="status-badge">{tool.status}</span>
                </div>

                <p className="submission-abstract">{tool.description}</p>

                <p>
                  <strong>Tool URL:</strong>{" "}
                  <a href={tool.toolURL} target="_blank" rel="noreferrer">
                    {tool.toolURL}
                  </a>
                </p>

                <p>
                  <strong>Category:</strong> {tool.category || "—"}
                </p>

                <p>
                  <strong>Submitted by:</strong>{" "}
                  {submitter
                    ? `${submitter.name} (${submitter.role}) — ${submitter.email}`
                    : "—"}
                </p>

                <div className="submission-actions">
                  <button className="expand-btn" onClick={() => openEdit(tool)}>
                    Edit
                  </button>

                  <button
                    className="reject-btn"
                    onClick={() => deleteTool(tool._id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editOpen && (
        <div className="json-modal-overlay" onClick={closeEdit}>
          <div className="json-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Edit Tool</h3>

            <label>Title</label>
            <input
              style={{ width: "100%", marginBottom: 10, padding: 8 }}
              value={editForm.title}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, title: e.target.value }))
              }
              disabled={saving}
            />

            <label>Description</label>
            <textarea
              style={{ width: "100%", marginBottom: 10, padding: 8 }}
              value={editForm.description}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, description: e.target.value }))
              }
              disabled={saving}
            />

            <label>Tool URL</label>
            <input
              style={{ width: "100%", marginBottom: 10, padding: 8 }}
              value={editForm.toolURL}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, toolURL: e.target.value }))
              }
              disabled={saving}
            />

            <label>Status</label>
            <select
              style={{ width: "100%", marginBottom: 10, padding: 8 }}
              value={editForm.status}
              onChange={(e) =>
                setEditForm((p) => ({
                  ...p,
                  status: e.target.value as ToolStatus,
                }))
              }
              disabled={saving}
            >
              <option value="pending">pending</option>
              <option value="approved">approved</option>
              <option value="rejected">rejected</option>
            </select>

            <div
              style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}
            >
              <button
                className="approve-btn"
                onClick={saveEdit}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save"}
              </button>

              <button
                className="expand-btn"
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
