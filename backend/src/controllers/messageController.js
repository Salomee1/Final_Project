const Message = require("../models/Message");
const Job = require("../models/Job");
const Notification = require("../models/Notification");
const ActionLog = require("../models/ActionLog");

const canAccessJobChat = (job, user) => {
  const isAdmin = user.role === "ADMIN";
  const isClient = job.clientId.toString() === user._id.toString();
  const isHired =
    job.hiredFreelancerId &&
    job.hiredFreelancerId.toString() === user._id.toString();
  return isAdmin || isClient || isHired;
};

exports.listMessagesForJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (!canAccessJobChat(job, req.user))
      return res.status(403).json({ message: "Forbidden" });

    const msgs = await Message.find({ jobId: job._id })
      .sort({ createdAt: 1 })
      .populate("senderId", "name role");
    res.json(msgs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.sendMessageToJob = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text)
      return res.status(400).json({ message: "Message text required" });

    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (!canAccessJobChat(job, req.user))
      return res.status(403).json({ message: "Forbidden" });

    const msg = await Message.create({
      jobId: job._id,
      senderId: req.user._id,
      text,
    });

    await ActionLog.create({
      actorId: req.user._id,
      entityType: "MESSAGE",
      entityId: msg._id,
      action: "MESSAGE_SENT",
      meta: { jobId: job._id },
    });

    // notify the other party (simple)
    const otherUserId =
      job.clientId.toString() === req.user._id.toString()
        ? job.hiredFreelancerId
        : job.clientId;

    if (otherUserId) {
      await Notification.create({
        userId: otherUserId,
        type: "NEW_MESSAGE",
        message: `New message on job: ${job.title}`,
      });
    }

    res.status(201).json(msg);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
