// backend.js
import express from "express";
import authRoutes from "./routes/auth-routes.js";
import bookRoutes from "./routes/books-routes.js";
import genreRoutes from "./routes/genres-routes.js";
import listingRoutes from "./routes/listings-routes.js";
import loanRoutes from "./routes/loans-routes.js";
import reviewRoutes from "./routes/reviews-routes.js";
import userRoutes from "./routes/users-routes.js";
import { attachAuthContext } from "./middlewares/authentication.js";

import cors from "cors";

// Initialize express web application.
const app = express();
const port = process.env.PORT || 8000;

// Let the Expo web app (served by Metro on port 8081) call this API from the
// browser. Phones and simulators don't need this; browsers do. Add other
// origins with CORS_ORIGINS, comma-separated, e.g.
// CORS_ORIGINS=http://localhost:8081,http://192.168.1.20:8081
const allowedOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:8081")
  .split(",")
  .map((origin) => origin.trim());
app.use(cors({ origin: allowedOrigins }));

app.use(express.json()); // Allow express to parse JSON data.
app.use(attachAuthContext); // Attach authentication context to each request.

// Root path.
app.get("/", (req, res) => {
  res.send("This is the root path/endpoint.");
});

app.use("/auth", authRoutes);
app.use("/books", bookRoutes);
app.use("/genres", genreRoutes);
app.use("/listings", listingRoutes);
app.use("/loans", loanRoutes);
app.use("/reviews", reviewRoutes);
app.use("/users", userRoutes);

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
