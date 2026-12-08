import genreService from "../services/genres-service.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Request, Response } from "express";
import type { Database, Tables, TablesInsert } from "../services/types.ts";

type GenreId = Tables<"genres">["genre_id"];

interface RequestWithDbClient<
  Params = Record<string, string>,
  Body = unknown,
> extends Request<Params, unknown, Body> {
  db_client: SupabaseClient<Database>;
}

interface GenreParams {
  genre: GenreId;
}

interface AddGenreBody {
  genre: TablesInsert<"genres">;
}

export const getGenres = async (req: RequestWithDbClient, res: Response) => {
  const data = await genreService.getGenres(req.db_client);

  if (data === undefined) {
    res.status(500).send("Database failure (getting genres).");
    return;
  }

  res.status(200).json(data);
};

export const addGenre = async (
  req: RequestWithDbClient<Record<string, string>, AddGenreBody>,
  res: Response,
) => {
  if (req.body.genre === undefined) {
    res.status(400).send("Bad request. 'genre' is required.");
    return;
  }

  const newGenre = await genreService.addGenre(req.db_client, req.body.genre);

  if (newGenre === undefined) {
    res.status(500).send("Database failure (adding genre).");
    return;
  }

  if (newGenre.length === 0) {
    res.status(409).send("Genre already exists.");
    return;
  }

  res.status(200).json(newGenre);
};

export const deleteGenre = async (
  req: RequestWithDbClient<GenreParams>,
  res: Response,
) => {
  const deletedGenre = await genreService.deleteGenre(
    req.db_client,
    req.params.genre,
  );

  if (deletedGenre === undefined) {
    res.status(500).send("Database failure (deleting genre).");
    return;
  }

  if (deletedGenre.length === 0) {
    res.status(404).send("Genre not found.");
    return;
  }

  res.status(200).send("Genre deleted.");
};
