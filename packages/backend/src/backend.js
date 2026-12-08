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
app.use(cors()); // FOR BROWSER TESTING; REMOVE THIS LINE IN PRODUCTION!!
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

const port = process.env.PORT || 8000;
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
