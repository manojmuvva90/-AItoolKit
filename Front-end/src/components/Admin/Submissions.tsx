import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import api from "../../api/axios";
import "./Submissions.css";

type Submitter = { _id: string; name: string; email: string; role: string };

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
  status: "pending" | "approved" | "rejected";
  createdAt?: string;
};

type ModalState = { open: true; data: Tool } | null;

type ApiErrorResponse = { message?: string };

export default function Submissions() {
  const [pendingTools, setPendingTools] = useState<Tool[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [jsonModal, setJsonModal] = useState<ModalState>(null);

  const getErrorMessage = (err: unknown, fallback: string) => {
    if (axios.isAxiosError<ApiErrorResponse>(err)) {
      return err.response?.data?.message || fallback;
    }
    if (err instanceof Error) return err.message || fallback;
    return fallback;
  };

  const loadPending = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const res = await api.get<Tool[]>("/tools/pending");
      setPendingTools(res.data || []);
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to load pending submissions."));
      setPendingTools([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  const handleApprove = async (id: string) => {
    try {
      await api.patch(`/tools/${id}/approve`);
      setPendingTools((prev) => prev.filter((t) => t._id !== id));
    } catch (err: unknown) {
      alert(getErrorMessage(err, "Failed to approve."));
    }
  };

  const handleReject = async (id: string) => {
    try {
      await api.patch(`/tools/${id}/reject`);
      setPendingTools((prev) => prev.filter((t) => t._id !== id));
    } catch (err: unknown) {
      alert(getErrorMessage(err, "Failed to reject."));
    }
  };

  return (
    <div className="submissions-container">
      <h2>Pending Submissions</h2>

      {loading && <p>Loading pending submissions...</p>}

      {!loading && error && (
        <div style={{ marginTop: 12 }}>
          <p style={{ color: "crimson" }}>{error}</p>
          <button
            onClick={loadPending}
            className="approve-btn"
            style={{ marginTop: 8 }}
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && pendingTools.length === 0 && (
        <p>No pending submissions right now.</p>
      )}

      {!loading && !error && pendingTools.length > 0 && (
        <div className="submission-list">
          {pendingTools.map((tool) => {
            const isExpanded = tool._id === expandedId;
            const submitter =
              typeof tool.submittedBy === "string" ? null : tool.submittedBy;

            return (
              <div key={tool._id} className="submission-card">
                <div className="submission-header">
                  <h3>{tool.title}</h3>
                  <span className="status-badge">Pending</span>
                </div>

                <p>
                  <strong>Category:</strong> {tool.category || "—"}
                </p>

                <p>
                  <strong>Submitted by:</strong>{" "}
                  {submitter
                    ? `${submitter.name} (${submitter.role}) — ${submitter.email}`
                    : typeof tool.submittedBy === "string"
                      ? tool.submittedBy
                      : "—"}
                </p>

                <p>
                  <strong>Date:</strong>{" "}
                  {tool.createdAt
                    ? new Date(tool.createdAt).toLocaleDateString()
                    : "—"}
                </p>

                <p className="submission-abstract">{tool.description}</p>

                {isExpanded && (
                  <div className="submission-details">
                    <p>
                      <strong>Tool URL:</strong>{" "}
                      <a href={tool.toolURL} target="_blank" rel="noreferrer">
                        {tool.toolURL}
                      </a>
                    </p>
                    <p>
                      <strong>Keywords:</strong> {tool.keyWords || "—"}
                    </p>
                    <p>
                      <strong>Primary User:</strong> {tool.primaryUser || "—"}
                    </p>
                    <p>
                      <strong>Example Input:</strong> {tool.exampleInput || "—"}
                    </p>
                    <p>
                      <strong>Example Output:</strong>{" "}
                      {tool.exampleOutput || "—"}
                    </p>
                    <p>
                      <strong>Strengths:</strong> {tool.strengths || "—"}
                    </p>
                    <p>
                      <strong>Weaknesses:</strong> {tool.weaknesses || "—"}
                    </p>
                    <p>
                      <strong>Other Comments:</strong>{" "}
                      {tool.otherComments || "—"}
                    </p>
                  </div>
                )}

                <div className="submission-actions">
                  <button
                    onClick={() =>
                      setExpandedId((prev) =>
                        prev === tool._id ? null : tool._id,
                      )
                    }
                    className="expand-btn"
                  >
                    {isExpanded ? "Hide Details" : "View Details"}
                  </button>

                  <button
                    onClick={() => setJsonModal({ open: true, data: tool })}
                    className="json-btn"
                  >
                    View JSON
                  </button>

                  <button
                    onClick={() => handleApprove(tool._id)}
                    className="approve-btn"
                  >
                    Approve
                  </button>

                  <button
                    onClick={() => handleReject(tool._id)}
                    className="reject-btn"
                  >
                    Reject
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {jsonModal?.open && (
        <div className="json-modal-overlay" onClick={() => setJsonModal(null)}>
          <div className="json-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Submission JSON</h3>
            <pre>{JSON.stringify(jsonModal.data, null, 2)}</pre>
            <button onClick={() => setJsonModal(null)} className="close-btn">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
