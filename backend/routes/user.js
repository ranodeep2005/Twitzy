const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const User = require("../models/User");

// Get current user min info
router.get("/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-passwordHash");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// SEARCH users
router.get("/search", auth, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json([]);
    const users = await User.find({
      username: { $regex: q, $options: "i" }
    }).select("username profilePic bio").limit(10);
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// GET profile by ID with stats
router.get("/:id", auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-passwordHash")
      .populate("followers", "username profilePic")
      .populate("following", "username profilePic");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// EDIT profile
const upload = require("../middleware/upload");
router.put("/me", auth, upload.fields([
  { name: 'profilePic', maxCount: 1 },
  { name: 'coverPic', maxCount: 1 }
]), async (req, res) => {
  try {
    const { bio, username } = req.body;
    const updates = {};
    if (bio !== undefined) updates.bio = bio;
    if (username) {
      // Check if username taken
      const existing = await User.findOne({ username, _id: { $ne: req.user.id } });
      if (existing) return res.status(400).json({ message: "Username taken" });
      updates.username = username;
    }

    if (req.files) {
      if (req.files.profilePic) updates.profilePic = `/uploads/${req.files.profilePic[0].filename}`;
      if (req.files.coverPic) updates.coverPic = `/uploads/${req.files.coverPic[0].filename}`;
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true }).select("-passwordHash");
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// FOLLOW toggle
router.put("/:id/follow", auth, async (req, res) => {
  try {
    if (req.params.id === req.user.id) return res.status(400).json({ message: "Cannot follow yourself" });

    const target = await User.findById(req.params.id);
    const me = await User.findById(req.user.id);

    if (!target || !me) return res.status(404).json({ message: "Not found" });

    const index = target.followers.indexOf(me._id);
    if (index > -1) {
      // Unfollow
      target.followers.splice(index, 1);
      me.following.splice(me.following.indexOf(target._id), 1);
    } else {
      // Follow
      target.followers.push(me._id);
      me.following.push(target._id);
    }

    await target.save();
    await me.save();
    res.json({ following: index === -1 });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;