import axios from "axios";

export const axiosInstance = axios.create({
  baseURL: import.meta.env.MODE === "development" ? "http://localhost:8080/api/v1" : "/api/v1",
  withCredentials: true,
});

// Prefer the message the API sent over axios' generic "Request failed with status code 500".
export const getApiErrorMessage = (error, fallback = "Something went wrong") => {
  const data = error?.response?.data;
  return data?.error || data?.message || error?.message || fallback;
};
