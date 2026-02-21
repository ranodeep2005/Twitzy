const mongoose = require("mongoose");

const CommentSchema = new mongoose.Schema({
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, maxlength: 280, trim: true }
}, { timestamps: true });

const TweetSchema = new mongoose.Schema({
    content: {
        type: String,
        required: true,
        maxlength: 280,
        trim: true
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    image: {
        type: String,
        default: ""
    },
    likes: [
        { type: mongoose.Schema.Types.ObjectId, ref: "User" }
    ],
    comments: [CommentSchema],
    sentiment: {
        label: { type: String, enum: ["positive", "negative", "neutral"], default: "neutral" },
        score: { type: Number, default: 0 },
        flagged: { type: Boolean, default: false }
    }
}, { timestamps: true });

module.exports = mongoose.model("Tweet", TweetSchema);
