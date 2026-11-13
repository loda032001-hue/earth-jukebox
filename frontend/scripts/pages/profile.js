import { apiJSON, logoutSession } from "../api/client.js";

const status = document.getElementById("profile-status");
const email = document.getElementById("profile-email");
const displayName = document.getElementById("display-name");
const preferredVolume = document.getElementById("preferred-volume");
const reducedMotion = document.getElementById("reduced-motion");

async function loadProfile() {
  try {
    const profile = await apiJSON("/api/auth/me", {}, true);
    email.value = profile.email || "";
    displayName.value = profile.display_name || "";
    preferredVolume.value = String(profile.preferences?.masterVolume ?? 0.7);
    reducedMotion.checked = Boolean(profile.preferences?.reducedMotion);
    status.textContent = "Perfil cargado";
  } catch (error) {
    status.textContent = error.message;
  }
}

document.getElementById("save-profile").addEventListener("click", async () => {
  try {
    await apiJSON("/api/auth/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        display_name: displayName.value.trim() || null,
        preferences: {
          masterVolume: Number(preferredVolume.value),
          reducedMotion: reducedMotion.checked,
        },
      }),
    }, true);
    status.textContent = "Perfil guardado";
  } catch (error) {
    status.textContent = `No se pudo guardar: ${error.message}`;
  }
});

document.getElementById("profile-logout").addEventListener("click", async () => {
  await logoutSession();
  window.location.href = "account.html";
});

loadProfile();
