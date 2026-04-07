const express = require("express");

const {
  getUserBlueprint,
  getManagedUsers,
  createUser,
  deleteManagedUser,
} = require("../controllers/userController");
const { authenticateToken } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/blueprint", getUserBlueprint);
router.get(
  "/",
  authenticateToken,
  authorizeRoles("principal", "hod", "professor"),
  getManagedUsers
);
router.post(
  "/create",
  authenticateToken,
  authorizeRoles("principal", "hod", "professor"),
  createUser
);
router.delete(
  "/:userId",
  authenticateToken,
  authorizeRoles("principal", "hod", "professor"),
  deleteManagedUser
);

module.exports = router;
