import listingService from "../services/listings-service.ts";
import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Request, Response } from "express";
import type {
  Database,
  Tables,
  TablesInsert,
  TablesUpdate,
} from "../services/types.ts";

type ListingId = Tables<"listings">["listing_id"];

interface RequestWithDbClient<
  Params = Record<string, string>,
  Body = unknown,
  Query = Record<string, never>,
> extends Request<Params, unknown, Body, Query> {
  db_client: SupabaseClient<Database>;
  user: User;
}

interface GetListingsQuery {
  listing_id?: ListingId;
  book_id?: Tables<"listings">["book_id"];
  availability?: Tables<"listings">["availability"];
  condition?: NonNullable<Tables<"listings">["condition"]>;
  lender?: Tables<"listings">["lender_id"];
}

interface ListingParams {
  listing_id: ListingId;
}

type AddListingBody = Omit<
  TablesInsert<"listings">,
  "listing_id" | "lender_id"
> & {
  listing_id?: never;
  lender_id?: never;
};

type UpdateListingBody = Omit<TablesUpdate<"listings">, "listing_id"> & {
  listing_id?: never;
};

const listingKeys = [
  "listing_id",
  "book_id",
  "availability",
  "condition",
  "lender_id",
  "date_posted",
];

export const getListings = async (
  req: RequestWithDbClient<Record<string, string>, unknown, GetListingsQuery>,
  res: Response,
) => {
  const data = await listingService.getListings(
    req.db_client,
    req.query.listing_id,
    req.query.book_id,
    req.query.availability,
    req.query.condition,
    req.query.lender,
  );

  if (data === undefined) {
    res.status(500).send("Database failure (getting listings).");
    return;
  }

  if (data.length === 0) {
    res.status(404).send("Listing not found.");
    return;
  }

  res.status(200).json(data);
};

export const addListing = async (
  req: RequestWithDbClient<Record<string, string>, AddListingBody>,
  res: Response,
) => {
  if (
    req.body.listing_id !== undefined ||
    req.body.lender_id !== undefined ||
    req.body.book_id === undefined ||
    Object.keys(req.body).some((key) => !listingKeys.includes(key))
  ) {
    res.status(400).send("Bad request.");
    return;
  }

  const newListing = await listingService.addListing(req.db_client, {
    ...req.body,
    lender_id: req.user.id,
  });

  if (newListing === undefined) {
    res.status(500).send("Database failure (adding listing).");
    return;
  }

  if (newListing.length === 0) {
    res.status(409).send("Listing already exists.");
    return;
  }

  res.status(200).json(newListing);
};

export const deleteListing = async (
  req: RequestWithDbClient<ListingParams>,
  res: Response,
) => {
  const deletedListing = await listingService.deleteListing(
    req.db_client,
    req.params.listing_id,
  );

  if (deletedListing === undefined) {
    res.status(500).send("Database failure (deleting listing).");
    return;
  }

  if (deletedListing.length === 0) {
    res.status(404).send("Listing not found.");
    return;
  }

  res.status(200).send("Listing deleted.");
};

export const updateListing = async (
  req: RequestWithDbClient<ListingParams, UpdateListingBody>,
  res: Response,
) => {
  if (
    req.body.listing_id !== undefined ||
    Object.keys(req.body).some((key) => !listingKeys.includes(key))
  ) {
    res.status(409).send("Bad request.");
    return;
  }

  const updatedListing = await listingService.updateListing(
    req.db_client,
    req.params.listing_id,
    req.body,
  );

  if (updatedListing === undefined) {
    res.status(500).send("Database failure (updating listing).");
    return;
  }

  if (updatedListing.length === 0) {
    res.status(404).send("Listing not found.");
    return;
  }

  res.status(200).json(updatedListing);
};
