import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { dbRun, dbGet } from "../db.js";

const router = express.Router();

// Register a new user endpoint (/auth/register)
router.post("/register", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res
      .status(400)
      .json({ error: "Username and password are required" });
  }

  if (password.length < 6) {
    return res
      .status(400)
      .json({ error: "Password must be at least 6 characters long" });
  }

  try {
    // Check if username already exists
    const existingUser = await dbGet("SELECT id FROM users WHERE username = ?", [username]);
    if (existingUser) {
      return res.status(409).json({ error: "Username already exists" });
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 8);

    // Insert user
    const result = await dbRun(
      `INSERT INTO users (username, password) VALUES (?, ?)`,
      [username, hashedPassword]
    );

    // Add a default todo
    const defaultTodo = "Hello! :) Add your first todo!";
    await dbRun(
      `INSERT INTO todos (user_id, task) VALUES (?, ?)`,
      [result.lastID, defaultTodo]
    );

    // Ensure JWT_SECRET exists
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ error: "JWT_SECRET not configured" });
    }

    // Generate token
    const token = jwt.sign(
      { id: result.lastID },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({ token, message: "User registered successfully" });
  } catch (error) {
    console.error("Registration error:", error.message);
    res.status(500).json({ error: "Internal server error during registration" });
  }
});

router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  try {
    const user = await dbGet("SELECT * FROM users WHERE username = ?", [username]);

    // if we cannot find a user associated with that username, return out of the function
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const passwordIsValid = await bcrypt.compare(password, user.password);
    // if the password doesn't match, return out of the function
    if (!passwordIsValid) {
      return res.status(401).json({ error: "Invalid password" });
    }

    // Ensure JWT_SECRET exists
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ error: "JWT_SECRET not configured" });
    }

    // then we have a successful authentication
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
      expiresIn: "24h",
    });
    
    res.json({ token, message: "Login successful" });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({ error: "Internal server error during login" });
  }
});

export default router;
