const bcrypt = require("bcryptjs");

const {
  getUsers,
  findDepartmentById,
  findDepartmentByName,
  findUserByEmail,
  findUserById,
  findUniqueEmail,
  createUserRecord,
  deleteUserRecord,
} = require("../services/userService");
const { generateInstitutionalEmail } = require("../utils/generateEmail");

const creationRules = {
  principal: "hod",
  hod: "professor",
  professor: "student",
};

const getUserBlueprint = async (_req, res) => {
  res.status(200).json({
    message: "Starter user module ready for hierarchy-based development.",
    hierarchy: ["student", "professor", "hod", "principal"],
    createRules: {
      principal: "Can create HOD users",
      hod: "Can create Professor users from the same department",
      professor: "Can create Student users from the same department",
    },
    requiredFields: ["name", "password", "role", "departmentId or departmentName"],
    emailFormat: "name.department@college.com",
  });
};

const getManagedUsers = async (req, res, next) => {
  try {
    const { role } = req.query;
    const filters = {};

    if (role) {
      const allowedRole = creationRules[req.user.role];

      if (role !== allowedRole) {
        return res.status(403).json({
          message: `${req.user.role} can only view ${allowedRole || "managed"} accounts.`,
        });
      }

      filters.role = role;
    }

    if (req.user.role === "principal") {
      filters.createdBy = req.user.id;
    } else if (req.user.role === "hod" || req.user.role === "professor") {
      filters.createdBy = req.user.id;
      filters.departmentId = req.user.departmentId;
    } else {
      return res.status(403).json({
        message: "This user role cannot access managed user records.",
      });
    }

    const users = await getUsers(filters);

    res.status(200).json({
      users: users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        departmentId: user.departmentId,
        createdBy: user.createdBy,
      })),
    });
  } catch (error) {
    next(error);
  }
};

const createUser = async (req, res, next) => {
  try {
    const { name, password, role, departmentId, departmentName } = req.body;

    if (!name || !password || !role || (!departmentId && !departmentName)) {
      return res.status(400).json({
        message: "Name, password, role, and department are required.",
      });
    }

    const creatorRole = req.user.role;
    const allowedRole = creationRules[creatorRole];

    if (!allowedRole) {
      return res.status(403).json({
        message: "This user role cannot create other users.",
      });
    }

    if (role !== allowedRole) {
      return res.status(403).json({
        message: `${creatorRole} can only create ${allowedRole} accounts.`,
      });
    }

    let department = null;

    if (departmentId) {
      department = await findDepartmentById(departmentId);
    } else {
      department = await findDepartmentByName(departmentName);
    }

    if (!department) {
      return res.status(404).json({
        message: "Department not found.",
      });
    }

    if (creatorRole === "hod" || creatorRole === "professor") {
      if (department.id !== req.user.departmentId) {
        return res.status(403).json({
          message: "You can only create users within your own department.",
        });
      }
    }

    const baseEmail = generateInstitutionalEmail(name, department.name);
    const email = await findUniqueEmail(baseEmail);
    const existingUser = await findUserByEmail(email);

    if (existingUser) {
      return res.status(409).json({
        message: "Unable to generate a unique institutional email for this user.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = await createUserRecord({
      name,
      email,
      passwordHash,
      role,
      departmentId: department.id,
      createdBy: req.user.id,
    });

    res.status(201).json({
      message: `${role} account created successfully.`,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        department: newUser.department,
        createdBy: newUser.createdBy,
      },
    });
  } catch (error) {
    next(error);
  }
};

const deleteManagedUser = async (req, res, next) => {
  try {
    const targetUser = await findUserById(req.params.userId);

    if (!targetUser) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    const allowedRole = creationRules[req.user.role];

    if (targetUser.role !== allowedRole) {
      return res.status(403).json({
        message: `You can only delete ${allowedRole} accounts.`,
      });
    }

    if (String(targetUser.createdBy) !== String(req.user.id)) {
      return res.status(403).json({
        message: "You can only delete users created under your authority.",
      });
    }

    if (
      (req.user.role === "hod" || req.user.role === "professor") &&
      targetUser.departmentId !== req.user.departmentId
    ) {
      return res.status(403).json({
        message: "You can only delete users within your own department.",
      });
    }

    await deleteUserRecord(targetUser.id);

    res.status(200).json({
      message: "User deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserBlueprint,
  getManagedUsers,
  createUser,
  deleteManagedUser,
};
