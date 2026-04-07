const { pool } = require("../config/db");

const getHealthStatus = async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT NOW() AS currentTime");

    res.status(200).json({
      status: "ok",
      database: "connected",
      timestamp: rows[0]?.currentTime || new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getHealthStatus,
};
