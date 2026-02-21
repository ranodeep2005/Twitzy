// feed.js - Reactive logic for Twitzy Home Feed
const tweetText = document.getElementById("tweetText");
const feedContainer = document.getElementById("feedContainer");
const qAvatar = document.getElementById("qAvatar");
const qName = document.getElementById("qName");
const qHandle = document.getElementById("qHandle");
const imgPreview = document.getElementById("imgPreview");
const imagePreview = document.getElementById("imagePreview");
const imageInput = document.getElementById("imageInput");
const postBtn = document.getElementById("postBtn");

let selectedFile = null;

document.addEventListener("DOMContentLoaded", async () => {
    if (!requireAuth()) return;
    initUser();
    loadFeed();
    loadTrends();
    setupTextarea();
});

function initUser() {
    const user = getUser();
    qName.textContent = user.username || "User";
    qHandle.textContent = `@${user.username || "user"}`;

    const apiUrlBase = API_URL.replace("/api", "");

    if (user.profilePic) {
        qAvatar.style.backgroundImage = `url(${apiUrlBase}${user.profilePic})`;
        qAvatar.style.backgroundSize = "cover";
        qAvatar.style.backgroundPosition = "center";
        qAvatar.textContent = "";

        const cAv = document.getElementById("composeAvatar");
        cAv.style.backgroundImage = `url(${apiUrlBase}${user.profilePic})`;
        cAv.style.backgroundSize = "cover";
        cAv.style.backgroundPosition = "center";
        cAv.textContent = "";
    } else {
        qAvatar.textContent = (user.username || "?")[0].toUpperCase();
        document.getElementById("composeAvatar").textContent = (user.username || "?")[0].toUpperCase();
    }

    document.getElementById("myProfileLink").href = `profile.html?id=${user.id}`;
}

function setupTextarea() {
    tweetText.addEventListener("input", () => {
        tweetText.style.height = "auto";
        tweetText.style.height = tweetText.scrollHeight + "px";
        postBtn.disabled = tweetText.value.trim().length === 0 && !selectedFile;
    });
}

function previewImage(e) {
    const file = e.target.files[0];
    if (file) {
        selectedFile = file;
        const reader = new FileReader();
        reader.onload = (re) => {
            imgPreview.src = re.target.result;
            imagePreview.style.display = "block";
            postBtn.disabled = false;
        };
        reader.readAsDataURL(file);
    }
}

function clearImage() {
    selectedFile = null;
    imageInput.value = "";
    imagePreview.style.display = "none";
    postBtn.disabled = tweetText.value.trim().length === 0;
}

async function postTweet() {
    try {
        postBtn.disabled = true;
        postBtn.textContent = "Posting...";

        const formData = new FormData();
        formData.append("content", tweetText.value);
        if (selectedFile) formData.append("image", selectedFile);

        await apiFetch("/tweet", {
            method: "POST",
            body: formData
        });

        tweetText.value = "";
        clearImage();
        tweetText.style.height = "auto";
        loadFeed();
    } catch (err) {
        alert(err.message);
    } finally {
        postBtn.textContent = "Post";
        postBtn.disabled = tweetText.value.trim().length === 0 && !selectedFile;
    }
}

async function loadFeed() {
    try {
        feedContainer.innerHTML = '<div class="feed-spinner"><div class="spinner"></div></div>';
        const tweets = await apiFetch("/tweet/feed");
        renderTweets(tweets);
    } catch (err) {
        feedContainer.innerHTML = `<p style="padding:20px; color:var(--text-muted);">Failed to load feed: ${err.message}</p>`;
    }
}

function renderTweets(tweets) {
    if (tweets.length === 0) {
        feedContainer.innerHTML = `<div style="text-align:center; padding:40px; color:var(--text-muted);">
            <i data-lucide="ghost" style="width:48px; height:48px; margin-bottom:16px;"></i>
            <p>No tweets yet. Be the first to post!</p>
        </div>`;
        lucide.createIcons();
        return;
    }

    feedContainer.innerHTML = tweets.map(t => tweetCard(t)).join("");
    lucide.createIcons();
}

function tweetCard(t) {
    const user = getUser();
    const isLiked = t.likes.includes(user.id);
    const sentiment = t.sentiment || { label: 'neutral' };
    const sentimentClass = `s-${sentiment.label}`;
    const time = timeAgo(t.createdAt);
    const apiUrlBase = API_URL.replace("/api", "");

    const avatarHtml = t.author.profilePic
        ? `<div class="tw-avatar" style="background-image: url(${apiUrlBase}${t.author.profilePic}); background-size: cover; background-position: center;"></div>`
        : `<div class="tw-avatar" style="background:var(--accent); display:flex; align-items:center; justify-content:center; color:#fff; font-weight:700;">${(t.author.username || "?")[0].toUpperCase()}</div>`;

    return `
        <div class="tweet-card" id="tweet-${t._id}">
            <div class="tweet-head">
                <a href="profile.html?id=${t.author._id}">${avatarHtml}</a>
                <div class="tw-meta">
                    <div style="display:flex; align-items:center;">
                        <a href="profile.html?id=${t.author._id}" class="tw-author">${t.author.username}</a>
                        <span class="sentiment-badge ${sentimentClass}">${sentiment.label}</span>
                    </div>
                    <span class="tw-handle-time">@${t.author.username} • ${time}</span>
                </div>
                ${t.author._id === user.id ? `<button onclick="deleteTweet('${t._id}')" style="margin-left:auto; color:var(--text-muted);"><i data-lucide="trash-2" style="width:18px;"></i></button>` : ''}
            </div>
            <div class="tw-content">${escapeHTML(t.content)}</div>
            ${t.image ? `<img src="${apiUrlBase}${t.image}" class="tw-image" onclick="window.open('${apiUrlBase}${t.image}', '_blank')" style="cursor:zoom-in" />` : ''}
            <div class="tw-footer">
                <button class="tw-action ${isLiked ? 'liked' : ''}" onclick="toggleLike('${t._id}', this)">
                    <i data-lucide="heart" style="fill: ${isLiked ? 'var(--danger)' : 'transparent'}"></i>
                    <span>${t.likes.length}</span>
                </button>
                <button class="tw-action" onclick="focusComment('${t._id}')">
                    <i data-lucide="message-circle"></i>
                    <span>${t.comments?.length || 0}</span>
                </button>
                <button class="tw-action" onclick="copyLink('${t._id}')">
                    <i data-lucide="share-2"></i>
                </button>
            </div>
        </div>
    `;
}

async function toggleLike(id, btn) {
    try {
        const data = await apiFetch(`/tweet/${id}/like`, { method: "PUT" });
        const icon = btn.querySelector("i");
        const count = btn.querySelector("span");

        if (data.liked) {
            btn.classList.add("liked");
            icon.style.fill = "var(--danger)";
        } else {
            btn.classList.remove("liked");
            icon.style.fill = "transparent";
        }
        count.textContent = data.likesCount;
    } catch (err) { console.error(err); }
}

async function deleteTweet(id) {
    if (!confirm("Delete this tweet?")) return;
    try {
        await apiFetch(`/tweet/${id}`, { method: "DELETE" });
        const el = document.getElementById(`tweet-${id}`);
        el.style.opacity = "0";
        el.style.transform = "scale(0.95)";
        setTimeout(() => el.remove(), 300);
    } catch (err) { alert(err.message); }
}

async function loadTrends() {
    try {
        const trends = await apiFetch("/tweet/trending");
        const container = document.getElementById("trendsContainer");
        if (trends.length === 0) {
            container.innerHTML = '<p class="trend-meta">No trends yet</p>';
            return;
        }
        container.innerHTML = trends.map(tr => `
            <div class="trend-item" onclick="searchFor('${tr.word}')">
                <span class="trend-meta">Trending</span>
                <span class="trend-tag">#${tr.word}</span>
                <span class="trend-meta">${tr.count} Tweets</span>
            </div>
        `).join("");
    } catch (err) { }
}

async function handleSearch(e) {
    if (e.key === "Enter") {
        searchFor(e.target.value);
    }
}

async function searchFor(query) {
    if (!query) {
        document.querySelector(".page-title").textContent = "Home";
        return loadFeed();
    }
    document.getElementById("searchInput").value = query;
    try {
        feedContainer.innerHTML = '<div class="feed-spinner"><div class="spinner"></div></div>';
        const tweets = await apiFetch(`/tweet/search?q=${encodeURIComponent(query)}`);
        document.querySelector(".page-title").textContent = `Search: ${query}`;
        renderTweets(tweets);
    } catch (err) {
        feedContainer.innerHTML = '<p>Search failed</p>';
    }
}

function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

function openExplore() {
    searchFor("");
    document.querySelector(".page-title").textContent = "Explore";
}

function copyLink(id) {
    const url = window.location.origin + "/pages/feed.html?id=" + id;
    navigator.clipboard.writeText(url);
    alert("Link copied to clipboard!");
}
let activeTweetId = null;
const commentModal = document.getElementById("commentModal");
const commentThread = document.getElementById("commentThread");
const replyText = document.getElementById("replyText");

function focusComment(tweetId) {
    activeTweetId = tweetId;
    commentModal.style.display = "flex";
    loadComments(tweetId);
}

function closeCommentModal() {
    commentModal.style.display = "none";
    activeTweetId = null;
    commentThread.innerHTML = "";
}

async function loadComments(tweetId) {
    try {
        commentThread.innerHTML = '<div class="spinner" style="margin:20px auto;"></div>';
        const tweet = await apiFetch(`/tweet/${tweetId}`);
        renderComments(tweet.comments || []);
    } catch (err) {
        commentThread.innerHTML = '<p>Error loading comments</p>';
    }
}

function renderComments(comments) {
    if (comments.length === 0) {
        commentThread.innerHTML = '<p style="text-align:center; color:var(--text-muted); padding:20px;">No replies yet.</p>';
        return;
    }
    const apiUrlBase = API_URL.replace("/api", "");
    commentThread.innerHTML = comments.map(c => {
        const avatarHtml = c.author.profilePic
            ? `<img src="${apiUrlBase}${c.author.profilePic}" style="width:32px; height:32px; border-radius:50%; object-fit:cover;">`
            : `<div style="width:32px; height:32px; border-radius:50%; background:var(--accent); display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:700;">${c.author.username[0].toUpperCase()}</div>`;

        return `
            <div class="comment-item">
                ${avatarHtml}
                <div class="comment-meta">
                    <a href="profile.html?id=${c.author._id}" class="comment-author">@${c.author.username}</a>
                    <div class="comment-text">${escapeHTML(c.text)}</div>
                </div>
            </div>
        `;
    }).join("");
}

async function postComment() {
    if (!replyText.value.trim() || !activeTweetId) return;
    const btn = document.getElementById("replyBtn");
    try {
        btn.disabled = true;
        const comment = await apiFetch(`/tweet/${activeTweetId}/comment`, {
            method: "POST",
            body: JSON.stringify({ text: replyText.value.trim() })
        });
        replyText.value = "";
        loadComments(activeTweetId);

        // Update count on feed
        const tweetEl = document.getElementById(`tweet-${activeTweetId}`);
        if (tweetEl) {
            const countEl = tweetEl.querySelector('button[onclick*="focusComment"] span');
            if (countEl) countEl.textContent = parseInt(countEl.textContent) + 1;
        }
    } catch (err) {
        alert(err.message);
    } finally {
        btn.disabled = false;
    }
}
