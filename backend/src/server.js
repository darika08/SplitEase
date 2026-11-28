
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const { connectDatabase } = require("./config/database");

const authRoutes = require("./routes/authRoutes");
const groupRoutes = require("./routes/groupRoutes");
const financeRoutes = require("./routes/financeRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Home API
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to SplitEase API!",
    status: "Running"
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "SplitEase backend is working!"
  });
});

// Authentication APIs
app.use("/api/auth", authRoutes);

// Groups APIs
app.use("/api/groups", groupRoutes);
app.use("/api", financeRoutes);

// Server configuration
const PORT = process.env.PORT || 5000;

// Start server
async function startServer() {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      console.log("--------------------------------");
      console.log("       SPLITEASE BACKEND");
      console.log("--------------------------------");
      console.log(`Server running: http://localhost:${PORT}`);
      console.log("Database: Connected");
      console.log("Authentication: Ready");
      console.log("Groups API: Ready");
      console.log("--------------------------------");
    });

  } catch (error) {
    console.error("Server startup failed:", error);
  }
}

startServer();
