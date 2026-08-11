import { create } from "zustand";
import { axiosInstance, getApiErrorMessage } from "../lib/axios";
import toast from "react-hot-toast";

export const useAuthStore = create((set) => ({
  authUser: null,
  isSigninUp: false,
  isLoggingIn: false,
  isCheckingAuth: false,

  checkAuth: async () => {
    set({ isCheckingAuth: true });
    try {
      const res = await axiosInstance.get("/auth/check");

      set({ authUser: res.data.user });
    } catch (error) {
      // A 401 here just means "not logged in", anything else is a real failure.
      if (error?.response?.status !== 401) {
        console.error("Error checking auth:", error);
        toast.error(getApiErrorMessage(error, "Could not verify your session"));
      }
      set({ authUser: null });
    } finally {
      set({ isCheckingAuth: false });
    }
  },

  signup: async (data) => {
    set({ isSigninUp: true });
    try {
      const res = await axiosInstance.post("/auth/register", data);

      set({ authUser: res.data.user });

      toast.success(res.data.message);
    } catch (error) {
      console.error("Error signing up", error);
      toast.error(getApiErrorMessage(error, "Error signing up"));
      throw error;
    } finally {
      set({ isSigninUp: false });
    }
  },

  login: async (data) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post("/auth/login", data);

      set({ authUser: res.data.user });

      toast.success(res.data.message);
    } catch (error) {
      console.error("Error logging in", error);
      toast.error(getApiErrorMessage(error, "Error logging in"));
      throw error;
    } finally {
      set({ isLoggingIn: false });
    }
  },

  logout: async () => {
    try {
      await axiosInstance.post("/auth/logout");
      set({ authUser: null });

      toast.success("Logout successful");
    } catch (error) {
      console.error("Error logging out", error);
      toast.error(getApiErrorMessage(error, "Error logging out"));
      throw error;
    }
  },
}));
