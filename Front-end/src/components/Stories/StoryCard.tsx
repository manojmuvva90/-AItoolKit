import { useState } from "react";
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
  comments: Comment[];
};

interface StoryCardProps {
  story: Story;
}

export default function StoryCard({ story }: StoryCardProps) {
  const [showFullText, setShowFullText] = useState(false);

  return (
    <div className="story-card">
      <h4 className="story-title">{story.title}</h4>

      <p className="story-content">
        {showFullText ? story.content : story.content.slice(0, 200)}
        {story.content.length > 200 && (
          <button
            className="read-more-btn"
            onClick={() => setShowFullText((prev) => !prev)}
          >
            {showFullText ? " Show Less" : " Read More"}
          </button>
        )}
      </p>

      {story.imageUrl && (
        <img
          src={story.imageUrl}
          alt="Story media"
          style={{ width: "100%", borderRadius: "10px", marginTop: "1rem" }}
        />
      )}

      {showFullText && story.videoUrl && (
        <video
          controls
          style={{ width: "100%", borderRadius: "10px", marginTop: "1rem" }}
        >
          <source src={story.videoUrl} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      )}

      <div className="comment-section">
        <h5 style={{ marginTop: "1rem" }}>Comments</h5>
        <ul className="comment-list">
          {story.comments.map((comment) => (
            <li key={comment._id}>
              <strong>{comment.author || "Anonymous"}: </strong>
              {comment.text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
