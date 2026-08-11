import { describe, it, expect, vi, beforeEach } from "vitest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { register, login, logout, check } from "../src/controllers/auth.controllers.js";
import { db, resetDbMock } from "./dbMock.js";
import { mockReq, mockRes, statusOf, jsonOf } from "./helpers.js";

vi.mock("../src/libs/db.js", () => import("./dbMock.js"));
vi.mock("@prisma/client", () => ({ UserRole: { USER: "USER", ADMIN: "ADMIN" } }));

const credentials = { email: "om@test.dev", password: "hunter2", name: "Om" };

describe("register", () => {
  beforeEach(resetDbMock);

  it("rejects an email that already exists", async () => {
    db.user.findUnique.mockResolvedValue({ id: "u1" });
    const res = mockRes();

    await register(mockReq({ body: credentials }), res);

    expect(statusOf(res)).toBe(400);
    expect(jsonOf(res)).toEqual({ error: "User already exist " });
    expect(db.user.create).not.toHaveBeenCalled();
  });

  it("hashes the password, creates a USER and sets an httpOnly jwt cookie", async () => {
    db.user.findUnique.mockResolvedValue(null);
    db.user.create.mockResolvedValue({
      id: "u1",
      email: credentials.email,
      name: credentials.name,
      role: "USER",
      image: null,
    });
    const res = mockRes();

    await register(mockReq({ body: credentials }), res);

    const created = db.user.create.mock.calls[0][0].data;
    expect(created.password).not.toBe(credentials.password);
    expect(await bcrypt.compare(credentials.password, created.password)).toBe(true);
    expect(created.role).toBe("USER");

    const [cookieName, token, options] = res.cookie.mock.calls[0];
    expect(cookieName).toBe("jwt");
    expect(jwt.verify(token, process.env.JWT_SECRET).id).toBe("u1");
    expect(options).toMatchObject({ httpOnly: true, sameSite: "strict", secure: true });

    expect(statusOf(res)).toBe(201);
    expect(jsonOf(res)).toEqual({
      success: true,
      message: "User created successfully",
      user: { id: "u1", email: credentials.email, name: credentials.name, role: "USER", image: null },
    });
  });

  it("never returns the password hash", async () => {
    db.user.findUnique.mockResolvedValue(null);
    db.user.create.mockResolvedValue({ id: "u1", ...credentials, role: "USER", image: null });
    const res = mockRes();

    await register(mockReq({ body: credentials }), res);

    expect(jsonOf(res).user).not.toHaveProperty("password");
  });

  it("returns 500 when the insert fails", async () => {
    db.user.findUnique.mockResolvedValue(null);
    db.user.create.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await register(mockReq({ body: credentials }), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ error: "error creating user" });
  });
});

describe("login", () => {
  beforeEach(resetDbMock);

  const existingUser = async (overrides = {}) => ({
    id: "u1",
    email: credentials.email,
    name: credentials.name,
    role: "USER",
    image: null,
    password: await bcrypt.hash(credentials.password, 4),
    ...overrides,
  });

  it.each([
    ["missing password", { email: credentials.email }],
    ["missing email", { password: credentials.password }],
    ["empty body", {}],
  ])("rejects a %s with 400", async (_label, body) => {
    const res = mockRes();

    await login(mockReq({ body }), res);

    expect(statusOf(res)).toBe(400);
    expect(jsonOf(res)).toEqual({ error: "Email and password are required" });
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it("rejects non-string credentials before reaching bcrypt", async () => {
    const res = mockRes();

    await login(mockReq({ body: { email: { $ne: null }, password: { $ne: null } } }), res);

    expect(statusOf(res)).toBe(400);
    expect(jsonOf(res)).toEqual({ error: "Email and password must be strings" });
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it("returns 401 for an unknown email", async () => {
    db.user.findUnique.mockResolvedValue(null);
    const res = mockRes();

    await login(mockReq({ body: credentials }), res);

    expect(statusOf(res)).toBe(401);
    expect(jsonOf(res)).toEqual({ error: "User not found " });
  });

  it("returns 500 when the stored user has no password", async () => {
    db.user.findUnique.mockResolvedValue(await existingUser({ password: null }));
    const res = mockRes();

    await login(mockReq({ body: credentials }), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ error: "Account error - please contact support" });
  });

  it("returns 401 for a wrong password", async () => {
    db.user.findUnique.mockResolvedValue(await existingUser());
    const res = mockRes();

    await login(mockReq({ body: { ...credentials, password: "wrong" } }), res);

    expect(statusOf(res)).toBe(401);
    expect(jsonOf(res)).toEqual({ error: "Invalid crendentials" });
    expect(res.cookie).not.toHaveBeenCalled();
  });

  it("issues a jwt cookie and returns the user on success", async () => {
    db.user.findUnique.mockResolvedValue(await existingUser());
    const res = mockRes();

    await login(mockReq({ body: credentials }), res);

    expect(db.user.findUnique).toHaveBeenCalledWith({ where: { email: credentials.email } });
    const [, token] = res.cookie.mock.calls[0];
    expect(jwt.verify(token, process.env.JWT_SECRET).id).toBe("u1");
    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res)).toMatchObject({
      success: true,
      token,
      message: "User Logged in Successfully",
      user: { id: "u1", email: credentials.email, role: "USER" },
    });
    expect(jsonOf(res).user).not.toHaveProperty("password");
  });

  it("returns 500 when JWT_SECRET is not configured", async () => {
    db.user.findUnique.mockResolvedValue(await existingUser());
    const secret = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;
    const res = mockRes();

    try {
      await login(mockReq({ body: credentials }), res);
    } finally {
      process.env.JWT_SECRET = secret;
    }

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ error: "Server configuration error" });
  });

  it("returns 500 without leaking error details outside development", async () => {
    db.user.findUnique.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await login(mockReq({ body: credentials }), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ error: "Error logging in user", details: undefined });
  });

  it("includes error details in development", async () => {
    db.user.findUnique.mockRejectedValue(new Error("db down"));
    process.env.NODE_ENV = "development";
    const res = mockRes();

    try {
      await login(mockReq({ body: credentials }), res);
    } finally {
      process.env.NODE_ENV = "test";
    }

    expect(jsonOf(res).details).toBe("db down");
  });
});

describe("logout", () => {
  it("clears the jwt cookie", async () => {
    const res = mockRes();

    await logout(mockReq(), res);

    expect(res.clearCookie).toHaveBeenCalledWith("jwt", {
      httpOnly: true,
      sameSite: "strict",
      secure: true,
    });
    expect(statusOf(res)).toBe(204);
  });

  it("returns 500 when clearing the cookie throws", async () => {
    const res = mockRes();
    res.clearCookie.mockImplementation(() => {
      throw new Error("no response");
    });

    await logout(mockReq(), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({ error: "Error logging out user" });
  });
});

describe("check", () => {
  it("echoes the authenticated user", async () => {
    const user = { id: "u1", role: "USER" };
    const res = mockRes();

    await check(mockReq({ user }), res);

    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res)).toEqual({
      success: true,
      message: "User authenticated successfully",
      user,
    });
  });

  it("returns 500 when responding throws", async () => {
    const res = mockRes();
    res.json.mockImplementationOnce(() => {
      throw new Error("socket closed");
    });

    await check(mockReq({ user: { id: "u1" } }), res);

    expect(res.status).toHaveBeenLastCalledWith(500);
  });
});
