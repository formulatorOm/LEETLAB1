import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getAllSubmissions,
  getSubmissionsForProblem,
  getAllTheSubmissionsForProblem,
} from "../src/controllers/submission.controller.js";
import { db, resetDbMock } from "./dbMock.js";
import { mockReq, mockRes, statusOf, jsonOf } from "./helpers.js";

vi.mock("../src/libs/db.js", () => import("./dbMock.js"));

// src/controllers/submission.controller.js never imports `db`, so every handler
// in it throws `db is not defined` and answers 500. The `it.fails` cases below
// describe the intended behaviour and will start passing once the module is
// fixed (missing import, `wher` -> `where`, `req.use` -> `req.user`,
// `req.params.problem.id` -> `req.params.problemId`).

describe("getAllSubmissions", () => {
  beforeEach(resetDbMock);

  it("answers 500 because the db client is not imported", async () => {
    const res = mockRes();

    await getAllSubmissions(mockReq({ user: { id: "u1" } }), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ success: false, message: "db is not defined" });
  });

  it.fails("returns the submissions scoped to the requesting user", async () => {
    const submissions = [{ id: "s1" }, { id: "s2" }];
    db.submission.findMany.mockResolvedValue(submissions);
    const res = mockRes();

    await getAllSubmissions(mockReq({ user: { id: "u1" } }), res);

    expect(db.submission.findMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res)).toEqual({
      success: true,
      message: "Submissions fetched successfully",
      data: submissions,
    });
  });
});

describe("getSubmissionsForProblem", () => {
  beforeEach(resetDbMock);

  it("answers 500 for a well formed request", async () => {
    const res = mockRes();

    await getSubmissionsForProblem(
      mockReq({ user: { id: "u1" }, params: { problemId: "p1" } }),
      res
    );

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res).success).toBe(false);
    expect(db.submission.findMany).not.toHaveBeenCalled();
  });

  it.fails("returns the user's submissions for a single problem", async () => {
    db.submission.findMany.mockResolvedValue([{ id: "s1" }]);
    const res = mockRes();

    await getSubmissionsForProblem(
      mockReq({ user: { id: "u1" }, params: { problemId: "p1" } }),
      res
    );

    expect(db.submission.findMany).toHaveBeenCalledWith({
      where: { userId: "u1", problemId: "p1" },
    });
    expect(statusOf(res)).toBe(200);
  });
});

describe("getAllTheSubmissionsForProblem", () => {
  beforeEach(resetDbMock);

  it("answers 500 because the db client is not imported", async () => {
    const res = mockRes();

    await getAllTheSubmissionsForProblem(mockReq({ params: { problemId: "p1" } }), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ success: false, message: "db is not defined" });
  });

  it.fails("returns the submission count for a problem", async () => {
    db.submission.count.mockResolvedValue(7);
    const res = mockRes();

    await getAllTheSubmissionsForProblem(mockReq({ params: { problemId: "p1" } }), res);

    expect(db.submission.count).toHaveBeenCalledWith({ where: { problemId: "p1" } });
    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res)).toEqual({
      success: true,
      message: "Submissions fetched successfully",
      count: 7,
    });
  });
});
