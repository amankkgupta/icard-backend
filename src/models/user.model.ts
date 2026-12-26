import { sql } from "../config/database.ts";

type UserCredentials = { email: string; password: string; name: string | null };
export type User = UserCredentials & { id: number };

export const findByEmail = async (email: string): Promise<User | undefined> => {
  const [user] = (await sql`
    SELECT id, name, email, password FROM users WHERE email = ${email}
  `) as User[];
  return user;
};

export const create = async ({
  name,
  email,
  password,
}: UserCredentials): Promise<User | undefined> => {
  const [user] = (await sql`
    INSERT INTO users (name, email, password)
    VALUES (${name}, ${email}, ${password})
    ON CONFLICT (email) DO NOTHING
    RETURNING id, name, email, password
  `) as User[];
  return user;
};
