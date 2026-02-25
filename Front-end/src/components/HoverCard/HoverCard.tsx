import { useState } from "react";
import "./HoverCard.css";

export interface Tool {
  _id?: string;
  id?: string;

  title: string;
  description: string;
  toolURL: string;

  // optional fields (may not exist from backend)
  image?: string | null;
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
  status?: "pending" | "approved" | "rejected";
}

interface HoverCardProps {
  tool: Tool;
}

function HoverCard({ tool }: HoverCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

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
            src={tool.image || "/images/placeholder.png"}
            alt={tool.title}
            className="hover-card-image"
          />
        </div>
        <div className="hover-card-button-wrapper">
          <button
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
              src={tool.image || "/images/placeholder.png"}
              alt={tool.title}
              className="modal-image"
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
