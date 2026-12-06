I built for the ZenOne Labs full-stack task. Users create tasks and submit them. An admin looks at each submission, edits it if needed, and either approves it or rejects it with a reason. Once a task is approved, the user can move it through To Do, In Progress and Completed.

I used React on the frontend, an ASP.NET Core API on the backend, and PostgreSQL for the database.


LIVE
---------
https://zenonetask-five.vercel.app


The backend runs on a free Render plan, so it goes to sleep when nobody has used it for a while. The first request can take 40 to 60 seconds. If the login page shows an error on the first try, wait a minute and try again.

Admin login:
  Email:    admin@gmail.com
  Password: admin1

Anyone who registers through the sign-up page gets the normal User role.


WHAT IT DOES
------------

- Register and log in with JWT authentication. Passwords are hashed with BCrypt.
- Create, edit and delete your own tasks, with search, status filter and pagination.
- Every new task starts as Pending. The admin approves it, or rejects it with a reason.
- A rejected task can be edited and sent again, which makes it Pending again.
- Progress can only be changed after a task is approved. The backend checks this, not just the UI.
- Both sides get in-app notifications: the admin when a task is submitted or resubmitted, the user when it is approved, rejected or edited.
- Separate dashboards for users and admins, and the layout works on phones.


BUILT WITH
----------

Frontend: React 19, Vite, React Router, Tailwind CSS 4, Axios
Backend:  ASP.NET Core 10 Web API, Entity Framework Core, JWT Bearer auth
Database: PostgreSQL (Neon in production)
Tests:    xUnit and EF Core InMemory (backend), Vitest and React Testing Library (frontend)
Hosting:  Vercel (frontend), Render with Docker (backend), Neon (database)


RUNNING IT LOCALLY
------------------

You need the .NET 10 SDK, Node.js 24 and PostgreSQL installed. The commands below are for PowerShell on Windows.

1. Database

Create an empty PostgreSQL database, for example zenone_tasks. You don't need to create tables yourself. The migrations run automatically when the backend starts.

2. Backend

I keep secrets out of the repo with User Secrets. Replace the password and key with your own values.

  cd backend
  dotnet user-secrets set "ConnectionStrings:Default" "Host=localhost;Port=5432;Database=zenone_tasks;Username=postgres;Password=YOUR_POSTGRES_PASSWORD"
  dotnet user-secrets set "Jwt:Key" "any-long-random-string-of-at-least-32-characters"
  dotnet user-secrets set "Admin:Email" "admin@gmail.com"
  dotnet user-secrets set "Admin:Password" "admin1"
  dotnet run --project backend.csproj

The API starts on http://localhost:5147. The two Admin values create the first admin account on startup. Leave this terminal open.

3. Frontend

In a second terminal:

  cd frontend
  npm install

Create a file called frontend/.env.local with the API address:

  VITE_API_URL=http://localhost:5147

Then start it:

  npm run dev

Open http://localhost:5173.


API OVERVIEW
------------

Everything except register and login needs the header:
  Authorization: Bearer <token>

While the backend runs in Development, the OpenAPI document is at /openapi/v1.json.

Auth
  POST   /auth/register          Anyone       Create a user account
  POST   /auth/login             Anyone       Get a JWT token

Tasks
  GET    /tasks                  User, Admin  List tasks (status, search, page, pageSize)
  GET    /tasks/{id}             Owner, Admin Get one task
  POST   /tasks                  User, Admin  Create a task (starts as Pending)
  PUT    /tasks/{id}             Owner, Admin Update a task
  DELETE /tasks/{id}             Owner, Admin Delete a task

  Example: GET /tasks?status=ToDo&search=release&page=1&pageSize=10

  Example body for creating a task:
  {
    "title": "Prepare quarterly release",
    "description": "Create milestones and assign owners",
    "status": "ToDo",
    "dueDate": "2026-12-20"
  }

Admin
  GET    /admin/dashboard             Task and user counts
  GET    /admin/tasks                 List and filter submissions
  PUT    /admin/tasks/{id}            Edit a submitted task
  PATCH  /admin/tasks/{id}/review     Approve or reject a pending task

  For the review call, reviewStatus is Approved or Rejected, and a rejection must include a reviewNote:
  {
    "reviewStatus": "Rejected",
    "reviewNote": "Please add an owner and a target date."
  }

Notifications
  GET    /notifications               Recent notifications and unread count
  PATCH  /notifications/{id}/read     Mark one as read
  PATCH  /notifications/read-all      Mark all as read


TESTS
-----

Backend, from the repository root:
  dotnet test .\backend.Tests\backend.Tests.csproj

Frontend:
  cd frontend
  npm run test:run

Lint and production build:
  npm run lint
  npm run build

The search feature uses PostgreSQL's ILike, which the InMemory provider can't run, so search is not covered by the backend unit tests.


DEPLOYMENT NOTES
----------------

- The backend has a Dockerfile and is deployed on Render. The connection string, JWT settings and allowed CORS origin are set as environment variables (ConnectionStrings__Default, Jwt__Key, Cors__Origin and so on).
- The frontend is deployed on Vercel with VITE_API_URL pointing to the Render URL. vercel.json rewrites every route to index.html so refreshing a page doesn't give a 404.
- Neon hosts the production database. Migrations run automatically on startup.