const Proposal = require("../models/Proposal");
const Job = require("../models/Job");
const Notification = require("../models/Notification");
const ActionLog = require("../models/ActionLog");

// FREELANCER submits proposal to OPEN job
exports.submitProposal = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { coverLetter, bidAmount, estimatedDays } = req.body;

    if (!coverLetter || bidAmount == null || estimatedDays == null) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (job.status !== "OPEN")
      return res.status(400).json({ message: "Job is not open for proposals" });

    const proposal = await Proposal.create({
      jobId,
      freelancerId: req.user._id,
      coverLetter,
      bidAmount,
      estimatedDays,
    });

    await ActionLog.create({
      actorId: req.user._id,
      entityType: "PROPOSAL",
      entityId: proposal._id,
      action: "PROPOSAL_SUBMITTED",
      meta: { jobId: job._id },
    });

    await Notification.create({
      userId: job.clientId,
      type: "PROPOSAL_SUBMITTED",
      message: `New proposal received for job: ${job.title}`,
    });

    res.status(201).json(proposal);
  } catch (err) {
    if (err.code === 11000) {
      return res
        .status(400)
        .json({ message: "You already submitted a proposal for this job" });
    }
    res.status(500).json({ message: err.message });
  }
};

// CLIENT views proposals for their own job
exports.listProposalsForJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });

    const isOwner = job.clientId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "ADMIN";
    if (!isOwner && !isAdmin)
      return res.status(403).json({ message: "Forbidden" });

    const proposals = await Proposal.find({ jobId })
      .sort({ createdAt: -1 })
      .populate("freelancerId", "name email role");

    res.json(proposals);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// FREELANCER: list my proposals (applied jobs history)
exports.listMyProposals = async (req, res) => {
  try {
    const items = await Proposal.find({ freelancerId: req.user._id })
      .sort({ createdAt: -1 })
      .populate("jobId");
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// FREELANCER withdraws proposal
exports.withdrawProposal = async (req, res) => {
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal)
      return res.status(404).json({ message: "Proposal not found" });

    const isOwner =
      proposal.freelancerId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "ADMIN";
    if (!isOwner && !isAdmin)
      return res.status(403).json({ message: "Forbidden" });

    if (proposal.status === "ACCEPTED") {
      return res
        .status(400)
        .json({ message: "Cannot withdraw an accepted proposal" });
    }

    proposal.status = "WITHDRAWN";
    await proposal.save();

    await ActionLog.create({
      actorId: req.user._id,
      entityType: "PROPOSAL",
      entityId: proposal._id,
      action: "PROPOSAL_WITHDRAWN",
      meta: { jobId: proposal.jobId },
    });

    res.json(proposal);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE proposal (application deletion) - owner/admin, only if NOT accepted
exports.deleteProposal = async (req, res) => {
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal)
      return res.status(404).json({ message: "Proposal not found" });

    const isOwner =
      proposal.freelancerId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "ADMIN";
    if (!isOwner && !isAdmin)
      return res.status(403).json({ message: "Forbidden" });

    if (proposal.status === "ACCEPTED") {
      return res
        .status(400)
        .json({ message: "Cannot delete an accepted proposal" });
    }

    await Proposal.deleteOne({ _id: proposal._id });

    await ActionLog.create({
      actorId: req.user._id,
      entityType: "PROPOSAL",
      entityId: proposal._id,
      action: "PROPOSAL_DELETED",
      meta: { jobId: proposal.jobId },
    });

    res.json({ message: "Proposal deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
