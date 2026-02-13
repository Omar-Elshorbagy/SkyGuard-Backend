const express = require("express");
const router = express.Router();
const accidentController = require("../controllers/accidentController");

router.get("/", accidentController.getAllAccidents);
router.post("/", accidentController.createAccident);
router.delete("/:id", accidentController.deleteAccident);

module.exports = router;
