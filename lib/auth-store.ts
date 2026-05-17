import { create } from "zustand";
import { persist } from "zustand/middleware";
import { authApi } from "./api-client";
import { AuthResponse, LoginRequest, UserResponse } from "@/types";

const setTokenCookie = (token: string, expiration: string) => {
  const expires = new Date(expiration).toUTCString();
  document.cookie = `token=${token}; expires=${expires}; path=/; SameSite=Strict`;
};

const clearTokenCookie = () => {
  document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
};

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  expiration: string | null;
  user: UserResponse | null;
  isAuthenticated: boolean;

  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
  setAuth: (auth: AuthResponse) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      refreshToken: null,
      expiration: null,
      user: null,
      isAuthenticated: false,

      setAuth: (auth: AuthResponse) => {
        localStorage.setItem("token", auth.Token);
        setTokenCookie(auth.Token, auth.Expiration);
        set({
          token: auth.Token,
          refreshToken: auth.RefreshToken,
          expiration: auth.Expiration,
          user: auth.User,
          isAuthenticated: true,
        });
      },

      login: async (credentials: LoginRequest) => {
        const auth = await authApi.login(credentials);
        localStorage.setItem("token", auth.Token);
        setTokenCookie(auth.Token, auth.Expiration);
        set({
          token: auth.Token,
          refreshToken: auth.RefreshToken,
          expiration: auth.Expiration,
          user: auth.User,
          isAuthenticated: true,
        });
      },

      logout: () => {
        localStorage.removeItem("token");
        clearTokenCookie();
        set({
          token: null,
          refreshToken: null,
          expiration: null,
          user: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: "mv-auth",
      partialize: (state) => ({
        token: state.token,
        refreshToken: state.refreshToken,
        expiration: state.expiration,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
