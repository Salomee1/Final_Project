const express = require("express");
const router = express.Router();

const { requireAuth } = require("../middleware/authMiddleware");
const {
  getMyNotifications,
  getUnreadCount,
  markAsRead,
} = require("../controllers/notificationController");

router.get("/unread-count", requireAuth, getUnreadCount);
router.get("/", requireAuth, getMyNotifications);
router.patch("/:id/read", requireAuth, markAsRead);

module.exports = router;
