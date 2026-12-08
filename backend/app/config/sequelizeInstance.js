import "dotenv/config";
import dbConfig from "./db.config.js";
import { Sequelize } from "sequelize";

const sequelize = new Sequelize(dbConfig.DB, dbConfig.USER, dbConfig.PASSWORD, {
  host: dbConfig.HOST,
  dialect: dbConfig.dialect,
  pool: {
    // Tests toggle FOREIGN_KEY_CHECKS, which is connection-scoped.
    max: process.env.NODE_ENV === "test" ? 1 : dbConfig.pool.max,
    min: process.env.NODE_ENV === "test" ? 0 : dbConfig.pool.min,
    acquire: dbConfig.pool.acquire,
    idle: dbConfig.pool.idle,
  },
  logging: false,
});

export default sequelize;
