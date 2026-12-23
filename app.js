"use strict";

// WikiBúsqueda — buscador en Wikipedia ES desde el navegador.
// Sin backend, sin claves y sin guardar nada: cada búsqueda vive solo
// en esta pestaña. La verificación de la API está en docs/verificacion-api.md.

const API_URL = "https://es.wikipedia.org/w/api.php";

// OpenSearch devuelve [consulta, [títulos], [descripciones], [URLs]].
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

// Extracto (introducción en texto plano) de un artículo por título.
// redirects=1 es obligatorio: sin eso, un título que redirige (ej.
// "Quijote" → "Don Quijote de la Mancha") devuelve extracto vacío.
// Devuelve {titulo, extracto} o null si no existe / viene vacío.
async function obtenerExtracto(titulo) {
  const params = new URLSearchParams({
    action: "query",
    prop: "extracts",
    explaintext: "1",
    exintro: "1",
    redirects: "1",
    titles: titulo,
    format: "json",
    origin: "*",
  });
  const respuesta = await fetch(`${API_URL}?${params}`);
  if (!respuesta.ok) {
    throw new Error(`Wikipedia respondió ${respuesta.status}`);
  }
  const datos = await respuesta.json();
  const pagina = Object.values(datos.query?.pages || {})[0];
  if (!pagina || pagina.missing || !pagina.extract?.trim()) {
    return null;
  }
  return { titulo: pagina.title, extracto: pagina.extract };
}

const formulario = document.getElementById("form-busqueda");
const entrada = document.getElementById("consulta");
const estado = document.getElementById("estado");
const lista = document.getElementById("resultados");
const ficha = document.getElementById("articulo-principal");
const enlaceArticulo = document.getElementById("enlace-articulo");
const extracto = document.getElementById("extracto");

// Muestra la ficha del artículo principal con el extracto citado:
// título enlazado a la fuente y hasta 3 párrafos como texto plano.
// info null oculta la ficha (sin extracto, inexistente o error).
function dibujarArticulo(info, url) {
  extracto.replaceChildren();
  if (!info) {
    ficha.hidden = true;
    enlaceArticulo.textContent = "";
    enlaceArticulo.href = "#";
    return;
  }
  enlaceArticulo.textContent = info.titulo;
  enlaceArticulo.href = url;
  const parrafos = info.extracto.split(/\n+/).map((p) => p.trim()).filter(Boolean).slice(0, 3);
  for (const texto of parrafos) {
    const p = document.createElement("p");
    p.textContent = texto;
    extracto.appendChild(p);
  }
  ficha.hidden = false;
}

// Última respuesta de OpenSearch, en memoria.
let ultimosResultados = null;

// Dibuja los resultados creando nodos (nada de innerHTML con datos
// externos). Las descripciones suelen venir vacías en Wikipedia ES:
// en ese caso no se dibuja nada, para no dejar huecos.
function dibujarResultados(datos) {
  lista.replaceChildren();
  if (!datos) return;
  const [, titulos, descripciones, urls] = datos;
  titulos.forEach((titulo, i) => {
    const item = document.createElement("li");
    const enlace = document.createElement("a");
    enlace.href = urls[i];
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.textContent = titulo;
    item.appendChild(enlace);
    const descripcion = (descripciones[i] || "").trim();
    if (descripcion) {
      const texto = document.createElement("span");
      texto.className = "descripcion";
      texto.textContent = descripcion;
      item.appendChild(texto);
    }
    lista.appendChild(item);
  });
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const consulta = entrada.value.trim();

  if (!consulta) {
    ultimosResultados = null;
    dibujarResultados(null);
    dibujarArticulo(null);
    estado.textContent = "Escribí algo para buscar.";
    return;
  }

  estado.textContent = `Buscando «${consulta}»…`;
  dibujarResultados(null);
  dibujarArticulo(null);
  try {
    const datos = await buscar(consulta);
    const [, titulos, , urls] = datos;
    const cantidad = titulos.length;
    if (cantidad === 0) {
      ultimosResultados = null;
      dibujarResultados(null);
      estado.textContent = `No encontré resultados para «${consulta}». Probá con otra palabra.`;
      return;
    }
    ultimosResultados = datos;
    dibujarResultados(datos);
    estado.textContent =
      cantidad === 1
        ? `Encontré 1 resultado para «${consulta}».`
        : `Encontré ${cantidad} resultados para «${consulta}».`;
    try {
      dibujarArticulo(await obtenerExtracto(titulos[0]), urls[0]);
    } catch {
      dibujarArticulo(null);
    }
  } catch {
    ultimosResultados = null;
    dibujarResultados(null);
    estado.textContent = "No pude buscar en Wikipedia. Revisá tu conexión e intentá de nuevo.";
  }
});
