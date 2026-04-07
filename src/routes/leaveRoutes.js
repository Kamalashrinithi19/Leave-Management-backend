const express = require("express");

const {
  applyLeave,
  getMyLeaves,
  getPendingLeaves,
  actOnLeave,
} = require("../controllers/leaveController");
const { authenticateToken } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authenticateToken);

router.post("/apply", applyLeave);
router.get("/my", getMyLeaves);
router.get("/pending", getPendingLeaves);
router.put("/action", actOnLeave);

module.exports = router;
