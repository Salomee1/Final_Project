const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },

    budgetType: { type: String, enum: ["FIXED", "HOURLY"], default: "FIXED" },
    budgetAmount: { type: Number, required: true, min: 1 },

    // ✅ progress-aware statuses
    status: {
      type: String,
      enum: [
        "OPEN",
        "HIRED",
        "IN_PROGRESS",
        "SUBMITTED",
        "COMPLETED",
        "CANCELLED",
      ],
      default: "OPEN",
    },

    hiredFreelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // optional: freelancer can submit a short delivery note/link
    deliveryNote: { type: String, default: "" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Job", jobSchema);
