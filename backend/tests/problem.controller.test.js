import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  createProblem,
  getAllProblems,
  getProblemsById,
  updateProblem,
  deleteProblem,
  getAllProblemsSolvedByUser,
} from "../src/controllers/problem.controller.js";
import { submitBatch, pollbatchResults } from "../src/libs/judge0.lib.js";
import { db, resetDbMock } from "./dbMock.js";
import { mockReq, mockRes, statusOf, jsonOf } from "./helpers.js";

vi.mock("../src/libs/db.js", () => import("./dbMock.js"));
vi.mock("../src/libs/judge0.lib.js", async (importOriginal) => ({
  ...(await importOriginal()),
  submitBatch: vi.fn(),
  pollbatchResults: vi.fn(),
}));

const admin = { id: "admin1", role: "ADMIN" };
const user = { id: "u1", role: "USER" };

const problemBody = (overrides = {}) => ({
  title: "Two Sum",
  description: "Return indices of the two numbers adding up to target.",
  difficulty: "EASY",
  tags: ["array"],
  examples: [{ input: "1 2", output: "3" }],
  constraints: "1 <= n <= 10",
  testcases: [{ input: "1 2", output: "3" }],
  codeSnippets: { JAVASCRIPT: "function f(){}" },
  referenceSolutions: { JAVASCRIPT: "function f(){ return 1 }" },
  ...overrides,
});

describe("createProblem", () => {
  beforeEach(() => {
    resetDbMock();
    submitBatch.mockReset();
    pollbatchResults.mockReset();
  });

  it("rejects a non-admin caller", async () => {
    const res = mockRes();

    await createProblem(mockReq({ user, body: problemBody() }), res);

    expect(statusOf(res)).toBe(403);
    expect(jsonOf(res)).toEqual({ error: "You are not allowed to create a problem" });
    expect(db.problem.create).not.toHaveBeenCalled();
  });

  it("rejects an unsupported reference solution language", async () => {
    const res = mockRes();

    await createProblem(
      mockReq({ user: admin, body: problemBody({ referenceSolutions: { RUBY: "puts 1" } }) }),
      res
    );

    expect(statusOf(res)).toBe(400);
    expect(jsonOf(res)).toEqual({ error: "Language RUBY is not supported" });
    expect(submitBatch).not.toHaveBeenCalled();
  });

  it("validates each testcase through Judge0 before creating the problem", async () => {
    submitBatch.mockResolvedValue([{ token: "t1" }]);
    pollbatchResults.mockResolvedValue([{ status: { id: 3, description: "Accepted" } }]);
    db.problem.create.mockResolvedValue({ id: "p1" });
    const body = problemBody();
    const res = mockRes();

    await createProblem(mockReq({ user: admin, body }), res);

    expect(submitBatch).toHaveBeenCalledWith([
      {
        source_code: body.referenceSolutions.JAVASCRIPT,
        language_id: 63,
        stdin: "1 2",
        expected_output: "3",
      },
    ]);
    expect(db.problem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ title: body.title, userId: admin.id }),
    });
    expect(statusOf(res)).toBe(201);
    expect(jsonOf(res)).toEqual({
      message: "Problem created successfully",
      problem: { id: "p1" },
    });
  });

  it("rejects the problem when a testcase does not pass", async () => {
    submitBatch.mockResolvedValue([{ token: "t1" }]);
    pollbatchResults.mockResolvedValue([{ status: { id: 4, description: "Wrong Answer" } }]);
    const res = mockRes();

    await createProblem(mockReq({ user: admin, body: problemBody() }), res);

    expect(statusOf(res)).toBe(400);
    expect(jsonOf(res)).toEqual({
      error: "Testcase 1 failed for JAVASCRIPT",
      status: "Wrong Answer",
    });
    expect(db.problem.create).not.toHaveBeenCalled();
  });

  it("tolerates Judge0 internal errors (status 13)", async () => {
    submitBatch.mockResolvedValue([{ token: "t1" }]);
    pollbatchResults.mockResolvedValue([{ status: { id: 13, description: "Internal Error" } }]);
    db.problem.create.mockResolvedValue({ id: "p1" });
    const res = mockRes();

    await createProblem(mockReq({ user: admin, body: problemBody() }), res);

    expect(statusOf(res)).toBe(201);
  });

  it("creates the problem even when Judge0 is unreachable", async () => {
    submitBatch.mockRejectedValue(new Error("Judge0 API error: Unknown"));
    db.problem.create.mockResolvedValue({ id: "p1" });
    const res = mockRes();

    await createProblem(mockReq({ user: admin, body: problemBody() }), res);

    expect(statusOf(res)).toBe(201);
    expect(db.problem.create).toHaveBeenCalledOnce();
  });

  it("returns 500 when the insert fails", async () => {
    submitBatch.mockResolvedValue([{ token: "t1" }]);
    pollbatchResults.mockResolvedValue([{ status: { id: 3 } }]);
    db.problem.create.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await createProblem(mockReq({ user: admin, body: problemBody() }), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ error: "Failed to create problem", details: "db down" });
  });
});

describe("getAllProblems", () => {
  beforeEach(resetDbMock);

  it("includes the caller's solved records", async () => {
    db.problem.findMany.mockResolvedValue([{ id: "p1" }]);
    const res = mockRes();

    await getAllProblems(mockReq({ user }), res);

    expect(db.problem.findMany).toHaveBeenCalledWith({
      include: { solvedBy: { where: { userId: user.id } } },
    });
    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res)).toEqual({
      success: true,
      message: "Problems fetched successfully",
      problems: [{ id: "p1" }],
    });
  });

  it("returns 500 when the query fails", async () => {
    db.problem.findMany.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await getAllProblems(mockReq({ user }), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ error: "Failed to fetch problems", details: "db down" });
  });
});

describe("getProblemsById", () => {
  beforeEach(resetDbMock);

  it("returns the problem for a known id", async () => {
    db.problem.findUnique.mockResolvedValue({ id: "p1" });
    const res = mockRes();

    await getProblemsById(mockReq({ params: { id: "p1" } }), res);

    expect(db.problem.findUnique).toHaveBeenCalledWith({ where: { id: "p1" } });
    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res).problem).toEqual({ id: "p1" });
  });

  it("coerces a numeric id to a string", async () => {
    db.problem.findUnique.mockResolvedValue({ id: "1" });

    await getProblemsById(mockReq({ params: { id: 1 } }), mockRes());

    expect(db.problem.findUnique).toHaveBeenCalledWith({ where: { id: "1" } });
  });

  it("returns 404 for an unknown id", async () => {
    db.problem.findUnique.mockResolvedValue(null);
    const res = mockRes();

    await getProblemsById(mockReq({ params: { id: "nope" } }), res);

    expect(statusOf(res)).toBe(404);
    expect(jsonOf(res)).toEqual({ error: "Problem not found" });
  });

  it("returns 500 when the query fails", async () => {
    db.problem.findUnique.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await getProblemsById(mockReq({ params: { id: "p1" } }), res);

    expect(statusOf(res)).toBe(500);
  });
});

describe("updateProblem", () => {
  beforeEach(resetDbMock);

  it("rejects a non-admin caller", async () => {
    const res = mockRes();

    await updateProblem(mockReq({ user, params: { id: "p1" }, body: { title: "x" } }), res);

    expect(statusOf(res)).toBe(403);
    expect(db.problem.update).not.toHaveBeenCalled();
  });

  it("returns 404 when the problem does not exist", async () => {
    db.problem.findUnique.mockResolvedValue(null);
    const res = mockRes();

    await updateProblem(mockReq({ user: admin, params: { id: "p1" }, body: {} }), res);

    expect(statusOf(res)).toBe(404);
    expect(db.problem.update).not.toHaveBeenCalled();
  });

  it("updates an existing problem with the request body", async () => {
    db.problem.findUnique.mockResolvedValue({ id: "p1" });
    db.problem.update.mockResolvedValue({ id: "p1", title: "New" });
    const res = mockRes();

    await updateProblem(
      mockReq({ user: admin, params: { id: "p1" }, body: { title: "New" } }),
      res
    );

    expect(db.problem.update).toHaveBeenCalledWith({
      where: { id: "p1" },
      data: { title: "New" },
    });
    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res)).toEqual({ message: "Problem updated", problem: { id: "p1", title: "New" } });
  });

  it("returns 500 when the update fails", async () => {
    db.problem.findUnique.mockResolvedValue({ id: "p1" });
    db.problem.update.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await updateProblem(mockReq({ user: admin, params: { id: "p1" }, body: {} }), res);

    expect(statusOf(res)).toBe(500);
  });
});

describe("deleteProblem", () => {
  beforeEach(resetDbMock);

  it("rejects a non-admin caller", async () => {
    const res = mockRes();

    await deleteProblem(mockReq({ user, params: { id: "p1" } }), res);

    expect(statusOf(res)).toBe(403);
    expect(db.problem.delete).not.toHaveBeenCalled();
  });

  it("returns 404 when the problem does not exist", async () => {
    db.problem.findUnique.mockResolvedValue(null);
    const res = mockRes();

    await deleteProblem(mockReq({ user: admin, params: { id: "p1" } }), res);

    expect(statusOf(res)).toBe(404);
    expect(db.problem.delete).not.toHaveBeenCalled();
  });

  it("deletes an existing problem", async () => {
    db.problem.findUnique.mockResolvedValue({ id: "p1" });
    db.problem.delete.mockResolvedValue({ id: "p1" });
    const res = mockRes();

    await deleteProblem(mockReq({ user: admin, params: { id: "p1" } }), res);

    expect(db.problem.delete).toHaveBeenCalledWith({ where: { id: "p1" } });
    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res)).toEqual({ message: "Problem deleted successfully" });
  });

  it("returns 500 when the delete fails", async () => {
    db.problem.findUnique.mockResolvedValue({ id: "p1" });
    db.problem.delete.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await deleteProblem(mockReq({ user: admin, params: { id: "p1" } }), res);

    expect(statusOf(res)).toBe(500);
  });
});

describe("getAllProblemsSolvedByUser", () => {
  beforeEach(resetDbMock);

  it("filters problems by the caller's solved records", async () => {
    db.problem.findMany.mockResolvedValue([{ id: "p1" }]);
    const res = mockRes();

    await getAllProblemsSolvedByUser(mockReq({ user }), res);

    expect(db.problem.findMany).toHaveBeenCalledWith({
      where: { solvedBy: { some: { userId: user.id } } },
      include: { solvedBy: { where: { userId: user.id } } },
    });
    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res).problems).toEqual([{ id: "p1" }]);
  });

  it("returns 500 when the query fails", async () => {
    db.problem.findMany.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await getAllProblemsSolvedByUser(mockReq({ user }), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({
      error: "Failed to fetch solved problems",
      details: "db down",
    });
  });
});
