# Verificación de la API de Wikipedia ES — Fase 4

Todo lo que sigue salió de llamadas reales ejecutadas en los issues #21 (OpenSearch), #22 (Extracts) y #23 (CORS en el navegador). Ningún ejemplo está inventado: las respuestas están recortadas, no editadas.

## Endpoints que usa WikiBúsqueda

### 1. OpenSearch — buscar por título

```
GET https://es.wikipedia.org/w/api.php
  ?action=opensearch
  &search=<consulta codificada>
  &limit=10
  &namespace=0
  &format=json
  &origin=*
```

Respuesta: una **lista de 4 elementos** con arrays paralelos — `[consulta, [títulos], [descripciones], [URLs]]`. El título *i* corresponde a la descripción *i* y a la URL *i*.

Ejemplo real (`search=Quijote`, recortado):

```
Quijote || desc='' || https://es.wikipedia.org/wiki/Quijote
Quijote de Avellaneda || desc='' || https://es.wikipedia.org/wiki/Quijote_de_Avellaneda
Quijote (planeta) || desc='' || https://es.wikipedia.org/wiki/Quijote_(planeta)
```

Lo que hay que saber antes de programar contra esto:

- **Las descripciones pueden venir vacías** (en este ejemplo, las 5). La interfaz no dibuja una línea de descripción vacía.
- Una **pregunta completa** (`¿Quién escribió el Quijote?`) devolvió **0 resultados**: OpenSearch busca por título, no entiende lenguaje natural. La Fase 8 necesita simplificar la pregunta o reintentar con la consulta limpia.
- **Sin resultados no es un error**: llegan los tres arrays vacíos con HTTP 200.

### 2. Extracts — texto plano del artículo principal

```
GET https://es.wikipedia.org/w/api.php
  ?action=query
  &prop=extracts
  &explaintext=1
  &exintro=1
  &redirects=1
  &titles=<título exacto del primer resultado>
  &format=json
  &origin=*
```

Respuesta: `query.pages` es un **objeto indexado por pageid** (no una lista). Cada página trae `title` y `extract`. El título devuelto puede diferir del pedido si hubo redirección.

Casos reales probados:

| Caso | Resultado |
|---|---|
| `Miguel de Cervantes` | Extracto de 2283 caracteres en texto plano, empieza “Miguel de Cervantes Saavedra (Alcalá de Henares, …) fue un novelista…” |
| `Quijote` (es redirección a *Don Quijote de la Mancha*) | Sin `redirects=1`: extracto **vacío**. Con `redirects=1`: título real + extracto de 1001 caracteres |
| Título inexistente | pageid `-1` con marca `missing`, HTTP 200 |

Decisiones que salen de acá:

- **Extracts siempre con `redirects=1`**, o la ficha principal sale en blanco en casos comunes.
- Hay que detectar tres situaciones distintas: página con extracto, página que existe con extracto vacío, y página inexistente (`missing`).
- El extracto es la introducción (`exintro`): alcanza para la ficha citada, sin descargar el artículo entero.

## CORS: funciona desde el navegador, sin servidor intermedio

Verificado en Chromium con la página del repo servida en local (`http://127.0.0.1:8000`), ejecutando `fetch` a ambos endpoints desde la página (#23):

```
OpenSearch → status 200, ok, 5 titulares, el primero "Quijote"
Extracts   → status 200, ok, título "Miguel de Cervantes", extracto 2283 caracteres
```

Las respuestas traen `Access-Control-Allow-Origin: *`. Esto valida el modelo completo del proyecto: **GitHub Pages entrega solo archivos; la búsqueda ocurre en el navegador del visitante contra Wikipedia**. Ningún servidor propio, ninguna clave.

Detalle menor detectado en la misma prueba: el navegador pidió `/favicon.ico` y recibió 404 (único error de consola, nada que ver con CORS). Quedó registrado como issue #26 para la Fase 13.

## Resumen para las fases siguientes

| Fase | Qué cambia por esta verificación |
|---|---|
| 5 — Buscador | OpenSearch con los parámetros de arriba; “sin resultados” = arrays vacíos, no excepción |
| 6 — Resultados | Omitir la línea de descripción cuando viene vacía |
| 7 — Artículo principal | Extracts con `redirects=1`; contemplar extracto vacío y `missing` |
| 8 — Pregunta simple | Una pregunta completa no busca: hace falta simplificar la consulta o sumar un segundo intento |
