# 🏥 Hospital Queue Management System

A web-based queue management system for hospitals. Staff register patients and call them to a room, while a public display screen shows the number being served and announces it by voice.

Made as a **Mini System** school project.

**Live demo:** https://hospitalqueuemanagementsystem.vercel.app/login.html

---

## Features

- **Admin login:** only staff with an account can manage the queue (Supabase Auth).
- **Patient registration:** enter the patient's name and department, and the system generates a queue number such as `G001` or `P002`.
- **Priority queue:** seniors, PWDs, and pregnant patients are placed ahead in the line.
- **Room assignment:** calling a patient assigns the first free room (Room 1 to 3).
- **Queue actions:** Call, Call Voice, Complete, and Cancel.
- **Public display screen:** shows Now Serving, Next in Line, number of patients waiting, average wait time, and recently called numbers.
- **Voice announcement:** the display reads the number and room aloud, and staff can repeat it with the **Call Voice** button.
- **Real-time updates:** the display updates automatically when the admin makes a change.

## Departments and queue prefixes

| Department | Prefix |
|---|---|
| General Checkup | G |
| Pediatrics | P |
| Laboratory | L |
| Pharmacy | M |
| Emergency | E |

## Technologies used

- **HTML, CSS, JavaScript:** user interface and logic
- **Supabase:** database, authentication, and real-time updates
- **Web Speech API:** voice announcements in the browser
- **GitHub:** version control
- **Vercel:** hosting and deployment

## Project structure

```
Mini System/
├── index.html      # Admin page (Queue Management)
├── login.html      # Admin login page
├── display.html    # Public display screen
├── style.css       # Design for all pages
├── config.js       # Supabase connection and shared functions
├── auth.js         # Protects the admin page (login check, logout)
├── app.js          # Admin page logic (add, call, complete, cancel)
└── display.js      # Display screen logic (now serving, voice)
```

## How to use

1. Open the live link. The login page appears first.
2. Log in with the admin account.
3. Fill in the patient's name and department, then click **Generate Queue Number**.
4. Click **Open display screen** to show the public display in another tab.
5. Click **Call** on a waiting patient. The display updates and announces the number.
6. Click **Call Voice** to repeat the announcement, and **Complete** when the patient is done.

> On the display screen, click **Enable voice** once, because browsers block sound until the page is clicked.

## How to run it locally

1. Clone the repository:
   ```bash
   git clone https://github.com/JeeFuh/Hospital-Queue-Management-System.git
   ```
2. Create a free project on [Supabase](https://supabase.com) and create a `queue_entries` table. It needs these columns: `queue_no`, `patient_name`, `department`, `priority`, `status`, `counter`, `created_at`, `called_at`, `completed_at`, and `recall_at`.
3. Create an admin user in **Authentication, Users** in Supabase.
4. Open `config.js` and add your own Supabase **Project URL** and **publishable (anon) key**.
5. Open the `Mini System` folder in VS Code and run `login.html` with the **Live Server** extension.

## System flow

1. Staff logs in.
2. Staff adds a patient, and the system generates a queue number and saves it to Supabase.
3. Staff calls the patient to a room.
4. The display screen shows and announces the number.
5. Staff completes or cancels the patient.

## Future improvements

- SMS notification for patients
- Separate queues per doctor
- Hide patient names on the public display
- Printable queue tickets
- Reports and statistics

## Credits and references

- Layout idea based on a queue management system tutorial: https://youtu.be/llOwluU4QXk
- Database and login by [Supabase](https://supabase.com)
- Hosting by [Vercel](https://vercel.com)

The design, hospital features, login, and voice announcement were customized for this project.
