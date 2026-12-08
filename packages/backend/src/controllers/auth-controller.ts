import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { RequestHandler } from "express";
import {
  login as loginWithPassword,
  signup as signupWithPassword,
} from "../services/signuplogin-service.ts";
import type { Database } from "../services/types.ts";

interface AuthCredentials {
  email: string;
  password: string;
  username: string;
  name: string;
  on_campus: boolean;
}

interface AuthContext {
  db_client: SupabaseClient<Database>;
  user: User | null;
}

type AuthRequestHandler<Body = unknown> = RequestHandler<
  Record<string, string>,
  unknown,
  Body
>;

export const signup: AuthRequestHandler<AuthCredentials> = async (req, res) => {
  const { db_client } = req as typeof req & AuthContext;
  const { email, password, username, name, on_campus } = req.body;
  const user = await signupWithPassword(
    db_client,
    email,
    password,
    username,
    name,
    on_campus,
  );

  if (user === undefined) {
    res.status(500).send("Database failure (signing up user).");
    return;
  }

  res.status(200).json(user);
};

export const login: AuthRequestHandler<AuthCredentials> = async (req, res) => {
  const { db_client } = req as typeof req & AuthContext;
  const { email, password } = req.body;
  const session = await loginWithPassword(db_client, email, password);

  if (session === undefined) {
    res.status(500).send("Database failure (logging in user).");
    return;
  }

  res.status(200).json(session);
};

export const logout: AuthRequestHandler = (_req, res) => {
  // The client clears its access token. Supabase JWTs cannot be revoked before
  // they expire, so there is no server-side action for this endpoint yet.
  res.status(200).send("Logged out successfully.");
};

export const getCurrentUser: AuthRequestHandler = (req, res) => {
  const { user } = req as typeof req & AuthContext;
  res.status(200).json(user);
};

export const refreshToken: AuthRequestHandler = (_req, res) => {
  res.status(501).send("Not implemented.");
};
