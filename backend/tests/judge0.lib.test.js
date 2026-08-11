import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";
import {
  getjudge0LanguageId,
  getLanguageName,
  pollbatchResults,
  submitBatch,
} from "../src/libs/judge0.lib.js";

vi.mock("axios", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const finished = (id = 3) => ({ status: { id } });

describe("getjudge0LanguageId", () => {
  it.each([
    ["PYTHON", 71],
    ["JAVA", 62],
    ["JAVASCRIPT", 63],
    ["python", 71],
    ["JavaScript", 63],
  ])("maps %s to %i", (language, id) => {
    expect(getjudge0LanguageId(language)).toBe(id);
  });

  it("returns undefined for an unsupported language", () => {
    expect(getjudge0LanguageId("ruby")).toBeUndefined();
  });

  it("throws when the language is not a string", () => {
    expect(() => getjudge0LanguageId(undefined)).toThrow();
  });
});

describe("getLanguageName", () => {
  it.each([
    [74, "TYPESCRIPT"],
    [63, "JAVASCRIPT"],
    [71, "PYTHON"],
    [62, "JAVA"],
  ])("maps %i to %s", (id, name) => {
    expect(getLanguageName(id)).toBe(name);
  });

  it("falls back to 'unknown' for an unmapped id", () => {
    expect(getLanguageName(999)).toBe("unknown");
  });
});

describe("submitBatch", () => {
  beforeEach(() => {
    axios.post.mockReset();
  });

  it("posts submissions to the batch endpoint and returns the tokens", async () => {
    const tokens = [{ token: "t1" }, { token: "t2" }];
    axios.post.mockResolvedValue({ data: tokens });

    const submissions = [{ source_code: "print(1)", language_id: 71 }];
    await expect(submitBatch(submissions)).resolves.toEqual(tokens);
    expect(axios.post).toHaveBeenCalledWith(
      `${process.env.JUDGE_API_URL}/submissions/batch?base64_encoded=false`,
      { submissions }
    );
  });

  it("wraps an HTTP error in a Judge0 API error carrying the status code", async () => {
    axios.post.mockRejectedValue({ response: { status: 503, data: "boom" } });
    await expect(submitBatch([])).rejects.toThrow("Judge0 API error: 503");
  });

  it("reports an unknown status when the error has no response", async () => {
    axios.post.mockRejectedValue(new Error("network down"));
    await expect(submitBatch([])).rejects.toThrow("Judge0 API error: Unknown");
  });
});

describe("pollbatchResults", () => {
  beforeEach(() => {
    axios.get.mockReset();
  });

  it("requests the tokens as a comma separated list without base64 encoding", async () => {
    axios.get.mockResolvedValue({ data: { submissions: [finished()] } });

    await pollbatchResults(["t1", "t2"]);

    expect(axios.get).toHaveBeenCalledWith(
      `${process.env.JUDGE_API_URL}/submissions/batch`,
      { params: { tokens: "t1,t2", base64_encoded: false } }
    );
  });

  it("returns immediately when every submission has finished", async () => {
    const submissions = [finished(3), finished(4)];
    axios.get.mockResolvedValue({ data: { submissions } });

    await expect(pollbatchResults(["t1", "t2"])).resolves.toEqual(submissions);
    expect(axios.get).toHaveBeenCalledTimes(1);
  });

  it.each([1, 2])("keeps polling while a submission is in status %i", async (pendingStatus) => {
    vi.useFakeTimers();
    const done = [finished(3)];
    axios.get
      .mockResolvedValueOnce({ data: { submissions: [finished(pendingStatus)] } })
      .mockResolvedValueOnce({ data: { submissions: done } });

    const promise = pollbatchResults(["t1"]);
    await vi.waitFor(() => expect(axios.get).toHaveBeenCalledTimes(1));
    await vi.advanceTimersByTimeAsync(1000);

    await expect(promise).resolves.toEqual(done);
    expect(axios.get).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("wraps an HTTP error in a Judge0 API error carrying the status code", async () => {
    axios.get.mockRejectedValue({ response: { status: 500, data: "boom" } });
    await expect(pollbatchResults(["t1"])).rejects.toThrow("Judge0 API error: 500");
  });

  it("reports an unknown status when the error has no response", async () => {
    axios.get.mockRejectedValue(new Error("timeout"));
    await expect(pollbatchResults(["t1"])).rejects.toThrow("Judge0 API error: Unknown");
  });
});
