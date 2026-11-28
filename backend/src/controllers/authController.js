
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getDatabase, saveDatabase } = require("../config/database");

const JWT_SECRET = process.env.JWT_SECRET || "splitease_dev_secret_change_later";

function register(req, res) {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 6 characters"
      });
    }

    const db = getDatabase();
    const cleanEmail = email.trim().toLowerCase();

    const check = db.prepare("SELECT id FROM users WHERE email = ?");
    check.bind([cleanEmail]);

    const exists = check.step();
    check.free();

    if (exists) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered"
      });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);

    db.run(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
      [name.trim(), cleanEmail, hashedPassword]
    );

    saveDatabase();

    const result = db.exec("SELECT last_insert_rowid() AS id");
    const userId = result[0].values[0][0];

    const token = jwt.sign({ id: userId }, JWT_SECRET, {
      expiresIn: "7d"
    });

    res.status(201).json({
      success: true,
      message: "Registration successful",
      token,
      user: {
        id: userId,
        name: name.trim(),
        email: cleanEmail
      }
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({
      success: false,
      message: "Registration failed"
    });
  }
}

function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const db = getDatabase();
    const stmt = db.prepare(
      "SELECT * FROM users WHERE email = ?"
    );

    stmt.bind([email.trim().toLowerCase()]);

    let user = null;

    if (stmt.step()) {
      user = stmt.getAsObject();
    }

    stmt.free();

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign({ id: user.id }, JWT_SECRET, {
      expiresIn: "7d"
    });

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Login failed"
    });
  }
}

module.exports = { register, login };
