import db from "../models/index.js";
import logger from "../config/logger.js";

const List = db.list;

const exports = {};

/** Feature 1 foundation — scoped read only. Full CRUD in Feature 2. */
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

export default exports;
