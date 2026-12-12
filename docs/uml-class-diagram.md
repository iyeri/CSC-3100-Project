# UML Class Diagram

## Layered Architecture Diagram

Last updated: 2026-12-08

![Layered Architecture Diagram](../SRD_images/uml_diagram_ourlibrary.jpg)

## Authentication Sequence Diagram

Last updated: 2026-12-08

![Authentication Diagram](../SRD_images/te6_diagram.jpg)

## Database Schema Diagram

Last updated: 2026-12-08

```mermaid
classDiagram
    direction LR

    class users {
        +uuid uid PK
        +text username UK
        +text calpoly_email UK
        +text? name
        +text? bio
        +text? pfp_url
        +integer credit_balance
        +boolean? on_campus
        +timestamp? date_joined
        +text? account_status
    }

    class books {
        +uuid book_id PK
        +text? title
        +text? author
        +text? description
    }

    class isbns {
        +text isbn PK
        +uuid book_id FK, UK
        +text? description
    }

    class genres {
        +uuid genre_id PK
        +integer index_id
        +text name
    }

    class book_genres {
        +uuid book_id FK
        +uuid genre_id FK
    }

    class listings {
        +uuid listing_id PK
        +uuid book_id FK, UK
        +uuid lender_id FK
        +text availability
        +text? condition
        +timestamp? date_posted
    }

    class loans {
        +uuid loan_id PK
        +uuid listing_id FK
        +uuid lender_id FK
        +uuid borrower_id FK
        +text? status
        +timestamp? date_lended
        +timestamp? due_date
        +boolean? is_overdue
    }

    class reviews {
        +uuid review_id PK
        +uuid loan_id FK, UK
        +uuid reviewer_id
        +uuid reviewee_id
        +integer rating
        +text message
        +timestamp time
    }

    class user_preferences {
        +uuid user_id
        +uuid genre_id FK
    }

    class user_reads {
        +uuid user_id FK
        +uuid book_id FK
    }

    books "1" -- "0..1" isbns : has ISBN
    books "1" -- "0..*" book_genres : categorized by
    genres "1" -- "0..*" book_genres : classifies
    books "1" -- "0..1" listings : offered as
    users "1" -- "0..*" listings : lends
    listings "1" -- "0..*" loans : requested through
    users "1" -- "0..*" loans : lender
    users "1" -- "0..*" loans : borrower
    loans "1" -- "0..1" reviews : receives
    genres "1" -- "0..*" user_preferences : preferred in
    users "1" -- "0..*" user_reads : tracks
    books "1" -- "0..*" user_reads : read by

    users ..> user_preferences : logical user reference
    users ..> reviews : writes as reviewer
    users ..> reviews : receives as reviewee
```

### Legend and relationship notes

- `PK` = primary key, `FK` = declared foreign key, and `UK` = unique key.
- A `?` after a type marks a nullable column.
- Solid associations are foreign keys reported by the generated Supabase
  schema. Dashed dependencies are relationships used by the application but
  not reported as foreign-key constraints in the generated schema.
- `book_genres`, `user_preferences`, and `user_reads` are association tables
  that implement many-to-many relationships.
- `loans.lender_id` and `loans.borrower_id` both reference `users.uid` but have
  different roles.
- `reviews.reviewer_id`, `reviews.reviewee_id`, and
  `user_preferences.user_id` are treated as user identifiers by the backend.

If diagram does not load see: [Supabase Schema](../SRD_images/supabase-ourlibrary-12.8.png)
