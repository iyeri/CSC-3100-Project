import bookService from "../services/books-service.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Request, Response } from "express";
import type {
  Database,
  Tables,
  TablesInsert,
  TablesUpdate,
} from "../services/types.ts";

type BookId = Tables<"books">["book_id"];
type GenreId = Tables<"genres">["genre_id"];

interface RequestWithDbClient<
  Params = Record<string, string>,
  Body = unknown,
  Query = Record<string, never>,
> extends Request<Params, unknown, Body, Query> {
  db_client: SupabaseClient<Database>;
}

interface GetBooksQuery {
  book_id?: BookId;
  title?: NonNullable<Tables<"books">["title"]>;
  author?: NonNullable<Tables<"books">["author"]>;
  genre?: NonNullable<Tables<"genres">["name"]>;
}

interface BookParams {
  book_id: BookId;
}

type AddBookBody = Omit<TablesInsert<"books">, "book_id" | "title"> & {
  book_id?: never;
  title: string;
};

type UpdateBookBody = Omit<TablesUpdate<"books">, "book_id"> & {
  book_id?: never;
};

interface AddBookGenresBody {
  genres: GenreId[];
}

interface DeleteBookGenresQuery {
  genre: GenreId[];
}

const bookKeys = ["book_id", "title", "author", "description"];

export const getBooks = async (
  req: RequestWithDbClient<Record<string, string>, unknown, GetBooksQuery>,
  res: Response,
) => {
  const data = await bookService.getBooks(
    req.db_client,
    req.query.book_id,
    req.query.title,
    req.query.author,
    req.query.genre,
  );

  if (data === undefined) {
    res.status(500).send("Database failure (getting books).");
    return;
  }

  if (data.length === 0) {
    res.status(404).send("Book not found.");
    return;
  }

  res.status(200).json(data);
};

export const addBook = async (
  req: RequestWithDbClient<Record<string, string>, AddBookBody>,
  res: Response,
) => {
  // Validating request...
  if (
    req.body.book_id !== undefined || // Database generates book_id.
    typeof req.body.title !== "string" ||
    req.body.title.trim().length === 0 ||
    Object.keys(req.body).filter((key) => !bookKeys.includes(key)).length > 0 // Extraneous keys.
  ) {
    res.status(400).send("Bad request.");
    return;
  }

  const newBook = await bookService.addBook(req.db_client, req.body);

  if (newBook === undefined) {
    res.status(500).send("Database failure (adding book).");
    return;
  }

  if (newBook.length === 0) {
    res.status(409).send("Book already exists.");
    return;
  }

  res.status(200).json(newBook);
};

export const deleteBook = async (
  req: RequestWithDbClient<BookParams>,
  res: Response,
) => {
  const deletedBook = await bookService.deleteBook(
    req.db_client,
    req.params.book_id,
  );

  if (deletedBook === undefined) {
    res.status(500).send("Database failure (deleting book).");
    return;
  }

  if (deletedBook.length === 0) {
    res.status(404).send("Book not found.");
    return;
  }

  res.status(200).send("Book deleted.");
};

export const updateBook = async (
  req: RequestWithDbClient<BookParams, UpdateBookBody>,
  res: Response,
) => {
  // Validate request body.
  if (
    req.body.book_id !== undefined || // Not allowed to change book_id.
    Object.keys(req.body).filter((key) => !bookKeys.includes(key)).length > 0 // Extraneous keys.
  ) {
    res.status(409).send("Bad request.");
    return;
  }

  const updatedBook = await bookService.updateBook(
    req.db_client,
    req.params.book_id,
    req.body,
  );

  if (updatedBook === undefined) {
    res.status(500).send("Database failure (updating book).");
    return;
  }

  if (updatedBook.length === 0) {
    res.status(404).send("Book not found.");
    return;
  }

  res.status(200).json(updatedBook);
};

export const getBookGenres = async (
  req: RequestWithDbClient<BookParams>,
  res: Response,
) => {
  const data = await bookService.getBookGenres(
    req.db_client,
    req.params.book_id,
  );

  if (data === undefined) {
    res.status(500).send("Database failure (getting book genres).");
    return;
  }

  res.status(200).json(data);
};

export const addBookGenres = async (
  req: RequestWithDbClient<BookParams, AddBookGenresBody>,
  res: Response,
) => {
  if (!Array.isArray(req.body.genres)) {
    res.status(400).send("Bad request. 'genres' must be an array.");
    return;
  }

  const data = await bookService.addBookGenres(
    req.db_client,
    req.params.book_id,
    req.body.genres,
  );

  if (data === undefined) {
    res.status(500).send("Database failure (adding book genres).");
    return;
  }

  res.status(200).json(data);
};

export const deleteBookGenres = async (
  req: RequestWithDbClient<BookParams, unknown, DeleteBookGenresQuery>,
  res: Response,
) => {
  const data = await bookService.deleteBookGenres(
    req.db_client,
    req.params.book_id,
    req.query.genre,
  );

  if (data === undefined) {
    res.status(500).send("Database failure (deleting book genres).");
    return;
  }

  res.status(200).json(data);
};
