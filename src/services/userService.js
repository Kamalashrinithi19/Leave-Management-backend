const { pool } = require("../config/db");

const userSelect = `
  SELECT
    u.id,
    u.name,
    u.email,
    u.password_hash AS passwordHash,
    u.role,
    u.department_id AS departmentId,
    d.name AS department,
    u.created_by AS createdBy
  FROM users u
  INNER JOIN departments d ON d.id = u.department_id
`;

const findUserByEmail = async (email) => {
  const [rows] = await pool.query(
    `${userSelect} WHERE u.email = ? LIMIT 1`,
    [email]
  );

  return rows[0] || null;
};

const findUserById = async (id) => {
  const [rows] = await pool.query(
    `${userSelect} WHERE u.id = ? LIMIT 1`,
    [id]
  );

  return rows[0] || null;
};

const getUsers = async ({ role, createdBy, departmentId } = {}) => {
  const conditions = [];
  const params = [];

  if (role) {
    conditions.push("u.role = ?");
    params.push(role);
  }

  if (createdBy) {
    conditions.push("u.created_by = ?");
    params.push(createdBy);
  }

  if (departmentId) {
    conditions.push("u.department_id = ?");
    params.push(departmentId);
  }

  const whereClause = conditions.length ? ` WHERE ${conditions.join(" AND ")}` : "";
  const [rows] = await pool.query(
    `${userSelect}${whereClause} ORDER BY u.created_at DESC`,
    params
  );

  return rows;
};

const findDepartmentById = async (id) => {
  const [rows] = await pool.query(
    "SELECT id, name FROM departments WHERE id = ? LIMIT 1",
    [id]
  );

  return rows[0] || null;
};

const findDepartmentByName = async (name) => {
  const [rows] = await pool.query(
    "SELECT id, name FROM departments WHERE LOWER(name) = LOWER(?) LIMIT 1",
    [name]
  );

  return rows[0] || null;
};

const emailExists = async (email) => {
  const [rows] = await pool.query(
    "SELECT id FROM users WHERE email = ? LIMIT 1",
    [email]
  );

  return rows.length > 0;
};

const findUniqueEmail = async (baseEmail) => {
  if (!(await emailExists(baseEmail))) {
    return baseEmail;
  }

  const [localPart, domain] = baseEmail.split("@");
  let counter = 2;

  while (counter < 1000) {
    const candidate = `${localPart}${counter}@${domain}`;
    if (!(await emailExists(candidate))) {
      return candidate;
    }
    counter += 1;
  }

  throw new Error("Could not generate a unique email address.");
};

const createUserRecord = async ({
  name,
  email,
  passwordHash,
  role,
  departmentId,
  createdBy,
}) => {
  const [result] = await pool.query(
    `
      INSERT INTO users (name, email, password_hash, role, department_id, created_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    [name, email, passwordHash, role, departmentId, createdBy]
  );

  const [rows] = await pool.query(
    `${userSelect} WHERE u.id = ? LIMIT 1`,
    [result.insertId]
  );

  return rows[0];
};

const deleteUserRecord = async (id) => {
  const [result] = await pool.query("DELETE FROM users WHERE id = ?", [id]);
  return result.affectedRows > 0;
};

module.exports = {
  getUsers,
  findUserByEmail,
  findUserById,
  findDepartmentById,
  findDepartmentByName,
  findUniqueEmail,
  createUserRecord,
  deleteUserRecord,
};
