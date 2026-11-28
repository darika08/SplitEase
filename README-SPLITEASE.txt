SPLITEASE - FULL PROJECT

FEATURES
- Register, login, logout (JWT authentication)
- Create groups and add existing registered members
- Add expenses and split them equally among selected members (creator is included automatically)
- Delete expenses added by the logged-in user
- Member balances, including recorded settlements
- Settlement history and recording payments
- Light and dark themes

REQUIREMENTS
- Node.js 20.19+ or 22.12+ recommended (Vite 8 requires a modern Node version)

RUN BACKEND
1. Open a terminal in the backend folder.
2. Run: npm install
3. Run: npm run dev
Backend: http://localhost:5000

RUN FRONTEND
1. Open another terminal in the frontend folder.
2. Run: npm install
3. Run: npm run dev
Frontend: http://localhost:5173

DATABASE
The backend uses sql.js and stores data in backend/splitease.sqlite. Keep a backup of this file before replacing or updating your project. If it is absent, the backend creates the tables automatically.

IMPORTANT
- A person must register before they can be added to a group.
- Expense splits are equal shares among the selected members plus the person adding the expense.
- Only the user who added an expense can delete it.
- Settlement entries are records of payments; enter the recipient and amount accurately.
- This is a local development project. Before public deployment, configure a strong JWT_SECRET in a private .env file, restrict CORS, add validation/rate limiting, and review security.
