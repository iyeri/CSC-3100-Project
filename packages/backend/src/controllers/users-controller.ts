import userService from "../services/users-service.ts";
import loanService from "../services/loans-service.ts";
import readsService from "../services/reads-service.ts";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Request, Response } from "express";
import type {
  Database,
  Tables,
  TablesInsert,
  TablesUpdate,
} from "../services/types.ts";
import {
  isValidNewUser,
  isValidUserUpdate,
} from "../services/request-validation.ts";

type UserId = Tables<"users">["uid"];

interface RequestWithDbClient<
  Params = Record<string, string>,
  Body = unknown,
  Query = Record<string, never>,
> extends Request<Params, unknown, Body, Query> {
  db_client: SupabaseClient<Database>;
  user: User;
}

interface GetUsersQuery {
  uid?: UserId;
  username?: NonNullable<Tables<"users">["username"]>;
  email?: NonNullable<Tables<"users">["calpoly_email"]>;
}

interface UserParams {
  uid: UserId;
}

interface UserReadParams extends UserParams {
  book_id: Tables<"books">["book_id"];
}

type AddUserBody = Omit<TablesInsert<"users">, "uid" | "username"> & {
  uid?: never;
  username: string;
};

type UpdateUserBody = Omit<TablesUpdate<"users">, "uid"> & {
  uid?: never;
};

interface UserPreferencesBody {
  genres: Array<TablesInsert<"user_preferences">["genre_id"]>;
}

interface DeleteUserPreferencesQuery {
  genre?: string | string[];
}

const userKeys = ["uid", "username", "calpoly_email", "created_at"];

export const getUsers = async (
  req: RequestWithDbClient<Record<string, string>, unknown, GetUsersQuery>,
  res: Response,
) => {
  const data = await userService.getUsers(
    req.db_client,
    req.query.uid,
    req.query.username,
    req.query.email,
  );
  res.json(data);
};

export const addUser = async (
  req: RequestWithDbClient<Record<string, string>, unknown>,
  res: Response,
) => {
  if (!isValidNewUser(req.body)) {
    res.status(400).send("Bad request.");
    return;
  }

  const newUser = await userService.addUser(req.db_client, req.body);

  if (newUser === undefined) {
    res.status(500).send("Database failure (adding user).");
    return;
  }

  if (newUser.length === 0) {
    res.status(409).send("User already exists.");
    return;
  }

  res.status(200).json(newUser);
};

export const deleteUser = async (
  req: RequestWithDbClient<UserParams, UpdateUserBody>,
  res: Response,
) => {
  const deletedUser = await userService.deleteUser(
    req.db_client,
    req.params.uid,
  );

  if (deletedUser === undefined) {
    res.status(500).send("Database failure (deleting user).");
    return;
  }

  if (deletedUser.length === 0) {
    res.status(404).send("User not found.");
    return;
  }

  res.status(200).send("User deleted.");
};

export const updateUser = async (
  req: RequestWithDbClient<UserParams>,
  res: Response,
) => {
  // Check if user exists.
  const user = await userService.getUsers(req.db_client, req.params.uid);
  if (user === undefined || user === null) {
    res.status(500).send("Database failure (fetching user).");
    return;
  }
  if (user.length === 0) {
    res.status(404).send("User not found.");
    return;
  }

  if (!isValidUserUpdate(req.body)) {
    res.status(409).send("Bad request.");
    return;
  }

  const updatedUser = await userService.updateUser(
    req.db_client,
    req.params.uid,
    req.body,
  );

  if (updatedUser === undefined) {
    res.status(500).send("Database failure (updating user).");
    return;
  }

  if (updatedUser.length === 0) {
    res.status(404).send("Username or Cal Poly email already exists.");
    return;
  }

  res.status(200).json(updatedUser);
};

export const getUserLoans = async (
  req: RequestWithDbClient<UserParams, unknown, { role: string }>,
  res: Response,
) => {
  const uid = req.params.uid;
  const role = req.query.role; // Required query parameter, user can be "lender" or "borrower".

  if (role !== "lender" && role !== "borrower") {
    res.status(400).send("Bad request. Role must be 'lender' or 'borrower'.");
    return;
  }

  let data;
  if (role === "lender") {
    data = await loanService.getLoans(
      req.db_client,
      undefined,
      undefined,
      uid,
      undefined,
      undefined,
      undefined,
      undefined,
    );
  } else if (role === "borrower") {
    data = await loanService.getLoans(
      req.db_client,
      undefined,
      undefined,
      undefined,
      uid,
      undefined,
      undefined,
      undefined,
    );
  }

  if (data === undefined) {
    res.status(500).send("Database failure (getting loans).");
    return;
  }

  res.status(200).json(data);
};

export const getUserPreferences = async (
  req: RequestWithDbClient<UserParams>,
  res: Response,
) => {
  const genres = await userService.getUserPreferences(
    req.db_client,
    req.params.uid,
  );

  if (genres === undefined) {
    res.status(500).send("Database failure (getting user preferences).");
    return;
  }

  res.status(200).json(genres);
};

export const addUserPreferences = async (
  req: RequestWithDbClient<UserParams, UserPreferencesBody>,
  res: Response,
) => {
  if (!Array.isArray(req.body.genres)) {
    res.status(400).send("Bad request. 'genres' must be an array.");
    return;
  }

  const data = await userService.addUserPreferences(
    req.db_client,
    req.params.uid,
    req.body.genres,
  );

  if (data === undefined) {
    res.status(500).send("Database failure (updating user preferences).");
    return;
  }

  res.status(200).json(data);
};

export const deleteUserPreferences = async (
  req: RequestWithDbClient<
    UserParams,
    unknown,
    DeleteUserPreferencesQuery
  >,
  res: Response,
) => {
  const genre = req.query.genre;

  if (genre === undefined) {
    res.status(400).send("Bad requests. At least one 'genre' is required.");
    return;
  }
  
  const genres = Array.isArray(genre) ? genre : [genre];
  
  const data = await userService.deleteUserPreferences(
    req.db_client,
    req.params.uid,
    genres,
  );

  if (data === undefined) {
    res.status(500).send("Database failure (deleting user preferences).");
    return;
  }

  res.status(200).json(data);
};

export const getUserReviews = async (
  req: RequestWithDbClient<UserParams>,
  res: Response,
) => {
  const data = await userService.getUserReviews(req.db_client, req.params.uid);

  if (data === undefined) {
    res.status(500).send("Database failure (getting user reviews).");
    return;
  }

  res.status(200).json(data);
};

export const getUserReads = async (
  req: RequestWithDbClient<UserParams>,
  res: Response,
) => {
  const data = await readsService.getUserReads(req.db_client, req.params.uid);

  if (data === undefined) {
    res.status(500).send("Database failure (getting current reads).");
    return;
  }

  res.status(200).json(data);
};

export const addUserRead = async (
  req: RequestWithDbClient<UserParams, { book_id: string }>,
  res: Response,
) => {
  if (req.params.uid !== req.user.id) {
    res.status(403).send("You can only update your own current reads.");
    return;
  }

  if (
    typeof req.body.book_id !== "string" ||
    Object.keys(req.body).some((key) => key !== "book_id")
  ) {
    res.status(400).send("Bad request. 'book_id' is required.");
    return;
  }

  const data = await readsService.addUserRead(
    req.db_client,
    req.params.uid,
    req.body.book_id,
  );

  if (data === undefined) {
    res.status(500).send("Database failure (adding current read).");
    return;
  }

  if (data.length === 0) {
    res.status(409).send("This book is already in your current reads.");
    return;
  }

  res.status(200).json(data);
};

export const deleteUserRead = async (
  req: RequestWithDbClient<UserReadParams>,
  res: Response,
) => {
  if (req.params.uid !== req.user.id) {
    res.status(403).send("You can only update your own current reads.");
    return;
  }

  const data = await readsService.deleteUserRead(
    req.db_client,
    req.params.uid,
    req.params.book_id,
  );

  if (data === undefined) {
    res.status(500).send("Database failure (removing current read).");
    return;
  }

  if (data.length === 0) {
    res.status(404).send("Current read not found.");
    return;
  }

  res.status(200).json(data);
};
