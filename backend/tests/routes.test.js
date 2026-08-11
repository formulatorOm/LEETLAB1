import { describe, it, expect, vi } from "vitest";

vi.mock("../src/libs/db.js", () => import("./dbMock.js"));
vi.mock("@prisma/client", () => ({ UserRole: { USER: "USER", ADMIN: "ADMIN" } }));

// Express keeps the registered layers on router.stack; each layer exposes the
// path it matched on plus the methods it handles.
const routesOf = (router) =>
  router.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: Object.keys(layer.route.methods ?? {}).sort(),
      handlers: layer.route.stack.length,
    }));

describe("auth routes", () => {
  it("registers the auth endpoints and guards the authenticated ones", async () => {
    const { default: authRoutes } = await import("../src/routes/auth.routes.js");

    expect(routesOf(authRoutes)).toEqual([
      { path: "/register", methods: ["post"], handlers: 1 },
      { path: "/login", methods: ["post"], handlers: 1 },
      { path: "/logout", methods: ["post"], handlers: 2 },
      { path: "/check", methods: ["get"], handlers: 2 },
    ]);
  });
});

describe("problem routes", () => {
  it("guards admin-only endpoints with two middlewares", async () => {
    const { default: problemRoutes } = await import("../src/routes/problem.routes.js");

    expect(routesOf(problemRoutes)).toEqual([
      { path: "/create-problem", methods: ["post"], handlers: 3 },
      { path: "/get-all-problems", methods: ["get"], handlers: 2 },
      { path: "/get-problem/:id", methods: ["get"], handlers: 2 },
      { path: "/update-problem/:id", methods: ["put"], handlers: 3 },
      { path: "/delete-problem/:id", methods: ["delete"], handlers: 3 },
      { path: "/get-solved-problem", methods: ["get"], handlers: 2 },
    ]);
  });
});

describe("execute code routes", () => {
  it("registers a single authenticated POST endpoint", async () => {
    const { default: executionRoute } = await import("../src/routes/executeCode.routes.js");

    expect(routesOf(executionRoute)).toEqual([
      { path: "/", methods: ["post"], handlers: 2 },
    ]);
  });
});

describe("playlist routes", () => {
  it("registers the playlist endpoints behind the auth middleware", async () => {
    const { default: playlistRoutes } = await import("../src/routes/playlist.routes.js");

    expect(routesOf(playlistRoutes)).toEqual([
      { path: "/", methods: ["get"], handlers: 2 },
      { path: "/:playlistId", methods: ["get"], handlers: 2 },
      { path: "/create-playlist", methods: ["post"], handlers: 2 },
      { path: "/:playlistId/add-problem", methods: ["post"], handlers: 2 },
      { path: "/:playlistId", methods: ["delete"], handlers: 2 },
      { path: "/:playlistId/remove-problem", methods: ["delete"], handlers: 2 },
    ]);
  });
});

describe("submission routes", () => {
  it("registers the submission endpoints behind the auth middleware", async () => {
    const { default: submissionRoutes } = await import("../src/routes/submission.Route.js");

    expect(routesOf(submissionRoutes)).toEqual([
      { path: "/get-all-submissions", methods: ["get"], handlers: 2 },
      { path: "/get-submission/:problemId", methods: ["get"], handlers: 2 },
      { path: "/get-submission-count/:problemId", methods: ["get"], handlers: 2 },
    ]);
  });
});
