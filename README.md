# 401(k) Contribution Planner

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v16 or higher recommended)
- **npm** (comes with Node.js) or **yarn**

## Installation

### 1. Clone or Download the Repository

```bash
cd home_interest
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies

```bash
cd ../frontend/home_interest_app
npm install
```

## Running the Application

The application consists of two servers that need to run simultaneously:

### Start the Backend Server

Open a terminal and run:

```bash
cd backend
npm run dev
```

The backend server will start on **http://localhost:4000**

You should see: `Backend running on http://localhost:4000`

### Start the Frontend Server

Open a **separate terminal** and run:

```bash
cd frontend/home_interest_app
npm run dev
```

The frontend server will start on **http://localhost:5173** (or another port if 5173 is occupied)

### Access the Application

Open your browser and navigate to:

- **http://localhost:5173** (or the port shown in your terminal)

## Project Structure

```
home_interest/
├── backend/
│   ├── server.js              # Express API server
│   ├── package.json           # Backend dependencies
│   └── node_modules/          # Backend packages
│
├── frontend/
│   └── home_interest_app/
│       ├── src/
│       │   ├── App.jsx        # Main app component
│       │   ├── main.jsx       # React entry point
│       │   └── components/
│       │       ├── Contribution401K.jsx  # Main component (~1045 lines)
│       │       └── Contribution401K.css  # Styles (~1500 lines)
│       ├── package.json       # Frontend dependencies
│       └── vite.config.js     # Vite configuration
│
└── README.md                  # This file
```
