const express = require("express");
const router = express.Router();

const { authenticateToken } = require("../middleware/authMiddleware");
const dashboardController = require("../controllers/dashboardController");

// All dashboard routes require authentication
router.get("/overview", authenticateToken, dashboardController.getOverview);
router.get(
  "/vehicles/latest-locations",
  authenticateToken,
  dashboardController.getLatestVehicleLocations,
);

router.get("/alerts", authenticateToken, dashboardController.getUserAlerts);
router.post("/alerts/:id/ack", authenticateToken, dashboardController.ackAlert);

router.get("/accidents", authenticateToken, dashboardController.getAccidents);
router.get("/accidents/:id", authenticateToken, dashboardController.getAccidentById);
router.patch(
  "/accidents/:id/status",
  authenticateToken,
  dashboardController.updateAccidentStatus,
);

module.exports = router;

