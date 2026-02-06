const express = require("express");
const router = express.Router();

const { requireAuth } = require("../middleware/authMiddleware");
const {
  listMessagesForJob,
  sendMessageToJob,
} = require("../controllers/messageController");

router.get("/jobs/:jobId", requireAuth, listMessagesForJob);
router.post("/jobs/:jobId", requireAuth, sendMessageToJob);

module.exports = router;
