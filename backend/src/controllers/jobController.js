const Job = require("../models/Job");
const Proposal = require("../models/Proposal");
const Notification = require("../models/Notification");
const ActionLog = require("../models/ActionLog");

// CLIENT creates a job
exports.createJob = async (req, res) => {
  try {
    const { title, description, budgetType, budgetAmount } = req.body;

    if (!title || !description || budgetAmount == null) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const job = await Job.create({
      clientId: req.user._id,
      title,
      description,
      budgetType: budgetType || "FIXED",
      budgetAmount,
    });

    await ActionLog.create({
      actorId: req.user._id,
      entityType: "JOB",
      entityId: job._id,
      action: "JOB_CREATED",
      meta: { title: job.title },
    });

    res.status(201).json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUBLIC list jobs (feed) - optionally filter OPEN only via query
exports.listJobs = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const jobs = await Job.find(filter)
      .sort({ createdAt: -1 })
      .populate("clientId", "name email role");

    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getJobById = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate(
      "clientId",
      "name email role",
    );
    if (!job) return res.status(404).json({ message: "Job not found" });
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// CLIENT: posted jobs history
exports.listMyPostedJobs = async (req, res) => {
  try {
    const filter = { clientId: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const jobs = await Job.find(filter).sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// CLIENT hires freelancer by accepting proposal
exports.hireFreelancer = async (req, res) => {
  try {
    const { jobId, proposalId } = req.params;

    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });

    const isOwner = job.clientId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "ADMIN";
    if (!isOwner && !isAdmin)
      return res.status(403).json({ message: "Forbidden" });

    if (job.status !== "OPEN")
      return res.status(400).json({ message: "Job is not OPEN" });

    const proposal = await Proposal.findById(proposalId);
    if (!proposal)
      return res.status(404).json({ message: "Proposal not found" });
    if (proposal.jobId.toString() !== jobId) {
      return res
        .status(400)
        .json({ message: "Proposal does not belong to this job" });
    }
    if (proposal.status !== "SUBMITTED") {
      return res.status(400).json({ message: "Proposal is not SUBMITTED" });
    }

    proposal.status = "ACCEPTED";
    await proposal.save();

    await Proposal.updateMany(
      { jobId, _id: { $ne: proposalId }, status: "SUBMITTED" },
      { $set: { status: "REJECTED" } },
    );

    job.status = "HIRED";
    job.hiredFreelancerId = proposal.freelancerId;
    await job.save();

    await ActionLog.create({
      actorId: req.user._id,
      entityType: "JOB",
      entityId: job._id,
      action: "JOB_HIRED",
      meta: { proposalId: proposal._id, freelancerId: proposal.freelancerId },
    });

    await Notification.create({
      userId: proposal.freelancerId,
      type: "PROPOSAL_ACCEPTED",
      message: `Your proposal was accepted for job: ${job.title}`,
    });

    res.json({ message: "Freelancer hired", job, acceptedProposal: proposal });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// FREELANCER sets job IN_PROGRESS (only hired freelancer)
exports.markInProgress = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });

    const isHired =
      job.hiredFreelancerId &&
      job.hiredFreelancerId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "ADMIN";
    if (!isHired && !isAdmin)
      return res.status(403).json({ message: "Forbidden" });

    if (!["HIRED", "IN_PROGRESS"].includes(job.status)) {
      return res
        .status(400)
        .json({ message: "Job must be HIRED to start progress" });
    }

    job.status = "IN_PROGRESS";
    await job.save();

    await ActionLog.create({
      actorId: req.user._id,
      entityType: "JOB",
      entityId: job._id,
      action: "JOB_IN_PROGRESS",
    });

    await Notification.create({
      userId: job.clientId,
      type: "JOB_IN_PROGRESS",
      message: `Work started on job: ${job.title}`,
    });

    res.json({ message: "Job marked IN_PROGRESS", job });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// FREELANCER submits work (job SUBMITTED) with deliveryNote
exports.submitWork = async (req, res) => {
  try {
    const { deliveryNote } = req.body;

    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });

    const isHired =
      job.hiredFreelancerId &&
      job.hiredFreelancerId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "ADMIN";
    if (!isHired && !isAdmin)
      return res.status(403).json({ message: "Forbidden" });

    if (!["IN_PROGRESS", "HIRED"].includes(job.status)) {
      return res
        .status(400)
        .json({ message: "Job must be IN_PROGRESS to submit work" });
    }

    job.status = "SUBMITTED";
    job.deliveryNote = deliveryNote || job.deliveryNote;
    await job.save();

    await ActionLog.create({
      actorId: req.user._id,
      entityType: "JOB",
      entityId: job._id,
      action: "JOB_SUBMITTED",
      meta: { deliveryNote: job.deliveryNote },
    });

    await Notification.create({
      userId: job.clientId,
      type: "JOB_SUBMITTED",
      message: `Work submitted for job: ${job.title}`,
    });

    res.json({ message: "Work submitted", job });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// CLIENT completes job (must be SUBMITTED)
exports.completeJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });

    const isOwner = job.clientId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "ADMIN";
    if (!isOwner && !isAdmin)
      return res.status(403).json({ message: "Forbidden" });

    if (job.status !== "SUBMITTED") {
      return res
        .status(400)
        .json({ message: "Job must be SUBMITTED before completion" });
    }

    job.status = "COMPLETED";
    await job.save();

    await ActionLog.create({
      actorId: req.user._id,
      entityType: "JOB",
      entityId: job._id,
      action: "JOB_COMPLETED",
    });

    if (job.hiredFreelancerId) {
      await Notification.create({
        userId: job.hiredFreelancerId,
        type: "JOB_COMPLETED",
        message: `Client marked job completed: ${job.title}`,
      });
    }

    res.json({ message: "Job completed", job });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// CLIENT cancels job (cannot cancel if COMPLETED)
exports.cancelJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });

    const isOwner = job.clientId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "ADMIN";
    if (!isOwner && !isAdmin)
      return res.status(403).json({ message: "Forbidden" });

    if (job.status === "COMPLETED")
      return res.status(400).json({ message: "Cannot cancel a completed job" });

    job.status = "CANCELLED";
    await job.save();

    await ActionLog.create({
      actorId: req.user._id,
      entityType: "JOB",
      entityId: job._id,
      action: "JOB_CANCELLED",
    });

    res.json({ message: "Job cancelled", job });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE job post (only owner/admin)
// ✅ allow delete if OPEN or CANCELLED; if HIRED+ then block (safety)
exports.deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });

    const isOwner = job.clientId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "ADMIN";
    if (!isOwner && !isAdmin)
      return res.status(403).json({ message: "Forbidden" });

    if (!["OPEN", "CANCELLED"].includes(job.status)) {
      return res
        .status(400)
        .json({ message: "Only OPEN or CANCELLED jobs can be deleted" });
    }

    // delete related proposals too
    await Proposal.deleteMany({ jobId: job._id });
    await Job.deleteOne({ _id: job._id });

    await ActionLog.create({
      actorId: req.user._id,
      entityType: "JOB",
      entityId: job._id,
      action: "JOB_DELETED",
    });

    res.json({ message: "Job deleted (and related proposals deleted)" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
