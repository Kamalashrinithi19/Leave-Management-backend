const { findUserById } = require("../services/userService");
const {
  createLeave,
  findLeaveById,
  getLeavesByApplicant,
  getPendingLeavesForApprover,
  updateLeaveDecision,
  addLeaveHistory,
  getLeaveHistory,
} = require("../services/leaveService");

const roleForwardMap = {
  student: "professor",
  professor: "hod",
  hod: "principal",
};

const msPerDay = 24 * 60 * 60 * 1000;

const calculateDaysInclusive = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);

  return Math.floor((end - start) / msPerDay) + 1;
};

const getDirectApprover = async (user) => {
  if (!user.createdBy) {
    return null;
  }

  return findUserById(user.createdBy);
};

const buildLeaveResponse = async (leave) => ({
  ...leave,
  history: await getLeaveHistory(leave.id),
});

const applyLeave = async (req, res, next) => {
  try {
    const { startDate, endDate, reason } = req.body;

    if (!startDate || !endDate || !reason) {
      return res.status(400).json({
        message: "Start date, end date, and reason are required.",
      });
    }

    const applicant = await findUserById(req.user.id);

    if (!applicant) {
      return res.status(404).json({
        message: "Applicant account not found.",
      });
    }

    const approver = await getDirectApprover(applicant);

    if (!approver) {
      return res.status(400).json({
        message: "No reporting authority found for this user.",
      });
    }

    const expectedRole = roleForwardMap[applicant.role];

    if (expectedRole && approver.role !== expectedRole) {
      return res.status(400).json({
        message: `Applicant must report to a ${expectedRole} to submit leave.`,
      });
    }

    const numberOfDays = calculateDaysInclusive(startDate, endDate);

    if (Number.isNaN(numberOfDays) || numberOfDays <= 0) {
      return res.status(400).json({
        message: "Invalid leave dates.",
      });
    }

    const leaveId = await createLeave({
      userId: applicant.id,
      startDate,
      endDate,
      numberOfDays,
      reason: reason.trim(),
      currentApproverId: approver.id,
    });

    const leave = await findLeaveById(leaveId);

    res.status(201).json({
      message: "Leave applied successfully.",
      leave: await buildLeaveResponse(leave),
    });
  } catch (error) {
    next(error);
  }
};

const getMyLeaves = async (req, res, next) => {
  try {
    const leaves = await getLeavesByApplicant(req.user.id);
    const leavesWithHistory = await Promise.all(leaves.map(buildLeaveResponse));

    res.status(200).json({
      leaves: leavesWithHistory,
    });
  } catch (error) {
    next(error);
  }
};

const getPendingLeaves = async (req, res, next) => {
  try {
    const leaves = await getPendingLeavesForApprover(req.user.id);
    const leavesWithHistory = await Promise.all(leaves.map(buildLeaveResponse));

    res.status(200).json({
      leaves: leavesWithHistory,
    });
  } catch (error) {
    next(error);
  }
};

const actOnLeave = async (req, res, next) => {
  try {
    const { leaveId, action, remarks } = req.body;

    if (!leaveId || !action) {
      return res.status(400).json({
        message: "leaveId and action are required.",
      });
    }

    if (!["approved", "rejected", "forwarded", "question"].includes(action)) {
      return res.status(400).json({
        message: "Action must be approved, rejected, forwarded, or question.",
      });
    }

    const leave = await findLeaveById(leaveId);

    if (!leave) {
      return res.status(404).json({
        message: "Leave request not found.",
      });
    }

    if (leave.currentApproverId !== req.user.id) {
      return res.status(403).json({
        message: "You are not the current approver for this leave request.",
      });
    }

    if (leave.status === "approved" || leave.status === "rejected") {
      return res.status(400).json({
        message: "This leave request has already been finalized.",
      });
    }

    if (action === "forwarded") {
      const approver = await findUserById(req.user.id);
      const nextApprover = await getDirectApprover(approver);

      if (!nextApprover) {
        return res.status(400).json({
          message: "No higher authority found to forward this leave request.",
        });
      }

      if (
        (approver.role === "professor" && nextApprover.role !== "hod") ||
        (approver.role === "hod" && nextApprover.role !== "principal")
      ) {
        return res.status(400).json({
          message: "Forwarding hierarchy is not configured correctly.",
        });
      }

      await updateLeaveDecision({
        leaveId,
        status: "forwarded",
        currentApproverId: nextApprover.id,
      });

      await addLeaveHistory({
        leaveId,
        action,
        actionBy: req.user.id,
        remarks: remarks || `Forwarded to ${nextApprover.name} (${nextApprover.role}).`,
      });
    } else if (action === "question") {
      // Question action: just add a history record, don't change status
      await addLeaveHistory({
        leaveId,
        action,
        actionBy: req.user.id,
        remarks: remarks || "Question raised by approver",
      });
    } else {
      // Approved or Rejected
      await updateLeaveDecision({
        leaveId,
        status: action,
        currentApproverId: null,
      });

      await addLeaveHistory({
        leaveId,
        action,
        actionBy: req.user.id,
        remarks: remarks || null,
      });
    }

    const updatedLeave = await findLeaveById(leaveId);

    res.status(200).json({
      message: `Leave request ${action} successfully.`,
      leave: await buildLeaveResponse(updatedLeave),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  applyLeave,
  getMyLeaves,
  getPendingLeaves,
  actOnLeave,
};
