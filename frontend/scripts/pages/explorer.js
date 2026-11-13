import { createMap } from "../map/map.js";

const API_BASE = window.EJ_API_BASE || "http://127.0.0.1:8000";
const map = createMap("map");

const markersLayer = L.markerClusterGroup ? L.markerClusterGroup() : L.layerGroup();
map.addLayer(markersLayer);
let searchCircle = null;

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

async function fetchJSON(path) {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function renderMarker(s) {
  if (s.latitude == null || s.longitude == null) return;
  const marker = L.marker([s.latitude, s.longitude]);
  const popup = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = s.name;
  popup.appendChild(title);

  const details = document.createElement("p");
  details.textContent = `${s.description || ""}\n${s.category}\nAutor: ${s.author || "—"}\nLicencia: ${s.license || "—"}\nPrecisión: ${s.location_precision || "—"}`;
  details.style.whiteSpace = "pre-line";
  popup.appendChild(details);

  if (s.audio_url) {
    try {
      const audioUrl = new URL(s.audio_url);
      if (["http:", "https:"].includes(audioUrl.protocol)) {
        const audio = document.createElement("audio");
        audio.controls = true;
        audio.src = audioUrl.href;
        audio.style.width = "220px";
        popup.appendChild(audio);
      }
    } catch {
      console.warn("URL de audio inválida", s.audio_url);
    }
  }

  const button = document.createElement("button");
  button.className = "btn btn-secondary sonify-btn";
  button.dataset.lat = String(s.latitude);
  button.dataset.lon = String(s.longitude);
  button.textContent = "Sonificar esta ubicación";
  popup.appendChild(button);

  marker.bindPopup(popup);
  markersLayer.addLayer(marker);
}

function renderAccessibleList(items) {
  const el = document.getElementById("accessible-list");
  if (!items.length) {
    el.innerHTML = "<p class='muted'>No hay grabaciones geolocalizadas disponibles.</p>";
    return;
  }
  const rows = items.map((s) => `
    <tr>
      <td>${escapeHtml(s.name)}</td>
      <td>${escapeHtml(s.category)}</td>
      <td>${escapeHtml(s.region || s.country || "—")}</td>
      <td>${escapeHtml(s.location_precision || "—")}</td>
      <td><button class="btn btn-secondary sonify-btn" data-lat="${s.latitude}" data-lon="${s.longitude}">Sonificar</button></td>
    </tr>
  `).join("");
  el.innerHTML = `
    <table class="data-table">
      <thead><tr><th>Nombre</th><th>Categoría</th><th>Ubicación</th><th>Precisión</th><th>Acción</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
  el.querySelectorAll(".sonify-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sessionStorage.setItem("ej-sonify-lat", btn.dataset.lat);
      sessionStorage.setItem("ej-sonify-lon", btn.dataset.lon);
      window.location.href = "music.html";
    });
  });
}

// delegación para popups
map.on("popupopen", (e) => {
  const btn = e.popup.getElement()?.querySelector(".sonify-btn");
  if (btn) {
    btn.addEventListener("click", () => {
      sessionStorage.setItem("ej-sonify-lat", btn.dataset.lat);
      sessionStorage.setItem("ej-sonify-lon", btn.dataset.lon);
      window.location.href = "music.html";
    });
  }
});

function renderResults(items) {
  const el = document.getElementById("results");
  el.innerHTML = "";
  items.forEach((s) => {
    const card = document.createElement("article");
    card.className = "card";
    const img = s.image_url ? `<img src="${escapeHtml(s.image_url)}" alt="${escapeHtml(s.name)}" class="sound-image" loading="lazy" />` : "";
    card.innerHTML = `${img}<h3>${escapeHtml(s.name)}</h3><p>${escapeHtml(s.description || "")}</p>`;
    el.appendChild(card);
  });
}

async function loadGeoSounds() {
  try {
    const items = await fetchJSON("/api/geo/sounds");
    markersLayer.clearLayers();
    items.forEach(renderMarker);
    const emptyEl = document.getElementById("map-empty");
    emptyEl.hidden = items.length > 0;
    renderResults(items);
    renderAccessibleList(items);
  } catch (e) {
    console.error(e);
  }
}

async function search() {
  const lat = parseFloat(document.getElementById("lat").value);
  const lon = parseFloat(document.getElementById("lon").value);
  const radius = parseFloat(document.getElementById("radius").value);
  if (Number.isNaN(lat) || Number.isNaN(lon)) return;
  try {
    const data = await fetchJSON(`/api/geo/search?lat=${lat}&lon=${lon}&radius_km=${radius}`);
    markersLayer.clearLayers();
    data.items.forEach(renderMarker);
    if (searchCircle) map.removeLayer(searchCircle);
    searchCircle = L.circle([lat, lon], { radius: radius * 1000, color: "#4fd1ff", fillOpacity: 0.05 }).addTo(map);
    map.setView([lat, lon], 6);
    document.getElementById("map-empty").hidden = data.items.length > 0;
    renderResults(data.items);
    renderAccessibleList(data.items);
  } catch (e) {
    console.error(e);
  }
}

document.getElementById("search-btn").addEventListener("click", search);

loadGeoSounds();
