import { create } from "zustand";
import { axiosInstance } from "../lib/axios";
import { runStoreRequest } from "../lib/storeRequest";

export const useAuthStore = create((set) => ({
  authUser: null,
  isSigninUp: false,
  isLoggingIn: false,
  isCheckingAuth: false,

  checkAuth: () =>
    runStoreRequest(set, {
      loadingKey: "isCheckingAuth",
      request: () => axiosInstance.get("/auth/check"),
      onSuccess: (res) => set({ authUser: res.data.user }),
      onError: () => set({ authUser: null }),
      errorLog: " Error checking auth:",
    }),

  signup: (data) =>
    runStoreRequest(set, {
      loadingKey: "isSigninUp",
      request: () => axiosInstance.post("/auth/register", data),
      onSuccess: (res) => set({ authUser: res.data.user }),
      successToast: true,
      errorMessage: "Error signing up",
    }),

  login: (data) =>
    runStoreRequest(set, {
      loadingKey: "isLoggingIn",
      request: () => axiosInstance.post("/auth/login", data),
      onSuccess: (res) => set({ authUser: res.data.user }),
      successToast: true,
      errorMessage: "Error logging in",
    }),

  logout: () =>
    runStoreRequest(set, {
      request: () => axiosInstance.post("/auth/logout"),
      onSuccess: () => set({ authUser: null }),
      successMessage: "Logout successful",
      errorMessage: "Error logging out",
    }),
}));
