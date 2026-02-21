const express = require("express");
const router = express.Router();
const Tweet = require("../models/Tweet");
const auth = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");
const { analyzeSentiment } = require("../utils/sentiment");

// CREATE tweet with optional image
router.post("/", auth, upload.single("image"), async (req, res) => {
    try {
        const { content } = req.body;
        if (!content || content.trim() === "") {
            return res.status(400).json({ message: "Tweet content cannot be empty" });
        }
        if (content.length > 280) {
            return res.status(400).json({ message: "Tweet cannot exceed 280 characters" });
        }

        const sentiment = analyzeSentiment(content);
        if (sentiment.flagged) {
            return res.status(400).json({ message: "Tweet flagged for inappropriate content. Please revise." });
        }

        const imageUrl = req.file ? `/uploads/${req.file.filename}` : "";
        const tweet = new Tweet({
            content,
            author: req.user.id,
            image: imageUrl,
            sentiment
        });

        await tweet.save();
        await tweet.populate("author", "username profilePic");
        res.status(201).json(tweet);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message || "Server error" });
    }
});

// GLOBAL FEED
router.get("/feed", auth, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const tweets = await Tweet.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("author", "username profilePic");

        res.json(tweets);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

// SEARCH tweets
router.get("/search", auth, async (req, res) => {
    try {
        const { q } = req.query;
        if (!q) return res.json([]);

        const tweets = await Tweet.find({
            content: { $regex: q, $options: "i" }
        })
            .sort({ createdAt: -1 })
            .limit(50)
            .populate("author", "username profilePic");

        res.json(tweets);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// TRENDING topics (simple version)
router.get("/trending", auth, async (req, res) => {
    try {
        const recentTweets = await Tweet.find().sort({ createdAt: -1 }).limit(100);
        const wordCounts = {};
        recentTweets.forEach(t => {
            const words = t.content.toLowerCase().match(/#[a-z0-9]+|[a-z]{4,}/g) || [];
            words.forEach(w => {
                wordCounts[w] = (wordCounts[w] || 0) + 1;
            });
        });

        const sorted = Object.entries(wordCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([word, count]) => ({ word, count }));

        res.json(sorted);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// LIKE toggle
router.put("/:id/like", auth, async (req, res) => {
    try {
        const tweet = await Tweet.findById(req.params.id);
        if (!tweet) return res.status(404).json({ message: "Tweet not found" });

        const userId = req.user.id;
        const index = tweet.likes.indexOf(userId);

        if (index > -1) {
            tweet.likes.splice(index, 1);
        } else {
            tweet.likes.push(userId);
        }

        await tweet.save();
        res.json({ liked: index === -1, likesCount: tweet.likes.length });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// COMMENT on tweet
router.post("/:id/comment", auth, async (req, res) => {
    try {
        const { text } = req.body;
        if (!text) return res.status(400).json({ message: "Comment cannot be empty" });

        const tweet = await Tweet.findById(req.params.id);
        if (!tweet) return res.status(404).json({ message: "Tweet not found" });

        tweet.comments.push({ author: req.user.id, text });
        await tweet.save();

        const populatedTweet = await Tweet.findById(req.params.id)
            .populate("comments.author", "username profilePic");

        res.json(populatedTweet.comments[populatedTweet.comments.length - 1]);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// DELETE tweet
router.delete("/:id", auth, async (req, res) => {
    try {
        const tweet = await Tweet.findById(req.params.id);
        if (!tweet) return res.status(404).json({ message: "Tweet not found" });
        if (tweet.author.toString() !== req.user.id) return res.status(403).json({ message: "Denied" });

        await tweet.deleteOne();
        res.json({ message: "Deleted" });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// USER tweets
router.get("/user/:userId", auth, async (req, res) => {
    try {
        const tweets = await Tweet.find({ author: req.params.userId })
            .sort({ createdAt: -1 })
            .populate("author", "username profilePic");
        res.json(tweets);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
