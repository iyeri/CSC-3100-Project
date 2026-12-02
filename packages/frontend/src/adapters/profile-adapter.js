// profile-adapter.js
import { coverThemes } from "../data/coverThemes";

export function toProfileModel(userData, books, reviews, interests = []) {
  if (!userData) {
    return null;
  }

  const ratings = reviews.map((review) => review.rating);

  const averageRating =
    ratings.length > 0
      ? (
          ratings.reduce((sum, rating) => sum + rating.score, 0) /
          ratings.length
        ).toFixed(2)
      : "N/A";

  return {
    name: userData.name?.trim() || userData.username,
    handle: `@${userData.username}`,
    initials: userData.name
      ? userData.name
          .split(" ")
          .map((n) => n[0])
          .join("")
      : userData.username.slice(0, 2).toUpperCase(),
    community: userData.on_campus === true ? "On Campus" : "Off Campus",
    bio: userData.bio || "No bio available.",
    interests,
    stats: [
      { label: "books", value: String(books.length) },
      { label: "reviews", value: String(reviews.length) },
      { label: "rating", value: averageRating },
    ],
  };
}

export function toCurrentReadModel(read, index) {
  const book = Array.isArray(read.books) ? read.books[0] : read.books;
  const title = book?.title ?? "Untitled";
  const theme = coverThemes[index % coverThemes.length];

  return {
    id: read.book_id,
    bookId: read.book_id,
    title,
    author: book?.author ?? "Unknown author",
    mark: title.charAt(0).toUpperCase(),
    ...theme,
  };
}
