# Architecture

## Architecture Pattern (from TE4)

We use a Layered architecture, so the UI, business logic, and database access can change independently.

React Native Client -> Transaction Calculator -> Service Layer -> Supabase Database

## How Each Layer Is Implemented

| Layer                  | Path                                                                                    |
| ---------------------- | --------------------------------------------------------------------------------------- |
| React Native Client    | `packages/frontend` (screens, components, API clients in `src/services/`)               |
| Transaction Calculator | `packages/backend/src/controllers/` and `src/services/loan-rules.ts`                    |
| Service Layer          | `packages/backend/src/services/*-service.ts`                                            |
| Supabase Database      | Supabase (PostgreSQL + Auth). Generated types: `packages/backend/src/services/types.ts` |

## Design Decisions

1. React Native instead of React
2. Supabase Auth instead of Cal Poly sign-in: Accounts are restricted to `@calpoly.edu` emails.
