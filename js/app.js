// Agrega aquí nuevos años en orden cronológico cuando crees data/2028.js, data/2029.js, etc.
// El último elemento siempre se tomará como el año más reciente por defecto.
const TEMPORADAS_DISPONIBLES = [
  { id: "2026", label: "2026" },
  { id: "2027", label: "2027" }
];

// Playlist general de YouTube del club
const PLAYLIST_YOUTUBE = {
  id: "PLrKduBkqmuzy4Q9sSSO1Y8DGqEcTFsvPe",
  url: "https://youtube.com/playlist?list=PLrKduBkqmuzy4Q9sSSO1Y8DGqEcTFsvPe"
};

const POSICIONES_LABEL = {
  DEL: "Delantero",
  MED: "Mediocampista",
  DEF: "Defensa",
  ARQ: "Arquero"
};

const MESES_CORTOS = [
  "ene", "feb", "mar", "abr", "may", "jun",
  "jul", "ago", "sep", "oct", "nov", "dic"
];

const ANIO_MAS_RECIENTE = TEMPORADAS_DISPONIBLES[TEMPORADAS_DISPONIBLES.length - 1].id;

let currentSeason = ANIO_MAS_RECIENTE;
let currentTab = "goleadores";
let searchQuery = "";
let playlistInitialized = false;

let activePhotoAlbum = [];
let activePhotoIndex = 0;

const formatCLP = (num) => "$" + num.toLocaleString("es-CL");

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function normalizarNombre(nombre) {
  return String(nombre || "").trim().toLowerCase();
}

function obtenerIniciales(nombre) {
  const partes = String(nombre || "").trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "ADF";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function resolverRutaEscudo(escudo) {
  const raw = String(escudo || "").trim();
  if (!raw) return "";
  if (raw.includes("/")) return raw;
  return `data/escudos/${raw}`;
}

function getJugadorFicha(nombre) {
  const catalogo = window.JUGADORES_DATA || {};
  if (catalogo[nombre]) return catalogo[nombre];

  const target = normalizarNombre(nombre);
  const match = Object.entries(catalogo).find(([key]) => normalizarNombre(key) === target);
  return match ? match[1] : null;
}

function parsearNacimiento(nacimientoStr) {
  if (!nacimientoStr || typeof nacimientoStr !== "string") return null;
  const partes = nacimientoStr.split("-").map(Number);
  if (partes.length !== 3 || partes.some(Number.isNaN)) return null;
  const [anio, mes, dia] = partes;
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  return { anio, mes, dia };
}

function formatearDiaMes(dia, mes) {
  return `${dia} ${MESES_CORTOS[mes - 1]}`;
}

function calcularEdad(nacimientoStr, fechaReferencia = new Date()) {
  const nac = parsearNacimiento(nacimientoStr);
  if (!nac) return null;

  let edad = fechaReferencia.getFullYear() - nac.anio;
  const mesActual = fechaReferencia.getMonth() + 1;
  const diaActual = fechaReferencia.getDate();

  if (mesActual < nac.mes || (mesActual === nac.mes && diaActual < nac.dia)) {
    edad -= 1;
  }
  return edad;
}

function getPosicionBadge(nombre) {
  const codigo = getJugadorFicha(nombre)?.posicion;
  if (!codigo || !POSICIONES_LABEL[codigo]) return "";
  return `<span class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-zinc-800 text-zinc-300 border border-zinc-700/80 align-middle">${escapeHtml(codigo)}</span>`;
}

function getActiveData() {
  return window.SEASON_DATA?.[currentSeason] || {
    anio: currentSeason,
    tituloFecha: `Temporada ${currentSeason} • Sin datos cargados`,
    goleadores: [],
    arqueros: [],
    viejosCrack: []
  };
}

function getFinanzasData() {
  return Array.isArray(window.FINANZAS_DATA) ? window.FINANZAS_DATA : [];
}

function obtenerCumpleanosHoy(fechaReferencia = new Date()) {
  const catalogo = window.JUGADORES_DATA || {};
  const diaHoy = fechaReferencia.getDate();
  const mesHoy = fechaReferencia.getMonth() + 1;
  const anioHoy = fechaReferencia.getFullYear();

  return Object.entries(catalogo)
    .map(([nombre, info]) => {
      const nac = parsearNacimiento(info?.nacimiento);
      if (!nac || nac.mes !== mesHoy || nac.dia !== diaHoy) return null;
      return { nombre, edad: anioHoy - nac.anio };
    })
    .filter(Boolean);
}

function obtenerCercanosCumpleanos(fechaReferencia = new Date(), cantidad = 3) {
  const catalogo = window.JUGADORES_DATA || {};
  const anioHoy = fechaReferencia.getFullYear();
  const inicioHoy = new Date(anioHoy, fechaReferencia.getMonth(), fechaReferencia.getDate());
  const msPorDia = 86400000;

  const registros = Object.entries(catalogo)
    .map(([nombre, info]) => {
      const nac = parsearNacimiento(info?.nacimiento);
      if (!nac) return null;

      let proximo = new Date(anioHoy, nac.mes - 1, nac.dia);
      if (proximo < inicioHoy) {
        proximo = new Date(anioHoy + 1, nac.mes - 1, nac.dia);
      }
      const diasHasta = Math.round((proximo - inicioHoy) / msPorDia);

      let ultimo = new Date(anioHoy, nac.mes - 1, nac.dia);
      if (ultimo >= inicioHoy) {
        ultimo = new Date(anioHoy - 1, nac.mes - 1, nac.dia);
      }
      const diasDesde = Math.round((inicioHoy - ultimo) / msPorDia);

      return {
        nombre,
        dia: nac.dia,
        mes: nac.mes,
        diasHasta,
        diasDesde
      };
    })
    .filter(Boolean);

  const proximos = registros
    .filter((r) => r.diasHasta > 0)
    .sort((a, b) => a.diasHasta - b.diasHasta || a.nombre.localeCompare(b.nombre, "es"))
    .slice(0, cantidad);

  const ultimos = registros
    .filter((r) => r.diasDesde > 0)
    .sort((a, b) => a.diasDesde - b.diasDesde || a.nombre.localeCompare(b.nombre, "es"))
    .slice(0, cantidad);

  return { ultimos, proximos };
}

function renderBirthdayBanner() {
  const banner = document.getElementById("birthday-banner");
  const textEl = document.getElementById("birthday-banner-text");
  const recentEl = document.getElementById("birthday-recent-list");
  const upcomingEl = document.getElementById("birthday-upcoming-list");

  const cumpleaneros = obtenerCumpleanosHoy();
  if (banner && textEl) {
    if (cumpleaneros.length === 0) {
      banner.classList.add("hidden");
    } else {
      const mensajes = cumpleaneros.map(
        (j) => `¡Hoy es el cumpleaños número ${j.edad} de ${escapeHtml(j.nombre)}!`
      );
      textEl.innerHTML = mensajes.join(' <span class="text-amber-300 mx-1.5">•</span> ');
      banner.classList.remove("hidden");
    }
  }

  const { ultimos, proximos } = obtenerCercanosCumpleanos();

  if (recentEl) {
    recentEl.innerHTML = ultimos.length
      ? ultimos
          .map(
            (j) =>
              `<button type="button" data-player-link="${escapeHtml(j.nombre)}" class="hover:text-zinc-100 underline decoration-zinc-700 underline-offset-2 transition">${escapeHtml(j.nombre)} (${formatearDiaMes(j.dia, j.mes)})</button>`
          )
          .join(' <span class="text-zinc-600">·</span> ')
      : "—";
  }

  if (upcomingEl) {
    upcomingEl.innerHTML = proximos.length
      ? proximos
          .map(
            (j) =>
              `<button type="button" data-player-link="${escapeHtml(j.nombre)}" class="hover:text-emerald-300 underline decoration-emerald-900 underline-offset-2 transition">${escapeHtml(j.nombre)} (${formatearDiaMes(j.dia, j.mes)})</button>`
          )
          .join(' <span class="text-zinc-600">·</span> ')
      : "—";
  }

  document.querySelectorAll("#birthday-strip [data-player-link]").forEach((btn) => {
    btn.addEventListener("click", () => openPlayerModal(btn.dataset.playerLink));
  });
}

function obtenerGanadoresMaximo(items, getValue) {
  if (!Array.isArray(items) || items.length === 0) return [];
  let maxVal = -Infinity;
  for (const item of items) {
    const val = getValue(item);
    if (typeof val === "number" && !Number.isNaN(val) && val > maxVal) {
      maxVal = val;
    }
  }
  if (maxVal === -Infinity) return [];
  return items.filter((item) => getValue(item) === maxVal);
}

function obtenerPremiosJugador(nombre) {
  const target = normalizarNombre(nombre);
  const seasonsOrdenadas = [...TEMPORADAS_DISPONIBLES].sort((a, b) => Number(a.id) - Number(b.id));
  const premios = [];

  for (const temp of seasonsOrdenadas) {
    const seasonData = window.SEASON_DATA?.[temp.id];
    if (!seasonData) continue;

    const anioLabel = seasonData.anio || temp.label;

    const ganadoresGoleador = obtenerGanadoresMaximo(
      seasonData.goleadores || [],
      (p) => p.goles
    );
    if (ganadoresGoleador.some((p) => normalizarNombre(p.nombre) === target)) {
      premios.push({
        icono: "⚽",
        titulo: `Mejor goleador temporada ${anioLabel}`,
        color: "text-emerald-400"
      });
    }

    const ganadoresArquero = obtenerGanadoresMaximo(
      seasonData.arqueros || [],
      (p) => p.puntaje
    );
    if (ganadoresArquero.some((p) => normalizarNombre(p.nombre) === target)) {
      premios.push({
        icono: "🧤",
        titulo: `Mejor arquero temporada ${anioLabel}`,
        color: "text-sky-400"
      });
    }

    const vcConPuntaje = (seasonData.viejosCrack || []).map((p) => ({
      ...p,
      puntaje: p.pj * 5 + p.goles * 0.5
    }));
    const ganadoresVC = obtenerGanadoresMaximo(vcConPuntaje, (p) => p.puntaje);
    if (ganadoresVC.some((p) => normalizarNombre(p.nombre) === target)) {
      premios.push({
        icono: "🎖️",
        titulo: `Mejor Viejo Crack temporada ${anioLabel}`,
        color: "text-amber-400"
      });
    }
  }

  return premios;
}

function obtenerHistorialJugador(nombre) {
  const target = normalizarNombre(nombre);
  const seasonsOrdenadas = [...TEMPORADAS_DISPONIBLES].sort((a, b) => Number(a.id) - Number(b.id));

  let totalPj = 0;
  let totalGoles = 0;

  for (const temp of seasonsOrdenadas) {
    const seasonData = window.SEASON_DATA?.[temp.id];
    if (!seasonData) continue;

    const scorerEntry = (seasonData.goleadores || []).find(
      (item) => normalizarNombre(item.nombre) === target
    );
    const gkEntry = (seasonData.arqueros || []).find(
      (item) => normalizarNombre(item.nombre) === target
    );

    totalPj += (scorerEntry?.pj || 0) + (gkEntry?.pj || 0);
    totalGoles += scorerEntry?.goles || 0;
  }

  return {
    totalPj,
    totalGoles
  };
}

function openPlayerModal(nombre) {
  const modal = document.getElementById("player-modal");
  if (!modal) return;

  const ficha = getJugadorFicha(nombre);
  const edad = ficha ? calcularEdad(ficha.nacimiento) : null;
  const codigoPos = ficha?.posicion || "";
  const posicionTexto = codigoPos
    ? (POSICIONES_LABEL[codigoPos] || codigoPos)
    : "Posición sin registrar";

  const metaPartes = [posicionTexto];
  if (edad !== null) metaPartes.push(`${edad} años`);

  const historial = obtenerHistorialJugador(nombre);
  const premios = obtenerPremiosJugador(nombre);

  document.getElementById("player-modal-name").textContent = nombre;
  document.getElementById("player-modal-meta").textContent = metaPartes.join(" • ");
  document.getElementById("player-total-pj").textContent = historial.totalPj;
  document.getElementById("player-total-goals").textContent = historial.totalGoles;

  // Carta FIFA
  // Carta de cumpleaños: solo el día exacto, según la fecha del dispositivo
  const fondo = document.querySelector(".carta-fondo");
  if (fondo) {
    const esCumple = obtenerCumpleanosHoy().some(
      (j) => normalizarNombre(j.nombre) === normalizarNombre(nombre)
    );
    fondo.dataset.oro = fondo.dataset.oro || fondo.getAttribute("src");
    fondo.src = esCumple ? fondo.dataset.cumple : fondo.dataset.oro;
    fondo.parentElement.classList.toggle("carta-cumple", esCumple);
  }

  const logoImg = document.getElementById("fifa-card-club-logo");
  const logoFallback = document.getElementById("fifa-card-club-fallback");
  const rutaEscudo = resolverRutaEscudo(ficha?.escudo);

  if (logoImg && logoFallback) {
    if (rutaEscudo) {
      logoImg.onload = () => {
        logoImg.classList.remove("hidden");
        logoFallback.classList.add("hidden");
      };
      logoImg.onerror = () => {
        logoImg.classList.add("hidden");
        logoFallback.classList.remove("hidden");
      };
      logoImg.src = rutaEscudo;
    } else {
      logoImg.removeAttribute("src");
      logoImg.classList.add("hidden");
      logoFallback.classList.remove("hidden");
    }
  }

  document.getElementById("fifa-card-pos").textContent = codigoPos ? posicionTexto : "—";
  document.getElementById("fifa-card-age").textContent = edad !== null ? `${edad} años` : "—";
  document.getElementById("fifa-card-name").textContent = nombre;
  document.getElementById("fifa-card-pj").textContent = historial.totalPj;
  document.getElementById("fifa-card-goals").textContent = historial.totalGoles;
  document.getElementById("fifa-card-awards-count").textContent = premios.length;

  const awardsEl = document.getElementById("player-awards-list");
  if (premios.length === 0) {
    awardsEl.innerHTML = `<p class="text-xs text-zinc-500 py-3 text-center">Aún no registra premios ganados.</p>`;
  } else {
    awardsEl.innerHTML = premios
      .map(
        (premio) => `
          <div class="flex items-center gap-2.5 bg-zinc-950/60 border border-zinc-800/80 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm">
            <span class="text-base shrink-0">${premio.icono}</span>
            <span class="font-semibold ${premio.color}">${escapeHtml(premio.titulo)}</span>
          </div>
        `
      )
      .join("");
  }

  modal.classList.remove("hidden");
}

function closePlayerModal() {
  const modal = document.getElementById("player-modal");
  if (modal) modal.classList.add("hidden");
}

function populateSeasonSelector() {
  const select = document.getElementById("season-select");
  select.innerHTML = TEMPORADAS_DISPONIBLES
    .map(t => `<option value="${t.id}">${t.label}</option>`)
    .join("");
  select.value = currentSeason;
}

function asignarRankConEmpates(items, getValue) {
  let rank = 1;
  return items.map((item, idx) => {
    const val = getValue(item);
    if (idx > 0 && val < getValue(items[idx - 1])) {
      rank += 1;
    }
    return { ...item, rank };
  });
}

function updateLeaders(data) {
  const sortedScorers = [...data.goleadores].sort((a, b) => b.goles - a.goles || a.pj - b.pj);
  const sortedGKs = [...data.arqueros].sort((a, b) => b.puntaje - a.puntaje);
  const sortedVC = [...data.viejosCrack]
    .map(p => ({ ...p, puntaje: p.pj * 5 + p.goles * 0.5 }))
    .sort((a, b) => b.puntaje - a.puntaje);

  document.getElementById("leader-scorer-name").textContent = sortedScorers[0]?.nombre || "—";
  document.getElementById("leader-scorer-stat").textContent = sortedScorers[0]
    ? `${sortedScorers[0].goles} Goles Totales`
    : "Sin datos";

  document.getElementById("leader-gk-name").textContent = sortedGKs[0]?.nombre || "—";
  document.getElementById("leader-gk-stat").textContent = sortedGKs[0]
    ? `${sortedGKs[0].puntaje} Puntos Anuales`
    : "Sin datos";

  document.getElementById("leader-vc-name").textContent = sortedVC[0]?.nombre || "—";
  document.getElementById("leader-vc-stat").textContent = sortedVC[0]
    ? `${sortedVC[0].puntaje.toFixed(1)} Puntos`
    : "Sin datos";
}

function getRankBadge(rank) {
  if (rank === 1) {
    return `<span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 font-bold text-xs border border-amber-500/40">1</span>`;
  }
  if (rank === 2) {
    return `<span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-zinc-400/20 text-zinc-300 font-bold text-xs border border-zinc-400/40">2</span>`;
  }
  if (rank === 3) {
    return `<span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-orange-700/30 text-orange-400 font-bold text-xs border border-orange-600/40">3</span>`;
  }
  return `<span class="text-zinc-500 font-mono text-xs pl-2">${rank}</span>`;
}

function bindPlayerRowClicks(tbody) {
  tbody.querySelectorAll("tr[data-player]").forEach((row) => {
    row.addEventListener("click", () => {
      openPlayerModal(row.dataset.player);
    });
  });
}

function renderTable() {
  const data = getActiveData();
  const thead = document.getElementById("table-head");
  const tbody = document.getElementById("table-body");
  const formulaEl = document.getElementById("table-formula");
  const countEl = document.getElementById("table-count");

  const filterFn = (item) => item.nombre.toLowerCase().includes(searchQuery.toLowerCase());

  if (currentTab === "goleadores") {
    const sorted = [...data.goleadores].sort((a, b) => b.goles - a.goles || a.pj - b.pj);
    const list = asignarRankConEmpates(sorted, item => item.goles).filter(filterFn);

    formulaEl.textContent = `Temporada ${data.anio} • Ordenado por Goles Totales • Promedio = Goles / PJ`;
    countEl.textContent = `${list.length} jugadores`;

    thead.innerHTML = `
      <tr>
        <th class="py-3 px-4 w-14">#</th>
        <th class="py-3 px-4">Jugador</th>
        <th class="py-3 px-4 text-right">PJ</th>
        <th class="py-3 px-4 text-right">Goles</th>
        <th class="py-3 px-4 text-right">Promedio</th>
      </tr>`;

    tbody.innerHTML = list.map(p => {
      const prom = p.pj > 0 ? (p.goles / p.pj).toFixed(2) : "0.00";
      return `
        <tr data-player="${escapeHtml(p.nombre)}" class="hover:bg-zinc-800/40 transition cursor-pointer">
          <td class="py-3 px-4">${getRankBadge(p.rank)}</td>
          <td class="py-3 px-4 font-medium text-zinc-100">${escapeHtml(p.nombre)}${getPosicionBadge(p.nombre)}</td>
          <td class="py-3 px-4 text-right text-zinc-400">${p.pj}</td>
          <td class="py-3 px-4 text-right font-bold text-emerald-400">${p.goles}</td>
          <td class="py-3 px-4 text-right text-zinc-300 font-mono text-xs">${prom}</td>
        </tr>`;
    }).join("");
    bindPlayerRowClicks(tbody);

  } else if (currentTab === "arqueros") {
    const sorted = [...data.arqueros].sort((a, b) => b.puntaje - a.puntaje);
    const list = asignarRankConEmpates(sorted, item => item.puntaje).filter(filterFn);

    formulaEl.textContent = `Temporada ${data.anio} • Fórmula: 15 pts base menos goles recibidos en la fecha`;
    countEl.textContent = `${list.length} arqueros`;

    thead.innerHTML = `
      <tr>
        <th class="py-3 px-4 w-14">#</th>
        <th class="py-3 px-4">Arquero</th>
        <th class="py-3 px-4 text-right">PJ</th>
        <th class="py-3 px-4 text-right">Goles Contra</th>
        <th class="py-3 px-4 text-right">Prom. GC</th>
        <th class="py-3 px-4 text-right">Puntaje Anual</th>
      </tr>`;

    tbody.innerHTML = list.map(p => {
      const prom = p.pj > 0 ? (p.golesContra / p.pj).toFixed(2) : "0.00";
      const ptsColor = p.puntaje >= 0 ? "text-sky-400" : "text-rose-400";
      return `
        <tr data-player="${escapeHtml(p.nombre)}" class="hover:bg-zinc-800/40 transition cursor-pointer">
          <td class="py-3 px-4">${getRankBadge(p.rank)}</td>
          <td class="py-3 px-4 font-medium text-zinc-100">${escapeHtml(p.nombre)}${getPosicionBadge(p.nombre)}</td>
          <td class="py-3 px-4 text-right text-zinc-400">${p.pj}</td>
          <td class="py-3 px-4 text-right text-zinc-300">${p.golesContra}</td>
          <td class="py-3 px-4 text-right text-zinc-400 font-mono text-xs">${prom}</td>
          <td class="py-3 px-4 text-right font-bold ${ptsColor}">${p.puntaje}</td>
        </tr>`;
    }).join("");
    bindPlayerRowClicks(tbody);

  } else if (currentTab === "viejosCrack") {
    const sorted = [...data.viejosCrack]
      .map(p => ({ ...p, puntaje: p.pj * 5 + p.goles * 0.5 }))
      .sort((a, b) => b.puntaje - a.puntaje);
    const list = asignarRankConEmpates(sorted, item => item.puntaje).filter(filterFn);

    formulaEl.textContent = `Temporada ${data.anio} • Fórmula: (PJ × 5 pts) + (Goles × 0.5 pts)`;
    countEl.textContent = `${list.length} jugadores`;

    thead.innerHTML = `
      <tr>
        <th class="py-3 px-4 w-14">#</th>
        <th class="py-3 px-4">Jugador</th>
        <th class="py-3 px-4 text-right">PJ (×5)</th>
        <th class="py-3 px-4 text-right">Goles (×0.5)</th>
        <th class="py-3 px-4 text-right">Puntaje Total</th>
      </tr>`;

    tbody.innerHTML = list.map(p => `
      <tr data-player="${escapeHtml(p.nombre)}" class="hover:bg-zinc-800/40 transition cursor-pointer">
        <td class="py-3 px-4">${getRankBadge(p.rank)}</td>
        <td class="py-3 px-4 font-medium text-zinc-100">${escapeHtml(p.nombre)}${getPosicionBadge(p.nombre)}</td>
        <td class="py-3 px-4 text-right text-zinc-400">${p.pj}</td>
        <td class="py-3 px-4 text-right text-zinc-300">${p.goles}</td>
        <td class="py-3 px-4 text-right font-bold text-amber-400">${p.puntaje.toFixed(1)}</td>
      </tr>`
    ).join("");
    bindPlayerRowClicks(tbody);

  } else if (currentTab === "finanzas") {
    const finanzasItems = getFinanzasData().map(item => ({
      ...item,
      abono: (item.p3000 || 0) * 500
    }));
    const list = finanzasItems.filter(filterFn);
    const totalAbonos = list.reduce((acc, item) => acc + item.abono, 0);

    formulaEl.textContent = `Cuenta activa (independiente de temporada) • Abono = $500 × Partidos $3.000 • Total abonos visibles: ${formatCLP(totalAbonos)}`;
    countEl.textContent = `${list.length} registros`;

    thead.innerHTML = `
      <tr>
        <th class="py-3 px-4">Jugador</th>
        <th class="py-3 px-4 text-right">Partidos $2.500</th>
        <th class="py-3 px-4 text-right">Partidos $3.000</th>
        <th class="py-3 px-4 text-right">Abono Aportado</th>
      </tr>`;

    tbody.innerHTML = list.map(p => {
      const abonoClass = p.abono > 0 ? "text-emerald-400 font-semibold" : "text-zinc-500";
      return `
        <tr class="hover:bg-zinc-800/40 transition">
          <td class="py-3 px-4 font-medium text-zinc-100">${escapeHtml(p.nombre)}</td>
          <td class="py-3 px-4 text-right ${p.p2500 > 0 ? 'text-amber-300 font-medium' : 'text-zinc-600'}">${p.p2500}</td>
          <td class="py-3 px-4 text-right ${p.p3000 > 0 ? 'text-rose-300 font-medium' : 'text-zinc-600'}">${p.p3000}</td>
          <td class="py-3 px-4 text-right ${abonoClass}">${formatCLP(p.abono)}</td>
        </tr>`;
    }).join("");
  }

  if (!tbody.innerHTML.trim()) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-zinc-500">No hay resultados para mostrar.</td></tr>`;
  }
}

function renderVideos() {
  const iframe = document.getElementById("youtube-iframe");
  const extLink = document.getElementById("youtube-external-link");

  extLink.href = PLAYLIST_YOUTUBE.url;

  if (!playlistInitialized) {
    iframe.src = `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(PLAYLIST_YOUTUBE.id)}`;
    playlistInitialized = true;
  }
}

function construirFechaMeta(anio, mes, dia) {
  const pad = (n) => String(n).padStart(2, "0");
  const isoKey = `${anio}-${pad(mes)}-${pad(dia)}`;
  const displayDate = `${pad(dia)}-${pad(mes)}-${anio}`;
  const fechaObj = new Date(anio, mes - 1, dia);
  const valida =
    fechaObj.getFullYear() === anio &&
    fechaObj.getMonth() === mes - 1 &&
    fechaObj.getDate() === dia;

  if (!valida) return null;

  return {
    isoKey,
    displayDate,
    label: `Fotos del ${displayDate}`,
    sortTime: fechaObj.getTime()
  };
}

function extraerFechaFoto(texto) {
  const limpio = String(texto || "");

  const dmyMatch = limpio.match(/(?:^|[^\d])(\d{1,2})[-/_](\d{1,2})[-/_](\d{4})(?=$|[^\d])/);
  if (dmyMatch) {
    const dia = Number(dmyMatch[1]);
    const mes = Number(dmyMatch[2]);
    const anio = Number(dmyMatch[3]);
    const meta = construirFechaMeta(anio, mes, dia);
    if (meta) return meta;
  }

  const ymdMatch = limpio.match(/(?:^|[^\d])(\d{4})[-/_](\d{1,2})[-/_](\d{1,2})(?=$|[^\d])/);
  if (ymdMatch) {
    const anio = Number(ymdMatch[1]);
    const mes = Number(ymdMatch[2]);
    const dia = Number(ymdMatch[3]);
    const meta = construirFechaMeta(anio, mes, dia);
    if (meta) return meta;
  }

  return null;
}

function parsePhotoItem(entry) {
  const raw = typeof entry === "string" ? entry : (entry?.archivo || "");
  const fileName = raw.split("/").pop();
  const baseName = fileName.replace(/\.[^.]+$/, "");
  const src = raw.includes("/") ? raw : `data/fotos/${raw}`;

  const fechaExplicita = typeof entry === "object" && entry?.fecha
    ? extraerFechaFoto(entry.fecha)
    : null;
  const fechaDetectada = fechaExplicita || extraerFechaFoto(baseName) || extraerFechaFoto(raw);

  return {
    src,
    fileName,
    baseName,
    titulo: `Foto tomada el ${baseName}`,
    fecha: fechaDetectada || {
      isoKey: "sin-fecha",
      displayDate: "Sin fecha",
      label: "Sin fecha",
      sortTime: -Infinity
    }
  };
}

function agruparFotosPorDia(photos) {
  const grupos = new Map();

  for (const photo of photos) {
    const key = photo.fecha.isoKey;
    if (!grupos.has(key)) {
      grupos.set(key, {
        key,
        displayDate: photo.fecha.displayDate,
        label: photo.fecha.label,
        sortTime: photo.fecha.sortTime,
        items: []
      });
    }
    grupos.get(key).items.push(photo);
  }

  return [...grupos.values()].sort((a, b) => {
    if (a.key === "sin-fecha" && b.key !== "sin-fecha") return 1;
    if (b.key === "sin-fecha" && a.key !== "sin-fecha") return -1;
    if (b.sortTime !== a.sortTime) return b.sortTime - a.sortTime;
    return b.key.localeCompare(a.key);
  });
}

function renderPhotoModalSlide() {
  if (!activePhotoAlbum.length) return;

  const total = activePhotoAlbum.length;
  activePhotoIndex = ((activePhotoIndex % total) + total) % total;
  const current = activePhotoAlbum[activePhotoIndex];

  const imgEl = document.getElementById("modal-photo-img");
  const counterEl = document.getElementById("modal-photo-counter");
  const titleEl = document.getElementById("modal-photo-title");
  const prevBtn = document.getElementById("prev-photo-btn");
  const nextBtn = document.getElementById("next-photo-btn");
  const thumbsEl = document.getElementById("modal-photo-thumbs");

  imgEl.src = current.src;
  imgEl.alt = current.titulo || "Foto del club";
  titleEl.textContent = current.titulo || current.fileName;
  counterEl.textContent = `${activePhotoIndex + 1} / ${total}`;

  const showNav = total > 1;
  prevBtn?.classList.toggle("hidden", !showNav);
  nextBtn?.classList.toggle("hidden", !showNav);

  if (thumbsEl) {
    thumbsEl.classList.toggle("hidden", total <= 1);
    thumbsEl.innerHTML = activePhotoAlbum
      .map((item, idx) => {
        const activeClass =
          idx === activePhotoIndex
            ? "border-emerald-400 ring-1 ring-emerald-400/50 opacity-100"
            : "border-zinc-800 opacity-60 hover:opacity-95";
        return `
          <button
            type="button"
            data-thumb-index="${idx}"
            class="shrink-0 w-16 h-10 rounded-lg overflow-hidden border ${activeClass} transition bg-zinc-900"
            title="${escapeHtml(item.fileName)}"
          >
            <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.fileName)}" class="w-full h-full object-cover" />
          </button>
        `;
      })
      .join("");

    thumbsEl.querySelectorAll("[data-thumb-index]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activePhotoIndex = Number(btn.dataset.thumbIndex);
        renderPhotoModalSlide();
      });
    });
  }
}

function openPhotoAlbumModal(album, startIndex = 0) {
  const modal = document.getElementById("photo-modal");
  if (!modal || !Array.isArray(album) || album.length === 0) return;

  activePhotoAlbum = album;
  activePhotoIndex = startIndex;

  const first = album[0];
  document.getElementById("modal-photo-date").textContent = first.fecha.label;
  renderPhotoModalSlide();
  modal.classList.remove("hidden");
}

function closePhotoModal() {
  const modal = document.getElementById("photo-modal");
  modal.classList.add("hidden");
  document.getElementById("modal-photo-img").src = "";
  activePhotoAlbum = [];
  activePhotoIndex = 0;
}

function closeRulesModal() {
  const modal = document.getElementById("rules-modal");
  if (modal) modal.classList.add("hidden");
}

function renderPhotos() {
  const grid = document.getElementById("photos-grid");
  const emptyMsg = document.getElementById("photos-empty-msg");
  const countEl = document.getElementById("photos-count");

  const allPhotos = (Array.isArray(window.CLUB_PHOTOS) ? window.CLUB_PHOTOS : []).map(parsePhotoItem);
  const groups = agruparFotosPorDia(allPhotos);
  const q = searchQuery.trim().toLowerCase();

  const filteredGroups = q
    ? groups.filter(
        (g) =>
          g.key.toLowerCase().includes(q) ||
          g.displayDate.toLowerCase().includes(q) ||
          g.label.toLowerCase().includes(q) ||
          g.items.some(
            (item) =>
              item.fileName.toLowerCase().includes(q) ||
              item.titulo.toLowerCase().includes(q)
          )
      )
    : groups;

  const totalFotosFiltradas = filteredGroups.reduce((acc, g) => acc + g.items.length, 0);
  countEl.textContent = `${filteredGroups.length} ${filteredGroups.length === 1 ? "día" : "días"} • ${totalFotosFiltradas} ${totalFotosFiltradas === 1 ? "foto" : "fotos"}`;

  if (filteredGroups.length === 0) {
    grid.innerHTML = "";
    emptyMsg.classList.remove("hidden");
    return;
  }

  emptyMsg.classList.add("hidden");
  grid.innerHTML = filteredGroups
    .map((group, groupIdx) => {
      const cover = group.items[0];
      const badgeTexto = `${group.items.length} ${group.items.length === 1 ? "foto" : "fotos"}`;

      return `
        <article
          data-album-index="${groupIdx}"
          class="photo-album-card group bg-zinc-950/80 border border-zinc-800 rounded-xl overflow-hidden hover:border-emerald-500/50 transition cursor-pointer flex flex-col"
        >
          <div class="relative aspect-video w-full bg-zinc-900 overflow-hidden">
            <img
              src="${escapeHtml(cover.src)}"
              alt="${escapeHtml(group.label)}"
              loading="lazy"
              class="w-full h-full object-cover group-hover:scale-[1.02] transition duration-300"
            />
            <span class="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-zinc-950/85 text-emerald-300 border border-zinc-700/80 backdrop-blur-sm">
              ${escapeHtml(badgeTexto)}
            </span>
          </div>
          <div class="p-3 border-t border-zinc-800/70 flex items-center justify-between gap-2">
            <p class="text-xs sm:text-sm font-semibold text-zinc-100 truncate">📸 ${escapeHtml(group.label)}</p>
            <span class="text-[11px] text-zinc-400 shrink-0">Ver álbum →</span>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll(".photo-album-card").forEach((card) => {
    card.addEventListener("click", () => {
      const idx = Number(card.dataset.albumIndex);
      const grupo = filteredGroups[idx];
      if (grupo) openPhotoAlbumModal(grupo.items, 0);
    });
  });
}

function updateActiveView() {
  const tableSection = document.getElementById("table-section");
  const videosSection = document.getElementById("videos-section");
  const photosSection = document.getElementById("photos-section");

  tableSection.classList.add("hidden");
  videosSection.classList.add("hidden");
  photosSection.classList.add("hidden");

  if (currentTab === "videos") {
    videosSection.classList.remove("hidden");
    renderVideos();
  } else if (currentTab === "fotos") {
    photosSection.classList.remove("hidden");
    renderPhotos();
  } else {
    tableSection.classList.remove("hidden");
    renderTable();
  }
}

function renderSeason() {
  const data = getActiveData();
  document.getElementById("header-subtitle").textContent = data.tituloFecha;
  updateLeaders(data);
  updateActiveView();
}

document.getElementById("season-select").addEventListener("change", (e) => {
  currentSeason = e.target.value;
  renderSeason();
});

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    currentTab = btn.dataset.tab;
    document.querySelectorAll(".tab-btn").forEach(b => {
      b.className = "tab-btn shrink-0 px-4 py-2 rounded-lg text-sm font-semibold bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-zinc-200 transition";
    });
    btn.className = "tab-btn shrink-0 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 transition";
    updateActiveView();
  });
});

document.getElementById("search-input").addEventListener("input", (e) => {
  searchQuery = e.target.value;
  if (currentTab === "videos" && searchQuery.trim()) {
    currentTab = "goleadores";
    document.querySelectorAll(".tab-btn").forEach(b => {
      b.className = b.dataset.tab === "goleadores"
        ? "tab-btn shrink-0 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 transition"
        : "tab-btn shrink-0 px-4 py-2 rounded-lg text-sm font-semibold bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-zinc-200 transition";
    });
  }
  updateActiveView();
});

document.getElementById("dismiss-birthday-banner")?.addEventListener("click", () => {
  document.getElementById("birthday-banner")?.classList.add("hidden");
});

document.getElementById("prev-photo-btn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  activePhotoIndex -= 1;
  renderPhotoModalSlide();
});

document.getElementById("next-photo-btn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  activePhotoIndex += 1;
  renderPhotoModalSlide();
});

document.getElementById("close-photo-modal").addEventListener("click", closePhotoModal);
document.getElementById("photo-modal").addEventListener("click", (e) => {
  if (e.target.id === "photo-modal") closePhotoModal();
});

document.getElementById("close-player-modal")?.addEventListener("click", closePlayerModal);
document.getElementById("player-modal")?.addEventListener("click", (e) => {
  if (e.target.id === "player-modal") closePlayerModal();
});

document.getElementById("close-rules-x")?.addEventListener("click", closeRulesModal);
document.getElementById("accept-rules-btn")?.addEventListener("click", closeRulesModal);
document.getElementById("rules-modal")?.addEventListener("click", (e) => {
  if (e.target.id === "rules-modal") closeRulesModal();
});
document.addEventListener("keydown", (e) => {
  const photoModal = document.getElementById("photo-modal");
  const photoModalOpen = photoModal && !photoModal.classList.contains("hidden");

  if (photoModalOpen && activePhotoAlbum.length > 1) {
    if (e.key === "ArrowLeft") {
      activePhotoIndex -= 1;
      renderPhotoModalSlide();
      return;
    }
    if (e.key === "ArrowRight") {
      activePhotoIndex += 1;
      renderPhotoModalSlide();
      return;
    }
  }

  if (e.key === "Escape") {
    closePhotoModal();
    closePlayerModal();
    closeRulesModal();
  }
});

populateSeasonSelector();
renderBirthdayBanner();
renderSeason();
