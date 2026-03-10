import { useState, useEffect } from "react";
import { FaTrash } from "react-icons/fa";
import axios from "axios";
import api from "../../api/axios";
import { useAuth } from "../../auth/AuthContext";
import "./Stories.css";

type Comment = {
  _id: string;
  text: string;
  author?: string; // userId string in backend
};

type StoryAuthor = {
  _id: string;
  name?: string;
  email?: string;
  role?: string;
};

type Story = {
  _id: string;
  title: string;
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  comments: Comment[];
  createdAt: string;
  author?: StoryAuthor;
};

type ApiErrorResponse = { message?: string };

function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorResponse>(err)) {
    return err.response?.data?.message || err.message || fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export default function Stories() {
  const { user } = useAuth();

  const [stories, setStories] = useState<Story[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    content: "",
    imageUrl: "",
    videoUrl: "",
  });
  const [expandedStories, setExpandedStories] = useState<string[]>([]);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>(
    {},
  );
  const [loading, setLoading] = useState(true);

  const canModerate =
    user?.role === "staff" ||
    user?.role === "faculty" ||
    user?.role === "admin" ||
    user?.role === "superadmin";

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await api.get<Story[]>("/stories");
        setStories(res.data || []);
      } catch (err: unknown) {
        console.error("Error fetching stories:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post<Story>("/stories", form);
      const newStory = res.data;

      setStories((prev) => [
        { ...newStory, comments: newStory.comments || [] },
        ...prev,
      ]);
      setForm({ title: "", content: "", imageUrl: "", videoUrl: "" });
      setShowForm(false);
    } catch (err: unknown) {
      console.error("Error posting story:", err);
      alert(getErrorMessage(err, "Failed to post story."));
    }
  };

  const handleAddComment = async (e: React.FormEvent, storyId: string) => {
    e.preventDefault();
    const text = commentInputs[storyId]?.trim();
    if (!text) return;

    try {
      const res = await api.post<Story>(`/stories/${storyId}/comments`, {
        text,
      });
      const updatedStory = res.data;

      setStories((prev) =>
        prev.map((s) => (s._id === storyId ? updatedStory : s)),
      );
      setCommentInputs((prev) => ({ ...prev, [storyId]: "" }));
    } catch (err: unknown) {
      console.error("Error adding comment:", err);
      alert(getErrorMessage(err, "Failed to add comment."));
    }
  };

  const handleDeleteComment = async (storyId: string, commentId: string) => {
    try {
      const res = await api.delete<Story>(
        `/stories/${storyId}/comments/${commentId}`,
      );
      const updatedStory = res.data;

      setStories((prev) =>
        prev.map((s) => (s._id === storyId ? updatedStory : s)),
      );
    } catch (err: unknown) {
      console.error("Error deleting comment:", err);
      alert(getErrorMessage(err, "Failed to delete comment."));
    }
  };

  // ✅ NEW: delete story
  const handleDeleteStory = async (storyId: string) => {
    const ok = window.confirm("Are you sure you want to delete this story?");
    if (!ok) return;

    try {
      await api.delete(`/stories/${storyId}`);
      setStories((prev) => prev.filter((s) => s._id !== storyId));
    } catch (err: unknown) {
      console.error("Error deleting story:", err);
      alert(getErrorMessage(err, "Failed to delete story."));
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedStories((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  return (
    <div className="stories-page">
      <h2 className="stories-heading">User Stories</h2>
      <p className="stories-subtext">
        Read how others are using AI tools in their lives from productivity
        boosts to creative inspiration.
      </p>

      {loading && <p>Loading stories...</p>}

      <div className="stories-grid">
        {stories.map((story) => {
          const isExpanded = expandedStories.includes(story._id);
          const content = story.content || "";
          const displayText = isExpanded
            ? content
            : content.slice(0, 150) + (content.length > 150 ? "..." : "");

          const isOwner =
            !!user?.id && !!story.author?._id && story.author._id === user.id;

          const showStoryDelete = isOwner || canModerate;

          return (
            <article key={story._id} className="story-card">
              <div className="story-title-row">
                <h3 className="story-title">{story.title}</h3>

                {showStoryDelete && (
                  <button
                    className="story-delete-btn"
                    onClick={() => handleDeleteStory(story._id)}
                    aria-label="Delete story"
                    title="Delete story"
                  >
                    <FaTrash />
                  </button>
                )}
              </div>

              <p className="story-content">{displayText}</p>

              {content.length > 150 && (
                <button
                  className="read-more-btn"
                  onClick={() => toggleExpand(story._id)}
                  aria-expanded={isExpanded}
                >
                  {isExpanded ? "Show Less" : "Read More"}
                </button>
              )}

              {story.imageUrl && (
                <img
                  src={story.imageUrl}
                  alt={story.title}
                  style={{
                    width: "100%",
                    borderRadius: "10px",
                    marginTop: "1rem",
                  }}
                />
              )}

              {isExpanded && story.videoUrl && (
                <video
                  width="100%"
                  controls
                  style={{ marginTop: "1rem", borderRadius: "10px" }}
                >
                  <source src={story.videoUrl} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              )}

              <section className="comment-section" aria-label="Comments">
                <ul className="comment-list">
                  {story.comments.map((c) => {
                    const commentOwner =
                      !!user?.id && !!c.author && c.author === user.id;
                    const showDelete = commentOwner || canModerate;

                    return (
                      <li key={c._id} className="comment-item">
                        <span className="comment-bubble">{c.text}</span>

                        {showDelete && (
                          <button
                            className="comment-delete-btn"
                            onClick={() =>
                              handleDeleteComment(story._id, c._id)
                            }
                            aria-label="Delete comment"
                            title="Delete comment"
                          >
                            <FaTrash />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <form
                  className="comment-form"
                  onSubmit={(e) => handleAddComment(e, story._id)}
                >
                  <input
                    type="text"
                    className="comment-input"
                    placeholder={
                      user ? "Write a comment…" : "Sign in to comment…"
                    }
                    value={commentInputs[story._id] || ""}
                    onChange={(e) =>
                      setCommentInputs((prev) => ({
                        ...prev,
                        [story._id]: e.target.value,
                      }))
                    }
                    disabled={!user}
                  />
                  <button
                    className="comment-post-btn"
                    type="submit"
                    disabled={!user}
                  >
                    Post
                  </button>
                </form>
              </section>
            </article>
          );
        })}
      </div>

      <button className="share-button" onClick={() => setShowForm(true)}>
        Share Your Story
      </button>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Share Your Story</h3>
            <form onSubmit={handleSubmit}>
              <input
                type="text"
                name="title"
                placeholder="Story Title"
                value={form.title}
                onChange={handleChange}
                required
              />
              <textarea
                name="content"
                placeholder="Your Story"
                rows={5}
                value={form.content}
                onChange={handleChange}
                required
              />
              <input
                type="text"
                name="imageUrl"
                placeholder="Image URL (optional)"
                value={form.imageUrl}
                onChange={handleChange}
              />
              <input
                type="text"
                name="videoUrl"
                placeholder="Video URL (optional)"
                value={form.videoUrl}
                onChange={handleChange}
              />
              <div className="modal-actions">
                <button type="submit" className="submit-btn" disabled={!user}>
                  Submit
                </button>
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
              </div>

              {!user && (
                <p style={{ color: "crimson", marginTop: 8 }}>
                  Please sign in to share a story.
                </p>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
