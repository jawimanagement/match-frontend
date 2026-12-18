import type { Request } from "express";
import type { Actor } from "../../application/contracts/actor";
import type { User } from "../../domain/User";
export interface AuthenticatedRequest extends Request {
  user?: User;
}
export function getActor(request: Request): Actor {
  const user = (request as AuthenticatedRequest).user;
  if (!user) throw new Error("Unauthorized: No token provided");
  return { id: user.id };
}
