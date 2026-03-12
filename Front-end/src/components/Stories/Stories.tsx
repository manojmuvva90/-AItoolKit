import { useState, useEffect } from "react";
import { FaTrash } from "react-icons/fa";
import axios from "axios";
import api from "../../api/axios";
import { useAuth } from "../../auth/AuthContext";
import "./Stories.css";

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
  const [expandedStories, setExpandedStories] = useState<string[]>([]);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>(
    {},
  );
  const [loading, setLoading] = useState(true);

  // Hashtag filter state
  const [allHashtags, setAllHashtags] = useState<string[]>([]);
  const [selectedHashtag, setSelectedHashtag] = useState<string>("");

  const canModerate =
    user?.role === "staff" ||
    user?.role === "faculty" ||
    user?.role === "admin" ||
    user?.role === "superadmin";

  // Fetch hashtags
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get<string[]>("/stories/hashtags");
        setAllHashtags(res.data || []);
      } catch {
        // ignore
      }
    })();
  }, [stories]);

  // Fetch stories (with optional hashtag filter)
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

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append("title", form.title);
      formData.append("content", form.content);
      if (form.imageUrl) formData.append("imageUrl", form.imageUrl);
      if (form.videoUrl) formData.append("videoUrl", form.videoUrl);
      if (form.hashtags) formData.append("hashtags", form.hashtags);
      if (imageFile) formData.append("imageFile", imageFile);
      if (videoFile) formData.append("videoFile", videoFile);

      const res = await api.post<Story>("/stories", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const newStory = res.data;

      setStories((prev) => [
        { ...newStory, comments: newStory.comments || [] },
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

  const toggleExpand = (id: string) => {
    setExpandedStories((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleHashtagClick = (tag: string) => {
    setSelectedHashtag((prev) => (prev === tag ? "" : tag));
  };

  return (
    <div className="stories-page">
      <h2 className="stories-heading">User Stories</h2>
      <p className="stories-subtext">
        Read how others are using AI tools in their lives — from productivity
        boosts to creative inspiration.
      </p>

      {/* Hashtag Filter */}
      {allHashtags.length > 0 && (
        <div className="hashtag-filter-bar">
          <span className="hashtag-filter-label">Filter by hashtag:</span>
          <button
            className={`hashtag-filter-chip ${selectedHashtag === "" ? "active" : ""}`}
            onClick={() => setSelectedHashtag("")}
          >
            All
          </button>
          {allHashtags.map((tag) => (
            <button
              key={tag}
              className={`hashtag-filter-chip ${selectedHashtag === tag ? "active" : ""}`}
              onClick={() => handleHashtagClick(tag)}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {loading && <p>Loading stories...</p>}

      <div className="stories-grid">
        {stories.map((story) => {
          const isExpanded = expandedStories.includes(story._id);
          const content = story.content || "";
          const displayText = isExpanded
            ? content
            : content.slice(0, 150) + (content.length > 150 ? "..." : "");

          // Determine image source: uploaded file data takes priority over URL
          const imageSrc = story.imageData || story.imageUrl;
          // Determine video source: uploaded file data takes priority over URL
          const videoSrc = story.videoData || story.videoUrl;

          return (
            <article key={story._id} className="story-card">
              <h3 className="story-title">{story.title}</h3>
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

              {/* Hashtags */}
              {story.hashtags && story.hashtags.length > 0 && (
                <div className="story-hashtags">
                  {story.hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="story-hashtag"
                      onClick={() => handleHashtagClick(tag)}
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {imageSrc && (
                <img
                  src={imageSrc}
                  alt={story.title}
                  style={{
                    width: "100%",
                    borderRadius: "10px",
                    marginTop: "1rem",
                  }}
                />
              )}

              {isExpanded && videoSrc && (
                <video
                  width="100%"
                  controls
                  style={{ marginTop: "1rem", borderRadius: "10px" }}
                >
                  <source src={videoSrc} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              )}

              <section className="comment-section" aria-label="Comments">
                <ul className="comment-list">
                  {story.comments.map((c) => {
                    const isOwner =
                      !!user?.id && !!c.author && c.author === user.id;
                    const showDelete = isOwner || canModerate;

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
                name="hashtags"
                placeholder="Hashtags (comma-separated, e.g. ai, productivity, chatgpt)"
                value={form.hashtags}
                onChange={handleChange}
              />

              {/* File Upload Section */}
              <div className="upload-section">
                <label className="upload-label">
                  Upload Image (optional)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    className="upload-input"
                  />
                </label>
                {imageFile && (
                  <span className="upload-filename">{imageFile.name}</span>
                )}
              </div>

              <div className="upload-section">
                <label className="upload-label">
                  Upload Video (optional)
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                    className="upload-input"
                  />
                </label>
                {videoFile && (
                  <span className="upload-filename">{videoFile.name}</span>
                )}
              </div>

              <p className="upload-or-text">— or provide URLs —</p>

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
