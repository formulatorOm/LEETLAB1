import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  createPlaylist,
  getAllListDetails,
  getPlayListDetails,
  addProblemToPlaylist,
  deletePlaylist,
  removeProblemFromPlaylist,
} from "../src/controllers/playlist.controller.js";
import { db, resetDbMock } from "./dbMock.js";
import { mockReq, mockRes, statusOf, jsonOf } from "./helpers.js";

vi.mock("../src/libs/db.js", () => import("./dbMock.js"));

const user = { id: "u1" };
const otherUsersPlaylist = { id: "pl1", userId: "someone-else" };

describe("createPlaylist", () => {
  beforeEach(resetDbMock);

  it("creates the playlist for the calling user", async () => {
    db.playlist.create.mockResolvedValue({ id: "pl1" });
    const res = mockRes();

    await createPlaylist(
      mockReq({ user, body: { name: "Arrays", description: "practice" } }),
      res
    );

    expect(db.playlist.create).toHaveBeenCalledWith({
      data: { name: "Arrays", description: "practice", userId: "u1" },
    });
    expect(statusOf(res)).toBe(201);
    expect(jsonOf(res)).toEqual({
      success: true,
      message: "Playlist created successfully",
      playlist: { id: "pl1" },
    });
  });

  it("returns 500 when the insert fails", async () => {
    db.playlist.create.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await createPlaylist(mockReq({ user, body: { name: "Arrays" } }), res);

    expect(statusOf(res)).toBe(500);
    expect(jsonOf(res)).toEqual({
      success: false,
      message: "Internal server error",
      error: "db down",
    });
  });
});

describe("getAllListDetails", () => {
  beforeEach(resetDbMock);

  it("returns only the caller's playlists with their problems", async () => {
    db.playlist.findMany.mockResolvedValue([{ id: "pl1" }]);
    const res = mockRes();

    await getAllListDetails(mockReq({ user }), res);

    expect(db.playlist.findMany).toHaveBeenCalledWith({
      where: { userId: "u1" },
      include: { problems: { include: { problem: true } } },
    });
    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res).playlists).toEqual([{ id: "pl1" }]);
  });

  it("returns 500 when the query fails", async () => {
    db.playlist.findMany.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await getAllListDetails(mockReq({ user }), res);

    expect(statusOf(res)).toBe(500);
  });
});

describe("getPlayListDetails", () => {
  beforeEach(resetDbMock);

  it("returns the playlist owned by the caller", async () => {
    db.playlist.findUnique.mockResolvedValue({ id: "pl1", userId: "u1" });
    const res = mockRes();

    await getPlayListDetails(mockReq({ user, params: { playlistId: "pl1" } }), res);

    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res).playlist).toEqual({ id: "pl1", userId: "u1" });
  });

  it("returns 404 for a playlist owned by someone else", async () => {
    db.playlist.findUnique.mockResolvedValue(otherUsersPlaylist);
    const res = mockRes();

    await getPlayListDetails(mockReq({ user, params: { playlistId: "pl1" } }), res);

    expect(statusOf(res)).toBe(404);
    expect(jsonOf(res)).toEqual({ success: false, message: "Playlist not found" });
  });

  it("returns 404 when the playlist does not exist", async () => {
    db.playlist.findUnique.mockResolvedValue(null);
    const res = mockRes();

    await getPlayListDetails(mockReq({ user, params: { playlistId: "nope" } }), res);

    expect(statusOf(res)).toBe(404);
  });

  it("returns 500 when the query fails", async () => {
    db.playlist.findUnique.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await getPlayListDetails(mockReq({ user, params: { playlistId: "pl1" } }), res);

    expect(statusOf(res)).toBe(500);
  });
});

describe("addProblemToPlaylist", () => {
  beforeEach(resetDbMock);

  it.each([[undefined], [[]], ["p1"]])("rejects problemIds %s with 400", async (problemIds) => {
    const res = mockRes();

    await addProblemToPlaylist(
      mockReq({ user, params: { playlistId: "pl1" }, body: { problemIds } }),
      res
    );

    expect(statusOf(res)).toBe(400);
    expect(jsonOf(res)).toEqual({ success: false, message: "Invalid problem IDs" });
    expect(db.problemInPlaylist.createMany).not.toHaveBeenCalled();
  });

  it("returns 404 for a playlist owned by someone else", async () => {
    db.playlist.findUnique.mockResolvedValue(otherUsersPlaylist);
    const res = mockRes();

    await addProblemToPlaylist(
      mockReq({ user, params: { playlistId: "pl1" }, body: { problemIds: ["p1"] } }),
      res
    );

    expect(statusOf(res)).toBe(404);
    expect(db.problemInPlaylist.createMany).not.toHaveBeenCalled();
  });

  it("links every problem id to the playlist", async () => {
    db.playlist.findUnique.mockResolvedValue({ id: "pl1", userId: "u1" });
    db.problemInPlaylist.createMany.mockResolvedValue({ count: 2 });
    const res = mockRes();

    await addProblemToPlaylist(
      mockReq({ user, params: { playlistId: "pl1" }, body: { problemIds: ["p1", "p2"] } }),
      res
    );

    expect(db.problemInPlaylist.createMany).toHaveBeenCalledWith({
      data: [
        { playlistId: "pl1", problemId: "p1" },
        { playlistId: "pl1", problemId: "p2" },
      ],
    });
    expect(statusOf(res)).toBe(201);
    expect(jsonOf(res).problemsInPlaylist).toEqual({ count: 2 });
  });

  it("returns 500 when the insert fails", async () => {
    db.playlist.findUnique.mockResolvedValue({ id: "pl1", userId: "u1" });
    db.problemInPlaylist.createMany.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await addProblemToPlaylist(
      mockReq({ user, params: { playlistId: "pl1" }, body: { problemIds: ["p1"] } }),
      res
    );

    expect(statusOf(res)).toBe(500);
  });
});

describe("deletePlaylist", () => {
  beforeEach(resetDbMock);

  it("deletes a playlist owned by the caller", async () => {
    db.playlist.findUnique.mockResolvedValue({ id: "pl1", userId: "u1" });
    db.playlist.delete.mockResolvedValue({ id: "pl1" });
    const res = mockRes();

    await deletePlaylist(mockReq({ user, params: { playlistId: "pl1" } }), res);

    expect(db.playlist.delete).toHaveBeenCalledWith({ where: { id: "pl1" } });
    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res).playlist).toEqual({ id: "pl1" });
  });

  it("returns 404 for a playlist owned by someone else", async () => {
    db.playlist.findUnique.mockResolvedValue(otherUsersPlaylist);
    const res = mockRes();

    await deletePlaylist(mockReq({ user, params: { playlistId: "pl1" } }), res);

    expect(statusOf(res)).toBe(404);
    expect(db.playlist.delete).not.toHaveBeenCalled();
  });

  it("returns 500 when the delete fails", async () => {
    db.playlist.findUnique.mockResolvedValue({ id: "pl1", userId: "u1" });
    db.playlist.delete.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await deletePlaylist(mockReq({ user, params: { playlistId: "pl1" } }), res);

    expect(statusOf(res)).toBe(500);
  });
});

describe("removeProblemFromPlaylist", () => {
  beforeEach(resetDbMock);

  it("rejects an empty problemIds array with 400", async () => {
    const res = mockRes();

    await removeProblemFromPlaylist(
      mockReq({ user, params: { playlistId: "pl1" }, body: { problemIds: [] } }),
      res
    );

    expect(statusOf(res)).toBe(400);
    expect(db.problemInPlaylist.deleteMany).not.toHaveBeenCalled();
  });

  it("returns 404 for a playlist owned by someone else", async () => {
    db.playlist.findUnique.mockResolvedValue(otherUsersPlaylist);
    const res = mockRes();

    await removeProblemFromPlaylist(
      mockReq({ user, params: { playlistId: "pl1" }, body: { problemIds: ["p1"] } }),
      res
    );

    expect(statusOf(res)).toBe(404);
    expect(db.problemInPlaylist.deleteMany).not.toHaveBeenCalled();
  });

  it("removes the given problems and reports the deleted count", async () => {
    db.playlist.findUnique.mockResolvedValue({ id: "pl1", userId: "u1" });
    db.problemInPlaylist.deleteMany.mockResolvedValue({ count: 2 });
    const res = mockRes();

    await removeProblemFromPlaylist(
      mockReq({ user, params: { playlistId: "pl1" }, body: { problemIds: ["p1", "p2"] } }),
      res
    );

    expect(db.problemInPlaylist.deleteMany).toHaveBeenCalledWith({
      where: { playlistId: "pl1", problemId: { in: ["p1", "p2"] } },
    });
    expect(statusOf(res)).toBe(200);
    expect(jsonOf(res)).toEqual({
      success: true,
      message: "Problems removed from playlist successfully",
      deletedCount: 2,
    });
  });

  it("returns 500 when the delete fails", async () => {
    db.playlist.findUnique.mockResolvedValue({ id: "pl1", userId: "u1" });
    db.problemInPlaylist.deleteMany.mockRejectedValue(new Error("db down"));
    const res = mockRes();

    await removeProblemFromPlaylist(
      mockReq({ user, params: { playlistId: "pl1" }, body: { problemIds: ["p1"] } }),
      res
    );

    expect(statusOf(res)).toBe(500);
  });
});
