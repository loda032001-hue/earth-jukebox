import { apiFetch, apiJSON, hasSession } from "../api/client.js";

const list = document.getElementById("list");
const loadButton = document.getElementById("load");

function renderEmpty(message) {
  list.replaceChildren();
  const text = document.createElement("p");
  text.className = "muted";
  text.textContent = message;
  list.appendChild(text);
}

loadButton.addEventListener("click", async () => {
  if (!hasSession()) {
    renderEmpty("Inicia sesión para consultar tus composiciones.");
    return;
  }

  try {
    const compositions = await apiJSON("/api/compositions", {}, true);
    if (!Array.isArray(compositions) || compositions.length === 0) {
      renderEmpty("Sin composiciones.");
      return;
    }

    list.replaceChildren();
    compositions.forEach((composition) => {
      const card = document.createElement("article");
      card.className = "card";
      const title = document.createElement("h3");
      title.textContent = composition.name || "Sin nombre";
      card.appendChild(title);

      const layerCount = document.createElement("p");
      const layers = composition.data?.layers;
      layerCount.textContent = `Capas: ${Array.isArray(layers) ? layers.filter((layer) => layer.enabled).length : 0}`;
      card.appendChild(layerCount);

      const loadComposition = document.createElement("button");
      loadComposition.className = "btn btn-primary";
      loadComposition.textContent = "Abrir en el laboratorio";
      loadComposition.addEventListener("click", () => {
        sessionStorage.setItem("ej-load-composition", JSON.stringify(composition));
        window.location.href = "music.html";
      });
      card.appendChild(loadComposition);

      const deleteComposition = document.createElement("button");
      deleteComposition.className = "btn btn-secondary";
      deleteComposition.textContent = "Eliminar";
      deleteComposition.addEventListener("click", async () => {
        if (!confirm(`¿Eliminar “${composition.name || "Sin nombre"}”?`)) return;
        deleteComposition.disabled = true;
        try {
          const result = await apiFetch(`/api/compositions/${composition.id}`, {
            method: "DELETE",
          }, true);
          if (!result.ok) throw new Error(`HTTP ${result.status}`);
          card.remove();
          if (!list.children.length) renderEmpty("Sin composiciones.");
        } catch (error) {
          deleteComposition.disabled = false;
          alert(`No se pudo eliminar la composición: ${error.message}`);
        }
      });
      card.appendChild(deleteComposition);
      list.appendChild(card);
    });
  } catch (error) {
    renderEmpty(`No se pudieron cargar las composiciones: ${error.message}`);
  }
});

loadButton.click();
