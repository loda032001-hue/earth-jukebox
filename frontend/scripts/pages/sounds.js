import { apiFetch, apiJSON, hasSession } from "../api/client.js";

const listEl = document.getElementById("sounds-list");
const emptyEl = document.getElementById("sounds-empty");
const catSelect = document.getElementById("category-filter");
const searchInput = document.getElementById("search-input");
const applyBtn = document.getElementById("apply-filters");
const player = document.getElementById("audio-player");
const detailEl = document.getElementById("sound-detail");
const loadMoreBtn = document.getElementById("load-more");

let currentOffset = 0;
const PAGE_SIZE = 12;
let currentCategory = "";
let currentQuery = "";
const favoriteIds = new Set();

async function fetchJSON(path) {
  return apiJSON(path);
}

function renderCategories(cats) {
  cats.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c.slug;
    opt.textContent = c.name;
    catSelect.appendChild(opt);
  });
}

function appendSounds(items) {
  items.forEach((s) => {
    const card = document.createElement("article");
    card.className = "card";
    const img = s.image_url ? `<img src="${escapeHtml(s.image_url)}" alt="${escapeHtml(s.name)}" class="sound-image" loading="lazy" />` : "";
    card.innerHTML = `
      ${img}
      <h3>${escapeHtml(s.name)}</h3>
      <p>${escapeHtml(s.description || "")}</p>
      <p class="muted">Categoría: ${escapeHtml(s.category)} · Autor: ${escapeHtml(s.author || "—")} · Licencia: ${escapeHtml(s.license || "—")}</p>
      <button class="btn btn-secondary play-btn" data-id="${s.id}">Reproducir</button>
    `;
    card.querySelector(".play-btn").addEventListener("click", () => playSound(s));
    const favoriteButton = document.createElement("button");
    favoriteButton.className = "btn btn-secondary favorite-btn";
    favoriteButton.dataset.soundId = s.id;
    updateFavoriteButton(favoriteButton, favoriteIds.has(s.id));
    favoriteButton.addEventListener("click", () => toggleFavorite(s.id, favoriteButton));
    card.appendChild(favoriteButton);
    listEl.appendChild(card);
  });
}

function updateFavoriteButton(button, isFavorite) {
  button.textContent = isFavorite ? "Quitar de favoritos" : "Añadir a favoritos";
  button.setAttribute("aria-pressed", String(isFavorite));
}

async function toggleFavorite(soundId, button) {
  if (!hasSession()) {
    alert("Inicia sesión para guardar favoritos.");
    return;
  }
  const removing = favoriteIds.has(soundId);
  button.disabled = true;
  try {
    const response = await apiFetch(`/api/favorites${removing ? `/${soundId}` : ""}`, {
      method: removing ? "DELETE" : "POST",
      headers: {
        ...(removing ? {} : { "Content-Type": "application/json" }),
      },
      body: removing ? undefined : JSON.stringify({ sound_id: soundId }),
    }, true);
    if (!response.ok && response.status !== 409) throw new Error(`HTTP ${response.status}`);
    if (removing) favoriteIds.delete(soundId);
    else favoriteIds.add(soundId);
    updateFavoriteButton(button, !removing);
  } catch (error) {
    alert(`No se pudo actualizar el favorito: ${error.message}`);
  } finally {
    button.disabled = false;
  }
}

async function loadFavoriteIds() {
  if (!hasSession()) return;
  try {
    const response = await apiFetch("/api/favorites", {}, true);
    if (!response.ok) return;
    const favorites = await response.json();
    favorites.forEach((favorite) => favoriteIds.add(favorite.sound_id));
  } catch (error) {
    console.warn("No se pudieron precargar los favoritos", error);
  }
}

function playSound(s) {
  if (!s.audio_url) {
    detailEl.innerHTML = "<p>Esta grabación no tiene audio disponible.</p>";
    return;
  }
  player.src = s.audio_url;
  player.play().catch(() => {});
  detailEl.innerHTML = `
    <h3>${escapeHtml(s.name)}</h3>
    <p>${escapeHtml(s.description || "")}</p>
    <ul>
      <li><strong>Ubicación:</strong> ${escapeHtml(s.region || s.country || "No confirmada")}</li>
      <li><strong>Precisión:</strong> ${escapeHtml(s.location_precision || "—")}</li>
      <li><strong>Fuente:</strong> ${escapeHtml(s.source || "—")}</li>
      <li><strong>Licencia:</strong> ${escapeHtml(s.license || "—")}</li>
      <li><strong>Duración:</strong> ${s.duration_seconds ? s.duration_seconds + " s" : "—"}</li>
    </ul>
  `;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

async function load(reset = false) {
  if (reset) {
    listEl.innerHTML = "";
    currentOffset = 0;
    emptyEl.hidden = true;
  }
  try {
    const params = new URLSearchParams();
    if (currentCategory) params.set("category", currentCategory);
    if (currentQuery) params.set("q", currentQuery);
    params.set("limit", String(PAGE_SIZE));
    params.set("offset", String(currentOffset));
    const data = await fetchJSON(`/api/sounds?${params.toString()}`);
    appendSounds(data.items);
    currentOffset += data.items.length;
    emptyEl.hidden = data.total > 0;
    loadMoreBtn.hidden = currentOffset >= data.total;
  } catch (e) {
    listEl.innerHTML = `<p class="muted">No se pudo cargar el catálogo: ${escapeHtml(e.message)}</p>`;
  }
}

applyBtn.addEventListener("click", () => {
  currentCategory = catSelect.value;
  currentQuery = searchInput.value.trim();
  load(true);
});

loadMoreBtn.addEventListener("click", () => load(false));

async function init() {
  await loadFavoriteIds();
  try {
    const cats = await fetchJSON("/api/sounds/categories");
    renderCategories(cats);
  } catch (e) {
    console.warn(e);
  }
  load(true);
}

init();
