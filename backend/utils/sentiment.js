/**
 * Lightweight keyword + emoji sentiment analyzer.
 * Returns { label, score } where label is "positive" | "negative" | "neutral"
 * and score is a float from -1.0 to 1.0.
 */

const positiveWords = new Set([
    "love", "happy", "great", "awesome", "amazing", "wonderful", "fantastic", "beautiful",
    "excellent", "perfect", "good", "best", "brilliant", "incredible", "nice", "enjoy",
    "grateful", "thankful", "blessed", "celebrate", "excited", "joy", "win", "winning",
    "success", "proud", "hope", "inspire", "kind", "peace", "fun", "cool", "super",
    "lovely", "cheerful", "delightful", "outstanding", "magnificent", "superb", "thrilled",
    "yay", "congrats", "congratulations", "bravo", "hurray", "woohoo"
]);

const negativeWords = new Set([
    "hate", "sad", "terrible", "awful", "horrible", "disgusting", "worst", "bad", "ugly",
    "angry", "annoyed", "disappointed", "depressed", "miserable", "pathetic", "stupid",
    "dumb", "boring", "fail", "failure", "sick", "hurt", "pain", "cry", "crying", "die",
    "death", "kill", "suck", "sucks", "trash", "garbage", "waste", "useless", "broken",
    "ruined", "nightmare", "disaster", "toxic", "abuse", "violence", "rage", "furious"
]);

const positiveEmojis = new Set([
    "😀", "😃", "😄", "😁", "😊", "🥰", "😍", "🤩", "😎", "🥳", "🎉", "🎊", "❤️", "💕",
    "💖", "💗", "💙", "💚", "💛", "🧡", "💜", "🤗", "👍", "👏", "🙌", "💪", "🔥", "⭐",
    "🌟", "✨", "🏆", "🎯", "✅", "💯", "🌈", "☀️", "🌸", "🦋"
]);

const negativeEmojis = new Set([
    "😢", "😭", "😡", "🤬", "😤", "💔", "😞", "😔", "😰", "😱", "🤮", "💀", "☠️", "👎",
    "😠", "🙁", "😣", "😖", "😫", "😩", "😿", "❌", "⛔", "🚫", "😒", "😑", "🤢"
]);

// Profanity list for content moderation
const profanity = new Set([
    "fuck", "shit", "asshole", "bitch", "bastard", "damn", "crap", "dick", "pussy",
    "nigger", "faggot", "retard", "whore", "slut"
]);

function analyzeSentiment(text) {
    if (!text) return { label: "neutral", score: 0, flagged: false };

    const lower = text.toLowerCase();
    const words = lower.match(/[a-z']+/g) || [];
    const chars = [...text];

    let score = 0;

    // Word scoring
    for (const w of words) {
        if (positiveWords.has(w)) score += 1;
        if (negativeWords.has(w)) score -= 1;
    }

    // Emoji scoring
    for (const ch of chars) {
        if (positiveEmojis.has(ch)) score += 0.5;
        if (negativeEmojis.has(ch)) score -= 0.5;
    }

    // Check for profanity
    let flagged = false;
    for (const w of words) {
        if (profanity.has(w)) { flagged = true; break; }
    }

    // Normalize score to -1..1
    const maxPossible = Math.max(words.length, 1);
    const normalized = Math.max(-1, Math.min(1, score / Math.sqrt(maxPossible)));

    let label = "neutral";
    if (normalized > 0.15) label = "positive";
    else if (normalized < -0.15) label = "negative";

    return { label, score: Math.round(normalized * 100) / 100, flagged };
}

module.exports = { analyzeSentiment };
