const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../db");

const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret_key";

async function getAllUsers(req, res) {
  try {
    const result = await db.query(
      "SELECT id, name, email, phone, role, created_at FROM users ORDER BY id ASC",
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({ error: "Server error" });
  }
}

async function createUser(req, res) {
  console.log("BODY:", req.body);

  try {
    const { name, email, phone, role, password, confirmedPassword } = req.body;

    const allowedRoles = ["user", "admin", "driver"];
    if (role && !allowedRoles.includes(role)) {
      return res.status(400).json({ error: "Invalid role. Allowed roles: user, admin, driver" });
    }

    if (!name || !email || !role || !password || !confirmedPassword) {
      return res.status(400).json({
        error: "name, email, role, password and confirmedPassword are required",
      });
    }

    if (password !== confirmedPassword) {
      return res.status(400).json({ error: "Passwords do not match" });
    }

    // Hash the password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const insertQuery = `
      INSERT INTO users (name, email, phone, role, password)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, name, email, phone, role, created_at
    `;

    const result = await db.query(insertQuery, [
      name,
      email,
      phone,
      role,
      hashedPassword,
    ]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("Error creating user:", err);

    if (err.code === "23505") {
      return res.status(409).json({ error: "Email already exists" });
    }

    res.status(500).json({ error: "Error creating user" });
  }
}

async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    const query = "SELECT * FROM users WHERE email = $1";
    const result = await db.query(query, [email]);

    if (result.rows.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = result.rows[0];

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Generate JWT
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: "1d" },
    );

    // Don't send the password back
    delete user.password;

    res.json({
      message: "Login successful",
      token,
      user,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Server error" });
  }
}

async function deleteUser(req, res) {
  try {
    const { id } = req.params;
    const result = await db.query("DELETE FROM users WHERE id = $1 RETURNING id", [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ message: "User deleted successfully", id });
  } catch (err) {
    console.error("Error deleting user:", err);
    res.status(500).json({ error: "Server error" });
  }
}

async function changePassword(req, res) {
  const userId = req.user.id;
  const { current_password, new_password } = req.body;

  if (!current_password || !new_password) {
    return res.status(400).json({ error: "current_password and new_password are required" });
  }

  try {
    const result = await db.query("SELECT password FROM users WHERE id = $1", [userId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(current_password, user.password || "");
    if (!isMatch) {
      return res.status(401).json({ error: "Current password is incorrect" });
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(new_password, saltRounds);

    await db.query("UPDATE users SET password = $1 WHERE id = $2", [hashedPassword, userId]);

    res.json({ message: "Password updated successfully" });
  } catch (err) {
    console.error("Error changing password:", err);
    res.status(500).json({ error: "Error changing password" });
  }
}

async function getProfile(req, res) {
  try {
    const userId = req.user.id; // From auth middleware

    const query = "SELECT id, name, email, phone, role, created_at FROM users WHERE id = $1";
    const result = await db.query(query, [userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Error fetching profile:", err);
    res.status(500).json({ error: "Server error" });
  }
}

async function updateProfile(req, res) {
  try {
    const userId = req.user.id; // From auth middleware
    const { name, phone } = req.body;

    // Build dynamic update query
    const updates = [];
    const values = [];
    let paramCount = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramCount}`);
      values.push(name);
      paramCount++;
    }

    if (phone !== undefined) {
      updates.push(`phone = $${paramCount}`);
      values.push(phone);
      paramCount++;
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: "No fields to update" });
    }

    values.push(userId);
    const updateQuery = `
      UPDATE users
      SET ${updates.join(", ")}
      WHERE id = $${paramCount}
      RETURNING id, name, email, phone, role, created_at
    `;

    const result = await db.query(updateQuery, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Error updating profile:", err);

    if (err.code === "23505") {
      return res.status(409).json({ error: "Email already exists" });
    }

    res.status(500).json({ error: "Server error" });
  }
}

async function updateUserByAdmin(req, res) {
  try {
    const actor = req.user;
    const actorRole = (actor && actor.role ? String(actor.role).toLowerCase() : "");
    if (!actor || (actorRole !== "admin" && actorRole !== "super_admin")) {
      return res.status(403).json({ error: "Only admin can update users" });
    }

    const { id } = req.params;
    const { name, phone, role } = req.body;

    if (role) {
      const allowedRoles = ["user", "admin", "driver"];
      if (!allowedRoles.includes(role)) {
        return res.status(400).json({ error: "Invalid role. Allowed roles: user, admin, driver" });
      }
    }

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramCount}`);
      values.push(name);
      paramCount++;
    }

    if (phone !== undefined) {
      updates.push(`phone = $${paramCount}`);
      values.push(phone);
      paramCount++;
    }

    if (role !== undefined) {
      updates.push(`role = $${paramCount}`);
      values.push(role);
      paramCount++;
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: "No fields to update" });
    }

    values.push(id);
    const updateQuery = `
      UPDATE users
      SET ${updates.join(", ")}
      WHERE id = $${paramCount}
      RETURNING id, name, email, phone, role, created_at
    `;

    const result = await db.query(updateQuery, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Error updating user by admin:", err);
    res.status(500).json({ error: "Server error" });
  }
}

module.exports = {
  getAllUsers,
  createUser,
  login,
  deleteUser,
  getProfile,
  updateProfile,
  changePassword,
  updateUserByAdmin,
};
