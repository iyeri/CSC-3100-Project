import { apiRequest, ApiError } from "./api-client";

function requireText(value, fieldName) {
  const text = value?.trim();

  if (!text) {
    throw new TypeError(`${fieldName} is required.`);
  }

  return text;
}

export function getGenres() {
  return apiRequest("/genres", { method: "GET" });
}

export function addBook({ title, author, description }) {
  return apiRequest("/books", {
    method: "POST",
    body: JSON.stringify({
      title: requireText(title, "Book title"),
      author: requireText(author, "Author"),
      ...(description?.trim() ? { description: description.trim() } : {}),
    }),
  });
}

export function addBookGenres(bookId, genreIds) {
  if (!bookId) {
    throw new TypeError("A book ID is required.");
  }

  if (!Array.isArray(genreIds)) {
    throw new TypeError("Genre IDs must be an array.");
  }

  return apiRequest(`/books/${encodeURIComponent(bookId)}/genres`, {
    method: "POST",
    body: JSON.stringify({ genres: genreIds }),
  });
}

export function addListing({ bookId, availability, condition }) {
  if (!bookId) {
    throw new TypeError("A book ID is required.");
  }

  return apiRequest("/listings", {
    method: "POST",
    body: JSON.stringify({
      book_id: bookId,
      availability: requireText(availability, "Status")
        .toLowerCase()
        .replace(/\s+/g, "_"),
      ...(condition?.trim() ? { condition: condition.trim() } : {}),
    }),
  });
}

export async function addBookListing({
  title,
  author,
  genreIds,
  status,
  condition,
}) {
  if (
    !Array.isArray(genreIds) ||
    genreIds.length === 0 ||
    genreIds.some((genreId) => typeof genreId !== "string" || !genreId.trim())
  ) {
    throw new TypeError("Select at least one genre.");
  }

  const uniqueGenreIds = [...new Set(genreIds)];

  const books = await addBook({ title, author });
  const book = books?.[0];

  if (!book?.book_id) {
    throw new ApiError("The API did not return the new book.", 500, books);
  }

  await addBookGenres(book.book_id, uniqueGenreIds);

  const listings = await addListing({
    bookId: book.book_id,
    availability: status,
    condition,
  });
  const listing = listings?.[0];

  if (!listing?.listing_id) {
    throw new ApiError(
      "The API did not return the new listing.",
      500,
      listings,
    );
  }

  return {
    ...listing,
    books: book,
    genreIds: uniqueGenreIds,
  };
}
