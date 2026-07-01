-- Create user data matrix
create table users (
  phone text primary key,
  name text not null,
  password text not null,
  "rememberPassword" boolean default false
);

-- Create shared card framework table
create table photographers (
  name text primary key,
  location text not null,
  device text,
  packages text,
  contact text not null,
  avatar text,
  summary text,
  "isOwner" boolean default false,
  "ownerPhone" text
);

-- Create distributed feeds framework
create table posts (
  id text primary key,
  author text not null,
  timestamp bigint not null,
  text text,
  media jsonb default '[]'::jsonb
);