const mongoose = require("mongoose");

const actionLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    entityType: {
      type: String,
      enum: ["JOB", "PROPOSAL", "MESSAGE"],
      required: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
    action: { type: String, required: true }, // e.g. JOB_CREATED, PROPOSAL_SUBMITTED, JOB_HIRED...
    meta: { type: Object, default: {} },
  },
  { timestamps: true },
);

module.exports = mongoose.model("ActionLog", actionLogSchema);
