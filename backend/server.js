// backend/server.js
const express = require("express");
const cors = require("cors");
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage
let users = [
  {
    id: "user_1",
    name: "John Doe",
    email: "john.doe@example.com",
    salary: 75000,
    age: 32,
    createdAt: new Date("2024-01-01").toISOString(),
  },
  {
    id: "user_2",
    name: "Jane Smith",
    email: "jane.smith@example.com",
    salary: 95000,
    age: 28,
    createdAt: new Date("2024-02-01").toISOString(),
  },
];
let contributions = [];
let nextUserId = 3; // Starts at 3 since we have 2 preloaded users
let nextContributionId = 1;

const generateUserId = () => {
  return `user_${nextUserId++}`;
};

const generateContributionId = () => {
  return nextContributionId++;
};

// User Management Routes
// GET all users
app.get("/api/users", (req, res) => {
  res.json(users);
});

// GET user by ID
app.get("/api/users/:userId", (req, res) => {
  const { userId } = req.params;
  const user = users.find((u) => u.id === userId);

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json(user);
});

// POST create new user
app.post("/api/users", (req, res) => {
  const { name, email, salary, age } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: "Name and email are required" });
  }

  if (!salary || isNaN(salary) || parseFloat(salary) <= 0) {
    return res.status(400).json({ error: "Valid salary is required" });
  }

  if (!age || isNaN(age) || parseFloat(age) <= 0 || parseFloat(age) > 150) {
    return res.status(400).json({ error: "Valid age is required (1-150)" });
  }

  // Check if user with email already exists
  const existingUser = users.find((u) => u.email === email);
  if (existingUser) {
    return res.status(409).json({
      error: "User with this email already exists",
      user: existingUser,
    });
  }

  const newUser = {
    id: generateUserId(),
    name,
    email,
    salary: parseFloat(salary),
    age: parseInt(age),
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  res.status(201).json(newUser);
});

// 401K Contribution routes
// GET all contributions for a specific user
app.get("/api/contributions", (req, res) => {
  const { userId } = req.query;

  if (!userId) {
    return res
      .status(400)
      .json({ error: "userId query parameter is required" });
  }

  // Verify user exists
  const user = users.find((u) => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  // Filter contributions by userId
  const userContributions = contributions.filter((c) => c.userId === userId);
  res.json(userContributions);
});

// POST new contribution
app.post("/api/contributions", (req, res) => {
  const {
    userId,
    employeeContribution,
    employerMatch,
    contributionType,
    payPeriod,
    date,
  } = req.body;

  // Validate required fields
  if (!userId) {
    return res.status(400).json({ error: "userId is required" });
  }

  if (employeeContribution === undefined || !contributionType || !payPeriod) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  // Verify user exists
  const user = users.find((u) => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const newContribution = {
    id: generateContributionId(),
    userId,
    employeeContribution: parseFloat(employeeContribution),
    employerMatch: employerMatch !== undefined ? parseFloat(employerMatch) : 0,
    contributionType,
    payPeriod,
    date: date || new Date().toISOString(),
  };

  contributions.push(newContribution);
  res.status(201).json(newContribution);
});

// DELETE contribution
app.delete("/api/contributions/:contributionId", (req, res) => {
  const { contributionId } = req.params;
  const { userId } = req.query;

  if (!userId) {
    return res
      .status(400)
      .json({ error: "userId query parameter is required" });
  }

  const contributionIndex = contributions.findIndex(
    (c) => c.id === parseInt(contributionId) && c.userId === userId
  );

  if (contributionIndex === -1) {
    return res.status(404).json({ error: "Contribution not found" });
  }

  contributions.splice(contributionIndex, 1);
  res.status(200).json({ message: "Contribution deleted successfully" });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
