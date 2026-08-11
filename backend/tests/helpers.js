import { vi } from "vitest";

export const mockRes = () => {
  const res = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  res.cookie = vi.fn(() => res);
  res.clearCookie = vi.fn(() => res);
  return res;
};

export const mockReq = (overrides = {}) => ({
  body: {},
  params: {},
  cookies: {},
  ...overrides,
});

export const statusOf = (res) => res.status.mock.calls[0]?.[0];
export const jsonOf = (res) => res.json.mock.calls[0]?.[0];
