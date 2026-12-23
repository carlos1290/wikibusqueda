# WikiBúsqueda

**Buscador simple en Wikipedia (español): escribís un tema o una pregunta, y la página te muestra resultados reales con su fuente enlazada.**

100% estático en GitHub Pages. Sin backend, sin servidor propio, sin IA, sin cuentas y **sin guardar ningún dato personal**.

## Objetivo

Que cualquier persona pueda, desde una página pública y simple:

1. Escribir un tema o una pregunta simple (ej.: `¿Quién escribió el Quijote?`, `fotosíntesis`, `Python 3.12`).
2. Ver el extracto real del artículo principal de Wikipedia en español.
3. Ver una lista de resultados relacionados, cada uno con su enlace a la fuente.
4. Abrir la fuente original en una pestaña nueva y leerla completa.

Nada más. WikiBúsqueda **busca y muestra**; no conversa, no genera texto nuevo y no ejecuta ninguna acción.

## Una historia de aprendizaje

Este repo también cuenta cómo se llegó hasta acá: qué pensábamos, qué probamos, qué salió distinto y qué corregimos, capítulo por capítulo. Está en [`docs/historia-de-aprendizaje.md`](docs/historia-de-aprendizaje.md). Si solo te interesa usar la página, no hace falta leerlo; si te interesa cómo se construye algo simple con criterio, es la parte más honesta del proyecto.

## Qué no es

- **No es un asistente.** No tiene chat, voz, memoria, comandos de sistema ni agenda. Ese era Charle, un proyecto separado y privado: WikiBúsqueda toma de él solo dos ideas (buscar antes de responder y nunca inventar datos), en una página independiente.
- **No usa inteligencia artificial.** No hay LLM. La "respuesta" a una pregunta simple es el **extracto real publicado en Wikipedia**, mostrado tal cual y citado con su enlace. Si no hay extracto, la página lo dice y muestra los resultados: nunca inventa una respuesta.
- **No tiene servidor propio (backend).** GitHub Pages solo entrega los archivos HTML/CSS/JS. La búsqueda la hace el navegador del visitante, directo contra la API pública de Wikipedia.
- **No crea nada al usarse:** ni cuentas, ni archivos, ni documentos, ni descargas.
- **No guarda nada:** sin historial, sin favoritos, sin cookies, sin `localStorage`, sin analíticas. Al recargar la página, la búsqueda desaparece.

## Cómo funciona

```
Visitante escribe la consulta en su navegador
        │
        ▼
┌────────────────────────────────────────────────┐
│ GitHub Pages (solo archivos estáticos)         │
│ index.html · styles.css · app.js               │
│ GitHub no recibe la búsqueda ni ejecuta nada   │
└──────────────────────┬─────────────────────────┘
                       │ el navegador llama directo (HTTPS, sin clave)
                       ▼
┌────────────────────────────────────────────────┐
│ API pública de Wikipedia en español            │
│ · OpenSearch: títulos, descripciones y URLs    │
│ · Extracts: texto plano del artículo principal │
└──────────────────────┬─────────────────────────┘
                       │ JSON
                       ▼
┌────────────────────────────────────────────────┐
│ La página muestra el extracto citado y la      │
│ lista de resultados. Al hacer clic, se abre    │
│ la fuente original en una pestaña nueva.       │
└────────────────────────────────────────────────┘
```

## Privacidad

- Esta página **no guarda datos personales de ningún tipo**.
- La consulta viaja **directamente del navegador a Wikipedia** (`es.wikipedia.org`), porque es Wikipedia quien responde la búsqueda. GitHub Pages no ve la consulta: solo entregó los archivos de la página.
- No hay registro, seguimiento ni estadísticas de uso.

## Alcance de la v1

- **Solo Wikipedia en español** (`es.wikipedia.org`). Es suficiente para el objetivo inicial.
- Preguntas simples de tipo enciclopédico: tema, quién fue, qué es, cuándo salió una versión, etc.
- Resultados con título, descripción breve y enlace a la fuente.

## Limitaciones (conocidas y aceptadas)

- **Sin backend no se puede leer cualquier página web:** el navegador bloquea por CORS el scraping de sitios arbitrarios. Por eso WikiBúsqueda busca solo en fuentes públicas que permiten llamadas directas sin clave, hoy Wikipedia ES.
- **Sin IA no hay síntesis entre fuentes:** se muestra el extracto del artículo principal y la lista de resultados. La comparación o el resumen entre varios textos queda para quien lee las fuentes.
- La cobertura depende de Wikipedia: si un tema no está ahí, aparecerán pocos o ningún resultado, y la página lo dirá en vez de inventar.
- El resultado no es una afirmación de la página: es texto publicado en Wikipedia, enlazado en el título.

## Estructura del repo

```
wikibusqueda/
├── index.html        ← página única (estructura)
├── styles.css        ← diseño simple y responsive
├── app.js            ← búsqueda y render en el navegador (sin guardar nada)
├── docs/             ← verificaciones técnicas y matriz de pruebas
│   ├── verificacion-api.md
│   └── pruebas-v1.md
├── README.md         ← este archivo
└── LICENSE           ← MIT
```

## Desarrollo local

No hay backend ni paso de compilación:

```bash
# desde la carpeta del repo, un servidor estático temporal solo para probar
python -m http.server 8000
# abrir http://localhost:8000
```

La API de Wikipedia acepta llamadas del navegador con `origin=*`, así que la página funciona tal cual, sin claves.

## Publicación

GitHub Pages publica desde la rama **`main`** (ver Convenciones). La URL pública se publica en la Fase 15 del plan y se enlaza acá.

## Roadmap

El trabajo se organiza en **18 fases** (0 a 17), cada una con sus issues creados y su gate de pruebas antes de avanzar. La v1 cubre las fases 0–16; la 17 deja el backlog (Wikipedia en inglés, otras fuentes Wikimedia, paginación) estructurado sin ejecutar.

## Cómo trabajamos (convenciones)

WikiBúsqueda se construye por fases con reglas estrictas, pensadas para que cada cambio sea revisable y reversible:

### Ramas

- **`main`** — la rama **funcional y probada**. Es la única que se publica: GitHub Pages sirve el sitio desde `main`. Nunca se commitea directo a `main` (salvo el bootstrap inicial, ya realizado).
- **`develop`** — la rama de trabajo. **Todo cambio entra primero a `develop`**, un commit por issue.
- Un cambio llega a `main` solo mediante un **merge de `develop` → `main`** cuando la fase está completa, probada y con su gate firmado. Si algo no funciona perfectamente, no se mergea.

### Fases e issues

El plan tiene 18 fases (0 a 17). Para **cada fase**, en este orden:

1. Se crea el meta-issue de control de la fase.
2. Se crean **todos** los issues de la fase (uno por tarea, con código `F<fase>.<n>` en el título, objetivo, alcance, criterios de aceptación y pruebas obligatorias).
3. Recién con todos los issues creados y enlazados en el meta-issue se empieza a ejecutar la fase, tarea por tarea.

Si una tarea necesita dividirse o aparece un defecto, se crea un **issue nuevo antes** de tocar código.

### Commits

- **Un issue = un commit** en `develop` (sin mezclar tareas).
- Mensaje en español, imperativo y específico, referenciando el issue: `Agrego la búsqueda en Wikipedia ES (#12)`.
- El cuerpo del commit cuenta qué se hizo, por qué, **qué se probó** y qué queda pendiente, y cierra el issue (`Closes #12`).

### Tests (obligatorios, siempre)

Ningún issue se cierra sin pruebas ejecutadas y evidencia pegada en su comentario de cierre:

- Cada issue trae su sección **Pruebas obligatorias** con los pasos exactos a ejecutar.
- Cada fase tiene un **gate**: checklist en su meta-issue, solo firmable con las evidencias de todos sus issues.
- La Fase 14 formaliza una matriz de pruebas completa (`docs/pruebas-v1.md`) que se ejecuta entera antes de publicar.

## Autor

Carlos Daniel González — [@carlos1290](https://github.com/carlos1290)

## Licencia

MIT. Ver [`LICENSE`](LICENSE).
