import db from "../models/index.js";
import logger from "../config/logger.js";
import {
  getAccessibleListOrNull,
  getAccessibleTodoOrNull,
} from "../authorization/authorization.js";

const Todo = db.todo;
const TITLE_MAX = 255;

const exports = {};

function parseId(raw) {
  const id = parseInt(raw, 10);
  if (Number.isNaN(id)) {
    return null;
  }
  return id;
}

function readTitle(body) {
  if (typeof body?.title !== "string") {
    return { error: "Todo title is required." };
  }

  const title = body.title.trim();
  if (!title) {
    return { error: "Todo title is required." };
  }

  if (title.length > TITLE_MAX) {
    return { error: "Todo title must be 255 characters or fewer." };
  }

  return { title };
}

exports.findByList = async (req, res) => {
  const listId = parseId(req.params.listId);
  if (listId === null) {
    return res.status(400).send({ message: "Invalid list id." });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    const todos = await Todo.findAll({
      where: { listId: list.id, userId: req.user.id },
      order: [
        ["completed", "ASC"],
        ["createdAt", "ASC"],
      ],
    });
    return res.send(todos);
  } catch (err) {
    logger.error(`todo.findByList failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to retrieve todos." });
  }
};

exports.create = async (req, res) => {
  const listId = parseId(req.params.listId);
  if (listId === null) {
    return res.status(400).send({ message: "Invalid list id." });
  }

  const parsed = readTitle(req.body);
  if (parsed.error) {
    return res.status(400).send({ message: parsed.error });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    const todo = await Todo.create({
      title: parsed.title,
      listId: list.id,
      userId: req.user.id,
      completed: false,
    });
    logger.info(`Todo created: ${todo.id} on list ${list.id}`);
    return res.status(201).send(todo);
  } catch (err) {
    logger.error(`todo.create failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to create todo." });
  }
};

exports.update = async (req, res) => {
  const todoId = parseId(req.params.id);
  if (todoId === null) {
    return res.status(400).send({ message: "Invalid todo id." });
  }

  const hasTitle = Object.prototype.hasOwnProperty.call(req.body ?? {}, "title");
  const hasCompleted = Object.prototype.hasOwnProperty.call(req.body ?? {}, "completed");

  if (!hasTitle && !hasCompleted) {
    return res.status(400).send({ message: "Todo title is required." });
  }

  let title;
  if (hasTitle) {
    const parsed = readTitle(req.body);
    if (parsed.error) {
      return res.status(400).send({ message: parsed.error });
    }
    title = parsed.title;
  }

  if (hasCompleted && typeof req.body.completed !== "boolean") {
    return res.status(400).send({ message: "Completed must be true or false." });
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, todoId);
    if (!todo) {
      return res.status(404).send({ message: `Todo with id=${todoId} not found.` });
    }

    if (hasTitle) {
      todo.title = title;
    }
    if (hasCompleted) {
      todo.completed = req.body.completed;
    }
    await todo.save();
    return res.send(todo);
  } catch (err) {
    logger.error(`todo.update failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to update todo." });
  }
};

exports.remove = async (req, res) => {
  const todoId = parseId(req.params.id);
  if (todoId === null) {
    return res.status(400).send({ message: "Invalid todo id." });
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, todoId);
    if (!todo) {
      return res.status(404).send({ message: `Todo with id=${todoId} not found.` });
    }

    await todo.destroy();
    return res.status(200).send({ message: "Todo deleted." });
  } catch (err) {
    logger.error(`todo.remove failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to delete todo." });
  }
};

export default exports;
