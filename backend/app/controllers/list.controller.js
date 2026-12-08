import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleListOrNull } from "../authorization/authorization.js";

const List = db.list;
const NAME_MAX = 100;

const exports = {};

function parseListId(raw) {
  const listId = parseInt(raw, 10);
  if (Number.isNaN(listId)) {
    return null;
  }
  return listId;
}

function readListName(body) {
  if (typeof body?.name !== "string") {
    return { error: "List name is required." };
  }

  const name = body.name.trim();
  if (!name) {
    return { error: "List name is required." };
  }

  if (name.length > NAME_MAX) {
    return { error: "List name must be 100 characters or fewer." };
  }

  return { name };
}

exports.findAll = async (req, res) => {
  try {
    const lists = await List.findAll({
      where: { userId: req.user.id },
      order: [["name", "ASC"]],
    });
    return res.send(lists);
  } catch (err) {
    logger.error(`list.findAll failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to retrieve lists." });
  }
};

exports.create = async (req, res) => {
  const parsed = readListName(req.body);
  if (parsed.error) {
    return res.status(400).send({ message: parsed.error });
  }

  try {
    const list = await List.create({
      name: parsed.name,
      userId: req.user.id,
    });
    logger.info(`List created: ${list.id} for user ${req.user.id}`);
    return res.status(201).send(list);
  } catch (err) {
    logger.error(`list.create failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to create list." });
  }
};

exports.update = async (req, res) => {
  const listId = parseListId(req.params.listId);
  if (listId === null) {
    return res.status(400).send({ message: "Invalid list id." });
  }

  const parsed = readListName(req.body);
  if (parsed.error) {
    return res.status(400).send({ message: parsed.error });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    list.name = parsed.name;
    await list.save();
    return res.send(list);
  } catch (err) {
    logger.error(`list.update failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to update list." });
  }
};

exports.remove = async (req, res) => {
  const listId = parseListId(req.params.listId);
  if (listId === null) {
    return res.status(400).send({ message: "Invalid list id." });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    await list.destroy();
    return res.status(200).send({ message: "List deleted." });
  } catch (err) {
    logger.error(`list.remove failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to delete list." });
  }
};

export default exports;
