import { useEffect, useState } from "react";
import api from "../../api/axios";
import HoverCard, { type Tool } from "../HoverCard/HoverCard";
import "./FeaturedTools.css";

import chatGpt from "../../assets/images/chatgpt.png";
import Midjourney from "../../assets/images/midjourney.png";
import grammerly from "../../assets/images/grammerly.png";
import copilot from "../../assets/images/copilot.png";

const fallbackTools: Tool[] = [
  {
    id: "1",
    title: "ChatGPT",
    description: "AI chat assistant",
    image: chatGpt,
    toolURL: "https://chat.openai.com",
    category: "Chatbot",
  },
  {
    id: "2",
    title: "Midjourney",
    description: "AI art generator",
    image: Midjourney,
    toolURL: "https://www.midjourney.com",
    category: "Image Generation",
  },
  {
    id: "3",
    title: "Grammarly",
    description: "Grammar and writing helper",
    image: grammerly,
    toolURL: "https://www.grammarly.com",
    category: "Writing Assistant",
  },
  {
    id: "4",
    title: "Copilot",
    description: "AI chat assistant",
    image: copilot,
    toolURL: "https://copilot.microsoft.com",
    category: "Code Assistant",
  },
];

function FeaturedTools() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get<Tool[]>("/tools");

        if (Array.isArray(res.data) && res.data.length > 0) {
          const featured = [...res.data]
            .sort((a, b) => (b.rating || 0) - (a.rating || 0))
            .slice(0, 4);

          setTools(featured);
        } else {
          setTools([]);
        }
      } catch (err) {
        console.error("Failed to load featured tools:", err);
        setTools([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const displayTools: Tool[] = tools.length > 0 ? tools : fallbackTools;

  return (
    <section className="featured-tools-container">
      <h2 className="featured-tools-title">Featured Tools</h2>

      {tools.length > 0 && (
        <p className="featured-tools-subtitle">
          Top-rated tools by our community
        </p>
      )}

      <div className="featured-tools-grid">
        {loading ? (
          <p>Loading featured tools...</p>
        ) : (
          displayTools.map((tool) => (
            <HoverCard
              key={tool._id || tool.id}
              tool={{
                ...tool,
                image: tool.imageData || tool.image || null,
              }}
            />
          ))
        )}
      </div>
    </section>
  );
}

export default FeaturedTools;
