import { create } from "zustand";
import { axiosInstance } from "../lib/axios";
import { runStoreRequest } from "../lib/storeRequest";

export const useProblemStore = create((set) => ({
  problems: [],
  problem: null,
  solvedProblems: [],
  isProblemsLoading: false,
  isProblemLoading: false,

  getAllProblems: () =>
    runStoreRequest(set, {
      loadingKey: "isProblemsLoading",
      request: () => axiosInstance.get("/problems/get-all-problems"),
      onSuccess: (res) => set({ problems: res.data.problems }),
      errorLog: "Error getting all problems",
      errorMessage: "Error in getting problems",
    }),

  getProblemById: (id) =>
    runStoreRequest(set, {
      loadingKey: "isProblemLoading",
      request: () => axiosInstance.get(`/problems/get-problem/${id}`),
      onSuccess: (res) => set({ problem: res.data.problem }),
      successToast: true,
      errorLog: "Error getting all problems",
      errorMessage: "Error in getting problems",
    }),

  getSolvedProblemByUser: () =>
    runStoreRequest(set, {
      request: () => axiosInstance.get("/problems/get-solved-problem"),
      onSuccess: (res) => set({ solvedProblems: res.data.problems }),
      errorMessage: "Error getting solved problems",
    }),
}));
