Amigos del Fútbol — Sitio Oficial de Estadísticas e Historial

Aplicación web estática diseñada para administrar las estadísticas competitivas, finanzas, galería multimedia y perfiles de jugadores de la liga Amigos del Fútbol. No requiere servidor ni base de datos; funciona leyendo archivos de datos en JavaScript puro.

✨ Características Principales

Gestión Multitemporada: Selector de años (2026, 2027, etc.) en la cabecera. Toma por defecto la temporada más reciente registrada.

Tablas Competitivas y Premios:

Goleadores: Ordenado por goles totales y partidos jugados (PJ), mostrando promedio de gol (Goles / PJ).

Arqueros: Fórmula de 15 pts base menos los goles recibidos en la fecha.

Viejos Crack: Fórmula de (PJ × 5 pts) + (Goles × 0.5 pts).

Tarjetas de Líderes: Resumen superior con el puntero actual de cada categoría.

Finanzas y Cancha (Global):

Funciona de manera independiente a la temporada competitiva.

Cálculo automático de abonos: El "Abono Aportado" se calcula al vuelo en js/app.js con la fórmula $500 × Partidos $3.000, evitando editar montos a mano en los datos.

Sistema de Cumpleaños:

Banner de celebración: Se activa automáticamente el día exacto del cumpleaños de un integrante. Incluye botón para ocultar solo la alerta del día.

Sub-barra permanente: Muestra de forma compacta los Últimos 3 y Próximos 3 cumpleaños respecto a la fecha actual (en orden circular). Cada nombre es clicable y abre la ficha del jugador.

Ficha de Jugador (Modal): Al hacer clic en cualquier jugador (desde las tablas o la barra de cumpleaños), se muestra su posición, edad actual, total histórico de PJ y goles acumulados, y los premios ganados por temporada.

Multimedia y Comunidad:

Videos: Reproductor integrado con la playlist oficial del club en YouTube.

Fotos: Galería con vista ampliada (modal) y buscador por fecha o título.

Reglas del Club: Modal informativo de bienvenida con el reglamento de inscripción, reservas, pagos y convivencia.

Buscador en Vivo: Filtra jugadores en las tablas o fotos en la galería al instante.

📁 Estructura del Proyecto

├── index.html          # Estructura principal, estilos (Tailwind CDN) y modales
├── js/
│   └── app.js          # Lógica principal, renderizado de tablas, cumpleaños y cálculos
└── data/
    ├── 2026.js         # Datos competitivos temporada 2026
    ├── 2027.js         # Datos competitivos temporada 2027 (temporada activa)
    ├── finanzas.js     # Registro global de partidos ($2.500 / $3.000)
    ├── jugadores.js    # Catálogo de jugadores (fechas de nacimiento y posiciones)
    ├── fotos.js        # Lista de imágenes de la galería
    └── fotos/          # Carpeta con los archivos de imagen del club


🛠️ Cómo Actualizar los Datos

1. Finanzas (data/finanzas.js)

Solo debes actualizar los contadores p2500 y p3000. No es necesario incluir ni editar el campo abono, ya que se calcula automáticamente en js/app.js.

window.FINANZAS_DATA = [
  { nombre: "Eddy", p2500: 0, p3000: 5 },
  { nombre: "Diego A", p2500: 0, p3000: 1 }
];


2. Jugadores (data/jugadores.js)

Usa el formato de fecha AAAA-MM-DD y los códigos de posición válidos (ARQ, DEF, MED, DEL). Asegúrate de que el nombre coincida exactamente con el usado en los archivos de temporada (2026.js, 2027.js, etc.) para que el historial y los premios se crucen correctamente.

window.JUGADORES_DATA = {
  "Jorge dad": { nacimiento: "1963-01-02", posicion: "MED" },
  "Elias": { nacimiento: "1999-05-10", posicion: "DEF" }
};


3. Agregar una Nueva Temporada (ej. 2028)

Crea el archivo data/2028.js siguiendo la estructura de data/2027.js.

Agrega <script src="data/2028.js"></script> en index.html (antes de js/app.js).

Añade { id: "2028", label: "2028" } al final del arreglo TEMPORADAS_DISPONIBLES en js/app.js.

4. Agregar Fotos (data/fotos.js)

Guarda la imagen dentro de la carpeta data/fotos/.

Agrega el nombre del archivo al arreglo window.CLUB_PHOTOS en data/fotos.js.

🚀 Uso Local

Al ser un sitio estático, basta con abrir index.html en cualquier navegador moderno o alojarlo en plataformas gratuitas como GitHub Pages, Netlify o Vercel.
