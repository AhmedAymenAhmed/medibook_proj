const mongoose = require("mongoose");

const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 3 },
    specialty: { type: String, required: true, trim: true },
    rating: { type: Number, default: 4.8, min: 0, max: 5 },
    exp: { type: Number, required: true, min: 0, max: 70 },
    fee: { type: String, required: true, trim: true },
    photo: { type: String, required: true, trim: true },
    gender: { type: String, enum: ["male", "female"], default: "male", lowercase: true },
    location: { type: String, default: "Alexandria, Egypt", trim: true },
    availability: { type: [String], default: ["today", "tomorrow"] }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Doctor", doctorSchema);
