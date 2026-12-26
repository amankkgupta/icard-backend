CREATE TABLE IF NOT EXISTS users (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text,
  email text NOT NULL UNIQUE,
  password text NOT NULL
);
