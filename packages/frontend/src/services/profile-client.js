// profile-client.js
import { apiRequest, ApiError } from "./api-client";

export async function getProfile(userId) {
  if (!userId) {
    throw new Error("A user ID is required.");
  }

  const users = await apiRequest(`/users?uid=${encodeURIComponent(userId)}`, {
    method: "GET",
  });

  if (!users[0]) {
    throw new ApiError("Profile not found.", 404);
  }

  return users[0];
}

export async function getBooks(userId) {
  if (!userId) {
    throw new Error("User ID is required to fetch books.");
  }

  try {
    return await apiRequest(
      `/listings?lender=${encodeURIComponent(userId)}`,
      {
        method: "GET",
      },
    );
  } catch (error) {
    // The listings endpoint uses 404 to represent an empty result set.
    if (error instanceof ApiError && error.status === 404) return [];
    throw error;
  }
}

export async function getReviews(userId) {
  if (!userId) {
    throw new Error("A user ID is required.");
  }

  return apiRequest(`/users/${encodeURIComponent(userId)}/reviews`, {
    method: "GET",
  });
}

export function updateProfile(userId, updates) {
  if (!userId) {
    throw new Error("A user ID is required.");
  }

  return apiRequest(`/users/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}

export function getProfilePreferences(userId) {
  if (!userId) {
    throw new Error("A user ID is required.");
  }

  return apiRequest(`/users/${encodeURIComponent(userId)}/preferences`, {
    method: "GET",
  });
}

export function addProfilePreferences(userId, genreIds) {
  return apiRequest(`/users/${encodeURIComponent(userId)}/preferences`, {
    method: "PUT",
    body: JSON.stringify({ genres: genreIds }),
  });
}

export function deleteProfilePreferences(userId, genreIds) {
  const query = genreIds
    .map((genreId) => `genre=${encodeURIComponent(genreId)}`)
    .join("&");

  return apiRequest(
    `/users/${encodeURIComponent(userId)}/preferences?${query}`,
    { method: "DELETE" },
  );
}

export function getCurrentReads(userId) {
  return apiRequest(`/users/${encodeURIComponent(userId)}/reads`, {
    method: "GET",
  });
}

export function addCurrentRead(userId, bookId) {
  return apiRequest(`/users/${encodeURIComponent(userId)}/reads`, {
    method: "POST",
    body: JSON.stringify({ book_id: bookId }),
  });
}

export function removeCurrentRead(userId, bookId) {
  return apiRequest(
    `/users/${encodeURIComponent(userId)}/reads/${encodeURIComponent(bookId)}`,
    { method: "DELETE" },
  );
}
