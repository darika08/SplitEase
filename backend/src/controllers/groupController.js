
const { getDatabase, saveDatabase } = require("../config/database");

// Create a new group
const createGroup = (req, res) => {
  try {
    const db = getDatabase();
    const { name } = req.body;
    const userId = req.user.id;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a group name."
      });
    }

    db.run(
      "INSERT INTO groups (name, created_by) VALUES (?, ?)",
      [name.trim(), userId]
    );

    const result = db.exec("SELECT last_insert_rowid() AS id");
    const groupId = result[0].values[0][0];

    db.run(
      "INSERT INTO group_members (group_id, user_id) VALUES (?, ?)",
      [groupId, userId]
    );

    saveDatabase();

    return res.status(201).json({
      success: true,
      message: "Group created successfully!",
      group: {
        id: groupId,
        name: name.trim()
      }
    });
  } catch (error) {
    console.error("Create group error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not create group."
    });
  }
};


// Get all groups belonging to the logged-in user
const getGroups = (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.id;

    const stmt = db.prepare(`
      SELECT groups.id, groups.name, groups.created_by, groups.created_at
      FROM groups
      INNER JOIN group_members
      ON groups.id = group_members.group_id
      WHERE group_members.user_id = ?
      ORDER BY groups.id DESC
    `);

    stmt.bind([userId]);

    const groups = [];

    while (stmt.step()) {
      groups.push(stmt.getAsObject());
    }

    stmt.free();

    return res.status(200).json({
      success: true,
      groups
    });
  } catch (error) {
    console.error("Get groups error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load groups."
    });
  }
};


// Get details and members of a particular group
const getGroupDetails = (req, res) => {
  try {
    const db = getDatabase();
    const groupId = Number(req.params.groupId);
    const userId = req.user.id;

    if (!Number.isInteger(groupId) || groupId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid group ID."
      });
    }

    // Check whether the logged-in user belongs to this group
    const accessStmt = db.prepare(`
      SELECT 1
      FROM group_members
      WHERE group_id = ? AND user_id = ?
    `);

    accessStmt.bind([groupId, userId]);
    const hasAccess = accessStmt.step();
    accessStmt.free();

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "You are not a member of this group."
      });
    }

    // Get group information
    const groupStmt = db.prepare(`
      SELECT id, name, created_by, created_at
      FROM groups
      WHERE id = ?
    `);

    groupStmt.bind([groupId]);

    if (!groupStmt.step()) {
      groupStmt.free();

      return res.status(404).json({
        success: false,
        message: "Group not found."
      });
    }

    const group = groupStmt.getAsObject();
    groupStmt.free();

    // Get all group members
    const membersStmt = db.prepare(`
      SELECT users.id, users.name, users.email
      FROM users
      INNER JOIN group_members
      ON users.id = group_members.user_id
      WHERE group_members.group_id = ?
      ORDER BY users.id ASC
    `);

    membersStmt.bind([groupId]);

    const members = [];

    while (membersStmt.step()) {
      members.push(membersStmt.getAsObject());
    }

    membersStmt.free();

    return res.status(200).json({
      success: true,
      group,
      members
    });
  } catch (error) {
    console.error("Get group details error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load group details."
    });
  }
};


// Add an existing registered user to a group
const addGroupMember = (req, res) => {
  try {
    const db = getDatabase();
    const groupId = Number(req.params.groupId);
    const userId = req.user.id;
    const { email } = req.body;

    if (!Number.isInteger(groupId) || groupId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid group ID."
      });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter an email address."
      });
    }

    // Check whether the logged-in user belongs to this group
    const accessStmt = db.prepare(`
      SELECT 1
      FROM group_members
      WHERE group_id = ? AND user_id = ?
    `);

    accessStmt.bind([groupId, userId]);
    const hasAccess = accessStmt.step();
    accessStmt.free();

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "You are not a member of this group."
      });
    }

    // Find the registered user using their email
    const userStmt = db.prepare(`
      SELECT id, name, email
      FROM users
      WHERE LOWER(email) = LOWER(?)
    `);

    userStmt.bind([email.trim()]);

    if (!userStmt.step()) {
      userStmt.free();

      return res.status(404).json({
        success: false,
        message: "No registered SplitEase user found with this email."
      });
    }

    const newMember = userStmt.getAsObject();
    userStmt.free();

    // Check whether the user is already a member
    const duplicateStmt = db.prepare(`
      SELECT 1
      FROM group_members
      WHERE group_id = ? AND user_id = ?
    `);

    duplicateStmt.bind([groupId, newMember.id]);
    const alreadyMember = duplicateStmt.step();
    duplicateStmt.free();

    if (alreadyMember) {
      return res.status(409).json({
        success: false,
        message: "This user is already a member of the group."
      });
    }

    // Add the new member
    db.run(
      "INSERT INTO group_members (group_id, user_id) VALUES (?, ?)",
      [groupId, newMember.id]
    );

    saveDatabase();

    return res.status(201).json({
      success: true,
      message: "Member added successfully!",
      member: newMember
    });
  } catch (error) {
    console.error("Add group member error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not add member."
    });
  }
};


module.exports = {
  createGroup,
  getGroups,
  getGroupDetails,
  addGroupMember
};
