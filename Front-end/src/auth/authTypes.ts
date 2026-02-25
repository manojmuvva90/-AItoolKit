export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role?: "student" | "staff" | "faculty" | "admin" | "superadmin";
  profileImage?: string;
};

export type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
};
