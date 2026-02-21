// config.js - Global configuration
const IS_PRODUCTION = window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1";
const API_URL = IS_PRODUCTION
    ? "https://your-backend-url.render.com/api" // Update this after deploying your backend to Render
    : "http://localhost:5000/api";

const getToken = () => localStorage.getItem("token");
const getUser = () => JSON.parse(localStorage.getItem("user") || "{}");

const saveAuth = (token, user) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
};

const logout = () => {
    localStorage.clear();
    window.location.href = "login.html";
};

const requireAuth = () => {
    if (!getToken()) {
        window.location.href = "login.html";
        return false;
    }
    return true;
};

// UI Helpers
const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + "y";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + "mo";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + "d";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + "h";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + "m";
    return Math.floor(seconds) + "s";
};

// Global Fetch Wrapper
async function apiFetch(endpoint, options = {}) {
    const token = getToken();
    const headers = { ...options.headers };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    // Don't set Content-Type if FormData is used (fetch sets it automatically with boundary)
    if (options.body && !(options.body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Request failed");
    return data;
}
