import bcrypt from "bcryptjs";
import { pool } from "../../db/pool";
import { AppError, UnauthorizedError } from "../../lib/errors";
import { signAccessToken } from "../../lib/jwt";
import type { LoginInput, RegisterInput } from "./auth.schemas";

type DbUser = {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  created_at: string;
};

export async function register(input: RegisterInput) {
  const email = input.email.toLowerCase();
  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);

  if (existing.rowCount) {
    throw new AppError("Email already registered", 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const result = await pool.query<DbUser>(
    `
      INSERT INTO users (email, name, password_hash)
      VALUES ($1, $2, $3)
      RETURNING id, email, name, password_hash, created_at
    `,
    [email, input.name, passwordHash]
  );

  const user = result.rows[0];

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      created_at: user.created_at
    },
    token: signAccessToken({ sub: user.id, email: user.email })
  };
}

export async function login(input: LoginInput) {
  const email = input.email.toLowerCase();
  const result = await pool.query<DbUser>(
    "SELECT id, email, name, password_hash, created_at FROM users WHERE email = $1",
    [email]
  );

  const user = result.rows[0];

  if (!user) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const passwordMatches = await bcrypt.compare(input.password, user.password_hash);

  if (!passwordMatches) {
    throw new UnauthorizedError("Invalid email or password");
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      created_at: user.created_at
    },
    token: signAccessToken({ sub: user.id, email: user.email })
  };
}
