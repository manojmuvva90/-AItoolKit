import heroBg2 from "../../assets/images/hero6.png";
import "./About.css";

const AboutUs = () => {
  return (
    <div className="about-container">
      {/* Hero Section */}
      <section className="about-hero">
        <div className="about-hero-content">
          <h1 className="about-hero-title">ABOUT US</h1>
          <p className="about-hero-subtitle">
            Empowering educators, students, and researchers with AI-driven tools
            for learning and productivity.
          </p>
        </div>
        <div className="about-hero-image-wrapper">
          <img src={heroBg2} alt="AI collaboration illustration" className="about-hero-img" />
        </div>
      </section>

      {/* Our Story */}
      <section className="about-section">
        <div className="about-story-content">
          <h2 className="about-section-title">Our Story</h2>
          <p className="about-section-text">
            We started with a simple goal: to connect educators, students, and researchers with the best AI tools. As AI continues to transform our world, we believe that sharing knowledge empowers our community to unlock new possibilities and foster collaboration.
          </p>
          <p className="about-section-text">
            Whether you're a faculty member seeking innovative teaching aids, a student exploring AI for research, or an enthusiast looking for productivity hacks, we’ve got something for you.
          </p>
        </div>
      </section>

      {/* Team */}
      <section className="about-team">
        <h2 className="about-section-title">Meet the Team</h2>
        <div className="about-team-grid">
          {team.map((member, index) => (
            <div key={index} className="about-team-card">
              <div className="about-avatar-placeholder">{member.name[0]}</div>
              <h3 className="about-team-name">{member.name}</h3>
              <p className="about-team-role">{member.role}</p>
            </div>
          ))}
        </div>
        <p className="about-contact">
          Want to get in touch? Reach out at{" "}
          <a href="mailto:ai-tools@fhsu.edu" className="about-link">
            ai-tools@fhsu.edu
          </a>
          .
        </p>
      </section>
    </div>
  );
};

const team = [
  { name: "Dr. Jane Doe", role: "Professor of Computer Science" },
  { name: "John Smith", role: "Research Assistant" },
  { name: "Alice Johnson", role: "Instructional Designer" },
];

export default AboutUs;
