# Way App

Planner personal de Jhon: un dashboard con los pendientes del día, el clima, la racha de gimnasio y el estado general, más las secciones Universidad, Trabajo, Gimnasio y Personal.

Es una app web sin framework (HTML, CSS y JavaScript) publicada en Firebase Hosting, con login de Google y datos en Firestore. Se instala en el celular como app (PWA).

## Estructura

| Ruta | Qué es |
| --- | --- |
| `public/index.html`, `public/app.js` | Way App: Inicio, Universidad, Trabajo, Gimnasio y Personal |
| `public/gym-data.js` | Plan semanal y dibujos de cada ejercicio, tomados del widget de Android "Daily Workout" |
| `public/trabajo/index.html` | La hoja de ruta original (To-Do, Portafolio, Roadmap y Curva S) |
| `public/sw.js` | Cache para abrir rápido y funcionar sin señal |
| `firestore.rules` | Reglas sugeridas: cada usuario solo ve sus datos |

## Datos en Firestore (`users/{uid}/...`)

| Colección | Uso |
| --- | --- |
| `pendientes` | Tareas de todas las áreas: `titulo`, `area` (universidad, trabajo, personal), `materia`, `fecha`, `prioridad`, `hecha`, `hechaEl`, `origen` |
| `materias` | `nombre`, `profesor`, `horario`, `color` |
| `habitos` | `nombre`, `hechos` (mapa de fechas) |
| `gym` | Un documento por fecha con los ejercicios hechos |
| `iniciativas`, `tareas`, `cortes` | Hoja de ruta y Curva S (sin cambios) |

Si Firebase no carga, la app pasa a modo local y guarda en el navegador.

## Probar y publicar

```bash
npx firebase-tools emulators:start --only hosting   # http://localhost:5000
npx firebase-tools deploy --only hosting            # publica en roadmap-jhon-osma.web.app
npx firebase-tools deploy --only firestore:rules    # solo si las reglas actuales no cubren las colecciones nuevas
```
