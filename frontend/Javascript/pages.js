/* MediBook — page logic. Every list/detail/form below talks to the Express API with fetch(). */
(function () {
  const { esc, api, link, formatDate, formatTime, openModal } = window.MB;
  const file = location.pathname.split("/").pop() || "index.html";
  const params = new URLSearchParams(location.search);
  const PHOTO_DIR = "../assets/doctors/";

  const availabilityLabel = (d) => {
    const a = d.availability || [];
    if (a.includes("today")) return "Available";
    if (a.includes("tomorrow")) return "Tomorrow";
    return "Unavailable";
  };
  const shortLocation = (d) => (d.location || "").split(",")[0];

  /* ================= 1. LANDING: top doctors ================= */
  async function initLanding() {
    const list = document.getElementById("top-doctors-list");
    if (!list) return;
    try {
      const doctors = await api("/api/doctors");
      if (!doctors.length) {
        list.innerHTML = '<p class="state">No doctors available yet.</p>';
        return;
      }
      list.innerHTML = doctors
        .slice(0, 4)
        .map(
          (d) =>
            '<article><img src="' + PHOTO_DIR + esc(d.photo) + '" alt="' + esc(d.name) + '" loading="lazy">' +
            "<h3>" + esc(d.name) + "</h3>" +
            '<p class="spec">' + esc(d.specialty) + "</p>" +
            "<p>" + esc(d.exp) + " years experience · Rating " + esc(d.rating) + "</p>" +
            '<a href="' + link("doctor-profile.html?id=" + d._id) + '">Book Appointment</a></article>'
        )
        .join("");
    } catch (e) {
      list.innerHTML = '<p class="state">Unable to load doctors. ' + esc(e.message) + "</p>";
    }
  }

  /* ================= 2. FIND A DOCTOR: listing ================= */
  function initFind() {
    const list = document.getElementById("doctors-list");
    if (!list) return;
    const searchForm = document.getElementById("search-form");
    const filtersForm = document.getElementById("filters-form");
    const pager = document.querySelector("nav[aria-label='Pagination']");
    const nameInput = searchForm.elements.doctor;
    const specialtySelect = searchForm.elements.specialty;
    const locationInput = searchForm.elements.location;
    const PAGE_SIZE = 6;
    let doctors = [];
    let currentPage = 1;
    let seq = 0;

    // values coming from the landing-page search form
    if (params.has("doctor")) nameInput.value = params.get("doctor");
    if (params.has("location")) locationInput.value = params.get("location");
    const wanted = params.get("specialty");
    if (wanted && !/^(any|all)/i.test(wanted)) {
      let opt = Array.from(specialtySelect.options).find((o) => o.text === wanted);
      if (!opt) {
        opt = new Option(wanted, wanted);
        specialtySelect.add(opt);
      }
      specialtySelect.value = opt.value;
    }

    function checked(name) {
      return Array.from(filtersForm.querySelectorAll("input[name='" + name + "']:checked")).map((i) => i.value);
    }

    function buildQuery() {
      const q = new URLSearchParams();
      const name = nameInput.value.trim();
      const loc = locationInput.value.trim();
      const specs = checked("specialty");
      if (specialtySelect.value && !/^(any|all)/i.test(specialtySelect.value)) specs.push(specialtySelect.value);
      if (name) q.set("search", name);
      if (loc) q.set("location", loc);
      if (specs.length) q.set("specialty", specs.join(","));
      const exp = checked("experience");
      if (exp.length) q.set("exp", exp.join(","));
      const gender = checked("gender")[0];
      if (gender) q.set("gender", gender);
      const rating = checked("rating")[0];
      if (rating) q.set("minRating", rating);
      const avail = checked("availability")[0];
      if (avail) q.set("availability", avail);
      return q.toString();
    }

    function card(d) {
      const id = encodeURIComponent(d._id);
      return (
        "<article>" +
        '<img src="' + PHOTO_DIR + esc(d.photo) + '" alt="' + esc(d.name) + '" width="130">' +
        "<h3>" + esc(d.name) + "</h3><p>" + esc(d.specialty) + "</p>" +
        "<p>Rating: " + esc(d.rating) + " | " + esc(d.exp) + " years experience</p>" +
        "<p>" + esc(shortLocation(d)) + "</p><p>Consultation: " + esc(d.fee) + "</p>" +
        "<p><strong>" + esc(availabilityLabel(d)) + "</strong></p>" +
        '<a href="' + link("doctor-profile.html?id=" + id) + '">View Profile</a> | ' +
        '<a href="' + link("doctor-profile.html?id=" + id + "#booking") + '">Book Appointment</a>' +
        "</article>"
      );
    }

    function render() {
      const pages = Math.max(1, Math.ceil(doctors.length / PAGE_SIZE));
      if (currentPage > pages) currentPage = pages;
      if (!doctors.length) {
        list.innerHTML = '<p class="state">No doctors match your search.</p>';
      } else {
        list.innerHTML = doctors.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map(card).join("");
      }
      pager.hidden = pages <= 1;
      let html = '<a href="#" data-p="prev">&laquo; Previous</a>';
      for (let i = 1; i <= pages; i++) {
        html += ' | <a href="#" data-p="' + i + '"' + (i === currentPage ? ' style="background:var(--primary);color:var(--on-primary)" aria-current="page"' : "") + ">" + i + "</a>";
      }
      pager.innerHTML = html + ' | <a href="#" data-p="next">Next &raquo;</a>';
    }

    pager.addEventListener("click", (e) => {
      const a = e.target.closest("a[data-p]");
      if (!a) return;
      e.preventDefault();
      const p = a.dataset.p;
      const pages = Math.max(1, Math.ceil(doctors.length / PAGE_SIZE));
      currentPage = p === "prev" ? Math.max(1, currentPage - 1) : p === "next" ? Math.min(pages, currentPage + 1) : Number(p);
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    async function load() {
      const mine = ++seq;
      list.innerHTML = '<p class="state">Loading doctors…</p>';
      try {
        const result = await api("/api/doctors?" + buildQuery());
        if (mine !== seq) return; // a newer request is in flight
        doctors = result;
        currentPage = 1;
        render();
      } catch (e) {
        if (mine !== seq) return;
        pager.hidden = true;
        list.innerHTML = '<p class="state">Unable to load doctors. ' + esc(e.message) + "</p>";
      }
    }

    let timer;
    const debounced = () => {
      clearTimeout(timer);
      timer = setTimeout(load, 250);
    };
    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      load();
    });
    nameInput.addEventListener("input", debounced);
    locationInput.addEventListener("input", debounced);
    specialtySelect.addEventListener("change", load);
    filtersForm.addEventListener("change", load);
    filtersForm.addEventListener("reset", () => setTimeout(load, 0));
    load();
  }

  /* ================= 3. DOCTOR PROFILE + BOOKING (collection #2 form) ================= */
  async function initProfile() {
    const form = document.getElementById("booking-form");
    if (!form) return;
    const doctorId = params.get("id") || params.get("doctorId");
    const rescheduleId = params.get("reschedule");
    const msg = document.getElementById("booking-message");
    const submitBtn = form.querySelector("button[type='submit']");
    const dateInput = form.elements.date;
    const $ = (id) => document.getElementById(id);
    let doctor = null;
    let editing = null;

    const now = new Date();
    dateInput.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split("T")[0];

    function setBusy(busy) {
      submitBtn.disabled = busy;
      Array.from(form.elements).forEach((el) => {
        if (el !== submitBtn) el.disabled = busy;
      });
    }
    function fail(text) {
      $("doctor-name").textContent = "Doctor unavailable";
      $("doctor-details").textContent = text;
      msg.textContent = text;
      setBusy(true);
    }

    if (!doctorId) {
      fail("No doctor selected. Please choose a doctor from the Find a Doctor page.");
      return;
    }
    setBusy(true);
    try {
      doctor = await api("/api/doctors/" + encodeURIComponent(doctorId));
    } catch (e) {
      fail(e.status === 404 ? "Doctor not found." : e.status === 400 ? "Invalid doctor link." : e.message);
      return;
    }

    $("doctor-photo").src = PHOTO_DIR + doctor.photo;
    $("doctor-photo").alt = doctor.name;
    $("doctor-name").textContent = doctor.name;
    $("doctor-details").textContent = doctor.specialty + " | Rating " + doctor.rating + " | " + doctor.exp + " Years Experience";
    $("doctor-education").textContent = "MD, " + doctor.specialty + " | Alexandria University";
    $("doctor-fee").textContent = doctor.fee;
    $("booking-fee").textContent = doctor.fee;
    $("doctor-about").textContent =
      doctor.name + " is an experienced " + doctor.specialty.toLowerCase() + " in " + doctor.location +
      ", committed to providing high-quality care and clear treatment guidance.";
    document.title = doctor.name + " | MediBook";
    setBusy(false);

    // reschedule mode: edit an existing appointment instead of creating one
    if (rescheduleId) {
      try {
        editing = await api("/api/appointments?doctorId=" + encodeURIComponent(doctor._id)).then((all) =>
          all.find((a) => a._id === rescheduleId)
        );
      } catch (e) {}
      if (editing) {
        form.elements.patientName.value = editing.patientName;
        form.elements.patientEmail.value = editing.patientEmail;
        form.elements.patientPhone.value = editing.patientPhone || "";
        ["patientName", "patientEmail", "patientPhone"].forEach((n) => (form.elements[n].readOnly = true));
        $("booking-title").textContent = "Reschedule Appointment";
        submitBtn.textContent = "Confirm New Time";
        msg.textContent = "Pick a new date and time for your appointment on " + formatDate(editing.date) + ".";
      }
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const time = form.querySelector("input[name='time']:checked");
      if (!form.elements.patientName.value.trim() || !form.elements.patientEmail.value.trim() || !dateInput.value || !time) {
        msg.textContent = "Please fill in your name, email, a date and a time slot.";
        return;
      }
      setBusy(true);
      msg.textContent = "Saving…";
      try {
        let saved;
        if (editing) {
          saved = await api("/api/appointments/" + editing._id, { method: "PUT", body: { date: dateInput.value, time: time.value } });
        } else {
          saved = await api("/api/appointments", {
            method: "POST",
            body: {
              doctorId: doctor._id,
              patientName: form.elements.patientName.value.trim(),
              patientEmail: form.elements.patientEmail.value.trim(),
              patientPhone: form.elements.patientPhone.value.trim(),
              date: dateInput.value,
              time: time.value,
            },
          });
        }
        msg.textContent = "";
        if (!editing) form.reset();
        setBusy(false);
        const go = await openModal({
          type: "success",
          title: editing ? "Appointment rescheduled" : "Appointment booked",
          message: saved.doctor + " — " + formatDate(saved.date) + ", " + formatTime(saved.time) + ". You can follow it from My Appointments.",
          confirmText: "My Appointments",
          cancelText: "Stay Here",
        });
        if (go) location.href = link("appointments.html");
      } catch (err) {
        setBusy(false);
        msg.textContent = err.message;
        openModal({ type: "warning", title: err.status === 409 ? "Slot unavailable" : "Could not book", message: err.message });
      }
    });
  }

  /* ================= 4. MY APPOINTMENTS ================= */
  async function initAppointments() {
    const sections = document.querySelectorAll("main > section");
    if (file.indexOf("appointments") !== 0 || sections.length < 3) return;
    const [summary, upcomingSection, historySection] = sections;
    const dark = window.MB.dark;
    const pad = (n) => String(n).padStart(2, "0");
    const isActive = (a) => a.status === "Pending" || a.status === "Confirmed";
    let photos = {};

    const statusStyle = (s) =>
      s === "Confirmed"
        ? dark ? "background:rgba(34,197,94,.16);color:#86efac" : "background:#dff5e6;color:#15803d"
        : s === "Pending"
        ? dark ? "background:rgba(249,115,22,.18);color:#fdba74" : "background:#ffecd9;color:#c2570c"
        : "";

    function render(all) {
      const upcoming = all.filter(isActive).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      const history = all.filter((a) => !isActive(a)).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
      const li = summary.querySelectorAll("li");
      li[0].textContent = "Total Bookings: " + pad(all.length);
      li[1].textContent = "Upcoming: " + pad(upcoming.length);
      li[2].textContent = "Completed: " + pad(all.filter((a) => a.status === "Completed").length);

      upcomingSection.querySelectorAll("article, .empty-msg").forEach((el) => el.remove());
      if (!upcoming.length) {
        const p = document.createElement("p");
        p.className = "empty-msg";
        p.innerHTML = 'No upcoming appointments. <a href="' + link("find-doctor.html") + '">Find a doctor</a> and book one.';
        upcomingSection.appendChild(p);
      }
      upcoming.forEach((a) => {
        const img = photos[a.doctorId];
        const card = document.createElement("article");
        const profile = link("doctor-profile.html?id=" + a.doctorId);
        card.innerHTML =
          (img ? '<img src="' + PHOTO_DIR + esc(img) + '" alt="' + esc(a.doctor) + '" width="100">' : "") +
          "<h3>" + esc(a.doctor) + " — " + esc(a.specialty) + "</h3>" +
          "<p>" + esc(a.hospital) + " | " + esc(formatDate(a.date)) + " | " + esc(formatTime(a.time)) + "</p>" +
          '<p style="' + statusStyle(a.status) + '">Status: ' + esc(a.status) + "</p>" +
          '<a href="' + profile + '">View Details</a> | ' +
          '<a href="' + link("doctor-profile.html?id=" + a.doctorId + "&reschedule=" + a._id) + '#booking">Reschedule</a> | ' +
          '<a href="#" data-cancel="' + esc(a._id) + '">Cancel</a>';
        upcomingSection.appendChild(card);
      });

      const tbody = historySection.querySelector("tbody");
      tbody.innerHTML = history.length
        ? history
            .map(
              (a) =>
                "<tr><td>" + esc(a.doctor) + "</td><td>" + esc(a.specialty) + "</td><td>" +
                esc(formatDate(a.date)) + ", " + esc(formatTime(a.time)) + "</td><td>" + esc(a.hospital) +
                "</td><td>" + esc(a.status) + '</td><td><a href="' + link("doctor-profile.html?id=" + a.doctorId) +
                '">View Details</a></td></tr>'
            )
            .join("")
        : '<tr><td colspan="6">No past or cancelled appointments yet.</td></tr>';
    }

    async function refresh() {
      try {
        const [appts, doctors] = await Promise.all([api("/api/appointments"), api("/api/doctors")]);
        photos = {};
        doctors.forEach((d) => (photos[d._id] = d.photo));
        render(appts);
      } catch (e) {
        upcomingSection.querySelectorAll("article, .empty-msg").forEach((el) => el.remove());
        const p = document.createElement("p");
        p.className = "empty-msg";
        p.textContent = "Unable to load appointments. " + e.message;
        upcomingSection.appendChild(p);
      }
    }

    document.addEventListener("click", async (e) => {
      const a = e.target.closest("a[data-cancel]");
      if (!a) return;
      e.preventDefault();
      const ok = await openModal({
        type: "warning",
        title: "Cancel appointment?",
        message: "This appointment will be cancelled and moved to your appointment history.",
        confirmText: "Yes, Cancel",
        cancelText: "No, Keep It",
      });
      if (!ok) return;
      try {
        await api("/api/appointments/" + a.dataset.cancel, { method: "PUT", body: { status: "Cancelled" } });
        refresh();
      } catch (err) {
        openModal({ type: "warning", title: "Could not cancel", message: err.message });
      }
    });

    refresh();
  }

  /* ================= 5. MANAGE DOCTORS (full CRUD) ================= */
  function initManage() {
    const form = document.getElementById("doctor-form");
    if (!form) return;
    const tbody = document.querySelector("#doctors-table tbody");
    const msg = document.getElementById("form-message");
    const title = document.getElementById("form-title");
    const submitBtn = document.getElementById("save-btn");
    const cancelBtn = document.getElementById("cancel-btn");
    const preview = document.getElementById("photo-preview");
    let doctors = [];
    let editingId = null;

    const say = (text, bad) => {
      msg.textContent = text;
      msg.dataset.state = bad ? "error" : "ok";
    };
    const updatePreview = () => (preview.src = PHOTO_DIR + form.elements.photo.value);

    function resetForm() {
      editingId = null;
      form.reset();
      title.textContent = "Add a New Doctor";
      submitBtn.textContent = "Add Doctor";
      cancelBtn.hidden = true;
      updatePreview();
    }

    function fillForm(d) {
      editingId = d._id;
      ["name", "specialty", "exp", "fee", "photo", "gender", "location", "rating"].forEach((k) => (form.elements[k].value = d[k]));
      form.querySelectorAll("input[name='availability']").forEach((c) => (c.checked = (d.availability || []).includes(c.value)));
      say("");
      title.textContent = "Edit Doctor";
      submitBtn.textContent = "Save Changes";
      cancelBtn.hidden = false;
      updatePreview();
      form.scrollIntoView({ behavior: "smooth", block: "start" });
      form.elements.name.focus();
    }

    function renderTable() {
      tbody.innerHTML = doctors.length
        ? doctors
            .map(
              (d) =>
                '<tr><td><img src="' + PHOTO_DIR + esc(d.photo) + '" alt="" width="44" height="44"></td>' +
                "<td>" + esc(d.name) + "</td><td>" + esc(d.specialty) + "</td><td>" + esc(d.exp) + " yrs</td>" +
                "<td>" + esc(d.fee) + "</td><td>" + esc(d.rating) + "</td>" +
                '<td><div class="row-actions"><a href="' + link("doctor-profile.html?id=" + d._id) + '">View</a>' +
                '<button type="button" data-edit="' + esc(d._id) + '">Edit</button>' +
                '<button type="button" class="danger" data-delete="' + esc(d._id) + '">Delete</button></div></td></tr>'
            )
            .join("")
        : '<tr><td colspan="7">No doctors yet. Add the first one above.</td></tr>';
    }

    async function load() {
      tbody.innerHTML = '<tr><td colspan="7">Loading…</td></tr>';
      try {
        doctors = await api("/api/doctors");
        renderTable();
      } catch (e) {
        tbody.innerHTML = '<tr><td colspan="7">Unable to load doctors. ' + esc(e.message) + "</td></tr>";
      }
    }

    form.elements.photo.addEventListener("change", updatePreview);
    cancelBtn.addEventListener("click", () => {
      resetForm();
      say("");
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const body = {
        name: form.elements.name.value.trim(),
        specialty: form.elements.specialty.value.trim(),
        exp: form.elements.exp.value,
        fee: form.elements.fee.value.trim(),
        photo: form.elements.photo.value,
        gender: form.elements.gender.value,
        location: form.elements.location.value.trim(),
        rating: form.elements.rating.value,
        availability: Array.from(form.querySelectorAll("input[name='availability']:checked")).map((c) => c.value),
      };
      if (!body.name || !body.specialty || body.exp === "" || !body.fee) {
        say("Name, specialty, experience and fee are required.", true);
        return;
      }
      submitBtn.disabled = true;
      try {
        const wasEdit = !!editingId;
        await api(wasEdit ? "/api/doctors/" + editingId : "/api/doctors", { method: wasEdit ? "PUT" : "POST", body });
        resetForm();
        say(wasEdit ? "Doctor updated." : "Doctor added.");
        await load();
      } catch (err) {
        say(err.message, true);
      } finally {
        submitBtn.disabled = false;
      }
    });

    tbody.addEventListener("click", async (e) => {
      const edit = e.target.closest("[data-edit]");
      const del = e.target.closest("[data-delete]");
      if (edit) {
        const d = doctors.find((x) => x._id === edit.dataset.edit);
        if (d) fillForm(d);
      } else if (del) {
        const d = doctors.find((x) => x._id === del.dataset.delete);
        const ok = await openModal({
          type: "warning",
          title: "Delete doctor?",
          message: (d ? d.name : "This doctor") + " will be permanently removed.",
          confirmText: "Yes, Delete",
          cancelText: "Cancel",
        });
        if (!ok) return;
        try {
          await api("/api/doctors/" + del.dataset.delete, { method: "DELETE" });
          if (editingId === del.dataset.delete) resetForm();
          say("Doctor deleted.");
          await load();
        } catch (err) {
          say(err.message, true);
        }
      }
    });

    updatePreview();
    load();
  }

  initLanding();
  initFind();
  initProfile();
  initAppointments();
  initManage();
})();
