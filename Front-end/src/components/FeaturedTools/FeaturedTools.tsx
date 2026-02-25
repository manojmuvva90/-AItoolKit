import chatGpt from "../../assets/images/chatgpt.png";
import Midjourney from "../../assets/images/midjourney.png";
import grammerly from "../../assets/images/grammerly.png";
import copilot from "../../assets/images/copilot.png";
import HoverCard from "../HoverCard/HoverCard";
import "./FeaturedTools.css";

const dummyTools = [
  { id: 1, title: "ChatGPT", description: "AI chat assistant", image: chatGpt },
  {
    id: 2,
    title: "Midjourney",
    description: "AI art generator",
    image: Midjourney,
  },
  {
    id: 3,
    title: "Grammarly",
    description: "Grammar and writing helper",
    image: grammerly,
  },
  { id: 4, title: "Copilot", description: "AI chat assistant", image: copilot },
];

function FeaturedTools() {
  return (
    <section className="featured-tools-container">
      <h2 className="featured-tools-title">Featured Tools</h2>
      <div className="featured-tools-grid">
        {dummyTools.map((tool) => (
          <HoverCard key={tool.id} tool={tool} />
        ))}
      </div>
    </section>
  );
}

export default FeaturedTools;
