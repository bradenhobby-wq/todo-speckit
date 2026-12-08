/**
 * Named todo list owned by one user.
 * userId is set from the authenticated session on create and never reassigned.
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
