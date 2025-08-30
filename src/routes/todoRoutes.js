import express from "express";
import { dbRun, dbGet, dbAll } from "../db.js";

const router = express.Router();

// Get all todos from logged-in user
router.get("/", async (req, res) => {
  try {
    const todos = await dbAll("SELECT * FROM todos WHERE user_id = ?", [req.userId]);
    res.json(todos);
  } catch (error) {
    console.error(error);
    res.sendStatus(500);
  }
});

// Create a new todo
router.post("/", async (req, res) => {
  try {
    const { task } = req.body;
    if (!task) {
      return res.status(400).json({ error: "Task is required" });
    }

    const result = await dbRun(
      "INSERT INTO todos (user_id, task) VALUES (?, ?)",
      [req.userId, task]
    );

    res.status(201).json({ id: result.lastID, task, completed: false, user_id: req.userId });
  } catch (error) {
    console.error(error);
    res.sendStatus(500);
  }
});

// Update a todo
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { task, completed } = req.body;

    await dbRun(
      "UPDATE todos SET task = ?, completed = ? WHERE id = ? AND user_id = ?",
      [task, completed ? 1 : 0, id, req.userId]
    );

    res.json({ message: "Todo updated successfully" });
  } catch (error) {
    console.error(error);
    res.sendStatus(500);
  }
});

// Delete a todo
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    await dbRun(
      "DELETE FROM todos WHERE id = ? AND user_id = ?",
      [id, req.userId]
    );

    res.json({ message: "Todo deleted successfully" });
  } catch (error) {
    console.error(error);
    res.sendStatus(500);
  }
});

export default router;
