const mongoose = require("mongoose");

const proposalSchema = new mongoose.Schema(
  {
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    coverLetter: { type: String, required: true, trim: true },
    bidAmount: { type: Number, required: true, min: 1 },
    estimatedDays: { type: Number, required: true, min: 1 },

    status: {
      type: String,
      enum: ["SUBMITTED", "WITHDRAWN", "ACCEPTED", "REJECTED"],
      default: "SUBMITTED",
    },
  },
  { timestamps: true },
);

// prevent same freelancer submitting multiple proposals to same job
proposalSchema.index({ jobId: 1, freelancerId: 1 }, { unique: true });

module.exports = mongoose.model("Proposal", proposalSchema);
