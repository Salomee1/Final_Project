const express = require("express");
const router = express.Router();

const { requireAuth } = require("../middleware/authMiddleware");
const { requireRole } = require("../middleware/roleMiddleware");

const {
  createJob,
  listJobs,
  getJobById,
  listMyPostedJobs,
  hireFreelancer,
  markInProgress,
  submitWork,
  completeJob,
  cancelJob,
  deleteJob,
} = require("../controllers/jobController");

// Public feed
router.get("/", listJobs);
router.get("/:id", getJobById);

// Client/Admin create
router.post("/", requireAuth, requireRole("CLIENT", "ADMIN"), createJob);

// Client history (posted jobs)
router.get(
  "/me/posted",
  requireAuth,
  requireRole("CLIENT", "ADMIN"),
  listMyPostedJobs,
);

// Hire
router.patch(
  "/:jobId/hire/:proposalId",
  requireAuth,
  requireRole("CLIENT", "ADMIN"),
  hireFreelancer,
);

// Progress
router.patch(
  "/:jobId/progress/in-progress",
  requireAuth,
  requireRole("FREELANCER", "ADMIN"),
  markInProgress,
);
router.patch(
  "/:jobId/progress/submit",
  requireAuth,
  requireRole("FREELANCER", "ADMIN"),
  submitWork,
);

// Completion/cancel
router.patch(
  "/:jobId/complete",
  requireAuth,
  requireRole("CLIENT", "ADMIN"),
  completeJob,
);
router.patch(
  "/:jobId/cancel",
  requireAuth,
  requireRole("CLIENT", "ADMIN"),
  cancelJob,
);

// Delete job
router.delete(
  "/:jobId",
  requireAuth,
  requireRole("CLIENT", "ADMIN"),
  deleteJob,
);

module.exports = router;
