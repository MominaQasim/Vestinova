import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { authAPI } from "./api";

export type UserRole = "user" | "admin";

export interface UserSettings {
  notificationPreferences: {
    email: boolean;
    messages: boolean;
    marketing: boolean;
  };
  privacySettings: {
    profileVisibility: "public" | "private";
    showOnlineStatus: boolean;
  };
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  profilePhoto?: string;
  isEmailVerified?: boolean;
  phone?: string;
  location?: string;
  bio?: string;
  canBuy?: boolean;
  canSell?: boolean;
  settings?: UserSettings;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string; user?: AuthUser }>;
  logout: () => Promise<void>;
  register: (formData: FormData) => Promise<{ success: boolean; message?: string; user?: AuthUser }>;
  refreshUser: (options?: { silent?: boolean }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load user from session on mount
  useEffect(() => {
    refreshUser();
  }, []);

  const refreshUser = async (options?: { silent?: boolean }) => {
    const silent = options?.silent === true;
    if (!silent) {
      setIsLoading(true);
    }
    try {
      const response = await authAPI.getCurrentUser();
      if (response.success && response.user) {
        setUser({
          id: response.user.id,
          email: response.user.email,
          name: response.user.name,
          role: response.user.role,
          profilePhoto: response.user.profilePhoto,
          isEmailVerified: response.user.isEmailVerified,
          phone: response.user.phone,
          location: response.user.location,
          bio: response.user.bio,
          canBuy: response.user.canBuy,
          canSell: response.user.canSell,
          settings: response.user.settings,
        });
      } else {
        // Not authenticated or no user - this is normal
        setUser(null);
      }
    } catch (error: any) {
      // 401 is expected when user is not logged in - silently handle it
      if (error.status === 401 || error.message?.includes('Not authenticated')) {
        setUser(null);
      } else {
        // Only log unexpected errors
        console.error("Error fetching user:", error);
        setUser(null);
      }
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  };

  const login = async (email: string, password: string): Promise<{ success: boolean; message?: string; user?: AuthUser }> => {
    try {
      const response = await authAPI.login(email, password);
      if (response.success && response.user) {
        const newUser: AuthUser = {
          id: response.user.id,
          email: response.user.email,
          name: response.user.name,
          role: response.user.role,
          profilePhoto: response.user.profilePhoto,
          isEmailVerified: response.user.isEmailVerified,
          canBuy: response.user.canBuy,
          canSell: response.user.canSell,
          settings: response.user.settings,
        };
        setUser(newUser);
        return { success: true, message: response.message, user: newUser };
      }
      return { success: false, message: response.message || "Login failed" };
    } catch (error: any) {
      return { success: false, message: error.message || "Login failed" };
    }
  };

  const register = async (formData: FormData): Promise<{ success: boolean; message?: string; user?: AuthUser }> => {
    try {
      const response = await authAPI.register(formData);
      if (response.success && response.user) {
        const newUser: AuthUser = {
          id: response.user.id,
          email: response.user.email,
          name: response.user.name,
          role: response.user.role,
          profilePhoto: response.user.profilePhoto,
          isEmailVerified: response.user.isEmailVerified,
          canBuy: response.user.canBuy,
          canSell: response.user.canSell,
          settings: response.user.settings,
        };
        setUser(newUser);
        return { success: true, message: response.message, user: newUser };
      }
      return { success: false, message: response.message || "Registration failed" };
    } catch (error: any) {
      return { success: false, message: error.message || "Registration failed" };
    }
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      // Always clear the user state, regardless of logout success
      setUser(null);
      // Also clear any cached auth data
      if (typeof window !== 'undefined') {
        // Clear any stored auth tokens/data if you have them
        localStorage.removeItem('authToken');
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAdmin: user?.role === "admin",
        isLoading,
        login,
        logout,
        register,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
