"use strict";

// WikiBúsqueda — buscador en Wikipedia ES desde el navegador.
// Sin backend, sin claves y sin guardar nada: cada búsqueda vive solo
// en esta pestaña. La verificación de la API está en docs/verificacion-api.md.

const API_URL = "https://es.wikipedia.org/w/api.php";

// OpenSearch devuelve [consulta, [títulos], [descripciones], [URLs]].
async function buscar(consulta, signal) {
  const params = new URLSearchParams({
    action: "opensearch",
    search: consulta,
    limit: "10",
    namespace: "0",
    format: "json",
    origin: "*",
  });
  const respuesta = await fetch(`${API_URL}?${params}`, { signal });
  if (!respuesta.ok) {
    throw new Error(`Wikipedia respondió ${respuesta.status}`);
  }
  return respuesta.json();
}

// Extracto (introducción en texto plano) de un artículo por título.
// redirects=1 es obligatorio: sin eso, un título que redirige (ej.
// "Quijote" → "Don Quijote de la Mancha") devuelve extracto vacío.
// Devuelve {titulo, extracto} o null si no existe / viene vacío.
async function obtenerExtracto(titulo, signal) {
  const params = new URLSearchParams({
    action: "query",
    prop: "extracts|pageprops",
    ppprop: "disambiguation",
    explaintext: "1",
    exintro: "1",
    redirects: "1",
    titles: titulo,
    format: "json",
    origin: "*",
  });
  const respuesta = await fetch(`${API_URL}?${params}`, { signal });
  if (!respuesta.ok) {
    throw new Error(`Wikipedia respondió ${respuesta.status}`);
  }
  const datos = await respuesta.json();
  const pagina = Object.values(datos.query?.pages || {})[0];
  if (!pagina || pagina.missing || !pagina.extract?.trim()) {
    return null;
  }
  return {
    titulo: pagina.title,
    extracto: pagina.extract,
    desambiguacion: pagina.pageprops?.disambiguation !== undefined,
  };
}

// Una sola forma limpia de la consulta: sin extremos, sin saltos ni
// espacios repetidos, con un tope de 200 caracteres. Los signos (¿?¡!)
// y los acentos se conservan: forman parte de la pregunta.
function normalizarConsulta(texto) {
  return String(texto || "").replace(/\s+/g, " ").trim().slice(0, 200);
}

// Candidatos para reintentar cuando la consulta completa no da nada.
// OpenSearch busca por título y no entiende preguntas: "¿Quién escribió
// el Quijote?" devuelve 0. Se probó en la Fase 8 que quitar solo la
// palabra interrogativa no alcanza ("escribió el Quijote" → 0), y que la
// palabra más larga de TODA la pregunta elige verbos ("escribió") y trae
// resultados irrelevantes. El sustantivo importante suele estar al final,
// así que el segundo candidato es la palabra más larga de la mitad final.
// Máximo dos candidatos, nunca en bucle.
function candidatosSimplificados(consulta) {
  const base = consulta.replace(/[¿?¡!]/g, "").trim();
  const sinInterrogativas = base
    .replace(/^(qué|que|quién|quien|cómo|como|cuándo|cuando|dónde|donde|cuál|cual|por qué|por que)\s+/i, "")
    .trim();
  const palabras = base.split(/\s+/).filter(Boolean);
  const mitadFinal = palabras.slice(Math.ceil(palabras.length / 2));
  const masLarga = [...mitadFinal].sort((a, b) => b.length - a.length)[0] || "";
  const candidatos = [sinInterrogativas, masLarga].filter(
    (c) =>
      c &&
      c.toLowerCase() !== consulta.trim().toLowerCase() &&
      // sin letras no es una consulta útil: "12345" trajo "1234567890 Day"
      /\p{L}{3,}/u.test(c)
  );
  return [...new Set(candidatos)];
}

// El reintento es solo para preguntas: una consulta común o sin sentido
// ("zxqvbn noexistente 12345") se busca una vez y se muestra su resultado.
function parecePregunta(consulta) {
  return (
    /[¿?]/.test(consulta) ||
    /^(qué|que|quién|quien|cómo|como|cuándo|cuando|dónde|donde|cuál|cual|por qué|por que|cuánto|cuanto)\b/i.test(
      consulta.trim()
    )
  );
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
// Sin info pero con título/URL, la ficha avisa honestamente que no hay
// extracto, en vez de quedar muda. Sin ninguno de los dos, se oculta.
function dibujarArticulo(info, url, titulo) {
  extracto.replaceChildren();
  const tituloMostrado = info?.titulo || titulo;
  if (!tituloMostrado || !url) {
    ficha.hidden = true;
    enlaceArticulo.textContent = "";
    enlaceArticulo.href = "#";
    return;
  }
  enlaceArticulo.textContent = tituloMostrado;
  enlaceArticulo.href = url;
  if (!info) {
    const aviso = document.createElement("p");
    aviso.className = "aviso";
    aviso.textContent =
      "No encontré un extracto para este artículo. Probá con otro resultado de la lista.";
    extracto.appendChild(aviso);
  } else {
    if (info.desambiguacion) {
      const rotulo = document.createElement("p");
      rotulo.className = "aviso";
      rotulo.textContent =
        "Es una página de desambiguación: elegí el artículo que busques en la lista.";
      extracto.appendChild(rotulo);
    }
    const parrafos = info.extracto.split(/\n+/).map((p) => p.trim()).filter(Boolean).slice(0, 3);
    for (const texto of parrafos) {
      const p = document.createElement("p");
      p.textContent = texto;
      extracto.appendChild(p);
    }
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

// Búsqueda en curso: al llegar una nueva se aborta la anterior y las
// respuestas viejas se descartan por id aunque hayan llegado tarde.
let busquedaEnCurso = null;
let contadorBusquedas = 0;

function esLaBusquedaActual(id) {
  return busquedaEnCurso !== null && busquedaEnCurso.id === id;
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const consulta = normalizarConsulta(entrada.value);

  if (!consulta) {
    busquedaEnCurso?.controller.abort();
    busquedaEnCurso = null;
    ultimosResultados = null;
    dibujarResultados(null);
    dibujarArticulo(null);
    estado.textContent = "Escribí algo para buscar.";
    return;
  }

  // Doble envío de lo mismo mientras sigue en curso: no se repite la llamada.
  // Una consulta distinta sí cancela y reemplaza a la anterior.
  if (busquedaEnCurso?.consulta === consulta) return;

  busquedaEnCurso?.controller.abort();
  const controller = new AbortController();
  const id = ++contadorBusquedas;
  busquedaEnCurso = { id, controller, consulta };

  estado.textContent = `Buscando «${consulta}»…`;
  dibujarResultados(null);
  dibujarArticulo(null);
  try {
    let datos = await buscar(consulta, controller.signal);
    let usada = consulta;
    if (datos[1].length === 0 && parecePregunta(consulta)) {
      for (const candidato of candidatosSimplificados(consulta)) {
        if (!esLaBusquedaActual(id)) return;
        datos = await buscar(candidato, controller.signal);
        if (datos[1].length > 0) {
          usada = candidato;
          break;
        }
      }
    }
    if (!esLaBusquedaActual(id)) return;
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
    const aclaracion = usada === consulta ? "" : ` La pregunta completa no tuvo resultados, así que busqué «${usada}».`;
    estado.textContent =
      (cantidad === 1
        ? `Encontré 1 resultado para «${consulta}».`
        : `Encontré ${cantidad} resultados para «${consulta}».`) + aclaracion;
    try {
      const info = await obtenerExtracto(titulos[0], controller.signal);
      if (esLaBusquedaActual(id)) dibujarArticulo(info, urls[0], titulos[0]);
    } catch (error) {
      if (error.name !== "AbortError" && esLaBusquedaActual(id)) {
        dibujarArticulo(null, urls[0], titulos[0]);
      }
    }
  } catch (error) {
    // Una búsqueda cancelada por otra más nueva no es un error visible.
    if (error.name === "AbortError") return;
    if (!esLaBusquedaActual(id)) return;
    ultimosResultados = null;
    dibujarResultados(null);
    estado.textContent = "No pude buscar en Wikipedia. Revisá tu conexión e intentá de nuevo.";
  } finally {
    if (esLaBusquedaActual(id)) busquedaEnCurso = null;
  }
});
