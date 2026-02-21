// Register JS
document.addEventListener("DOMContentLoaded", () => {
    if (getToken()) window.location.href = "feed.html";

    const registerForm = document.getElementById("registerForm");
    const alertEl = document.getElementById("alert");
    const submitBtn = document.getElementById("submitBtn");

    registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        alertEl.style.display = "none";

        const username = document.getElementById("username").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        if (password.length < 6) {
            showError("Password must be at least 6 characters");
            return;
        }

        try {
            submitBtn.disabled = true;
            submitBtn.textContent = "Creating Account...";

            const data = await apiFetch("/auth/register", {
                method: "POST",
                body: JSON.stringify({ username, email, password })
            });

            saveAuth(data.token, data.user);
            window.location.href = "feed.html";
        } catch (err) {
            showError(err.message);
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = "Create Account";
        }
    });

    function showError(msg) {
        alertEl.textContent = msg;
        alertEl.style.display = "block";
    }
});
