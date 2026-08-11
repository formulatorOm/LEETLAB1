import { describe, it, expect, vi, beforeEach } from "vitest";
import { executeCode } from "../src/controllers/executeCode.controller.js";
import { submitBatch, pollbatchResults } from "../src/libs/judge0.lib.js";
import { db, resetDbMock } from "./dbMock.js";
import { mockReq, mockRes, statusOf, jsonOf } from "./helpers.js";

vi.mock("../src/libs/db.js", () => import("./dbMock.js"));
vi.mock("../src/libs/judge0.lib.js", async (importOriginal) => ({
  ...(await importOriginal()),
  submitBatch: vi.fn(),
  pollbatchResults: vi.fn(),
}));

const body = (overrides = {}) => ({
  sourceCode: "print(input())",
  language_id: 71,
  stdin: ["1", "2"],
  expected_outputs: ["1", "2"],
  problemId: "p1",
  ...overrides,
});

const judge0Result = (stdout, overrides = {}) => ({
  stdout,
  stderr: null,
  compile_output: null,
  status: { id: 3, description: "Accepted" },
  memory: 1024,
  time: "0.01",
  ...overrides,
});

const req = (overrides = {}) => mockReq({ user: { id: "u1" }, body: body(overrides) });

describe("executeCode", () => {
  beforeEach(() => {
    resetDbMock();
    submitBatch.mockReset();
    pollbatchResults.mockReset();
    db.submission.create.mockResolvedValue({ id: "s1" });
    db.submission.findUnique.mockResolvedValue({ id: "s1", testCases: [] });
    db.testCaseResult.createMany.mockResolvedValue({ count: 2 });
    db.problemSolved.upsert.mockResolvedValue({});
  });

  it.each([
    ["stdin is not an array", { stdin: "1" }],
    ["stdin is empty", { stdin: [] }],
    ["expected_outputs is not an array", { expected_outputs: "1" }],
    ["lengths do not match", { expected_outputs: ["1"] }],
  ])("returns 400 when %s", async (_label, overrides) => {
    const res = mockRes();

    await executeCode(req(overrides), res);

    expect(statusOf(res)).toBe(400);
    expect(jsonOf(res)).toEqual({ error: "Invalid or Missing test cases" });
    expect(submitBatch).not.toHaveBeenCalled();
  });

  it("submits one Judge0 submission per test case", async () => {
    submitBatch.mockResolvedValue([{ token: "t1" }, { token: "t2" }]);
    pollbatchResults.mockResolvedValue([judge0Result("1"), judge0Result("2")]);

    await executeCode(req(), mockRes());

    expect(submitBatch).toHaveBeenCalledWith([
      { source_code: "print(input())", language_id: 71, stdin: "1", expected_output: "1" },
      { source_code: "print(input())", language_id: 71, stdin: "2", expected_output: "2" },
    ]);
    expect(pollbatchResults).toHaveBeenCalledWith(["t1", "t2"]);
  });

  it("stores an Accepted submission and marks the problem solved when all cases pass", async () => {
    submitBatch.mockResolvedValue([{ token: "t1" }, { token: "t2" }]);
    pollbatchResults.mockResolvedValue([judge0Result("1\n"), judge0Result(" 2 ")]);
    const res = mockRes();

    await executeCode(req(), res);

    const data = db.submission.create.mock.calls[0][0].data;
    expect(data).toMatchObject({
      userId: "u1",
      problemId: "p1",
      language: "PYTHON",
      stdin: "1\n2",
      status: "Accepted",
      stderr: null,
      compileOutput: null,
    });
    expect(JSON.parse(data.stdout)).toEqual(["1", "2"]);
    expect(db.problemSolved.upsert).toHaveBeenCalledWith({
      where: { userId_problemId: { userId: "u1", problemId: "p1" } },
      update: {},
      create: { userId: "u1", problemId: "p1" },
    });
    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res)).toEqual({
      message: "Code executed successfully",
      submission: { id: "s1", testCases: [] },
    });
  });

  it("stores a Wrong Answer submission and does not mark the problem solved", async () => {
    submitBatch.mockResolvedValue([{ token: "t1" }, { token: "t2" }]);
    pollbatchResults.mockResolvedValue([judge0Result("1"), judge0Result("999")]);

    await executeCode(req(), mockRes());

    expect(db.submission.create.mock.calls[0][0].data.status).toBe("Wrong Answer");
    expect(db.problemSolved.upsert).not.toHaveBeenCalled();
  });

  it("persists per-test-case results with formatted time and memory", async () => {
    submitBatch.mockResolvedValue([{ token: "t1" }, { token: "t2" }]);
    pollbatchResults.mockResolvedValue([
      judge0Result("1"),
      judge0Result("nope", { status: { id: 4, description: "Wrong Answer" } }),
    ]);

    await executeCode(req(), mockRes());

    expect(db.testCaseResult.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          submissionId: "s1",
          testCase: 1,
          passed: true,
          stdout: "1",
          expected: "1",
          status: "Accepted",
          time: "0.01 s",
          memory: "1024 KB",
        }),
        expect.objectContaining({
          submissionId: "s1",
          testCase: 2,
          passed: false,
          stdout: "nope",
          expected: "2",
          status: "Wrong Answer",
        }),
      ],
    });
  });

  it("serialises stderr and compile output only when present", async () => {
    submitBatch.mockResolvedValue([{ token: "t1" }, { token: "t2" }]);
    pollbatchResults.mockResolvedValue([
      judge0Result(undefined, {
        stderr: "boom",
        compile_output: "syntax error",
        status: { id: 11, description: "Runtime Error" },
        time: null,
      }),
      judge0Result("2"),
    ]);

    await executeCode(req(), mockRes());

    const data = db.submission.create.mock.calls[0][0].data;
    expect(JSON.parse(data.stderr)).toEqual(["boom", null]);
    expect(JSON.parse(data.compileOutput)).toEqual(["syntax error", null]);
    expect(data.status).toBe("Wrong Answer");
  });

  it("stores 'unknown' as the language for an unmapped language id", async () => {
    submitBatch.mockResolvedValue([{ token: "t1" }, { token: "t2" }]);
    pollbatchResults.mockResolvedValue([judge0Result("1"), judge0Result("2")]);

    await executeCode(req({ language_id: 999 }), mockRes());

    expect(db.submission.create.mock.calls[0][0].data.language).toBe("unknown");
  });

  it("returns 500 with details when Judge0 fails", async () => {
    submitBatch.mockRejectedValue(new Error("Judge0 API error: 503"));
    const res = mockRes();

    await executeCode(req(), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({
      error: "Failed to execute code",
      details: "Judge0 API error: 503",
    });
    expect(db.submission.create).not.toHaveBeenCalled();
  });

  it("returns 500 when persisting the submission fails", async () => {
    submitBatch.mockResolvedValue([{ token: "t1" }, { token: "t2" }]);
    pollbatchResults.mockResolvedValue([judge0Result("1"), judge0Result("2")]);
    db.submission.create.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await executeCode(req(), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res).details).toBe("db down");
  });
});
