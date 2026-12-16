const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
    doctor: { type: String, required: true, trim: true },
    specialty: { type: String, required: true, trim: true },
    patientName: { type: String, required: true, trim: true, minlength: 3 },
    patientEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Invalid email address"]
    },
    patientPhone: { type: String, trim: true, default: "" },
    date: { type: String, required: true, trim: true, match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"] },
    time: { type: String, required: true, trim: true, match: [/^\d{2}:\d{2}$/, "Time must be HH:MM"] },
    fee: { type: String, required: true },
    hospital: { type: String, default: "Alexandria Medical Center" },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Completed", "Cancelled"],
      default: "Pending"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Appointment", appointmentSchema);
