import { apiJSON, clearSession, logoutSession, saveSession } from "../api/client.js";

const profileOutput = document.getElementById("profile");

function recoverySessionFromUrl() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");
  if (params.get("type") !== "recovery" || !accessToken) return;
  saveSession({ access_token: accessToken, refresh_token: refreshToken });
  document.getElementById("reset-password").hidden = false;
  history.replaceState(null, "", window.location.pathname);
}

recoverySessionFromUrl();

document.getElementById("signup").addEventListener("click", async () => {
  try {
    const data = await apiJSON("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: document.getElementById("su-email").value,
        password: document.getElementById("su-pass").value,
      }),
    });
    const activeSession = saveSession(data);
    alert(activeSession ? "Registro completado y sesión iniciada" : (data.message || "Registro completado. Revisa tu email."));
  } catch (error) {
    alert(`Error: ${error.message}`);
  }
});

document.getElementById("login").addEventListener("click", async () => {
  try {
    const data = await apiJSON("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: document.getElementById("li-email").value,
        password: document.getElementById("li-pass").value,
      }),
    });
    saveSession(data);
    alert("Sesión iniciada");
  } catch (error) {
    alert(`Error: ${error.message}`);
  }
});

document.getElementById("recover").addEventListener("click", async () => {
  try {
    const data = await apiJSON("/api/auth/recover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: document.getElementById("recovery-email").value }),
    });
    alert(data.message);
  } catch (error) {
    alert(`Error: ${error.message}`);
  }
});

document.getElementById("update-password").addEventListener("click", async () => {
  try {
    const data = await apiJSON("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: document.getElementById("new-password").value }),
    }, true);
    document.getElementById("reset-password").hidden = true;
    clearSession();
    alert(`${data.message}. Inicia sesión nuevamente.`);
  } catch (error) {
    alert(`Error: ${error.message}`);
  }
});

document.getElementById("me").addEventListener("click", async () => {
  try {
    const data = await apiJSON("/api/auth/me", {}, true);
    profileOutput.textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    profileOutput.textContent = `Error: ${error.message}`;
  }
});

document.getElementById("logout").addEventListener("click", async () => {
  try {
    await logoutSession();
    profileOutput.textContent = "Sesión cerrada";
  } catch (error) {
    clearSession();
    profileOutput.textContent = `Sesión local cerrada: ${error.message}`;
  }
});
