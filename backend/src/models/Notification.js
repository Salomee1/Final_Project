const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: [
        "PROPOSAL_SUBMITTED",
        "PROPOSAL_ACCEPTED",
        "PROPOSAL_REJECTED",
        "JOB_IN_PROGRESS",
        "JOB_SUBMITTED",
        "JOB_COMPLETED",
        "NEW_MESSAGE",
      ],
      required: true,
    },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Notification", notificationSchema);
