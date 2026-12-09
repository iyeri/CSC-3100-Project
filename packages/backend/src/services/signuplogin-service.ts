// signuplogin-service.ts
import type { SupabaseClient } from "@supabase/supabase-js";
import userService from "./users-service.ts";
import { STARTING_CREDITS } from "./loan-rules.ts";

/* signup()
 *
 * Input:
 * email, password
 *
 * Returns:
 * The newly created user.
 *
 * On error, returns undefined.
 *
 * Notes:
 * Supabase salts and hashes the password on its own. There is no need to manually
 * salt and hash the password in the backend.
 */
export async function signup(
  supabase: SupabaseClient,
  email: string,
  password: string,
  username: string,
  name: string,
  on_campus: boolean,
) {
  const { data, error } = await supabase.auth.signUp({
    email: email,
    password: password,
    options: {
      emailRedirectTo: "https://ourlibrary-frontend.vercel.app/", // Change this to login page.
    },
  });

  if (error) {
    console.error(error);
    return;
  }

  if (data.user === undefined || data.user === null) {
    console.error("Signup Error: Supabase user is undefined.");
    return;
  }

  const user = userService.addUser(supabase, {
    uid: data.user.id,
    calpoly_email: email,
    username: username,
    name: name,
    on_campus: on_campus,
    credit_balance: STARTING_CREDITS,
  });

  if (user === undefined) {
    console.error("Database failure (adding user).");
    return;
  }

  return user;
}

/* login()
 *
 * Input:
 * email, password
 *
 * Returns:
 * The authenticated session.
 *
 * On error, returns undefined.
 *
 * Notes:
 * Supabase salts and hashes the password on its own. There is no need to manually
 * salt and hash the password in the backend.
 */
export async function login(
  supabase: SupabaseClient,
  email: string,
  password: string,
) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email,
    password: password,
  });

  if (error) {
    console.error(error);
    return;
  }

  return data.session;
}
