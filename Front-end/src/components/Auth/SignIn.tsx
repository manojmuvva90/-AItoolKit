import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../../api/axios";
import { AxiosError, isAxiosError } from "axios";
import { useAuth } from "../../auth/useAuth";
import "./Auth.css";

type LoginResponse = {
  message: string;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
};

type LocationState = {
  from?: string;
};

export default function SignIn() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { refreshUser } = useAuth();

  const from = (location.state as LocationState | null)?.from || "/account";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await api.post<LoginResponse>("/auth/login", {
        email,
        password,
      });

      console.log("Login success:", res.data);

      // make navbar / admin link update immediately
      await refreshUser();

      // go back to the page they originally wanted
      navigate(from, { replace: true });
    } catch (err: unknown) {
      if (isAxiosError(err)) {
        const axErr = err as AxiosError<{ message?: string }>;
        console.error("Login failed:", axErr.response?.data || axErr.message);
        setError(
          axErr.response?.data?.message || "Login failed. Please try again.",
        );
      } else if (err instanceof Error) {
        console.error("Login failed:", err.message);
        setError("Login failed. Please try again.");
      } else {
        setError("Unexpected error. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card auth-form" onSubmit={handleSubmit}>
        <h2 className="auth-title">Sign In</h2>
        {error && <p className="auth-error">{error}</p>}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="auth-input"
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="auth-input"
          required
        />

        <button type="submit" className="auth-button" disabled={loading}>
          {loading ? "Signing in..." : "Sign In"}
        </button>

        <p className="auth-footer">
          Don’t have an account? <a href="/signup">Sign Up</a>
        </p>
      </form>
    </div>
  );
}
