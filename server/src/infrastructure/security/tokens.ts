import jwt from "jsonwebtoken";
import type { TokenService } from "../../application/ports/auth";
export function createTokenService(secret: string): TokenService {
  return {
    sign: (id, email) => jwt.sign({ id, email }, secret, { expiresIn: "72h" }),
    verify(token) {
      const payload = jwt.verify(token, secret);
      if (typeof payload === "string" || typeof payload.id !== "string")
        throw new Error("User not found");
      return { id: payload.id };
    },
  };
}
