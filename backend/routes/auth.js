const express = require("express");
const router = express.Router();
const User = require("../models/User");
const jwt = require("jsonwebtoken");

// Helper to hide password in response
const safeUser = (user) => ({
  id: user._id,
  username: user.username,
  email: user.email,
  profilePic: user.profilePic,
  bio: user.bio,
  followers: user.followers,
  following: user.following
});

// REGISTER
router.post("/register", async (req, res) => {
  const { username, email, password } = req.body;
  try {
    // Check duplicates
    const userExists = await User.findOne({
      $or: [{ email }, { username }]
    });
    if (userExists) {
      return res.status(400).json({ message: "Username or Email already exists" });
    }

    // ✅ Fix 1: Pass raw password — pre-save hook in User.js will hash it
    const newUser = new User({ username, email, passwordHash: password });
    await newUser.save();

    // ✅ Fix 2: Use process.env.JWT_SECRET (not hardcoded string)
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.status(201).json({ token, user: safeUser(newUser) });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    // ✅ Fix 2: Use process.env.JWT_SECRET consistently
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.status(200).json({ token, user: safeUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;