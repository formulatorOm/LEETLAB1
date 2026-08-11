import { vi } from "vitest";

// Mock replacement for src/libs/db.js. Test files wire it up with:
//   vi.mock("../src/libs/db.js", () => import("./dbMock.js"));
export const db = {
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  problem: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  submission: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    count: vi.fn(),
  },
  testCaseResult: {
    createMany: vi.fn(),
  },
  problemSolved: {
    upsert: vi.fn(),
  },
  playlist: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
  problemInPlaylist: {
    createMany: vi.fn(),
    deleteMany: vi.fn(),
  },
};

export const resetDbMock = () => {
  for (const model of Object.values(db)) {
    for (const fn of Object.values(model)) fn.mockReset();
  }
};
