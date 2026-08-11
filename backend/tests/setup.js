import { vi, beforeEach, afterEach } from "vitest";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
process.env.JUDGE_API_URL = process.env.JUDGE_API_URL || "http://judge0.test";
process.env.NODE_ENV = "test";

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});
