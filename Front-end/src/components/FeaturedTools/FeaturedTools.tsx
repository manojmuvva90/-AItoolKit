import { useEffect, useState } from "react";
import api from "../../api/axios";
import HoverCard, { type Tool } from "../HoverCard/HoverCard";
import "./FeaturedTools.css";

function FeaturedTools() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFeaturedTools = async () => {
      try {
        const res = await api.get<Tool[]>("/tools/featured");
        setTools(res.data || []);
      } catch (err) {
        console.error("Failed to load featured tools:", err);
        setTools([]);
      } finally {
        setLoading(false);
      }
    };

    loadFeaturedTools();
  }, []);

  return (
    <section className="ft-container">
      <h2 className="ft-title">Featured Tools</h2>

      {!loading && tools.length > 0 && (
        <p className="ft-subtitle">Top-rated user-submitted tools</p>
      )}

      <div className="ft-grid">
        {loading ? (
          <p className="ft-loading">Loading featured tools...</p>
        ) : tools.length === 0 ? (
          <p className="ft-loading">No featured tools available right now.</p>
        ) : (
          tools.map((tool) => (
            <HoverCard key={tool._id || tool.id} tool={tool} />
          ))
        )}
      </div>
    </section>
  );
}

export default FeaturedTools;
