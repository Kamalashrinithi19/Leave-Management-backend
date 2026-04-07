const { pool } = require("../config/db");

const leaveSelect = `
  SELECT
    l.id,
    l.user_id AS userId,
    applicant.name AS applicantName,
    applicant.email AS applicantEmail,
    applicant.role AS applicantRole,
    applicant.department_id AS departmentId,
    department.name AS department,
    l.start_date AS startDate,
    l.end_date AS endDate,
    l.number_of_days AS numberOfDays,
    l.reason,
    l.status,
    l.current_approver_id AS currentApproverId,
    approver.name AS currentApproverName,
    approver.email AS currentApproverEmail,
    approver.role AS currentApproverRole,
    l.created_at AS createdAt,
    l.updated_at AS updatedAt
  FROM leaves l
  INNER JOIN users applicant ON applicant.id = l.user_id
  INNER JOIN departments department ON department.id = applicant.department_id
  LEFT JOIN users approver ON approver.id = l.current_approver_id
`;

const historySelect = `
  SELECT
    lh.id,
    lh.leave_id AS leaveId,
    lh.action,
    lh.action_by AS actionBy,
    actor.name AS actionByName,
    actor.role AS actionByRole,
    lh.remarks,
    lh.action_timestamp AS actionTimestamp
  FROM leave_history lh
  INNER JOIN users actor ON actor.id = lh.action_by
`;

const createLeave = async ({
  userId,
  startDate,
  endDate,
  numberOfDays,
  reason,
  currentApproverId,
}) => {
  const [result] = await pool.query(
    `
      INSERT INTO leaves (user_id, start_date, end_date, number_of_days, reason, status, current_approver_id)
      VALUES (?, ?, ?, ?, ?, 'pending', ?)
    `,
    [userId, startDate, endDate, numberOfDays, reason, currentApproverId]
  );

  return result.insertId;
};

const findLeaveById = async (leaveId) => {
  const [rows] = await pool.query(
    `${leaveSelect} WHERE l.id = ? LIMIT 1`,
    [leaveId]
  );

  return rows[0] || null;
};

const getLeavesByApplicant = async (userId) => {
  const [rows] = await pool.query(
    `${leaveSelect} WHERE l.user_id = ? ORDER BY l.created_at DESC`,
    [userId]
  );

  return rows;
};

const getPendingLeavesForApprover = async (approverId) => {
  const [rows] = await pool.query(
    `${leaveSelect} WHERE l.current_approver_id = ? AND l.status IN ('pending', 'forwarded') ORDER BY l.created_at DESC`,
    [approverId]
  );

  return rows;
};

const updateLeaveDecision = async ({ leaveId, status, currentApproverId = null }) => {
  await pool.query(
    `
      UPDATE leaves
      SET status = ?, current_approver_id = ?
      WHERE id = ?
    `,
    [status, currentApproverId, leaveId]
  );
};

const addLeaveHistory = async ({ leaveId, action, actionBy, remarks = null }) => {
  await pool.query(
    `
      INSERT INTO leave_history (leave_id, action, action_by, remarks)
      VALUES (?, ?, ?, ?)
    `,
    [leaveId, action, actionBy, remarks]
  );
};

const getLeaveHistory = async (leaveId) => {
  const [rows] = await pool.query(
    `${historySelect} WHERE lh.leave_id = ? ORDER BY lh.action_timestamp ASC`,
    [leaveId]
  );

  return rows;
};

module.exports = {
  createLeave,
  findLeaveById,
  getLeavesByApplicant,
  getPendingLeavesForApprover,
  updateLeaveDecision,
  addLeaveHistory,
  getLeaveHistory,
};
