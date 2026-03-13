import { useState } from "react";
import "./HoverCard.css";

export interface Tool {
  _id?: string;
  id?: string;
  title: string;
  description: string;
  toolURL: string;
  image?: string | null;
  imageData?: string | null;
  keyWords?: string;
  abstract?: string;
  category?: string;
  primaryUser?: string;
  cost?: string;
  videoExplanation?: string | null;
  exampleInput?: string;
  exampleOutput?: string;
  strengths?: string;
  weaknesses?: string;
  otherComments?: string;
  aiToolUsed?: string;
  rating?: number;
  status?: "pending" | "approved" | "rejected";
}

interface HoverCardProps {
  tool: Tool;
}

const API_BASE =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "") ||
  "http://localhost:4000";

function resolveImageSrc(tool: Tool) {
  if (tool.imageData) {
    if (tool.imageData.startsWith("data:image")) return tool.imageData;
    return `data:image/png;base64,${tool.imageData}`;
  }

  if (tool.image) {
    if (
      tool.image.startsWith("http://") ||
      tool.image.startsWith("https://") ||
      tool.image.startsWith("data:image") ||
      tool.image.startsWith("/")
    ) {
      return tool.image;
    }

    return `${API_BASE}/uploads/${tool.image}`;
  }

  return "/images/placeholder.png";
}

function HoverCard({ tool }: HoverCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const resolvedImage = resolveImageSrc(tool);

  const renderStars = (rating?: number) => {
    if (!rating) return null;

    return (
      <span className="hover-card-stars">
        {[1, 2, 3, 4, 5].map((s) => (
          <span
            key={s}
            className={s <= rating ? "hc-star-filled" : "hc-star-empty"}
          >
            ★
          </span>
        ))}
        <span className="hc-star-text">{rating}/5</span>
      </span>
    );
  };

  return (
    <>
      <article className="hover-card">
        <div className="hover-card-image-shell">
          <img
            src={resolvedImage}
            alt={tool.title}
            className="hover-card-image"
            onError={(e) => {
              e.currentTarget.src = "/images/placeholder.png";
            }}
          />
        </div>

        <div className="hover-card-body">
          <h3 className="hover-card-title">{tool.title}</h3>
          <p className="hover-card-description">{tool.description}</p>

          {tool.rating ? (
            <div className="hover-card-rating">{renderStars(tool.rating)}</div>
          ) : null}

          <div className="hover-card-button-wrapper">
            <button
              type="button"
              className="hover-card-button"
              onClick={() => setIsExpanded(true)}
            >
              <span className="arrow">&#8594;</span> Explore
            </button>
          </div>
        </div>
      </article>

      {isExpanded && (
        <div className="modal-overlay" onClick={() => setIsExpanded(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-media-shell">
              <img
                src={resolvedImage}
                alt={tool.title}
                className="modal-image"
                onError={(e) => {
                  e.currentTarget.src = "/images/placeholder.png";
                }}
              />
            </div>

            <h2>{tool.title}</h2>

            <p>
              <strong>Description:</strong> {tool.description}
            </p>
            <p>
              <strong>Abstract:</strong> {tool.abstract || "—"}
            </p>
            <p>
              <strong>Category:</strong> {tool.category || "—"}
            </p>
            <p>
              <strong>Primary User:</strong> {tool.primaryUser || "—"}
            </p>
            <p>
              <strong>Cost:</strong> {tool.cost || "—"}
            </p>

            {tool.rating ? (
              <p>
                <strong>Rating:</strong> {renderStars(tool.rating)}
              </p>
            ) : null}

            <p>
              <strong>Example Input:</strong> {tool.exampleInput || "—"}
            </p>
            <p>
              <strong>Example Output:</strong> {tool.exampleOutput || "—"}
            </p>
            <p>
              <strong>Strengths:</strong> {tool.strengths || "—"}
            </p>
            <p>
              <strong>Weaknesses:</strong> {tool.weaknesses || "—"}
            </p>
            <p>
              <strong>Other Comments:</strong> {tool.otherComments || "—"}
            </p>
            <p>
              <strong>Visit:</strong>{" "}
              <a href={tool.toolURL} target="_blank" rel="noopener noreferrer">
                {tool.toolURL}
              </a>
            </p>

            <button
              type="button"
              className="close-button"
              onClick={() => setIsExpanded(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default HoverCard;
