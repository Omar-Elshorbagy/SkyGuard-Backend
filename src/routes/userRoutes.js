const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { authenticateToken } = require("../middleware/authMiddleware");

router.get("/", userController.getAllUsers);
router.post("/", userController.createUser);
router.post("/login", userController.login);
router.delete("/:id", userController.deleteUser);

// Protected routes (require authentication)
router.get("/profile", authenticateToken, userController.getProfile);
router.put("/profile", authenticateToken, userController.updateProfile);
router.post("/change-password", authenticateToken, userController.changePassword);
router.put("/:id", authenticateToken, userController.updateUserByAdmin);

module.exports = router;

