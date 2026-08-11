import { describe, it, expect, vi, beforeEach } from "vitest";
import jwt from "jsonwebtoken";
import { authmiddleware, checkAdmin } from "../src/middleware/auth.middleware.js";
import { db, resetDbMock } from "./dbMock.js";
import { mockReq, mockRes, statusOf, jsonOf } from "./helpers.js";

vi.mock("../src/libs/db.js", () => import("./dbMock.js"));

const tokenFor = (id) => jwt.sign({ id }, process.env.JWT_SECRET);

describe("authmiddleware", () => {
  beforeEach(resetDbMock);

  it("rejects a request without a jwt cookie", async () => {
    const res = mockRes();
    const next = vi.fn();

    await authmiddleware(mockReq(), res, next);

    expect(statusOf(res)).toBe(401);
    expect(jsonOf(res)).toEqual({ message: "Unauthorized - No token provided" });
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects a request with no cookies at all", async () => {
    const res = mockRes();
    await authmiddleware({}, res, vi.fn());
    expect(statusOf(res)).toBe(401);
  });

  it("rejects an invalid token without hitting the database", async () => {
    const res = mockRes();
    const next = vi.fn();

    await authmiddleware(mockReq({ cookies: { jwt: "not-a-token" } }), res, next);

    expect(statusOf(res)).toBe(401);
    expect(jsonOf(res).message).toMatch(/Invalid Token|Inavalid Token/);
    expect(db.user.findUnique).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects a token signed with a different secret", async () => {
    const res = mockRes();
    const token = jwt.sign({ id: "u1" }, "other-secret");

    await authmiddleware(mockReq({ cookies: { jwt: token } }), res, vi.fn());

    expect(statusOf(res)).toBe(401);
  });

  it("returns 404 when the token's user no longer exists", async () => {
    db.user.findUnique.mockResolvedValue(null);
    const res = mockRes();
    const next = vi.fn();

    await authmiddleware(mockReq({ cookies: { jwt: tokenFor("gone") } }), res, next);

    expect(statusOf(res)).toBe(404);
    expect(jsonOf(res)).toEqual({ message: "User not found " });
    expect(next).not.toHaveBeenCalled();
  });

  it("attaches the user and calls next for a valid token", async () => {
    const user = { id: "u1", name: "Om", email: "om@test.dev", role: "USER", image: null };
    db.user.findUnique.mockResolvedValue(user);
    const req = mockReq({ cookies: { jwt: tokenFor("u1") } });
    const res = mockRes();
    const next = vi.fn();

    await authmiddleware(req, res, next);

    expect(db.user.findUnique).toHaveBeenCalledWith({
      where: { id: "u1" },
      select: { id: true, image: true, name: true, email: true, role: true },
    });
    expect(req.user).toEqual(user);
    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("returns 500 when the database lookup fails", async () => {
    db.user.findUnique.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await authmiddleware(mockReq({ cookies: { jwt: tokenFor("u1") } }), res, vi.fn());

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ message: "Error in authenticating user" });
  });
});

describe("checkAdmin", () => {
  beforeEach(resetDbMock);

  it("calls next for an admin user", async () => {
    db.user.findUnique.mockResolvedValue({ role: "ADMIN" });
    const res = mockRes();
    const next = vi.fn();

    await checkAdmin(mockReq({ user: { id: "u1" } }), res, next);

    expect(db.user.findUnique).toHaveBeenCalledWith({
      where: { id: "u1" },
      select: { role: true },
    });
    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("returns 403 for a non-admin user", async () => {
    db.user.findUnique.mockResolvedValue({ role: "USER" });
    const res = mockRes();
    const next = vi.fn();

    await checkAdmin(mockReq({ user: { id: "u1" } }), res, next);

    expect(statusOf(res)).toBe(403);
    expect(jsonOf(res).message).toMatch(/Forbidden/);
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 403 when the user row is missing", async () => {
    db.user.findUnique.mockResolvedValue(null);
    const res = mockRes();

    await checkAdmin(mockReq({ user: { id: "u1" } }), res, vi.fn());

    expect(statusOf(res)).toBe(403);
  });

  it("returns 500 when req.user is missing", async () => {
    const res = mockRes();
    const next = vi.fn();

    await checkAdmin(mockReq(), res, next);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ message: "Error checking adimn role" });
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 500 when the database lookup fails", async () => {
    db.user.findUnique.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await checkAdmin(mockReq({ user: { id: "u1" } }), res, vi.fn());

    expect(statusOf(res)).toBe(500);
  });
});
