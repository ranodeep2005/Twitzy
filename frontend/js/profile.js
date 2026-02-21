// profile.js - Reactive logic for Twitzy Profile Page
const feedContainer = document.getElementById("feedContainer");
const pName = document.getElementById("pName");
const pHandle = document.getElementById("pHandle");
const pBio = document.getElementById("pBio");
const pAvatar = document.getElementById("pAvatar");
const pCover = document.getElementById("pCover");
const followingCount = document.getElementById("followingCount");
const followersCount = document.getElementById("followersCount");
const pTweetCount = document.getElementById("pTweetCount");
const followBtn = document.getElementById("followBtn");
const editBtn = document.getElementById("editBtn");

let profileUserId = null;

document.addEventListener("DOMContentLoaded", async () => {
  if (!requireAuth()) return;
  const urlParams = new URLSearchParams(window.location.search);
  profileUserId = urlParams.get("id");

  if (!profileUserId) {
    profileUserId = getUser().id;
  }

  initSidebar();
  loadProfile();
  loadUserTweets();
});

function initSidebar() {
  const user = getUser();
  document.getElementById("qName").textContent = user.username;
  document.getElementById("qHandle").textContent = `@${user.username}`;
  const qa = document.getElementById("qAvatar");
  const apiUrlBase = API_URL.replace("/api", "");

  if (user.profilePic) {
    qa.style.backgroundImage = `url(${apiUrlBase}${user.profilePic})`;
    qa.style.backgroundSize = "cover";
    qa.style.backgroundPosition = "center";
    qa.textContent = "";
  } else {
    qa.textContent = user.username[0].toUpperCase();
  }
  document.getElementById("myProfileLink").href = `profile.html?id=${user.id}`;
}

async function loadProfile() {
  try {
    const user = await apiFetch(`/user/${profileUserId}`);
    const me = getUser();
    const apiUrlBase = API_URL.replace("/api", "");

    pName.textContent = user.username;
    document.getElementById("pTitleName").textContent = user.username;
    pHandle.textContent = `@${user.username}`;
    pBio.textContent = user.bio || "No bio yet.";

    followersCount.textContent = user.followers.length;
    followingCount.textContent = user.following.length;

    if (user.profilePic) {
      pAvatar.style.backgroundImage = `url(${apiUrlBase}${user.profilePic})`;
      pAvatar.style.backgroundSize = "cover";
      pAvatar.style.backgroundPosition = "center";
      pAvatar.textContent = "";
    } else {
      pAvatar.textContent = (user.username || "?")[0].toUpperCase();
      pAvatar.style.backgroundImage = "none";
      pAvatar.style.display = "flex";
      pAvatar.style.alignItems = "center";
      pAvatar.style.justifyContent = "center";
      pAvatar.style.background = "var(--accent)";
      pAvatar.style.color = "#fff";
      pAvatar.style.fontWeight = "800";
    }

    if (user.coverPic) {
      pCover.src = `${apiUrlBase}${user.coverPic}`;
      pCover.style.display = "block";
    } else {
      pCover.style.display = "none";
    }

    if (user._id === me.id) {
      editBtn.style.display = "block";
      followBtn.style.display = "none";
    } else {
      editBtn.style.display = "none";
      followBtn.style.display = "block";
      const isFollowing = user.followers.some(f => f._id === me.id || f === me.id);
      updateFollowBtn(isFollowing);
    }
  } catch (err) {
    console.error(err);
  }
}

function updateFollowBtn(isFollowing) {
  if (isFollowing) {
    followBtn.textContent = "Following";
    followBtn.classList.add("following");
  } else {
    followBtn.textContent = "Follow";
    followBtn.classList.remove("following");
  }
}

async function toggleFollow() {
  try {
    const data = await apiFetch(`/user/${profileUserId}/follow`, { method: "PUT" });
    updateFollowBtn(data.following);
    followersCount.textContent = parseInt(followersCount.textContent) + (data.following ? 1 : -1);
  } catch (err) { alert(err.message); }
}

async function loadUserTweets() {
  try {
    feedContainer.innerHTML = '<div class="feed-spinner"><div class="spinner"></div></div>';
    const tweets = await apiFetch(`/tweet/user/${profileUserId}`);
    pTweetCount.textContent = `${tweets.length} Tweets`;
    if (tweets.length === 0) {
      feedContainer.innerHTML = `<p style="color:var(--text-muted); text-align:center; padding:20px;">No tweets yet.</p>`;
      return;
    }
    feedContainer.innerHTML = tweets.map(t => tweetCard(t)).join("");
    lucide.createIcons();
  } catch (err) {
    feedContainer.innerHTML = `<p>Error loading tweets</p>`;
  }
}

function tweetCard(t) {
  const user = getUser();
  const isLiked = t.likes.includes(user.id);
  const time = timeAgo(t.createdAt);
  const apiUrlBase = API_URL.replace("/api", "");

  const avatarHtml = t.author.profilePic
    ? `<div class="tw-avatar" style="background-image: url(${apiUrlBase}${t.author.profilePic}); background-size: cover; background-position: center;"></div>`
    : `<div class="tw-avatar" style="background:var(--accent); display:flex; align-items:center; justify-content:center; color:#fff; font-weight:700;">${(t.author.username || "?")[0].toUpperCase()}</div>`;

  return `
        <div class="tweet-card" id="tweet-${t._id}">
            <div class="tweet-head">
                ${avatarHtml}
                <div class="tw-meta">
                    <div style="display:flex; align-items:center;">
                        <span class="tw-author">${t.author.username}</span>
                    </div>
                    <span class="tw-handle-time">@${t.author.username} • ${time}</span>
                </div>
            </div>
            <div class="tw-content" style="margin-left:0;">${escapeHTML(t.content)}</div>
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
            </div>
        </div>
    `;
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

const editModal = document.getElementById("editModal");
const editUsername = document.getElementById("editUsername");
const editBio = document.getElementById("editBio");
const editAvatarPreview = document.getElementById("editAvatarPreview");
const editCoverPreview = document.getElementById("editCoverPreview");

let newAvatarFile = null;
let newCoverFile = null;

function openEditModal() {
  editUsername.value = pName.textContent;
  editBio.value = pBio.textContent === "No bio yet." ? "" : pBio.textContent;

  if (pAvatar.style.backgroundImage) {
    editAvatarPreview.style.backgroundImage = pAvatar.style.backgroundImage;
    editAvatarPreview.style.backgroundSize = "cover";
    editAvatarPreview.textContent = "";
  } else {
    editAvatarPreview.textContent = pAvatar.textContent;
    editAvatarPreview.style.backgroundImage = "none";
  }

  if (pCover.style.display !== "none") {
    editCoverPreview.src = pCover.src;
    editCoverPreview.style.display = "block";
  } else {
    editCoverPreview.style.display = "none";
  }

  editModal.style.display = "flex";
  lucide.createIcons();
}

function closeEditModal() {
  editModal.style.display = "none";
  newAvatarFile = null;
  newCoverFile = null;
}

function previewEditImage(input, targetId) {
  const file = input.files[0];
  if (!file) return;

  if (targetId === 'editAvatarPreview') newAvatarFile = file;
  else newCoverFile = file;

  const reader = new FileReader();
  reader.onload = (e) => {
    const el = document.getElementById(targetId);
    if (el.tagName === 'IMG') {
      el.src = e.target.result;
      el.style.display = "block";
    } else {
      el.style.backgroundImage = `url(${e.target.result})`;
      el.style.backgroundSize = "cover";
      el.style.backgroundPosition = "center";
      el.textContent = "";
    }
  };
  reader.readAsDataURL(file);
}

async function saveProfile() {
  const btn = document.getElementById("saveProfileBtn");
  try {
    btn.disabled = true;
    btn.textContent = "Saving...";

    const formData = new FormData();
    formData.append("username", editUsername.value.trim());
    formData.append("bio", editBio.value.trim());
    if (newAvatarFile) formData.append("profilePic", newAvatarFile);
    if (newCoverFile) formData.append("coverPic", newCoverFile);

    const updatedUser = await apiFetch("/user/me", {
      method: "PUT",
      body: formData
    });

    // Update local storage
    const current = getUser();
    saveAuth(getToken(), { ...current, ...updatedUser });

    closeEditModal();
    loadProfile(); // Re-load header info
    initSidebar(); // Update sidebar info
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Save";
  }
}

async function toggleFollow() {
  try {
    const data = await apiFetch(`/user/${profileUserId}/follow`, { method: "PUT" });
    updateFollowBtn(data.following);

    // Immediate UI Update for Followers Count
    const currentCount = parseInt(followersCount.textContent) || 0;
    followersCount.textContent = data.following ? currentCount + 1 : Math.max(0, currentCount - 1);

    // Also update local storage count if visiting self (though unlikely)
    const me = getUser();
    if (profileUserId === me.id) {
      // This case shouldn't happen as you don't follow yourself
    }
  } catch (err) { alert(err.message); }
}

async function handleSearch(e) {
  if (e.key === "Enter") {
    window.location.href = `feed.html?search=${encodeURIComponent(e.target.value)}`;
  }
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
                    <span class="comment-author">@${c.author.username}</span>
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
    await apiFetch(`/tweet/${activeTweetId}/comment`, {
      method: "POST",
      body: JSON.stringify({ text: replyText.value.trim() })
    });
    replyText.value = "";
    loadComments(activeTweetId);

    // Update count on page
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
