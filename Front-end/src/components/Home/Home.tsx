import heroBg from "../../assets/images/hero4.png";
import FeaturedTools from "../FeaturedTools/FeaturedTools";
import { useNavigate } from "react-router-dom";
import "./Home.css";

const Home = () => {
  const navigate = useNavigate();
  return (
    <div className="page-container">
      <section className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">Discover AI Tools</h1>
          <p className="hero-subtitle">
            Empower your teaching and learning with next-gen AI solutions.
          </p>
          <button className="cta-button" onClick={() => navigate("/tools")}>
            Explore Now
          </button>
        </div>
        <div className="hero-image-wrapper">
          <img
            src={heroBg}
            alt="Team collaborating with AI tools"
            className="hero-img"
          />
        </div>
      </section>
      <FeaturedTools />
    </div>
  );
};

export default Home;
