import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../lib/errors";
import { verifyAccessToken } from "../lib/jwt";

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    return next(new UnauthorizedError("Missing bearer token"));
  }

  try {
    const token = header.replace("Bearer ", "");
    req.user = verifyAccessToken(token);
    return next();
  } catch (_error) {
    return next(new UnauthorizedError("Invalid or expired token"));
  }
}
