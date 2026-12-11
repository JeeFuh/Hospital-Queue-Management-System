# 🏥 Hospital Queue Management System

A web-based queue system for hospitals. Staff register patients and call them to a room, while a public display screen shows and announces the number being served. Made as a **Mini System** school project.

**Live demo:** [_add your Vercel link here_](https://hospitalqueuemanagementsystem.vercel.app/)

---

## Summary

Patients in many hospitals crowd the waiting area and don't know when they will be called. This system gives every patient a queue number (such as `G001`), lets staff manage the line from an admin page, and shows the current number on a waiting-room screen with a voice announcement. Everything updates in real time through Supabase.

## Features

**Queue management**
- Register patients and generate queue numbers per department (G, P, L, M)
- Priority queue for seniors, PWDs, and pregnant patients
- Call a patient to a room you choose, repeat the announcement with **Call Voice**, then Complete or Cancel
- Add, edit, and delete patient records
- Status tabs (All, Waiting, Serving, Completed, Cancelled) and pagination
- Add and remove rooms on the Room Status panel
- Confirmation pop-ups for important actions

**Display screen**
- Now Serving, Next in Line, patients waiting, average wait time, and recently called numbers
- Priority badge and voice announcement of the number and room

**Reports**
- Daily summary for any date: totals, average wait and service time, busiest hour, by department, by room
- Printable

**Security**
- Staff login with Supabase Auth
- New staff request access and must be **approved by an admin** before logging in
- Admins manage accounts on the Staff access page
- Database rules let only approved staff change data
- Login lockout after 5 wrong attempts and auto logout after 15 minutes of inactivity

**Design**
- Consistent color palette and responsive layout for phones, tablets, and desktops

## Technologies

HTML, CSS, JavaScript · Supabase (database, auth, real-time) · Web Speech API · GitHub · Vercel

## Project structure

```
Mini System/
├── login.html / index.html     # Login and admin page
├── display.html                # Public display screen
├── report.html                 # Daily report
├── staff.html                  # Staff approval (admins only)
├── style.css                   # Design for all pages
├── config.js                   # Supabase connection and shared functions
├── auth.js                     # Login check, approval check, auto logout
├── app.js / display.js         # Admin page and display screen logic
├── report.js / staff.js        # Report and staff page logic
└── supabase/ (SQL files)       # Database setup
```

## Database

| Table | Purpose |
|---|---|
| `queue_entries` | Patients: queue number, name, department, priority, status, room, times |
| `rooms` | Rooms shown in Room Status |
| `staff_profiles` | Staff accounts with status (pending, approved, rejected) and role |

## How to run it

1. Create a free [Supabase](https://supabase.com) project and run the SQL files in this order: `schema.sql`, `update.sql`, `rooms.sql`, `staff.sql`.
2. Put your own Supabase **Project URL** and **publishable key** in `config.js`.
3. Create the first admin user in **Authentication, Users**, then run `staff.sql` so it becomes an approved admin.
4. Open the folder in VS Code and run `login.html` with **Live Server**, or deploy to Vercel.

On the display screen, click **Enable voice** once, because browsers block sound until the page is clicked.

## Future improvements

SMS notification for patients · separate queues per doctor · history logs of all actions · hide patient names on the public display · printable queue tickets

## Credits

- Database and login by [Supabase](https://supabase.com), hosting by [Vercel](https://vercel.com)
- The hospital features, login and approval system, rooms, reports, and voice announcement were customized for this project.
