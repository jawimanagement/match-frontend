import bcrypt from "bcrypt";
import type { PasswordHasher } from "../../application/ports/auth";
export const passwords: PasswordHasher = {
  hash: (password) => bcrypt.hash(password, 10),
  matches: (password, hash) =>
    bcrypt.compare(password, hash.replace(/^\$2y\$/, "$2a$")),
};
