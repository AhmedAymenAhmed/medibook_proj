require("dotenv").config();
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const Doctor = require("./models/Doctor");
const Appointment = require("./models/Appointment");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/medibook";

app.use(cors());
app.use(express.json());

// Serve frontend static files directly on http://localhost:5000
const frontendPath = path.join(__dirname, "..", "frontend");
app.use(express.static(frontendPath));
app.use("/pages", express.static(path.join(frontendPath, "pages")));
app.get("/", (req, res) => res.redirect("/pages/index.html"));

// ==================== HELPERS ====================

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const DOCTOR_FIELDS = ["name", "specialty", "rating", "exp", "fee", "photo", "gender", "location", "availability"];
const pick = (obj, keys) =>
  keys.reduce((out, k) => (obj && obj[k] !== undefined ? { ...out, [k]: obj[k] } : out), {});
const validationMessage = (err) =>
  err.name === "ValidationError"
    ? Object.values(err.errors).map((e) => e.message).join(", ")
    : err.message;

// ==================== DOCTORS ROUTES ====================

// GET /api/doctors?specialty=&gender=&availability=&search=&location=&minRating=&exp=
app.get("/api/doctors", async (req, res) => {
  try {
    const { specialty, gender, availability, search, location, minRating, exp } = req.query;
    const filter = {};
    const and = [];

    // specialty may be one value or a comma list (Cardiology,Pediatrics)
    if (specialty && specialty !== "all") {
      const list = specialty.split(",").map((x) => x.trim()).filter(Boolean);
      // "Cardiology" and "Cardiologist" share the same first 5 letters
      and.push({ $or: list.map((x) => ({ specialty: { $regex: escapeRegex(x.slice(0, 5)), $options: "i" } })) });
    }
    if (gender && gender !== "all") filter.gender = gender.toLowerCase();
    if (availability && availability !== "all") filter.availability = availability.toLowerCase();
    if (location) filter.location = { $regex: escapeRegex(location), $options: "i" };
    if (minRating && !Number.isNaN(Number(minRating))) filter.rating = { $gte: Number(minRating) };
    if (exp) {
      const ranges = { "1-5": { $lte: 5 }, "5-10": { $gte: 5, $lte: 10 }, "10+": { $gte: 10 } };
      const list = exp.split(",").map((x) => ranges[x.trim()]).filter(Boolean);
      if (list.length) and.push({ $or: list.map((r) => ({ exp: r })) });
    }
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: "i" };
      and.push({ $or: [{ name: rx }, { specialty: rx }] });
    }
    if (and.length) filter.$and = and;

    const doctors = await Doctor.find(filter).sort({ createdAt: 1, name: 1 });
    res.json(doctors);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch doctors", error: err.message });
  }
});

// GET /api/doctors/:id
app.get("/api/doctors/:id", async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid doctor ID format" });
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });
    res.json(doctor);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch doctor", error: err.message });
  }
});

// POST /api/doctors
app.post("/api/doctors", async (req, res) => {
  try {
    const doctor = await Doctor.create(pick(req.body, DOCTOR_FIELDS));
    res.status(201).json(doctor);
  } catch (err) {
    res.status(400).json({ message: validationMessage(err) });
  }
});

// PUT /api/doctors/:id
app.put("/api/doctors/:id", async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid doctor ID format" });
  try {
    const updated = await Doctor.findByIdAndUpdate(req.params.id, pick(req.body, DOCTOR_FIELDS), {
      new: true,
      runValidators: true
    });
    if (!updated) return res.status(404).json({ message: "Doctor not found" });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: validationMessage(err) });
  }
});

// DELETE /api/doctors/:id
app.delete("/api/doctors/:id", async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid doctor ID format" });
  try {
    const deleted = await Doctor.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Doctor not found" });
    res.json({ message: "Doctor deleted successfully", deletedId: deleted._id });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete doctor", error: err.message });
  }
});

// ==================== APPOINTMENTS ROUTES ====================

const ACTIVE = ["Pending", "Confirmed"];

// GET /api/appointments?status=&doctorId=
app.get("/api/appointments", async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.doctorId) {
      if (!isValidId(req.query.doctorId)) return res.status(400).json({ message: "Invalid doctor ID format" });
      filter.doctorId = req.query.doctorId;
    }
    res.json(await Appointment.find(filter).sort({ createdAt: -1 }));
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch appointments", error: err.message });
  }
});

// POST /api/appointments  (visitor books an appointment)
app.post("/api/appointments", async (req, res) => {
  const { doctorId, patientName, patientEmail, patientPhone, date, time } = req.body || {};
  if (!doctorId || !patientName || !patientEmail || !date || !time) {
    return res.status(400).json({ message: "doctorId, patientName, patientEmail, date and time are required" });
  }
  if (!isValidId(doctorId)) return res.status(400).json({ message: "Invalid doctor ID format" });

  try {
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });

    const taken = await Appointment.findOne({ doctorId, date, time, status: { $in: ACTIVE } });
    if (taken) return res.status(409).json({ message: "This time slot is already booked. Please choose another one." });

    const appointment = await Appointment.create({
      doctorId: doctor._id,
      doctor: doctor.name,
      specialty: doctor.specialty,
      fee: doctor.fee,
      patientName,
      patientEmail,
      patientPhone,
      date,
      time
    });
    res.status(201).json(appointment);
  } catch (err) {
    res.status(400).json({ message: validationMessage(err) });
  }
});

// PUT /api/appointments/:id  (reschedule or change status)
app.put("/api/appointments/:id", async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid appointment ID format" });
  try {
    const current = await Appointment.findById(req.params.id);
    if (!current) return res.status(404).json({ message: "Appointment not found" });

    const changes = pick(req.body, ["date", "time", "status"]);
    const next = { ...current.toObject(), ...changes };
    if (ACTIVE.includes(next.status) && (changes.date || changes.time)) {
      const clash = await Appointment.findOne({
        _id: { $ne: current._id },
        doctorId: current.doctorId,
        date: next.date,
        time: next.time,
        status: { $in: ACTIVE }
      });
      if (clash) return res.status(409).json({ message: "This time slot is already booked." });
    }

    Object.assign(current, changes);
    await current.save();
    res.json(current);
  } catch (err) {
    res.status(400).json({ message: validationMessage(err) });
  }
});

// DELETE /api/appointments/:id
app.delete("/api/appointments/:id", async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid appointment ID format" });
  try {
    const deleted = await Appointment.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Appointment not found" });
    res.json({ message: "Appointment deleted successfully", deletedId: deleted._id });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete appointment", error: err.message });
  }
});

// Unknown API routes -> JSON 404
app.use("/api", (req, res) => res.status(404).json({ message: "API route not found" }));

// Malformed JSON body -> 400
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON body" });
  next(err);
});

// Connect to MongoDB first, then start the server
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });