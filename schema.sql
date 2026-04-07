CREATE DATABASE IF NOT EXISTS leave_management;
USE leave_management;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS leave_history;
DROP TABLE IF EXISTS leaves;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS departments;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student', 'professor', 'hod', 'principal') NOT NULL,
  department_id INT NOT NULL,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_department
    FOREIGN KEY (department_id) REFERENCES departments(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_users_created_by
    FOREIGN KEY (created_by) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
);

CREATE TABLE leaves (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  number_of_days INT NOT NULL,
  reason TEXT NOT NULL,
  status ENUM('pending', 'approved', 'rejected', 'forwarded') NOT NULL DEFAULT 'pending',
  current_approver_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_leave_dates CHECK (end_date >= start_date),
  CONSTRAINT chk_leave_days CHECK (number_of_days > 0),
  CONSTRAINT fk_leaves_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_leaves_current_approver
    FOREIGN KEY (current_approver_id) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
);

CREATE TABLE leave_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  leave_id INT NOT NULL,
  action ENUM('approved', 'rejected', 'forwarded', 'question') NOT NULL,
  action_by INT NOT NULL,
  remarks VARCHAR(255) NULL,
  action_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_leave_history_leave
    FOREIGN KEY (leave_id) REFERENCES leaves(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_leave_history_action_by
    FOREIGN KEY (action_by) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
);

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_department_id ON users(department_id);
CREATE INDEX idx_leaves_user_id ON leaves(user_id);
CREATE INDEX idx_leaves_status ON leaves(status);
CREATE INDEX idx_leaves_current_approver_id ON leaves(current_approver_id);
CREATE INDEX idx_leave_history_leave_id ON leave_history(leave_id);
CREATE INDEX idx_leave_history_action_by ON leave_history(action_by);

INSERT INTO departments (name)
VALUES
  ('Computer Science'),
  ('Electronics'),
  ('Mechanical'),
  ('Civil'),
  ('Administration');
