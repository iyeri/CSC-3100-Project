# Monorepo Structure

```
CSC-3100-Project/
├── docs/                 # Architecture documentation
├── packages/
│   ├── backend/          # Express REST API
│   └── frontend/         # Expo / React Native app
├── package.json          # Workspace root and shared scripts
└── .github/workflows/    # CI (runs `npm run check`)
```

## Packages and Architecture Layers

| Package    | Folder                                           | Architecture layer                          |
| ---------- | ------------------------------------------------ | ------------------------------------------- |
| `frontend` | `src/screens/`, `src/components/`                | React Native Client (UI)                    |
| `frontend` | `src/services/`                                  | React Native Client (calls the backend API) |
| `backend`  | `src/routes/`, `src/middlewares/`                | Receives requests and checks auth           |
| `backend`  | `src/controllers/`, `src/services/loan-rules.ts` | Transaction Calculator                      |
| `backend`  | `src/services/*-service.ts`                      | Service Layer (Supabase queries)            |
