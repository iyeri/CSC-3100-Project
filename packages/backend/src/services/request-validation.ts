import type { TablesInsert, TablesUpdate } from "./types.ts";

export const userKeys = [
  "uid",
  "username",
  "name",
  "calpoly_email",
  "bio",
  "pfp_url",
  "credit_balance",
  "on_campus",
  "date_joined",
  "account_status",
];

type NewUserBody = Omit<
  TablesInsert<"users">,
  "uid" | "username"
> & {
  uid?: never;
  username: string;
};

type UserUpdateBody = Omit<TablesUpdate<"users">, "uid"> & {
  uid?: never;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyAllowedKeys(
  body: Record<string, unknown>,
  allowedKeys: string[],
): boolean {
  return Object.keys(body).every((key) => allowedKeys.includes(key));
}

export function isValidNewUser(body: unknown): body is NewUserBody {
  return (
    isObject(body) &&
    body.uid === undefined &&
    body.username !== undefined &&
    body.calpoly_email !== undefined &&
    hasOnlyAllowedKeys(body, userKeys)
  );
}

export function isValidUserUpdate(body: unknown): body is UserUpdateBody {
  return (
    isObject(body) &&
    body.uid === undefined &&
    hasOnlyAllowedKeys(body, userKeys)
  );
}
