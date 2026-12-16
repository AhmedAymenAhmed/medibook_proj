# MediBook

MediBook is a website for booking doctor appointments at Alexandria Medical Center. Visitors can browse doctors, search and filter them, open a doctor's profile and book an appointment. There is also a page to manage the doctors (add, edit, delete) and a page to see and cancel or reschedule your appointments.

In Phase 1 we built the pages (HTML/CSS, light and dark). In Phase 2 we added a back-end with Node.js, Express and MongoDB, and connected the pages to it using `fetch()`.

## Team

|# | Name                    | ID         | Main contribution     |
|---|------------------------|------------|-----------------------|
| 1 | Ahmed Ayman Ahmed      | 2401243673 | Frontend - HTML       |
| 2 | Ahmed Samy Suleiman    | 2401241938 | Frontend - CSS        |
| 3 | Marwan Mohamed Mahmoud | 2401242167 | Frontend - JavaScript |
| 4 | Ahmed Farid Abdo       | 2401244764 | Frontend - JavaScript |
| 5 | Monica Khaled Aziz     | 2401241901 | Backend Development   |
| 6 | Arsany Magdy Makram    | 2401245852 | Backend Development   |
| 7 | Pavly Refaat Bekhit    | 2401243542 | Backend Development   |
| 8 | Peter Emad Ramzy       | 2401249039 | Backend Development   |
| 9 | Mohamed Salah Mohamed  | 2401247005 | Backend Development   |
| 10 | Mariana Gamil Halim   | 2401248531 | Backend Development   |

## Tech Stack

**Front-end:** HTML, CSS, JavaScript (fetch)

**Back-end:** Node.js, Express, Mongoose, cors, dotenv

**Database:** MongoDB

## How to Run

You need to install:
- Node.js (v18.11 or newer)
- MongoDB (running locally) or a MongoDB Atlas connection string

Steps:

```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```

On Windows use `copy .env.example .env` instead of `cp`.

Then open http://localhost:5000 in the browser. The server also serves the frontend.

### Environment variables

Create a `.env` file inside `backend/` (copy it from `.env.example`):

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/medibook
```

- `PORT`: the port the server runs on
- `MONGO_URI`: the MongoDB connection string

## Database

**Doctor** (main collection): name, specialty, rating, exp, fee, photo, gender, location, availability. Required: name, specialty, exp, fee, photo.

**Appointment** (created by the visitor): doctorId, doctor, specialty, patientName, patientEmail, patientPhone, date, time, fee, hospital, status. Required: doctorId, doctor, specialty, patientName, patientEmail, date, time, fee.

`npm run seed` fills the doctors collection with 10 doctors.

## API Routes

### Doctors

| Method | Route | Description |
|--------|-------|-------------|
| GET | /api/doctors | Get all doctors (supports filters) |
| GET | /api/doctors/:id | Get one doctor |
| POST | /api/doctors | Add a doctor |
| PUT | /api/doctors/:id | Edit a doctor |
| DELETE | /api/doctors/:id | Delete a doctor |

Filters for `GET /api/doctors`: `specialty`, `search`, `location`, `gender`, `availability`, `minRating`, `exp`.
Example: `/api/doctors?specialty=Cardiology&gender=female`

### Appointments

| Method | Route | Description |
|--------|-------|-------------|
| GET | /api/appointments | Get all appointments (optional `status` and `doctorId`) |
| POST | /api/appointments | Book an appointment |
| PUT | /api/appointments/:id | Change date, time or status |
| DELETE | /api/appointments/:id | Delete an appointment |

### Errors

- 400: missing or invalid data, or a wrong ID
- 404: item not found
- 409: this time is already booked for the doctor
- 500: server error

## Screenshots

### Light

| Landing | Find a Doctor |
|---------|---------------|
| ![](screenshots/landing-light.png) | ![](screenshots/find-doctor-light.png) |

| Doctor Profile | My Appointments |
|----------------|-----------------|
| ![](screenshots/doctor-profile-light.png) | ![](screenshots/appointments-light.png) |

| Manage |
|--------|
| ![](screenshots/manage-light.png) |

### Dark

| Landing | Find a Doctor |
|---------|---------------|
| ![](screenshots/landing-dark.png) | ![](screenshots/find-doctor-dark.png) |

| Doctor Profile | My Appointments |
|----------------|-----------------|
| ![](screenshots/doctor-profile-dark.png) | ![](screenshots/appointments-dark.png) |

| Manage |
|--------|
| ![](screenshots/manage-dark.png) |
