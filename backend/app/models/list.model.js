/**
 * Minimal List model so Feature 1 authenticate tests can prove
 * session → req.user.id ownership on GET /todo/lists.
 * Full list CRUD ships in Feature 2.
 */
export default (sequelize, Sequelize) => {
  const List = sequelize.define("list", {
    id: {
      type: Sequelize.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: Sequelize.STRING(100),
      allowNull: false,
    },
    userId: {
      type: Sequelize.INTEGER,
      allowNull: false,
    },
  });

  return List;
};
