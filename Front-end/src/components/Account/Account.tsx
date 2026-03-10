import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Account.css";
import api from "../../api/axios";

type User = {
  id: string;
  name: string;
  email: string;
  role?: string;
  profileImage?: string;
};

export default function Account() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  useEffect(() => {
    const fetchUser = async (): Promise<void> => {
      try {
        const res = await api.get<{ user: User }>("/auth/me");
        setUser(res.data.user);
      } catch (err) {
        console.error("Error fetching user:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  const handleLogout = async (): Promise<void> => {
    try {
      await api.post("/auth/logout");
      window.location.href = "/signin";
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const handleUpload = async (): Promise<void> => {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append("profileImage", selectedFile);

    try {
      const res = await api.post("/users/profile-image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      // assuming backend returns updated user
      setUser(res.data.user);
    } catch (err) {
      console.error("Upload failed:", err);
    }
  };

  if (loading) return <p>Loading...</p>;

  if (!user) {
    return (
      <div className="account-container">
        <h1 className="account-title">My Account</h1>
        <p className="account-paragraph">
          You are not logged in. Click here to{" "}
          <a href="/signin" className="signin-link">
            sign in
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="account-container">
      <h1 className="account-title">My Account</h1>
      <div className="account-card user-info">
        <div className="avatar-wrap">
          <img
            className="avatar"
            src={user.profileImage || "/default-avatar.png"}
            alt="Profile"
          />
        </div>

        <div className="user-details">
          <h2 className="account-name">{user.name}</h2>
          <p className="account-email">{user.email}</p>

          <span className={`role-badge ${user.role?.toLowerCase() || "user"}`}>
            {user.role || "User"}
          </span>

          <div className="upload-row">
            <label className="file-btn">
              Choose photo
              <input type="file" accept="image/*" onChange={handleFileChange} />
            </label>

            <button
              className="account-btn"
              onClick={handleUpload}
              disabled={!selectedFile}
            >
              Upload
            </button>

            {selectedFile ? (
              <span className="file-name">{selectedFile.name}</span>
            ) : (
              <span className="file-hint">JPG/PNG up to 2MB</span>
            )}
          </div>
        </div>
      </div>
      <div className="account-card">
        <h3>Account Actions</h3>
        <button className="account-btn danger" onClick={handleLogout}>
          Sign Out
        </button>
      </div>

      <Link to="/my-submissions" className="account-btn">
        My Submissions
      </Link>
    </div>
  );
}
