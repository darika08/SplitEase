const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");

const {
  createGroup,
  getGroups,
  getGroupDetails,
  addGroupMember
} = require("../controllers/groupController");

router.post("/", verifyToken, createGroup);
router.get("/", verifyToken, getGroups);

router.get("/:groupId", verifyToken, getGroupDetails);
router.post("/:groupId/members", verifyToken, addGroupMember);

module.exports = router;