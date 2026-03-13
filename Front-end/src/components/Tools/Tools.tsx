import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import HoverCard from "../HoverCard/HoverCard";
import "./Tools.css";

type Tool = {
  _id: string;
  id?: string;
  title: string;
  description: string;
  toolURL: string;
  keyWords?: string;
  aiToolUsed?: string;
  category?: string;
  primaryUser?: string;
  exampleInput?: string;
  exampleOutput?: string;
  strengths?: string;
  weaknesses?: string;
  otherComments?: string;
  image?: string | null;
  imageData?: string | null; // ← base64 from backend
  rating?: number; // ← star rating
  status: "pending" | "approved" | "rejected";
};

function ToolsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTools = async () => {
      try {
        const res = await api.get<Tool[]>("/tools");
        setTools(res.data || []);
      } catch (err) {
        console.error("Failed to load tools:", err);
        setTools([]);
      } finally {
        setLoading(false);
      }
    };
    loadTools();
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(
        tools.map((t) => (t.category?.trim() ? t.category.trim() : "Other")),
      ),
    );
    return ["All", ...unique.sort()];
  }, [tools]);

  const filteredTools = useMemo(() => {
    return tools.filter((tool) => {
      const toolCategory = tool.category?.trim()
        ? tool.category.trim()
        : "Other";
      const matchesCategory =
        selectedCategory === "All" || toolCategory === selectedCategory;

      const q = searchTerm.toLowerCase();
      const matchesSearch =
        tool.title.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        (tool.keyWords || "").toLowerCase().includes(q);

      return matchesCategory && matchesSearch;
    });
  }, [tools, selectedCategory, searchTerm]);

  if (loading) {
    return (
      <div className="tools-container">
        <h1 className="tools-title">AI Tools</h1>
        <p className="tools-empty-message">Loading tools...</p>
      </div>
    );
  }

  return (
    <div className="tools-container">
      <h1 className="tools-title">AI Tools</h1>

      <div className="tools-combo-search">
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="tools-category-button"
        >
          {categories.map((cat, idx) => (
            <option key={idx} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder={`Search tools in ${selectedCategory}`}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="tools-search-bar"
        />
      </div>

      {filteredTools.length === 0 ? (
        <p className="tools-empty-message">No approved tools found.</p>
      ) : (
        <section className="tools-category-section">
          <div className="tools-card-grid">
            {filteredTools.map((tool) => (
              <HoverCard key={tool._id} tool={tool} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default ToolsPage;
