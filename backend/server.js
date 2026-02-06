const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const jobRoutes = require("./src/routes/jobRoutes");
const proposalRoutes = require("./src/routes/proposalRoutes");

dotenv.config();

const connectDB = require("./src/config/db");
connectDB();

const app = express();

// middleware
app.use(helmet());
app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: ["http://localhost:3000", "http://localhost:3001"],
    credentials: true,
  }),
);
// rate limit only for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
});
app.use("/api/auth", authLimiter);

// health check
app.get("/", (req, res) => res.send("API running"));

// ✅ ROUTES (IMPORTANT)
app.use("/api/auth", require("./src/routes/authRoutes"));
app.use("/api/jobs", require("./src/routes/jobRoutes"));
app.use("/api/proposals", require("./src/routes/proposalRoutes"));
app.use("/api/notifications", require("./src/routes/notificationRoutes"));
app.use("/api/notifications", require("./src/routes/notificationRoutes"));
app.use("/api/messages", require("./src/routes/messageRoutes"));
app.use("/api/jobs", jobRoutes);
app.use("/api/proposals", proposalRoutes);
// fallback 404 (helps debugging)
app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
