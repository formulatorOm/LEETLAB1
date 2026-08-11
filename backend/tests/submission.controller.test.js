import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getAllSubmissions,
  getSubmissionsForProblem,
  getAllTheSubmissionsForProblem,
} from "../src/controllers/submission.controller.js";
import { db, resetDbMock } from "./dbMock.js";
import { mockReq, mockRes, statusOf, jsonOf } from "./helpers.js";

vi.mock("../src/libs/db.js", () => import("./dbMock.js"));

describe("getAllSubmissions", () => {
  beforeEach(resetDbMock);

  it("returns the submissions scoped to the requesting user", async () => {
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

  it("returns 500 with the error message when the query fails", async () => {
    db.submission.findMany.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await getAllSubmissions(mockReq({ user: { id: "u1" } }), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ success: false, message: "db down" });
  });
});

describe("getSubmissionsForProblem", () => {
  beforeEach(resetDbMock);

  it("returns the user's submissions for a single problem", async () => {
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
    expect(jsonOf(res)).toEqual({
      success: true,
      message: "Submissions fetched successfully",
      data: [{ id: "s1" }],
    });
  });

  it("returns 500 with the error message when the query fails", async () => {
    db.submission.findMany.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await getSubmissionsForProblem(
      mockReq({ user: { id: "u1" }, params: { problemId: "p1" } }),
      res
    );

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ success: false, message: "db down" });
  });
});

describe("getAllTheSubmissionsForProblem", () => {
  beforeEach(resetDbMock);

  it("returns the submission count for a problem", async () => {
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

  it("returns 500 with the error message when counting fails", async () => {
    db.submission.count.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await getAllTheSubmissionsForProblem(mockReq({ params: { problemId: "p1" } }), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ success: false, message: "db down" });
  });
});
