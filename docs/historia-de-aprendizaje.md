# Historia de aprendizaje de WikiBúsqueda

WikiBúsqueda no empezó como una página de búsqueda. Empezó como una pregunta sobre **Charle**, un asistente personal privado que corre en una computadora concreta: necesita esa máquina, sus archivos, su modelo local y su sistema operativo. La pregunta fue qué quedaría de esa idea si se le quitara todo eso.

La respuesta es este repo: una página pública, sin servidor propio, que solo busca en Wikipedia en español y muestra la fuente. Nada más. Pero entre Charle y WikiBúsqueda hay un aprendizaje que vale la pena contar, y es lo que sigue. Cada capítulo cuenta lo mismo con distinto contenido: **qué pensábamos, qué probamos, qué salió distinto, qué aprendimos y qué cambia en lo que sigue**. Todo lo que se afirma acá salió de un issue, un commit o una prueba real del repo.

---

## Prólogo: quedarse solo con buscar

**Pensábamos** que de Charle se podía aprovechar la parte investigadora —buscar en la web, leer, citar— y descartar todo lo demás: voz, comandos del sistema, memoria personal.

**Probamos** esa idea contra las restricciones reales que pusimos sobre la mesa: la página iba a vivir solo en GitHub Pages (sin computadora ni servidor detrás), iba a ser 100 % pública y no iba a guardar datos de nadie. Sin backend, tampoco podía usar el modelo local de Charle.

**Salió distinto** en un sentido que ordena todo el proyecto: sin servidor, la página no puede prometer “responder” como un asistente. Solo puede buscar, mostrar el texto real de la fuente y enlazarla. Esa limitación, lejos de ser un problema, definió el producto.

**Aprendimos** que una restricción fuerte, bien aceptada, es una buena definición de producto. WikiBúsqueda no es una versión chica de Charle: es otra cosa, más simple.

**Qué sigue:** las convenciones de trabajo y la primera estructura, en el capítulo H1.

---

## H1 — Cimientos: un repo que se puede corregir

**Pensábamos** que para hacer una página chica bastaba con crear tres archivos y publicarlos.

**Probamos** otra forma de empezar: repo público con estructura de trabajo antes que código —etiquetas y milestones por fase (#2, #3)—, una rama `main` que solo recibe trabajo probado, una `develop` por donde entra todo, y la regla de que ningún cambio se escribe antes de tener su issue con criterios de aceptación y pruebas obligatorias (#4, documentado en el README, #8).

**Salió distinto** en que el trabajo “invisible” resultó ser la mitad del valor: con ese andamiaje, cada fase posterior tuvo un lugar donde fallar sin romper lo publicado. La primera página, cuando llegó, fue simple porque el orden vino antes (#11, #12, #13).

**Aprendimos** tres cosas que se repiten en todo el proyecto:

- **HTML accesible desde el primer día**: un `<label>` asociado, landmarks y contenedores con `aria-live` pensados antes que el JavaScript.
- **Contraste medido, no a ojo**: la paleta se eligió calculando ratios WCAG (el texto principal quedó en 17,7:1) y el modo oscuro depende del sistema del visitante, sin guardar ninguna preferencia (#16, #18).
- **Commits que cuentan la verdad**: cada commit dice qué se hizo, por qué, qué se probó y qué queda pendiente. Si una prueba falla, el issue queda abierto y el arreglo se ve en el historial.

**Qué sigue:** comprobar si la idea central —buscar directo desde el navegador, sin servidor— funciona de verdad contra Wikipedia. Ese es el capítulo H2.

---

## H2 — La API no era como pensábamos

**Pensábamos** que OpenSearch de Wikipedia ES devolvería títulos con descripciones útiles, y que una consulta en forma de pregunta (“¿Quién escribió el Quijote?”) encontraría el artículo correcto.

**Probamos** la API en serio, con tres consultas reales y la respuesta completa a la vista (issue #21): un término simple, una pregunta completa y una consulta inexistente.

**Salió distinto**, en dos puntos que cambian el diseño:

- Los 5 resultados de “Quijote” trajeron la **descripción vacía**. La interfaz tiene que convivir con resultados sin descripción, sin mostrar huecos.
- La **pregunta completa devolvió 0 resultados**. OpenSearch busca por título, no entiende lenguaje natural: para responder preguntas simples va a hacer falta simplificar la consulta o reintentar con otra búsqueda.

**Aprendimos** que “buscar” y “responder” son dos operaciones distintas, y que la diferencia se descubre probando, no leyendo la documentación. También que “sin resultados” no es un error: llega como arrays vacíos y hay que tratarlo como un caso normal.

**Qué cambia en lo que sigue:** el renderizado deberá omitir descripciones vacías (Fase 6) y la búsqueda deberá contemplar una segunda pasada con la consulta simplificada (Fase 8). Además, el header `Access-Control-Allow-Origin: *` ya está confirmado en las respuestas; falta verlo desde el navegador (Fase 4, F4.3).

**Y siguió la sorpresa en los extractos.** Probamos tres casos (#22): un artículo normal trajo su introducción en texto plano sin problemas, pero “Quijote” —que esperábamos que fuera una desambiguación— resultó ser una **redirección** a *Don Quijote de la Mancha*, y sin seguirla el extracto salía vacío. Con `redirects=1` la API devuelve el título real y su texto. Aprendimos que una página puede existir y aun así no tener extracto, y que hay tres situaciones distintas para contemplar: página con texto, página con texto vacío e inexistente. La Fase 7 ya no se escribe como la habíamos imaginado: Extracts va siempre con `redirects=1`.

**La última pieza era el navegador.** De nada servía que la API respondiera bien desde una terminal si el navegador la bloqueaba: lo comprobamos en Chromium, con la página servida en local, y ambas llamadas pasaron sin clave ni servidor intermedio (#23). El modelo del proyecto quedó validado de punta a punta. En esa misma prueba apareció un detalle menor y muy de la vida real: el navegador pidió `/favicon.ico` y recibió un 404. No era un problema de la búsqueda, era un error de consola esperando; quedó registrado como issue para la Fase 13 (#26).

**Qué sigue:** con la API verificada y documentada (`docs/verificacion-api.md`), el buscador de verdad llegó en las Fases 5 y 6, y se cuenta en el capítulo siguiente. Ya no exploramos a ciegas: sabemos qué devuelve cada llamada, qué puede venir vacío y qué hay que simplificar cuando el visitante escribe una pregunta completa.

---

## H3 — El buscador funciona

**Pensábamos** que con la API verificada, conectar el formulario iba a ser simplemente “pedir y dibujar”: el código traería los títulos y la página los mostraría, como en cualquier tutorial.

**Probamos** en capas, una por issue y cada una en el navegador real. Primero `buscar()` contra OpenSearch con la URL armada por `URLSearchParams` —“Quijote” devolvió 10 títulos y “Alcalá de Henares” encontró sin romper los acentos (#29)—. Después el envío del formulario, con sus estados: el vacío avisa sin llamar a Wikipedia, y el válido anuncia el conteo (#30). Por último, los dos finales sin datos separados: “no encontré resultados” no es lo mismo que “no pude buscar”, y eso se probó forzando un error de red y viendo cómo la página se recuperaba (#31).

**Salió distinto** en el dibujo. Al pintar la lista descubrimos que lo cómodo —armar HTML con los datos de la API— era exactamente lo peligroso: un título con markup se ejecutaría en la página. La salida fue crear los nodos con `createElement` y rellenarlos con `textContent`; con datos sintéticos que contenían `<b>` y `<script>`, todo se mostró como texto literal (#34). También se confirmó en pantalla lo que la Fase 4 había anticipado: las descripciones venían vacías y hubo que omitirlas en vez de dejar huecos. Y al probar dos búsquedas seguidas apareció el último detalle: un error después de una búsqueda buena dejaba los resultados viejos visibles, como si fueran actuales. Ahora cada envío limpia la lista y cada camino sin datos la deja vacía (#36).

**Aprendimos** que el buscador no es “una llamada fetch”: es el conjunto de estados intermedios —cargando, vacío, sin resultados, error, recuperación— y que cada uno necesita su prueba. También que los enlaces a la fuente se abren con `target="_blank"` y `rel="noopener noreferrer"` por defecto, porque la página que se abre es de otro sitio (#35).

**Qué sigue:** la Fase 7 sumó la ficha del artículo principal con su extracto citado, usando lo aprendido sobre redirecciones, y la Fase 8 se ocupó de las preguntas completas. Eso es el capítulo siguiente.

---

## H4 — Responder sin inventar

**Pensábamos** que “responder” era mostrar el extracto del primer resultado: la búsqueda ya existía, solo faltaba una ficha con texto.

**Probamos** tres cosas, cada una con sorpresas. Primero la ficha: `obtenerExtracto()` siguiendo redirecciones devolvió el texto de Cervantes (2283 caracteres) y el de Quijote con su título real, *Don Quijote de la Mancha* (#40), y la ficha se pintó con el enlace a la fuente y hasta tres párrafos, ocultándose si no había nada (#41). Después las preguntas: “¿Quién escribió el Quijote?” no devuelve nada en OpenSearch, así que agregamos un reintento con la consulta simplificada (#44). Y por último la honestidad: qué decir cuando un artículo existe pero no tiene extracto (#45), y cómo distinguir una desambiguación (#46).

**Salió distinto** en el reintento, y dos veces. La primera versión elegía la palabra más larga de toda la pregunta: salió `escribió` y la página mostró “¿Quién escribió la Biblia?”. La segunda, con la palabra más larga de la mitad final, funcionó para las preguntas (`Quijote`, `Python`)… pero una consulta sin sentido (`zxqvbn noexistente 12345`) reintentó con `12345` y encontró “1234567890 Day”. Las pruebas en el navegador real cazaron los dos errores antes de cerrar el issue, y el reintento terminó limitado a lo que parece pregunta y a candidatos con letras. Ningún error se disimuló: quedó en el historial del issue.

**Aprendimos** que responder sin inventar tiene tres reglas que se descubren programando: el extracto se muestra tal como lo publica la fuente y con su enlace (#41); si no hay extracto se dice, no se rellena con otro texto (#45); y si la página es de desambiguación se avisa antes de mostrar, porque no responde nada por sí sola (#46). También que una heurística “razonable” necesita casos raros para demostrar que lo es.

**Qué sigue:** la Fase 9 se ocupa de lo que pasa cuando el visitante busca dos veces rápido: la respuesta vieja no puede pisar la nueva.
