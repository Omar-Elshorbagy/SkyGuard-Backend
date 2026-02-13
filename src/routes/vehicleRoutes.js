const express = require("express");
const router = express.Router();
const vehicleController = require("../controllers/vehicleController");

router.get("/", vehicleController.getAllVehicles);
router.post("/", vehicleController.createVehicle);
router.delete("/:id", vehicleController.deleteVehicle);

module.exports = router;
