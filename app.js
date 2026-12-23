"use strict";

// WikiBúsqueda — buscador en Wikipedia ES desde el navegador.
// Sin backend, sin claves y sin guardar nada: cada búsqueda vive solo
// en esta pestaña. La verificación de la API está en docs/verificacion-api.md.

const API_URL = "https://es.wikipedia.org/w/api.php";

// OpenSearch devuelve [consulta, [títulos], [descripciones], [URLs]].
// Acá solo se obtiene y parsea; el dibujo de resultados llega en la Fase 6.
async function buscar(consulta) {
  const params = new URLSearchParams({
    action: "opensearch",
    search: consulta,
    limit: "10",
    namespace: "0",
    format: "json",
    origin: "*",
  });
  const respuesta = await fetch(`${API_URL}?${params}`);
  if (!respuesta.ok) {
    throw new Error(`Wikipedia respondió ${respuesta.status}`);
  }
  return respuesta.json();
}

const formulario = document.getElementById("form-busqueda");
const entrada = document.getElementById("consulta");
const estado = document.getElementById("estado");

// Última respuesta de OpenSearch, en memoria. La Fase 6 la dibuja.
let ultimosResultados = null;

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const consulta = entrada.value.trim();

  if (!consulta) {
    estado.textContent = "Escribí algo para buscar.";
    return;
  }

  estado.textContent = `Buscando «${consulta}»…`;
  try {
    const datos = await buscar(consulta);
    const cantidad = datos[1].length;
    if (cantidad === 0) {
      ultimosResultados = null;
      estado.textContent = `No encontré resultados para «${consulta}». Probá con otra palabra.`;
      return;
    }
    ultimosResultados = datos;
    estado.textContent =
      cantidad === 1
        ? `Encontré 1 resultado para «${consulta}».`
        : `Encontré ${cantidad} resultados para «${consulta}».`;
  } catch {
    ultimosResultados = null;
    estado.textContent = "No pude buscar en Wikipedia. Revisá tu conexión e intentá de nuevo.";
  }
});
