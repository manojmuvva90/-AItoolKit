import { NavLink, Routes, Route, Navigate } from "react-router-dom";

import Submissions from "./Submissions";
import Users from "./Users";
import AllTools from "./AllTools";

import "./Admin.css";

export default function Admin() {
  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-logo">Admin Dashboard</div>

        <nav className="admin-nav">
          {/* Back to main site */}
          <NavLink to="/" className="back-link">
            ← Back to Site
          </NavLink>

          <NavLink
            to="/admin/pending"
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            Pending Tools
          </NavLink>

          <NavLink
            to="/admin/tools"
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            All Tools
          </NavLink>

          <NavLink
            to="/admin/users"
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            Users
          </NavLink>
        </nav>
      </aside>

      <main className="admin-main">
        <Routes>
          <Route index element={<Navigate to="/admin/pending" replace />} />
          <Route path="pending" element={<Submissions />} />
          <Route path="tools" element={<AllTools />} />
          <Route path="users" element={<Users />} />
          <Route path="*" element={<Navigate to="/admin/pending" replace />} />
        </Routes>
      </main>
    </div>
  );
}
