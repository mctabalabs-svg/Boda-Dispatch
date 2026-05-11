require("dotenv").config();

const express = require("express");
const cors = require("cors");

const webhookRoutes = require("./routes/webhook");
const deliveriesRoutes = require("./routes/deliveries");
const statsRoutes = require("./routes/stats");
const whatsappService = require("./services/whatsappService");

const app = express();

// Middleware
app.use(cors());

// IMPORTANT:
// Needed for Meta HMAC signature verification
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString("utf8");
    },
  })
);

// Routes
app.use("/webhook", webhookRoutes);

app.use("/api/deliveries", deliveriesRoutes);

app.use("/api/stats", statsRoutes);
// app.use("/messages", whatsappService);


// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);

  res.status(500).json({
    error: "Internal server error",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});