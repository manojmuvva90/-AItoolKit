import { useState } from "react";
import { useAuth } from "../../auth/useAuth";
import { Link, useLocation } from "react-router-dom";
import "./Navbar.css";
import logo from "../../assets/images/logo2.png";

const ResponsiveNavbar = () => {
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, loading } = useAuth();
  const location = useLocation();

  const toggleMobileMenu = () => setMobileMenuOpen((p) => !p);
  const isActive = (path: string) => location.pathname === path;

  const isAdmin =
    !loading && (user?.role === "staff" || user?.role === "faculty");

  const navLinks = [
    { path: "/home", label: "Home" },
    { path: "/about", label: "About" },
    { path: "/tools", label: "Tools" },
    { path: "/submit", label: "Submit" },
    { path: "/stories", label: "Stories" },
    { path: "/contact", label: "Contact" },
    ...(isAdmin ? [{ path: "/admin/submissions", label: "Admin" }] : []),
  ];

  // fallback avatar from public folder
  const fallbackAvatar = "/default-avatar.png";

  // choose correct image
  const avatarSrc =
    user && user.profileImage && user.profileImage.trim() !== ""
      ? user.profileImage
      : fallbackAvatar;

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-brand">
          <img src={logo} alt="Brand Logo" className="brand-logo" />
          <span className="brand-name">FHSU AI ToolKit</span>
        </div>

        <div className="desktop-nav">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`nav-link ${isActive(link.path) ? "active" : ""}`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="mobile-menu-icon" onClick={toggleMobileMenu}>
          ☰
        </div>

        <Link
          to={user ? "/account" : "/signin"}
          className="account-icon"
          title={user ? "My Account" : "Sign In"}
        >
          <img
            src={avatarSrc}
            alt="User"
            className="user-profile-pic"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.src = fallbackAvatar;
            }}
          />
        </Link>
      </div>

      {isMobileMenuOpen && (
        <div className="mobile-menu">
          <div className="close-btn" onClick={toggleMobileMenu}>
            ×
          </div>

          <div className="mobile-nav">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={toggleMobileMenu}
                className={`nav-link ${isActive(link.path) ? "active" : ""}`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
};

export default ResponsiveNavbar;
