# Way App

Planner personal de Jhon: un dashboard con los pendientes del día, el clima, la racha de gimnasio y el estado general, más las secciones Universidad, Trabajo, Gimnasio y Personal.

Es una app web sin framework (HTML, CSS y JavaScript) publicada en Firebase Hosting, con login de Google y datos en Firestore. Se instala en el celular como app (PWA).

## Estructura

| Ruta | Qué es |
| --- | --- |
| `public/index.html`, `public/app.js` | Way App: Inicio, Universidad, Trabajo, Gimnasio y Personal |
| `public/finanzas.js` | Finanzas (en Personal): presupuesto mensual por categoría, ingresos, gastos fijos, deudas, ahorros y gastos del mes. "Ocultar saldos" tapa todos los montos (también en Inicio y Personal) y se recuerda por navegador; muestra montos siempre con `fmt` o `corto` |
| `public/ui.js`, `public/pro.css` | Estilo común: íconos (`icon`), encabezado de sección (`pageHead`), estado vacío (`vacio`), formulario plegable (`plegable`) y gráficas con lectura (`lineas`, `barras`). Úsalos en las secciones nuevas |
| `public/ux.js` | Interacciones: lenguaje natural (`#área`, `!alta`, `$gasto`), confeti, contadores, gestos y temporizador de descanso |
| `public/modules/` | Secciones como módulos independientes. Hoy: `ingles.js` (+ `ingles-data.js` con el contenido de la guía A1→C1) |
| `public/modules/calendario.js`, `calendario.css` | Calendario: mes, semana y agenda con Google Calendar, pendientes, tareas de proyectos, clases y gimnasio |
| `public/modules/cal-texto.js` | Lee horarios ("Lun y Mié 6–8 pm") y eventos escritos ("Reunión mañana 3 pm") |
| `public/modules/cal-puente.js` | Script de Apps Script para la conexión permanente con Google Calendar |
| `public/i18n.js` | Textos en español e inglés |
| `public/gym-data.js` | Plan semanal y dibujos de cada ejercicio, tomados del widget de Android "Daily Workout" |
| `public/trabajo/index.html` | Trabajo: To-Do, Portafolio, Roadmap, Curva S y la ficha de valor de cada proyecto |
| `public/trabajo/presentar.js`, `presentar.css` | Pestaña Presentar: láminas a pantalla completa y PDF. No muestra comentarios ni notas |
| `public/trabajo/plan.js` | Abre un archivo `way-plan` que agrupa proyectos sin perder tareas, fechas ni avances; también crea las 6 etapas |
| `public/sw.js` | Cache para abrir rápido y funcionar sin señal |
| `firestore.rules` | Reglas sugeridas: cada usuario solo ve sus datos |

## Datos en Firestore (`users/{uid}/...`)

| Colección | Uso |
| --- | --- |
| `pendientes` | Tareas de todas las áreas: `titulo`, `area` (universidad, trabajo, personal), `materia`, `fecha`, `prioridad`, `hecha`, `hechaEl`, `origen` |
| `materias` | `nombre`, `profesor`, `horario`, `color`, `notas: [{ id, n, p, v }]` (nombre, porcentaje y nota de 0 a 5; `v` nulo si aún no se califica) |
| `habitos` | `nombre`, `hechos` (mapa de fechas) |
| `gym` | Un documento por fecha con los ejercicios hechos |
| `gym_ses` | Un documento por fecha al terminar un entrenamiento guiado: `min`, `vol`, `series`, `dia` |
| `fin_categorias`, `fin_meses`, `fin_fijos`, `fin_movs`, `fin_deudas`, `fin_ahorros` | Finanzas. Los pagos de fijos y deudas y los aportes a ahorros se guardan como gastos del mes en `fin_movs` |
| `ing_dias`, `ing_cfg`, `ing_tarjetas`, `ing_errores` | Inglés: minutos por bloque y día, retos, diario, plan, tarjetas Leitner y registro de errores |
| `cal_cache`, `cal_cfg`, `cal_puente` | Calendario: copia de los eventos de Google (la fuente es Google), qué se muestra y la clave y URL de la conexión permanente |
| `iniciativas`, `tareas`, `cortes` | Hoja de ruta y Curva S. `iniciativas` puede llevar `caso` (ficha de valor) y `bandera`; `tareas`, `origen` (código del proyecto anterior) |
| `trabajo_cfg` | Título, mensaje y tipo de reunión de la presentación |

Si Firebase no carga, la app pasa a modo local y guarda en el navegador.

## Agregar una sección nueva

1. Crea `public/modules/<nombre>.js` con una función que reciba el contexto del núcleo y devuelva
   `{ id, prefix, cols, nav: { view, icon, label(), after }, view(), onClick(act, el), onSubmit(kind, values, form), onChange(el), resumen() }`.
2. Usa `data-act="<prefix>…"`, `data-form="<prefix>…"` y `data-<prefix>` en tu HTML: el núcleo envía cada evento al módulo dueño del prefijo.
3. Regístrala en `app.js` (`MODULES.push(...)`) y agrega sus colecciones a `COLS`. La pestaña, la ruta `#<view>`, los atajos 1–9 y la paleta (Ctrl K) aparecen solos.
4. Sube la versión `?v=` de los scripts en `index.html`, `app.js` y `sw.js` para que el navegador no use la copia vieja.

## Google Calendar

El permiso se pide al pulsar **Conectar Google Calendar** (`googleAcceso` en `app.js`), no al ingresar. Dura 1 hora: mientras está vigente la app sincroniza sola cada 5 minutos; al vencer se ve la última copia y se renueva con **Actualizar**. Requiere, una sola vez, habilitar la [Google Calendar API](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com?project=way-app-jhon) en el proyecto `way-app-jhon`.

**Conexión permanente** (opcional, sin vencimiento): en Calendario › Conexión permanente › Configurar, la app genera un script con una clave privada para publicarlo en Google Apps Script como aplicación web ("Ejecutar como: Yo", "Acceso: Cualquier usuario"). La app le habla por POST; el script solo acepta la clave correcta y solo toca calendarios y eventos. Si cambia el guion en `cal-puente.js`, hay que pegarlo y publicar una versión nueva.

## Probar y publicar

```bash
npx firebase-tools emulators:start --only hosting   # http://localhost:5000
npx firebase-tools deploy --only hosting            # publica en way-app-jhon.web.app
npx firebase-tools deploy --only firestore:rules    # solo si las reglas actuales no cubren las colecciones nuevas
```
