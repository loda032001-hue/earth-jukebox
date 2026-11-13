import { apiFetch, apiJSON, hasSession } from "../api/client.js";

const list = document.getElementById("list");

function renderEmpty(message) {
  list.replaceChildren();
  const text = document.createElement("p");
  text.className = "muted";
  text.textContent = message;
  list.appendChild(text);
}

document.getElementById("load").addEventListener("click", async () => {
  if (!hasSession()) {
    renderEmpty("Inicia sesión para consultar tus favoritos.");
    return;
  }

  try {
    const favorites = await apiJSON("/api/favorites", {}, true);
    if (!Array.isArray(favorites) || favorites.length === 0) {
      renderEmpty("Sin favoritos.");
      return;
    }

    list.replaceChildren();
    favorites.forEach((favorite) => {
      const sound = favorite.sound;
      const card = document.createElement("article");
      card.className = "card";
      const title = document.createElement("h3");
      title.textContent = sound?.name || "Sonido no disponible";
      card.appendChild(title);

      if (sound?.description) {
        const description = document.createElement("p");
        description.textContent = sound.description;
        card.appendChild(description);
      }

      const metadata = document.createElement("p");
      metadata.className = "muted";
      metadata.textContent = `${sound?.category || "other"} · ${sound?.author || "Autor desconocido"}`;
      card.appendChild(metadata);

      const removeButton = document.createElement("button");
      removeButton.className = "btn btn-secondary";
      removeButton.textContent = "Quitar de favoritos";
      removeButton.addEventListener("click", async () => {
        removeButton.disabled = true;
        try {
          const result = await apiFetch(`/api/favorites/${favorite.sound_id}`, {
            method: "DELETE",
          }, true);
          if (!result.ok) throw new Error(`HTTP ${result.status}`);
          card.remove();
          if (!list.children.length) renderEmpty("Sin favoritos.");
        } catch (error) {
          removeButton.disabled = false;
          alert(`No se pudo eliminar el favorito: ${error.message}`);
        }
      });
      card.appendChild(removeButton);
      list.appendChild(card);
    });
  } catch (error) {
    renderEmpty(`No se pudieron cargar los favoritos: ${error.message}`);
  }
});

document.getElementById("load").click();
