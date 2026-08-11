import { create } from "zustand";
import { axiosInstance, getApiErrorMessage } from "../lib/axios";
import { toast } from "react-hot-toast";

export const useProblemStore = create((set) => ({
  problems: [],
  problem: null,
  solvedProblems: [],
  isProblemsLoading: false,
  isProblemLoading: false,
  problemsError: null,
  problemError: null,

  getAllProblems: async () => {
    try {
      set({ isProblemsLoading: true, problemsError: null });

      const res = await axiosInstance.get("/problems/get-all-problems");

      set({ problems: res.data.problems });
    } catch (error) {
      const message = getApiErrorMessage(error, "Error in getting problems");
      console.error("Error getting all problems", error);
      set({ problemsError: message });
      toast.error(message);
    } finally {
      set({ isProblemsLoading: false });
    }
  },

  getProblemById: async (id) => {
    try {
      set({ isProblemLoading: true, problemError: null });

      const res = await axiosInstance.get(`/problems/get-problem/${id}`);

      set({ problem: res.data.problem });
    } catch (error) {
      const message = getApiErrorMessage(error, "Error in getting problem");
      console.error("Error getting problem by id", error);
      set({ problem: null, problemError: message });
      toast.error(message);
    } finally {
      set({ isProblemLoading: false });
    }
  },

  getSolvedProblemByUser: async () => {
    try {
      const res = await axiosInstance.get("/problems/get-solved-problem");

      set({ solvedProblems: res.data.problems });
    } catch (error) {
      console.error("Error getting solved problems", error);
      toast.error(getApiErrorMessage(error, "Error getting solved problems"));
    }
  }

  
}));
