const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());
const userRoutes = require("./src/routes/userRoutes");
app.use("/api/users", userRoutes);
const vehicleRoutes = require("./src/routes/vehicleRoutes");
app.use("/api/vehicles", vehicleRoutes);
const deviceRoutes = require("./src/routes/deviceRoutes");
app.use("/api/devices", deviceRoutes);
const telemetryRoutes = require("./src/routes/telemetryRoutes");
app.use("/api/telemetry", telemetryRoutes);
const accidentRoutes = require("./src/routes/accidentRoutes");
app.use("/api/accidents", accidentRoutes);
const alertRoutes = require("./src/routes/alertRoutes");
app.use("/api/alerts", alertRoutes);
const mediaRoutes = require("./src/routes/mediaRoutes");
app.use("/api/media", mediaRoutes);
const aiRoutes = require("./src/routes/aiRoutes");
app.use("/api/ai", aiRoutes);
const contactRoutes = require("./src/routes/contactRoutes");
app.use("/api/contacts", contactRoutes);
const reviewRoutes = require("./src/routes/reviewRouter");
app.use("/api/reviews", reviewRoutes);
const dashboardRoutes = require("./src/routes/dashboardRoutes");
app.use("/api/dashboard", dashboardRoutes);



const db = require("./src/db");

db.query("SELECT NOW()")
  .then(res => console.log("DB Connected:", res.rows))
  .catch(err => console.error("DB Error:", err));


// Health Check Route
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Backend is running 🚀",
    time: new Date(),
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Something broke!" });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.originalUrl} not found` });
});

// Start the server
const PORT = 4321;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
