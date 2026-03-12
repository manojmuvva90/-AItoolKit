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

function HoverCard({ tool }: HoverCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const resolvedImage = tool.imageData
    ? tool.imageData.startsWith("data:image")
      ? tool.imageData
      : `data:image/png;base64,${tool.imageData}`
    : tool.image
      ? tool.image.startsWith("http") ||
        tool.image.startsWith("/") ||
        tool.image.startsWith("data:image")
        ? tool.image
        : `http://localhost:4000/uploads/${tool.image}`
      : "/images/placeholder.png";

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
      <div
        className={`hover-card ${isHovered ? "hovered" : ""}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <h3 className="hover-card-title">{tool.title}</h3>
        <p className="hover-card-description">{tool.description}</p>

        <div className="hover-card-image-container">
          <img
            src={resolvedImage}
            alt={tool.title}
            className="hover-card-image"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src =
                "/images/placeholder.png";
            }}
          />
        </div>

        {tool.rating ? (
          <div style={{ marginBottom: "0.5rem" }}>
            {renderStars(tool.rating)}
          </div>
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

      {isExpanded && (
        <div className="modal-overlay" onClick={() => setIsExpanded(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{tool.title}</h2>

            <img
              src={resolvedImage}
              alt={tool.title}
              className="modal-image"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src =
                  "/images/placeholder.png";
              }}
            />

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
