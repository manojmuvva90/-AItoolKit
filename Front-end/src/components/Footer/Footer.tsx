import "./Footer.css";
import { socialLinks } from "../../assets/data/socialLinks";

function Footer() {
  return (
    <footer className="footer-container">
      <div className="icon-row">
        {socialLinks.map((item) => (
          <a
            key={item.name}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="icon-circle"
            aria-label={item.name}
          >
            {item.icon}
          </a>
        ))}
      </div>
      <p className="text">
        © {new Date().getFullYear()} Fort Hays State University. All rights
        reserved.
      </p>
    </footer>
  );
}

export default Footer;
