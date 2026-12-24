type NewUser = { name: string; email: string; password: string };
export type User = NewUser & { id: number };

// Demo database: users disappear when the server restarts.
const users = new Map<string, User>();
let nextId = 1;

export const findByEmail = (email: string) => users.get(email);

export const create = ({ name, email, password }: NewUser): User => {
  if (users.has(email)) {
    throw Object.assign(new Error("Email is already registered"), {
      statusCode: 409,
    });
  }

  const user = { id: nextId++, name, email, password };
  users.set(email, user);
  return user;
};
