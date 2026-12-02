// listing-adapter.js
import { coverThemes } from "../data/coverThemes";

// Helper function to hash a string into a number.
// Used to assign a cover theme to a listing based on its book_id.
function hashString(value) {
  return [...value].reduce(
    (hash, character) => hash + character.charCodeAt(0),
    0,
  );
}

function firstRelation(value) {
  return Array.isArray(value) ? value[0] : value;
}

// Convert the listing data from the backend into the format expected by the BookCard component.
export function toBookCardModel(listing) {
  const book = listing.books;
  const theme = coverThemes[hashString(listing.book_id) % coverThemes.length];
  const title = book?.title ?? "Untitled";
  const genres = (book?.book_genres ?? [])
    .map((bookGenre) => firstRelation(bookGenre?.genres))
    .filter(Boolean);
  const genreIds = [...new Set(genres.map((genre) => genre.genre_id))];
  const genreNames = [
    ...new Set(genres.map((genre) => genre.name).filter(Boolean)),
  ];

  return {
    ...listing,
    id: listing.listing_id,
    title,
    author: book?.author ?? "Unknown author",
    genres,
    genreIds,
    genreNames,
    genre: genreNames.join(", "),
    status: listing.availability.toUpperCase(),
    mark: title.charAt(0).toUpperCase(),
    ...theme,
  };
}
