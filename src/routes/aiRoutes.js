const express = require("express");
const router = express.Router();
const aiController = require("../controllers/aiController");

router.get("/", aiController.getAllPredictions);
router.post("/", aiController.createPrediction);
router.post("/predict-risk", aiController.predictRisk);
router.delete("/:id", aiController.deletePrediction);

module.exports = router;
