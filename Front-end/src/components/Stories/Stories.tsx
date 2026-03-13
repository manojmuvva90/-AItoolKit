import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { FaTrash, FaPlay } from "react-icons/fa";
import axios from "axios";
import api from "../../api/axios";
import { useAuth } from "../../auth/AuthContext";
import { resolveImageSrc, resolveVideoSrc } from "../../utils/media";
import "./Stories.css";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

type Comment = {
  _id: string;
  text: string;
  author?: string;
};

type Story = {
  _id: string;
  title: string;
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  imageData?: string;
  videoData?: string;
  hashtags?: string[];
  comments: Comment[];
  createdAt: string;
};

type ApiErrorResponse = { message?: string };

function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorResponse>(err)) {
    return err.response?.data?.message || err.message || fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export default function Stories() {
  const { user } = useAuth();

  const [stories, setStories] = useState<Story[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    content: "",
    imageUrl: "",
    videoUrl: "",
    hashtags: "",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);

  const [commentInputs, setCommentInputs] = useState<Record<string, string>>(
    {},
  );
  const [loading, setLoading] = useState(true);

  // Detail modal
  const [detailStory, setDetailStory] = useState<Story | null>(null);

  // Hashtag filter
  const [allHashtags, setAllHashtags] = useState<string[]>([]);
  const [selectedHashtag, setSelectedHashtag] = useState("");

  const canModerate =
    user?.role === "staff" ||
    user?.role === "faculty" ||
    user?.role === "admin" ||
    user?.role === "superadmin";

  /* -------- Fetch hashtags -------- */
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get<string[]>("/stories/hashtags");
        setAllHashtags(res.data || []);
      } catch {
        /* ignore */
      }
    })();
  }, [stories]);

  /* -------- Fetch stories (with optional filter) -------- */
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const params = selectedHashtag ? { hashtag: selectedHashtag } : {};
        const res = await api.get<Story[]>("/stories", { params });
        setStories(res.data || []);
      } catch (err: unknown) {
        console.error("Error fetching stories:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, [selectedHashtag]);

  /* -------- Body scroll lock for modals -------- */
  useEffect(() => {
    if (detailStory || showForm) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [detailStory, showForm]);

  /* -------- Escape key -------- */
  const handleEsc = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") {
      setDetailStory(null);
      setShowForm(false);
    }
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [handleEsc]);

  /* -------- Form handlers -------- */
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append("title", form.title);
      fd.append("content", form.content);
      if (form.imageUrl) fd.append("imageUrl", form.imageUrl);
      if (form.videoUrl) fd.append("videoUrl", form.videoUrl);
      if (form.hashtags) fd.append("hashtags", form.hashtags);
      if (imageFile) fd.append("imageFile", imageFile);
      if (videoFile) fd.append("videoFile", videoFile);

      const res = await api.post<Story>("/stories", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setStories((prev) => [
        { ...res.data, comments: res.data.comments || [] },
        ...prev,
      ]);
      setForm({
        title: "",
        content: "",
        imageUrl: "",
        videoUrl: "",
        hashtags: "",
      });
      setImageFile(null);
      setVideoFile(null);
      setShowForm(false);
    } catch (err: unknown) {
      console.error("Error posting story:", err);
      alert(getErrorMessage(err, "Failed to post story."));
    }
  };

  /* -------- Comments -------- */
  const handleAddComment = async (e: React.FormEvent, storyId: string) => {
    e.preventDefault();
    const text = commentInputs[storyId]?.trim();
    if (!text) return;
    try {
      const res = await api.post<Story>(`/stories/${storyId}/comments`, {
        text,
      });
      const updated = res.data;
      setStories((prev) => prev.map((s) => (s._id === storyId ? updated : s)));
      if (detailStory?._id === storyId) setDetailStory(updated);
      setCommentInputs((prev) => ({ ...prev, [storyId]: "" }));
    } catch (err: unknown) {
      alert(getErrorMessage(err, "Failed to add comment."));
    }
  };

  const handleDeleteComment = async (storyId: string, commentId: string) => {
    try {
      const res = await api.delete<Story>(
        `/stories/${storyId}/comments/${commentId}`,
      );
      const updated = res.data;
      setStories((prev) => prev.map((s) => (s._id === storyId ? updated : s)));
      if (detailStory?._id === storyId) setDetailStory(updated);
    } catch (err: unknown) {
      alert(getErrorMessage(err, "Failed to delete comment."));
    }
  };

  const handleHashtagClick = (tag: string) => {
    setSelectedHashtag((prev) => (prev === tag ? "" : tag));
  };

  /* ================================================================ */
  /*  Render helpers                                                   */
  /* ================================================================ */

  /** Compact media preview for the grid card (fixed 180px container) */
  const CardMedia = ({ story }: { story: Story }) => {
    const imgSrc = resolveImageSrc(story.imageData, story.imageUrl);
    const vidSrc = resolveVideoSrc(story.videoData, story.videoUrl);

    // Prefer video preview if available
    if (vidSrc) {
      return (
        <div className="sc-media-wrap">
          <video
            src={vidSrc}
            className="sc-media-video"
            muted
            playsInline
            loop
            preload="metadata"
            onMouseEnter={(e) =>
              (e.currentTarget as HTMLVideoElement).play().catch(() => {})
            }
            onMouseLeave={(e) => {
              const v = e.currentTarget as HTMLVideoElement;
              v.pause();
              v.currentTime = 0;
            }}
          />
          <div className="sc-play-badge">
            <FaPlay size={10} />
          </div>
        </div>
      );
    }

    // Image
    if (imgSrc && imgSrc !== "/images/placeholder.png") {
      return (
        <div className="sc-media-wrap">
          <img src={imgSrc} alt={story.title} className="sc-media-img" />
        </div>
      );
    }

    return null;
  };

  /** Comment list (reused in card footer and detail modal) */
  const CommentSection = ({ story }: { story: Story }) => (
    <section className="sc-comments" aria-label="Comments">
      {story.comments.length > 0 && (
        <ul className="sc-comment-list">
          {story.comments.map((c) => {
            const isOwner = !!user?.id && !!c.author && c.author === user.id;
            const showDel = isOwner || canModerate;

            return (
              <li key={c._id} className="sc-comment-item">
                <span className="sc-comment-bubble">{c.text}</span>
                {showDel && (
                  <button
                    className="sc-comment-del"
                    onClick={() => handleDeleteComment(story._id, c._id)}
                    aria-label="Delete comment"
                  >
                    <FaTrash size={11} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <form
        className="sc-comment-form"
        onSubmit={(e) => handleAddComment(e, story._id)}
      >
        <input
          type="text"
          className="sc-comment-input"
          placeholder={user ? "Write a comment…" : "Sign in to comment…"}
          value={commentInputs[story._id] || ""}
          onChange={(e) =>
            setCommentInputs((prev) => ({
              ...prev,
              [story._id]: e.target.value,
            }))
          }
          disabled={!user}
        />
        <button className="sc-comment-post" type="submit" disabled={!user}>
          Post
        </button>
      </form>
    </section>
  );

  /* ================================================================ */
  /*  JSX                                                              */
  /* ================================================================ */

  return (
    <div className="stories-page">
      <h2 className="stories-heading">User Stories</h2>
      <p className="stories-subtext">
        Read how others are using AI tools in their lives — from productivity
        boosts to creative inspiration.
      </p>

      {/* -------- Hashtag filter -------- */}
      {allHashtags.length > 0 && (
        <div className="st-filter-bar">
          <span className="st-filter-label">Filter:</span>
          <button
            className={`st-chip ${selectedHashtag === "" ? "st-chip--active" : ""}`}
            onClick={() => setSelectedHashtag("")}
          >
            All
          </button>
          {allHashtags.map((tag) => (
            <button
              key={tag}
              className={`st-chip ${selectedHashtag === tag ? "st-chip--active" : ""}`}
              onClick={() => handleHashtagClick(tag)}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {loading && <p className="stories-loading">Loading stories...</p>}

      {/* -------- Grid -------- */}
      <div className="stories-grid">
        {stories.map((story) => {
          const content = story.content || "";
          const preview =
            content.length > 140 ? content.slice(0, 140) + "…" : content;

          return (
            <article key={story._id} className="sc-card">
              {/* Media preview */}
              <CardMedia story={story} />

              <div className="sc-body">
                <h3 className="sc-title">{story.title}</h3>
                <p className="sc-preview">{preview}</p>

                {/* Hashtags */}
                {story.hashtags && story.hashtags.length > 0 && (
                  <div className="sc-tags">
                    {story.hashtags.map((t) => (
                      <span
                        key={t}
                        className="sc-tag"
                        onClick={() => handleHashtagClick(t)}
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}

                <button
                  className="sc-read-more"
                  onClick={() => setDetailStory(story)}
                >
                  Read More →
                </button>
              </div>

              {/* Inline comment section */}
              <CommentSection story={story} />
            </article>
          );
        })}
      </div>

      {/* CTA */}
      <button className="share-button" onClick={() => setShowForm(true)}>
        Share Your Story
      </button>

      {/* ============================================================ */}
      {/*  Detail modal (portalled)                                    */}
      {/* ============================================================ */}
      {detailStory &&
        createPortal(
          <div
            className="sd-overlay"
            onClick={() => setDetailStory(null)}
            role="dialog"
            aria-modal="true"
            aria-label={detailStory.title}
          >
            <div className="sd-panel" onClick={(e) => e.stopPropagation()}>
              <button
                className="sd-close"
                onClick={() => setDetailStory(null)}
                aria-label="Close"
              >
                ✕
              </button>

              {/* Full media */}
              {(() => {
                const vidSrc = resolveVideoSrc(
                  detailStory.videoData,
                  detailStory.videoUrl,
                );
                const imgSrc = resolveImageSrc(
                  detailStory.imageData,
                  detailStory.imageUrl,
                );

                if (vidSrc) {
                  return (
                    <video
                      src={vidSrc}
                      controls
                      playsInline
                      className="sd-video"
                    />
                  );
                }
                if (imgSrc && imgSrc !== "/images/placeholder.png") {
                  return (
                    <img
                      src={imgSrc}
                      alt={detailStory.title}
                      className="sd-img"
                    />
                  );
                }
                return null;
              })()}

              <div className="sd-content">
                <h2 className="sd-title">{detailStory.title}</h2>

                <time className="sd-date">
                  {new Date(detailStory.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </time>

                {detailStory.hashtags && detailStory.hashtags.length > 0 && (
                  <div className="sd-tags">
                    {detailStory.hashtags.map((t) => (
                      <span key={t} className="sd-tag">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}

                <p className="sd-text">{detailStory.content}</p>

                <CommentSection story={detailStory} />
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* ============================================================ */}
      {/*  Create story modal (portalled)                              */}
      {/* ============================================================ */}
      {showForm &&
        createPortal(
          <div
            className="sd-overlay"
            onClick={() => setShowForm(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Share your story"
          >
            <div className="sf-panel" onClick={(e) => e.stopPropagation()}>
              <button
                className="sd-close"
                onClick={() => setShowForm(false)}
                aria-label="Close"
              >
                ✕
              </button>

              <h3 className="sf-heading">Share Your Story</h3>

              <form onSubmit={handleSubmit} className="sf-form">
                <input
                  type="text"
                  name="title"
                  placeholder="Story Title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  className="sf-input"
                />
                <textarea
                  name="content"
                  placeholder="Your Story"
                  rows={5}
                  value={form.content}
                  onChange={handleChange}
                  required
                  className="sf-textarea"
                />
                <input
                  type="text"
                  name="hashtags"
                  placeholder="Hashtags (comma-separated, e.g. ai, productivity)"
                  value={form.hashtags}
                  onChange={handleChange}
                  className="sf-input"
                />

                {/* File uploads */}
                <label className="sf-file-label">
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    className="sf-file-input"
                  />
                  {imageFile && (
                    <span className="sf-file-name">{imageFile.name}</span>
                  )}
                </label>

                <label className="sf-file-label">
                  Upload Video
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                    className="sf-file-input"
                  />
                  {videoFile && (
                    <span className="sf-file-name">{videoFile.name}</span>
                  )}
                </label>

                <p className="sf-or">— or provide URLs —</p>

                <input
                  type="text"
                  name="imageUrl"
                  placeholder="Image URL (optional)"
                  value={form.imageUrl}
                  onChange={handleChange}
                  className="sf-input"
                />
                <input
                  type="text"
                  name="videoUrl"
                  placeholder="Video URL (optional)"
                  value={form.videoUrl}
                  onChange={handleChange}
                  className="sf-input"
                />

                <div className="sf-actions">
                  <button type="submit" className="sf-submit" disabled={!user}>
                    Submit
                  </button>
                  <button
                    type="button"
                    className="sf-cancel"
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </button>
                </div>

                {!user && (
                  <p className="sf-warn">Please sign in to share a story.</p>
                )}
              </form>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
