// Login JS
document.addEventListener("DOMContentLoaded", () => {
    if (getToken()) window.location.href = "feed.html";

    const loginForm = document.getElementById("loginForm");
    const alertEl = document.getElementById("alert");
    const submitBtn = document.getElementById("submitBtn");

    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        alertEl.style.display = "none";

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        try {
            submitBtn.disabled = true;
            submitBtn.textContent = "Signing in...";

            const data = await apiFetch("/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password })
            });

            saveAuth(data.token, data.user);
            window.location.href = "feed.html";
        } catch (err) {
            alertEl.textContent = err.message;
            alertEl.style.display = "block";
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = "Sign In";
        }
    });
});
