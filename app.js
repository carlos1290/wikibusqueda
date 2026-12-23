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
