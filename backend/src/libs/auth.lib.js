import jwt from "jsonwebtoken";

const AUTH_COOKIE_NAME = "jwt";
const TOKEN_EXPIRY = "7d";
const COOKIE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const authCookieOptions = () => ({
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV !== "development",
});

// Fields safe to return to clients / select from the database.
export const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  image: true,
};

export const toPublicUser = (user) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role,
  image: user.image,
});

export const signAuthToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: TOKEN_EXPIRY });

export const readAuthToken = (req) => req.cookies?.[AUTH_COOKIE_NAME];

export const setAuthCookie = (res, token) =>
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...authCookieOptions(),
    maxAge: COOKIE_MAX_AGE_MS,
  });

export const clearAuthCookie = (res) =>
  res.clearCookie(AUTH_COOKIE_NAME, authCookieOptions());
