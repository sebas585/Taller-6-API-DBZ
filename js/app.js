/**
 * app.js – Lógica principal de index.html
 * RF1: Carga y muestra el listado de personajes desde la API.
 * Incluye: buscador, filtro por raza, paginación y manejo de errores.
 *
 * API base: https://dragonball-api.com/api/characters
 */

/* ============================================================
   CONSTANTES Y ESTADO GLOBAL
   ============================================================ */
const API_BASE  = 'https://dragonball-api.com/api/characters';
const PAGE_SIZE = 12; // personajes por página

// Estado de la aplicación
const state = {
  allCharacters:     [],   // todos los personajes cargados
  filteredCharacters:[], // resultado del filtro/búsqueda activo
  currentPage:       1,
  totalPages:        1,
};

/* ============================================================
   REFERENCIAS AL DOM
   ============================================================ */
const $grid       = document.getElementById('charactersGrid');
const $loader     = document.getElementById('loader');
const $errorMsg   = document.getElementById('errorMsg');
const $errorText  = document.getElementById('errorText');
const $retryBtn   = document.getElementById('retryBtn');
const $pagination = document.getElementById('pagination');
const $search     = document.getElementById('searchInput');
const $race       = document.getElementById('raceFilter');

/* ============================================================
   INICIALIZACIÓN
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  cargarPersonajes();

  // Evento: buscador en tiempo real
  $search.addEventListener('input', aplicarFiltros);

  // Evento: filtro por raza
  $race.addEventListener('change', aplicarFiltros);

  // Evento: botón reintentar
  $retryBtn.addEventListener('click', () => {
    mostrarLoader();
    ocultarError();
    cargarPersonajes();
  });
});

/* ============================================================
   CARGA DE PERSONAJES (fetch todos usando paginación de la API)
   ============================================================ */
async function cargarPersonajes() {
  mostrarLoader();

  try {
    // La API devuelve páginas de 10. Cargamos todas las páginas disponibles.
    let pagina   = 1;
    let todos    = [];
    let hayMas   = true;

    while (hayMas) {
      const url      = `${API_BASE}?page=${pagina}&limit=50`;
      const respuesta = await fetch(url);

      if (!respuesta.ok) {
        throw new Error(`Error HTTP ${respuesta.status}`);
      }

      const datos = await respuesta.json();

      // La API retorna { items: [...], meta: { totalPages, ... } }
      const items      = datos.items || datos;
      const totalPages = datos.meta?.totalPages ?? 1;

      todos   = todos.concat(items);
      hayMas  = pagina < totalPages;
      pagina++;

      // Límite de seguridad para evitar bucles infinitos
      if (pagina > 20) break;
    }

    state.allCharacters      = todos;
    state.filteredCharacters = todos;

    // Poblar el selector de razas
    poblarFiltroRazas(todos);

    // Renderizar primera página
    state.currentPage = 1;
    renderizarPagina();

  } catch (error) {
    console.error('Error al cargar personajes:', error);
    mostrarError(`No se pudo conectar con la API. (${error.message})`);
  } finally {
    ocultarLoader();
  }
}

/* ============================================================
   POBLAR SELECT DE RAZAS
   ============================================================ */
function poblarFiltroRazas(personajes) {
  // Obtener razas únicas y ordenarlas
  const razas = [...new Set(personajes.map(p => p.race).filter(Boolean))].sort();

  razas.forEach(raza => {
    const opt   = document.createElement('option');
    opt.value   = raza;
    opt.textContent = raza;
    $race.appendChild(opt);
  });
}

/* ============================================================
   APLICAR FILTROS (búsqueda + raza)
   ============================================================ */
function aplicarFiltros() {
  const termino = $search.value.trim().toLowerCase();
  const raza    = $race.value;

  state.filteredCharacters = state.allCharacters.filter(p => {
    const coincideNombre = p.name.toLowerCase().includes(termino);
    const coincideRaza   = raza ? p.race === raza : true;
    return coincideNombre && coincideRaza;
  });

  state.currentPage = 1;
  renderizarPagina();
}

/* ============================================================
   RENDERIZAR PÁGINA ACTUAL
   ============================================================ */
function renderizarPagina() {
  const total  = state.filteredCharacters.length;
  state.totalPages = Math.ceil(total / PAGE_SIZE) || 1;

  const inicio = (state.currentPage - 1) * PAGE_SIZE;
  const fin    = inicio + PAGE_SIZE;
  const slice  = state.filteredCharacters.slice(inicio, fin);

  // Limpiar grid
  $grid.innerHTML = '';

  if (slice.length === 0) {
    $grid.innerHTML = `
      <p style="grid-column:1/-1; text-align:center; color:var(--color-text-muted); padding:2rem 0;">
        No se encontraron personajes con esos criterios.
      </p>`;
    $pagination.innerHTML = '';
    return;
  }

  // Renderizar cards con delay escalonado para animación
  slice.forEach((personaje, idx) => {
    const card = crearCardPersonaje(personaje, idx);
    $grid.appendChild(card);
  });

  // Renderizar paginación
  renderizarPaginacion();
}

/* ============================================================
   CREAR CARD DE PERSONAJE
   ============================================================ */
function crearCardPersonaje(p, idx) {
  const card = document.createElement('article');
  card.className = 'character-card';
  card.style.animationDelay = `${idx * 0.05}s`;

  // Imagen con fallback
  const imgSrc = p.image || '';
  const ki     = p.ki     || '–';
  const raza   = p.race   || '–';
  const genero = p.gender || '–';

  card.innerHTML = `
    <div class="character-card__img-wrap">
      <img
        class="character-card__img"
        src="${imgSrc}"
        alt="${p.name}"
        loading="lazy"
        onerror="this.src='https://dragonball-api.com/characters/goku_normal.webp'"
      />
    </div>
    <div class="character-card__body">
      <h2 class="character-card__name">${p.name}</h2>
      <p class="character-card__meta">
        Raza: <span>${raza}</span><br/>
        Género: <span>${genero}</span><br/>
        Base Ki: <span>${ki}</span>
      </p>
      <button class="btn btn--primary character-card__btn" data-id="${p.id}">
        Ver detalle
      </button>
    </div>
  `;

  // Evento: navegar al detalle del personaje (RF2)
  card.querySelector('.character-card__btn')
    .addEventListener('click', () => navegarADetalle(p.id));

  // También click en la card completa
  card.addEventListener('click', (e) => {
    if (!e.target.closest('.character-card__btn')) {
      navegarADetalle(p.id);
    }
  });

  return card;
}

/* ============================================================
   NAVEGACIÓN A DETALLE (RF2)
   ============================================================ */
function navegarADetalle(id) {
  window.location.href = `pages/personaje.html?id=${id}`;
}

/* ============================================================
   PAGINACIÓN
   ============================================================ */
function renderizarPaginacion() {
  $pagination.innerHTML = '';

  if (state.totalPages <= 1) return;

  // Botón Anterior
  const btnAnterior = crearBtnPaginacion('← Anterior', state.currentPage === 1);
  btnAnterior.addEventListener('click', () => {
    if (state.currentPage > 1) {
      state.currentPage--;
      renderizarPagina();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  $pagination.appendChild(btnAnterior);

  // Botones de página (máximo 5 visibles)
  const rango = calcularRangoPaginas(state.currentPage, state.totalPages);

  rango.forEach(num => {
    if (num === '…') {
      const sep = document.createElement('span');
      sep.className = 'pagination__info';
      sep.textContent = '…';
      $pagination.appendChild(sep);
    } else {
      const btn = crearBtnPaginacion(String(num), false);
      if (num === state.currentPage) btn.classList.add('active');
      btn.addEventListener('click', () => {
        state.currentPage = num;
        renderizarPagina();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      $pagination.appendChild(btn);
    }
  });

  // Botón Siguiente
  const btnSiguiente = crearBtnPaginacion('Siguiente →', state.currentPage === state.totalPages);
  btnSiguiente.addEventListener('click', () => {
    if (state.currentPage < state.totalPages) {
      state.currentPage++;
      renderizarPagina();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  $pagination.appendChild(btnSiguiente);

  // Info de página
  const info = document.createElement('span');
  info.className = 'pagination__info';
  info.textContent = `Página ${state.currentPage} de ${state.totalPages}`;
  $pagination.appendChild(info);
}

function crearBtnPaginacion(texto, disabled) {
  const btn = document.createElement('button');
  btn.className = 'pagination__btn';
  btn.textContent = texto;
  btn.disabled = disabled;
  return btn;
}

function calcularRangoPaginas(actual, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const rango = [];
  if (actual <= 4) {
    for (let i = 1; i <= 5; i++) rango.push(i);
    rango.push('…');
    rango.push(total);
  } else if (actual >= total - 3) {
    rango.push(1);
    rango.push('…');
    for (let i = total - 4; i <= total; i++) rango.push(i);
  } else {
    rango.push(1);
    rango.push('…');
    for (let i = actual - 1; i <= actual + 1; i++) rango.push(i);
    rango.push('…');
    rango.push(total);
  }
  return rango;
}

/* ============================================================
   HELPERS: LOADER / ERROR
   ============================================================ */
function mostrarLoader() {
  $loader.classList.remove('hidden');
  $grid.innerHTML      = '';
  $pagination.innerHTML = '';
}

function ocultarLoader() {
  $loader.classList.add('hidden');
}

function mostrarError(msg) {
  $errorText.textContent = msg || 'Error desconocido.';
  $errorMsg.classList.remove('hidden');
  ocultarLoader();
}

function ocultarError() {
  $errorMsg.classList.add('hidden');
}
