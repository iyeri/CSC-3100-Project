// users-service.ts
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables, TablesInsert, TablesUpdate } from "./types.ts";
import { adminSupabase } from "./client.ts";

/* getUsers()
 *
 * Input:
 * uid, username, name (these can be undefined)
 *
 * Returns:
 * An array of user(s) within the database that match the given parameter.
 * Only one defined parameter is searched with priority:
 *   uid > username > name
 * This can change... but when are all three going to be queried at the same time?
 *
 * On error, returns undefined.
 */
async function getUsers(
  supabase: SupabaseClient<Database>,
  uid?: Tables<"users">["uid"],
  username?: Tables<"users">["username"],
  name?: NonNullable<Tables<"users">["name"]>,
) {
  if (uid !== undefined) {
    var { data, error } = await supabase.from("users").select().eq("uid", uid);
  } else if (username !== undefined) {
    var { data, error } = await supabase
      .from("users")
      .select()
      .eq("username", username);
  } else if (name !== undefined) {
    var { data, error } = await supabase
      .from("users")
      .select()
      .eq("name", name); // Maybe this should be .ilike()?
  } else {
    var { data, error } = await supabase.from("users").select();
  }

  if (error) {
    console.error(error);
    return;
  }

  return data;
}

/* addUser()
 *
 * Input:
 * JSON data, representing a new user.
 *
 * Output:
 * An array with the new user (created by database).
 * If user already exists PostgreSQL error code 23505, return an empty array.
 *
 * Errors return undefined.
 */
async function addUser(
  supabase: SupabaseClient<Database>,
  userData: TablesInsert<"users">,
) {
  const { data, error } = await supabase
    .from("users")
    .insert(userData)
    .select();

  if (error) {
    if (error.code === "23505") {
      // User already exists.
      return [];
    }

    console.error(error);
    return;
  }

  return data;
}

/* deleteUser()
 *
 * Input:
 * uid
 *
 * Output:
 * Array containing the deleted user.
 * If user does not exist returns empty array.
 *
 * On error, returns undefined.
 */
async function deleteUser(
  supabase: SupabaseClient<Database>,
  uid: Tables<"users">["uid"],
) {
  const { data, error } = await supabase
    .from("users")
    .delete()
    .eq("uid", uid)
    .select();

  if (error) {
    console.error(error);
    return;
  }

  return data;
}

/* updateUser()
 *
 * Input:
 * JSON data, representing updated user.
 *
 * Output:
 * An array containing the updated user.
 */
/* changeCredits()
 *
 * Input:
 * uid, delta (e.g. -1 to take a credit, 1 to give one back)
 *
 * Output:
 * The user's new credit balance. Never goes below 0.
 *
 * On error, returns undefined.
 *
 * Notes:
 * Uses the admin client because one user (the lender) changes another
 * user's (the borrower's) balance, which RLS doesn't allow. Only call this
 * after the route has checked the request is allowed.
 */
async function changeCredits(uid: Tables<"users">["uid"], delta: number) {
  const { data: rows, error: readError } = await adminSupabase
    .from("users")
    .select("credit_balance")
    .eq("uid", uid);

  if (readError || !rows || rows.length === 0) {
    console.error(readError ?? `changeCredits: user ${uid} not found.`);
    return;
  }

  const balance = Math.max(0, (rows[0].credit_balance ?? 0) + delta);

  const { error } = await adminSupabase
    .from("users")
    .update({ credit_balance: balance })
    .eq("uid", uid);

  if (error) {
    console.error(error);
    return;
  }

  return balance;
}

/* getCredits()
 *
 * Input:
 * uid
 *
 * Output:
 * The user's credit balance, read with the admin client so the lender can
 * check the borrower can still pay before approving.
 *
 * On error, returns undefined.
 */
async function getCredits(uid: Tables<"users">["uid"]) {
  const { data, error } = await adminSupabase
    .from("users")
    .select("credit_balance")
    .eq("uid", uid);

  if (error || !data || data.length === 0) {
    console.error(error ?? `getCredits: user ${uid} not found.`);
    return;
  }

  return data[0].credit_balance ?? 0;
}

async function updateUser(
  supabase: SupabaseClient<Database>,
  uid: Tables<"users">["uid"],
  userData: TablesUpdate<"users">,
) {
  const { data, error } = await supabase
    .from("users")
    .update(userData)
    .eq("uid", uid)
    .select();

  if (error) {
    if (error.code === "23505") {
      // Username or Cal Poly email already exists.
      return [];
    }

    console.error(error);
    return;
  }

  return data;
}

/* getUserPreferences()
 *
 * Input:
 * uid
 *
 * Output:
 * An array of user preferences for the given user.
 *
 * On error, returns undefined.
 */
async function getUserPreferences(
  supabase: SupabaseClient<Database>,
  uid: Tables<"users">["uid"],
) {
  const { data, error } = await supabase
    .from("user_preferences")
    .select()
    .eq("user_id", uid);

  if (error) {
    console.error(error);
    return;
  }

  return data;
}

/* addUserPreferences()
 *
 * Input:
 * uid, array of genre_ids
 *
 * Output:
 * An array of user preferences for the given user.
 *
 * On error, returns undefined.
 */
async function addUserPreferences(
  supabase: SupabaseClient<Database>,
  uid: Tables<"users">["uid"],
  preferences: Array<TablesInsert<"user_preferences">["genre_id"]>,
) {
  if (preferences.length === 0) {
    return [];
  }

  const rows: TablesInsert<"user_preferences">[] = preferences.map(
    (genre_id) => ({
      user_id: uid,
      genre_id,
    }),
  );

  const { data, error } = await supabase
    .from("user_preferences")
    .insert(rows)
    .select();

  if (error) {
    console.error(error);
    return;
  }

  return data;
}

/* deleteUserPreferences()
 *
 * Input:
 * uid, array of genre_ids
 *
 * Output:
 * An array of user preferences deleted for the given user.
 *
 * On error, returns undefined.
 */
async function deleteUserPreferences(
  supabase: SupabaseClient<Database>,
  uid: Tables<"users">["uid"],
  preferences: Array<TablesInsert<"user_preferences">["genre_id"]>,
) {
  if (preferences.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("user_preferences")
    .delete()
    .eq("user_id", uid)
    .in("genre_id", preferences);

  if (error) {
    console.error(error);
    return;
  }

  return data;
}

async function getUserReviews(
  supabase: SupabaseClient<Database>,
  uid: Tables<"users">["uid"],
) {
  const { data, error } = await supabase
    .from("reviews")
    .select()
    .eq("reviewee_id", uid);

  if (error) {
    console.error(error);
    return;
  }

  return data;
}

async function getUserId(supabase: SupabaseClient<Database>) {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("Not an authenticated user");
  }
  return user.id;
}

/* Export functions as default object.
 * Import within another .js file without curly braces:
 *   import someName from "path-to-this-file/supabase.ts"
 * Access functions with dot notation:
 *   someName.someFunction()
 */
export default {
  getUsers,
  addUser,
  deleteUser,
  updateUser,
  getUserPreferences,
  addUserPreferences,
  deleteUserPreferences,
  getUserReviews,
  getUserId,
  changeCredits,
  getCredits,
};
