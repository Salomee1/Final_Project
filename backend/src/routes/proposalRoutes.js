const express = require("express");
const router = express.Router();

const { requireAuth } = require("../middleware/authMiddleware");
const { requireRole } = require("../middleware/roleMiddleware");

const {
  submitProposal,
  listProposalsForJob,
  listMyProposals,
  withdrawProposal,
  deleteProposal,
} = require("../controllers/proposalController");

// freelancer submits to job
router.post(
  "/jobs/:jobId",
  requireAuth,
  requireRole("FREELANCER", "ADMIN"),
  submitProposal,
);

// client views proposals for their job
router.get(
  "/jobs/:jobId",
  requireAuth,
  requireRole("CLIENT", "ADMIN"),
  listProposalsForJob,
);

// freelancer proposal history (applied jobs)
router.get(
  "/me",
  requireAuth,
  requireRole("FREELANCER", "ADMIN"),
  listMyProposals,
);

// withdraw + delete
router.patch(
  "/:id/withdraw",
  requireAuth,
  requireRole("FREELANCER", "ADMIN"),
  withdrawProposal,
);
router.delete(
  "/:id",
  requireAuth,
  requireRole("FREELANCER", "ADMIN"),
  deleteProposal,
);

module.exports = router;
