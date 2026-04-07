const mysql = require("mysql2");
const url = require("url");

let connection;

const parseConnectionUrl = (urlString) => {
  try {
    const parsed = new url.URL(urlString);
    return {
      host: parsed.hostname,
      user: parsed.username,
      password: parsed.password,
      database: parsed.pathname.slice(1),
      port: parsed.port || 3306,
    };
  } catch (error) {
    console.error("Failed to parse connection URL:", error.message);
    return null;
  }
};

const getConnectionConfig = () => {
  // Priority 1: Check for MYSQL_URL (Railway)
  if (process.env.MYSQL_URL) {
    const parsed = parseConnectionUrl(process.env.MYSQL_URL);
    if (parsed) {
      console.log(`Using Railway MYSQL_URL to connect to ${parsed.host}`);
      return parsed;
    }
  }

  // Priority 2: Check for DATABASE_URL (Railway)
  if (process.env.DATABASE_URL) {
    const parsed = parseConnectionUrl(process.env.DATABASE_URL);
    if (parsed) {
      console.log(`Using Railway DATABASE_URL to connect to ${parsed.host}`);
      return parsed;
    }
  }

  // Priority 3: Check for DB_URL
  if (process.env.DB_URL) {
    const parsed = parseConnectionUrl(process.env.DB_URL);
    if (parsed) {
      console.log(`Using DB_URL to connect to ${parsed.host}`);
      return parsed;
    }
  }

  // Priority 4: Use individual environment variables
  return {
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "leave_management",
    port: process.env.DB_PORT || 3306,
  };
};

connection = mysql.createConnection(getConnectionConfig());

const testConnection = async () => {
  return new Promise((resolve, reject) => {
    connection.connect((err) => {
      if (err) {
        return reject(err);
      }
      console.log("MySQL database connected successfully.");
      resolve();
    });
  });
};

module.exports = {
  connection,
  testConnection,
};
