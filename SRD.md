# Student Project Template (SRD)

CREATED FROM SRD DOC

> **Instruction for students:** This document serves as the formal "Contract" for your team project. It must be maintained in your GitHub repository.

## OurLibrary

### Software Requirements Specification

- **Instructor:** Lara Nichols-Brown
- **Term:** Fall 2026
- **Section:** 09

### The Engineering Team

- **Student A:** Gaven Bui — Scrum Master\*
- **Student B:** Sanjana Narasimhan — Product Owner\*
- **Student C:** Prasi Aravind — Lead Engineer\*
- **Student D:** Gwyn Marin — Tester\*

\*Many of the role responsibilities were shared throughout the semester.

### Project Assets

- **GitHub:** [github.com/iyeri/csc-3100-project](https://github.com/iyeri/csc-3100-project)
- **Deployment:** [https://ourlibrary-frontend.vercel.app/](https://ourlibrary-frontend.vercel.app/)

### Document History

| Last Date Changed | Who     | What Was Changed                                                                                                       |
| ----------------- | ------- | ---------------------------------------------------------------------------------------------------------------------- |
| 9/15/2026         | Gaven   | Wrote down class info & team roles.                                                                                    |
| 9/18/2026         | Prasi   | Established project purpose & problem statement.                                                                       |
| 9/18/2026         | Gaven   | Established preliminary project stakeholders, project scope, user stories, and functional requirements.                |
| 9/25/202          | Gwyn    | Items for TE2 (product vision and stories up to date)                                                                  |
| 9/25/2026         | Sanjana | Organized, compiled, and ranked user stories up to date                                                                |     |
| 12/08/2026        | Prasi   | Updated multiple sections (user stories, functional requirements, tracability matrix, database schema, API endpoints). |     |
| 12/11/2026        | Sanjana | Updated user interface and data requirements and added AI prompts.                                                     |     |
| 12/11/2026        | Gaven   | Updated hyperlinks and non-functional requirements, edited grammar, and added AI prompts.                              |     |

---

# [Project Title]

## Software Requirements Specification (SRS)

- **Course:** CSC 3100
- **Date:** December 11, 2026

## Table of Contents

1. [Introduction](#1-introduction)
   - [1.1 Project Purpose](#11-project-purpose)
   - [1.2 Intended Audience](#12-intended-audience)
   - [1.3 Project Scope](#13-project-scope)
   - [1.4 Product Vision](#14-project-vision)
2. [User Stories](#2-user-stories)
3. [Functional Requirements](#3-functional-requirements)
4. [Non-Functional Requirements](#4-non-functional-requirements)
   - [4.1 Data Integrity and Security](#41-data-integrity-and-security)
   - [4.2 Performance and Usability](#42-performance-and-usability)
5. [System Architecture](#5-system-architecture)
   - [5.1 REST API Endpoints](#51-rest-api-endpoints)
   - [5.2 Database Schema](#52-database-schema)
6. [User Interface](#6-user-interface)
   - [6.1 Wireframes and Mockups](#61-wireframes-and-mockups)
7. [Data Requirements](#7-data-requirements)
   - [7.1 Persistent Data](#71-persistent-data)
8. [Traceability Matrix](#8-traceability-matrix)
9. [AI Usage and Disclosure](#9-ai-usage-and-disclosure)
10. [Appendices](#10-appendices)

## 1. Introduction

### 1.1 Project Purpose

**Problem Statement:** What specific problem are you solving?

The importance of books in today's modern world is often understated. Many Cal Poly students are aware of this and even bring books with them to keep them company while at school. However, most books brought to school are personal favorites and are rarely ones they haven't read before. We'd like to fix this problem by allowing people to lend and borrow from fellow readers through a dedicated app.

### 1.2 Intended Audience

**Target Audience:** Who are the stakeholders?

The stakeholders of OurLibrary are us, the developers & product owners, and the users of the app.

### 1.3 Project Scope

**Scope:** What is the scope of this project?

OurLibrary is designed to be used within the Cal Poly campus. However, the app is accessible to all.

### 1.4 Project Vision

For Cal Poly students who want to read books but struggle with affordable access, Our Library is a mobile app that will allow students to easily borrow and lend books out within the campus community. Unlike public libraries or Facebook market place, our app is targeted towards Cal Poly students with no cost, creating an accessible, convenient, and trusted network.

## 2. User Stories

User stories follow this format:

> **As a [type of user], I want to [action] so that [value or benefit].**

| ID    | Requirement                                                                                                                                                     | Priority | Author  |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------: | ------- |
| US-01 | As a user, I want to list my books to lend, so that I can lend my books and gain more tokens to use.                                                            |        1 | Gwyn    |
| US-02 | As a user, I want to use my tokens, so that I can borrow a book.                                                                                                |        1 | Gwyn    |
| US-03 | As a user, I want to search for a book by title, genre, or author, so that I can see whether a book to lend is available.                                       |        2 | Gwyn    |
| US-04 | As a user, I want to communicate with other users, so that I can set up a date, time, and location to meet for the transfer of book(s).                         |        2 | Gaven   |
| US-05 | As a user, I want to set a time or date for my lent book to be returned, so that I know my book will be returned to me.                                         |        2 | Gaven   |
| US-06 | As an administrator, I want to use a token system, so that there is an incentive to promote more active lending and borrowing on the app.                       |        2 | Prasi   |
| US-07 | As an administrator, I want to verify that new signees are Cal Poly students, so that the community within the campus scope.                                    |        2 | Prasi   |
| US-08 | As a user, I want to be able to record my book’s ISBN number, so that I can automatically retrieve information about the book.                                  |        3 | Sanjana |
| US-09 | As a user, I want to mark my current read, so that no other user can request that book.                                                                         |        3 | Sanjana |
| US-10 | As a user, I want to set the condition of my book before borrowing, so that my book will be returned in the same condition.                                     |        3 | Gaven   |
| US-11 | As a user, I want to be able to report a borrower if another user displays disrespectful behavior, so that the community won't be affected as much.             |        3 | Sanjana |
| US-12 | As a user, I want to be able to rate borrowers and lenders, so that the community knows which users are active and respectful.                                  |        4 | Prasi   |
| US-13 | As an administrator, I want to analyze reports of delayed books or responses linked to certain users, so that I can decide whether they should stay on the app. |        4 | Prasi   |

## 3. Functional Requirements

Functional requirements follow this format:

> **The system shall...**

| ID    | Requirement                                                                                             | Priority |
| ----- | ------------------------------------------------------------------------------------------------------- | -------: |
| FR-01 | The system shall authenticate users via username and password.                                          |        ? |
| FR-02 | The system shall store the users' emails, usernames, and hashed passwords.                              |        ? |
| FR-03 | The system shall allow users to change their username and password.                                     |        ? |
| FR-04 | The system shall send an email to a user if they make a 'forgot my password' request.                   |        ? |
| FR-04 | The system shall allow users to add books to their library for lending (and remove books if requested). |        ? |
| FR-05 | The system shall store book data (title, author, genre).                                                |        ? |
| FR-06 | The system shall allow users to notify and message other users about interest in borrowing a book.      |        ? |
| FR-07 | The system shall store and display user uploaded profile pictures.                                      |        ? |
| FR-08 | The system shall allow users to write and save personal biographes.                                     |        ? |
| FR-09 | The system shall allow users to mark books as available or lent.                                        |        ? |
| FR-10 | The system shall allow to add a location range for lending/borrowing books.                             |        ? |
| FR-11 | The system shall store a user selected location, indicating their range of interaction.                 |        ? |
| FR-12 | The system shall allow users to search for books by title, author, and/or genre.                        |        ? |

## 4. Non-Functional Requirements

### 4.1 Data Integrity and Security

- **Integrity:** The system validates required fields and rejects invalid requests or status changes using standard HTTP responses. Database constraints prevent duplicate users and preserve relationships between users, books, listings, and loans.
- **Security:** Supabase Auth securely hashes passwords. Protected routes require valid authentication tokens, and database credentials are stored in environment variables.

### 4.2 Performance and Usability

- **Performance:** Under normal network conditions, the system should load common pages and complete searches within three seconds. However, at times the deployment website appears to take a while to load up.
- **Usability:** - The interface provides consistent navigation, loading indicators, and accessible labels for interactive controls.

## 5. System Architecture

### 5.1 REST API Endpoints

The backend is an Express server (`packages/backend/src/backend.js`). Routes are defined in `packages/backend/src/routes/`. Every request passes through `attachAuthContext`, which reads an optional `Authorization: Bearer <token>` header and attaches either an anonymous or an authenticated Supabase client. Routes marked **Auth** use the `requireAuth` middleware and return `401` without a valid token.

#### Authentication (`/auth`)

| Method | URL             | Auth | Description                                                                                |
| ------ | --------------- | :--: | ------------------------------------------------------------------------------------------ |
| `POST` | `/auth/signup`  |      | Creates an account from `email`, `password`, `username`, `name`, and `on_campus`.          |
| `POST` | `/auth/login`   |      | Logs in with `email` and `password`. Returns a Supabase session containing `access_token`. |
| `POST` | `/auth/logout`  | Auth | Acknowledges logout. The client discards its token (Supabase JWTs can't be revoked early). |
| `GET`  | `/auth/me`      | Auth | Returns the user tied to the current token.                                                |
| `GET`  | `/auth/refresh` | Auth | Placeholder for token refresh. Currently returns `501 Not Implemented`.                    |

#### Users (`/users`)

| Method   | URL                              | Auth | Description                                                                 |
| -------- | -------------------------------- | :--: | --------------------------------------------------------------------------- |
| `GET`    | `/users`                         | Auth | Lists users. Filter with `?uid=`, `?username=`, or `?email=`.               |
| `POST`   | `/users`                         | Auth | Creates a user profile row.                                                 |
| `PATCH`  | `/users/:uid`                    | Auth | Updates profile fields (username, name, bio, profile picture URL, housing). |
| `DELETE` | `/users/:uid`                    | Auth | Deletes a user.                                                             |
| `GET`    | `/users/:uid/loans?role=`        | Auth | Lists a user's loans. `role` is `lender` or `borrower`.                     |
| `GET`    | `/users/:uid/preferences`        | Auth | Lists a user's preferred genres.                                            |
| `POST`   | `/users/:uid/preferences`        | Auth | Adds preferred genres.                                                      |
| `DELETE` | `/users/:uid/preferences?genre=` | Auth | Removes preferred genres (repeat `genre=` for several).                     |
| `GET`    | `/users/:uid/reviews`            | Auth | Lists reviews written about a user.                                         |
| `GET`    | `/users/:uid/reads`              | Auth | Lists the user's current reads.                                             |
| `POST`   | `/users/:uid/reads`              | Auth | Marks a book as a current read.                                             |
| `DELETE` | `/users/:uid/reads/:book_id`     | Auth | Removes a book from the user's current reads.                               |

#### Books (`/books`)

| Method   | URL                             | Auth | Description                                                                  |
| -------- | ------------------------------- | :--: | ---------------------------------------------------------------------------- |
| `GET`    | `/books`                        |      | Lists books. Filter with `?book_id=`, `?title=`, `?author=`, or `?genre=`.   |
| `POST`   | `/books`                        | Auth | Creates a book. `title` is required; `book_id` is generated by the database. |
| `PATCH`  | `/books/:book_id`               | Auth | Updates a book's title, author, or description.                              |
| `DELETE` | `/books/:book_id`               | Auth | Deletes a book.                                                              |
| `GET`    | `/books/:book_id/genres`        |      | Lists the genres assigned to a book.                                         |
| `POST`   | `/books/:book_id/genres`        | Auth | Assigns genres to a book (`genres` array in the body).                       |
| `DELETE` | `/books/:book_id/genres?genre=` | Auth | Removes genres from a book.                                                  |

#### Genres (`/genres`)

| Method   | URL              | Auth | Description       |
| -------- | ---------------- | :--: | ----------------- |
| `GET`    | `/genres`        |      | Lists all genres. |
| `POST`   | `/genres`        | Auth | Adds a genre.     |
| `DELETE` | `/genres/:genre` | Auth | Deletes a genre.  |

#### Listings (`/listings`)

| Method   | URL                     | Auth | Description                                                                                                                   |
| -------- | ----------------------- | :--: | ----------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/listings`             |      | Lists listings with book data attached. Filter with `?listing_id=`, `?book_id=`, `?availability=`, `?condition=`, `?lender=`. |
| `POST`   | `/listings`             | Auth | Creates a listing for a `book_id`. The lender is taken from the token, not the body.                                          |
| `PATCH`  | `/listings/:listing_id` | Auth | Updates availability or condition.                                                                                            |
| `DELETE` | `/listings/:listing_id` | Auth | Deletes a listing.                                                                                                            |

#### Loans (`/loans`)

| Method   | URL                       | Auth | Description                                                                                                                                      |
| -------- | ------------------------- | :--: | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET`    | `/loans`                  | Auth | Lists loans with listing and book data attached. Filter by `loan_id`, `listing_id`, `lender`, `borrower`, `due_date`, `is_overdue`, or `status`. |
| `POST`   | `/loans`                  | Auth | Requests a loan. Requires `listing_id`, `lender_id`, and `borrower_id`.                                                                          |
| `PATCH`  | `/loans/:loan_id`         | Auth | Updates a loan. `status` must be `pending`, `active`, `closed`, `declined`, or `return_requested`.                                               |
| `DELETE` | `/loans/:loan_id`         | Auth | Deletes a loan (used to cancel a pending request).                                                                                               |
| `POST`   | `/loans/:loan_id/reviews` | Auth | Adds a review for a loan. Requires `reviewer_id`, `reviewee_id`, and `rating`.                                                                   |

#### Reviews (`/reviews`)

| Method   | URL                   | Auth | Description                                                                                 |
| -------- | --------------------- | :--: | ------------------------------------------------------------------------------------------- |
| `GET`    | `/reviews`            | Auth | Lists reviews. Filter by `review_id`, `loan_id`, `reviewer_id`, `reviewee_id`, or `rating`. |
| `PATCH`  | `/reviews/:review_id` | Auth | Edits a review's `rating` or `message`.                                                     |
| `DELETE` | `/reviews/:review_id` | Auth | Deletes a review.                                                                           |

Requests with unknown body keys, or that try to set a database-generated ID, are rejected with a `4xx` status. More detail is in `packages/backend/API_guide.md`.

### 5.2 Database Schema

OurLibrary uses **Supabase (PostgreSQL)**. Supabase Auth stores login accounts; the tables below hold application data. The schema is taken from the generated types in `packages/backend/src/services/types.ts`.

**`users`**: one row per student.

| Column           | Type        | Notes                           |
| ---------------- | ----------- | ------------------------------- |
| `uid`            | `uuid`      | Primary key                     |
| `username`       | `text`      | Unique                          |
| `name`           | `text`      |                                 |
| `calpoly_email`  | `text`      | Unique                          |
| `bio`            | `text`      |                                 |
| `pfp_url`        | `text`      | Profile picture URL             |
| `credit_balance` | `integer`   | Tokens available for borrowing  |
| `on_campus`      | `boolean`   | Housing status                  |
| `date_joined`    | `timestamp` |                                 |
| `account_status` | `text`      | e.g. active, suspended, deleted |

**`books`**

| Column        | Type   | Notes       |
| ------------- | ------ | ----------- |
| `book_id`     | `uuid` | Primary key |
| `title`       | `text` |             |
| `author`      | `text` |             |
| `description` | `text` |             |

**`isbns`**

| Column        | Type   | Notes                               |
| ------------- | ------ | ----------------------------------- |
| `isbn`        | `text` | Primary key                         |
| `book_id`     | `uuid` | Foreign key → `books.book_id` (1:1) |
| `description` | `text` |                                     |

**`genres`**

| Column     | Type      | Notes            |
| ---------- | --------- | ---------------- |
| `genre_id` | `uuid`    | Primary key      |
| `name`     | `text`    |                  |
| `index_id` | `integer` | Display ordering |

**`book_genres`**: many-to-many join between books and genres.

| Column     | Type   | Notes                           |
| ---------- | ------ | ------------------------------- |
| `book_id`  | `uuid` | Foreign key → `books.book_id`   |
| `genre_id` | `uuid` | Foreign key → `genres.genre_id` |

**`listings`**: a book a user has offered to lend.

| Column         | Type        | Notes                              |
| -------------- | ----------- | ---------------------------------- |
| `listing_id`   | `uuid`      | Primary key                        |
| `book_id`      | `uuid`      | Foreign key → `books.book_id`      |
| `lender_id`    | `uuid`      | Foreign key → `users.uid`          |
| `availability` | `text`      | e.g. available, lent, current read |
| `condition`    | `text`      | Condition of the physical book     |
| `date_posted`  | `timestamp` |                                    |

**`loans`**: a borrow request and its lifecycle.

| Column        | Type        | Notes                                                         |
| ------------- | ----------- | ------------------------------------------------------------- |
| `loan_id`     | `uuid`      | Primary key                                                   |
| `listing_id`  | `uuid`      | Foreign key → `listings.listing_id`                           |
| `lender_id`   | `uuid`      | Foreign key → `users.uid`                                     |
| `borrower_id` | `uuid`      | Foreign key → `users.uid`                                     |
| `status`      | `text`      | `pending`, `active`, `return_requested`, `closed`, `declined` |
| `date_lended` | `timestamp` |                                                               |
| `due_date`    | `timestamp` |                                                               |
| `is_overdue`  | `boolean`   |                                                               |

**`reviews`**

| Column        | Type        | Notes                               |
| ------------- | ----------- | ----------------------------------- |
| `review_id`   | `uuid`      | Primary key                         |
| `loan_id`     | `uuid`      | Foreign key → `loans.loan_id` (1:1) |
| `reviewer_id` | `uuid`      | User who wrote the review           |
| `reviewee_id` | `uuid`      | User being reviewed                 |
| `rating`      | `integer`   |                                     |
| `message`     | `text`      |                                     |
| `time`        | `timestamp` |                                     |

**`user_preferences`**: genres a user is interested in.

| Column     | Type   | Notes                           |
| ---------- | ------ | ------------------------------- |
| `user_id`  | `uuid` | References `users.uid`          |
| `genre_id` | `uuid` | Foreign key → `genres.genre_id` |

**`user_reads`**: books a user is currently reading.

| Column    | Type   | Notes                         |
| --------- | ------ | ----------------------------- |
| `user_id` | `uuid` | Foreign key → `users.uid`     |
| `book_id` | `uuid` | Foreign key → `books.book_id` |

### 5.3 UML Diagram

[Layered Architecture, Authentication Sequence, Database Schema (Class) Diagrams](docs/uml-class-diagram.md)

## 6. User Interface

### 6.1 Wireframes and Mockups

[Figma Design Wireframes](https://www.figma.com/design/Hsz9FnFurqVTaGITO54WyY/3100-SE-Project?node-id=7-3&t=Kxl7F8ZpJQEwpyqZ-0)
[App Moodboard](/SRD_images/figma-moodboard.jpeg)

## 7. Data Requirements

### 7.1 Persistent Data

All persistent data is stored in Supabase. Column-level detail is in [5.2 Database Schema](#52-database-schema).

- **Account credentials:** email and hashed password, managed by Supabase Auth (the backend never stores passwords itself).
- **User profiles:** username, name, Cal Poly email, bio, profile picture URL, on/off-campus status, credit (token) balance, join date, and account status.
- **Books:** title, author, description, and ISBN.
- **Genres:** the genre list and which genres apply to each book.
- **Genre preferences:** the genres each user picked during onboarding or on their profile.
- **Listings:** which user is offering which book, its condition, availability, and when it was posted.
- **Loans:** lender, borrower, listing, status history (`pending` → `active` → `return_requested` → `closed`, or `declined`), lend date, due date, and overdue flag.
- **Reviews:** rating and message one user leaves for another after a loan.
- **Current reads:** books each user has marked as currently reading.

The frontend also keeps the user's access token on the device (`packages/frontend/src/services/token-storage.js`) so they stay logged in between app launches.

## 8. Traceability Matrix

Status key: **Done** = working end to end; **Partial** = some pieces exist; **Not started** = no implementation yet.

| ID    | Requirement                                 | Status      | Implementation Reference                                                                                                                                                                                                                    |
| ----- | ------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| US-01 | List my books to lend                       | Done        | Frontend: `screens/AddScreen.js`, `services/add-client.js`. Backend: `POST /books`, `POST /books/:book_id/genres`, `POST /listings` (`routes/listings-routes.js`). Earning tokens is not implemented.                                       |
| US-02 | Use tokens to borrow a book                 | Partial     | Borrow requests work: `screens/ListingDetailScreen.js` → `requestLoan` in `services/loans-client.js` → `POST /loans`. `users.credit_balance` exists but no code changes it.                                                                 |
| US-03 | Search by title, genre, or author           | Done        | `screens/BrowseScreen.js` filters fetched listings on the client. Backend also supports `GET /books?title=&author=&genre=`.                                                                                                                 |
| US-04 | Message other users to arrange a meetup     | Not started | No messaging tables or endpoints.                                                                                                                                                                                                           |
| US-05 | Set a return date for a lent book           | Partial     | `loans.due_date` and `loans.is_overdue` exist and `PATCH /loans/:loan_id` accepts them. No UI sets a due date. Return requests work via `requestReturn` / `handleReturnRequest` in `services/loans-client.js` and `screens/LoansScreen.js`. |
| US-06 | Token system to encourage lending           | Partial     | Only the `users.credit_balance` column exists. No earn/spend logic.                                                                                                                                                                         |
| US-07 | Verify new users are Cal Poly students      | Partial     | `users.calpoly_email` is stored at signup (`services/signuplogin-service.ts`). The `@calpoly.edu` check in `screens/SignupScreen.js` and `screens/LoginScreen.js` is commented out.                                                         |
| US-08 | Record a book's ISBN to auto-fill details   | Partial     | `isbns` table exists. No endpoint or UI uses it, and there is no external book lookup.                                                                                                                                                      |
| US-09 | Mark my current read                        | Done        | `screens/ProfileScreen.js`, `components/BookCard.js`, `components/CurrentReadCard.js` → `GET/POST/DELETE /users/:uid/reads` (`services/reads-service.ts`). Listings also support a current-read availability value.                         |
| US-10 | Set my book's condition before lending      | Done        | Condition picker in `screens/AddScreen.js` → `listings.condition`. Shown in `components/ListingCard.js` and `screens/ListingDetailScreen.js`.                                                                                               |
| US-11 | Report a disrespectful borrower             | Not started | No reports table or endpoints.                                                                                                                                                                                                              |
| US-12 | Rate borrowers and lenders                  | Partial     | Backend: `POST /loans/:loan_id/reviews`, `/reviews` routes (`routes/reviews-routes.js`). Frontend displays reviews on `screens/ProfileScreen.js` via `components/ReviewCard.js` but has no form to write one.                               |
| US-13 | Admin analysis of delayed books / responses | Not started | `loans.is_overdue` and `users.account_status` could support this, but no admin view or logic exists.                                                                                                                                        |

Frontend paths are relative to `packages/frontend/src/`; backend paths are relative to `packages/backend/src/`.

> **Note:** File paths, function names, issue numbers, or commit references are generally more maintainable than line numbers because line numbers change as the code evolves.

## 9. AI Usage and Disclosure

- **Model(s) Used:** Claude Opus 5.5, GPT Terra 5.1 Medium
- **Prompts Used During Coding:**

  - “for the book listing front end, access the lender id to put the lender's username where it says ‘Cal Poly Student’ also, for the front end for the search page and the profile page, when clicking on a listing, show the detailed listing view page, the same one when you're on the home page.” (Claude Opus 5.5)
  - “Give another reader the chance to discover one of your books. in the add a book section, line up the genre category buttons with the genres title. it's not lined up. same for the condition buttons. also for the add book icon, move the button to line up with the other icons, and the plus icon in the middle of hte black circle is not centered” (Claude Opus 5.5)
  - "Given the current frontend formatting and style, create dummy page(s) that fulfill the following criteria: On the FE, handle the token received in the response by storing it on the client-side. Implement token passing from FE to BE in HTTP calls to endpoints that require authentication."(GPT-5.6 Sol Medium)
  - "Hard-coded data is present in /packages/frontend/src/data. How should I change my current database schema to match the requirements of this data?" (GPT-5.6 Sol Medium)
  - "How would I go about implementing signuplogin-service.js which implements login and signup functionality within the LoginScreen.js and SignupScreen.js pages?" (GPT-5.6 Sol Medium)
  - "users-controller.ts contains the following IDE errors: [copied and pasted errors into the prompt]. Determine the cause and implement the fixes necessary to resolve them." (GPT-5.6 Sol Medium)
  - "Following the format of books-controllers.ts, users-controllers.ts, books-routes.js, user-routes.js, refactor backend.js separating genres, listings, loans, and reviews into respective controllers and routes." (GPT-5.6 Sol Medium)
  - "Create a Cypress end-to-end test for the following user story (for two users): \
    User 1: As a user, I want to be able to log in. I want to be able to request an available book to loan & see the pending loan request in my outgoing loans page. I want to see it become an active loan in my outgoing loans page. Once the lender marks it as returns, I want to see the closed loan on the outgoing loans page. \
    User 2: As a user, I want to be able to log in. I want to be able to see pending loan requests in my incoming loans page. If there is a request, I want accept the loan request & see it as an active incoming loan, and then mark the loan request as returned & see it as a closed loan in my incoming loans page." (GPT-5.6 Sol Medium)
