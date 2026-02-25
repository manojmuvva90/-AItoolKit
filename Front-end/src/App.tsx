import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  Outlet,
} from "react-router-dom";
import "./App.css";

import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";
import Home from "./components/Home/Home";
import About from "./components/About/About";
import Tools from "./components/Tools/Tools";
import SubmitTool from "./components/SubmitTool/SubmitTool";
import MySubmissions from "./components/MySubmissions/MySubmissions";
import Contact from "./components/Contact/Contact";
import Account from "./components/Account/Account";
import Admin from "./components/Admin/Admin";
import Stories from "./components/Stories/Stories";
import ShareStory from "./components/Stories/ShareStory";
import SignIn from "./components/Auth/SignIn";
import SignUp from "./components/Auth/SignUp";

import { AuthProvider } from "./auth/AuthContext";
import { useAuth } from "./auth/useAuth";

function SiteLayout() {
  return (
    <div className="site-layout">
      <Navbar />
      <main className="site-content">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p style={{ padding: 20 }}>Loading...</p>;

  if (!user) {
    return (
      <Navigate to="/signin" replace state={{ from: location.pathname }} />
    );
  }

  return <Outlet />;
}

function RequireAdmin() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p style={{ padding: 20 }}>Loading...</p>;

  if (!user) {
    return (
      <Navigate to="/signin" replace state={{ from: location.pathname }} />
    );
  }

  const isAdmin = user.role === "staff" || user.role === "faculty";
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

function App() {
  return (
    <div className="app-container">
      <AuthProvider>
        <Router>
          <Routes>
            {/* Public layout */}
            <Route element={<SiteLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/home" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/tools" element={<Tools />} />
              <Route path="/stories" element={<Stories />} />
              <Route path="/share" element={<ShareStory />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/signin" element={<SignIn />} />
              <Route path="/signup" element={<SignUp />} />

              {/* Protected (logged-in) */}
              <Route element={<RequireAuth />}>
                <Route path="/submit" element={<SubmitTool />} />
                <Route path="/account" element={<Account />} />
                <Route path="/my-submissions" element={<MySubmissions />} />
              </Route>
            </Route>

            {/* Admin protected */}
            <Route element={<RequireAdmin />}>
              <Route path="/admin/*" element={<Admin />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </div>
  );
}

export default App;
