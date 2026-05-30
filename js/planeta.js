/**
 * planeta.js – Lógica de planeta.html
 * RF3: Muestra la información del planeta del personaje.
 * También muestra los personajes que pertenecen a ese planeta.
 *
 * API planeta: https://dragonball-api.com/api/planets/{id}
 */

/* ============================================================
   CONSTANTES
   ============================================================ */
const API_PLANETS    = 'https://dragonball-api.com/api/planets';
const API_CHARACTERS = 'https://dragonball-api.com/api/characters';

/* ============================================================
   REFERENCIAS AL DOM
   ============================================================ */
const $loader           = document.getElementById('loader');
const $errorMsg         = document.getElementById('errorMsg');
const $errorText        = document.getElementById('errorText');
const $content          = document.getElementById('planetaContent');

// Campos del planeta
const $plImg            = document.getElementById('pl-img');
const $plNombre         = document.getElementById('pl-nombre');
const $plDestruido      = document.getElementById('pl-destruido');
const $plDescripcion    = document.getElementById('pl-descripcion');

// Personajes del planeta
const $persSection      = document.getElementById('personajesPlanetaSection');
const $persGrid         = document.getElementById('personajesPlanetaGrid');

/* ============================================================
   INICIALIZACIÓN
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const id     = params.get('id');
  const nombre = params.get('nombre');

  if (id && !isNaN(id)) {
    cargarPlanetaPorId(id);
  } else if (nombre) {
    cargarPlanetaPorNombre(nombre);
  } else {
    mostrarError('No se especificó un planeta. Vuelve al inicio.');
  }
});

/* ============================================================
   CARGAR PLANETA POR ID
   ============================================================ */
async function cargarPlanetaPorId(id) {
  mostrarLoader();

  try {
    const url       = `${API_PLANETS}/${id}`;
    const respuesta = await fetch(url);

    if (!respuesta.ok) {
      throw new Error(`Error HTTP ${respuesta.status}`);
    }

    const planeta = await respuesta.json();
    pintarPlaneta(planeta);

    // Cargar personajes que pertenecen a este planeta
    await cargarPersonajesDePlaneta(planeta.name);

    ocultarLoader();
    $content.classList.remove('hidden');

  } catch (error) {
    console.error('Error al cargar planeta por ID:', error);
    mostrarError(`No se pudo cargar el planeta. (${error.message})`);
  }
}

/* ============================================================
   CARGAR PLANETA POR NOMBRE (fallback cuando no hay ID)
   ============================================================ */
async function cargarPlanetaPorNombre(nombre) {
  mostrarLoader();

  try {
    // Buscar en la lista de planetas el que coincida con el nombre
    const url       = `${API_PLANETS}?limit=100`;
    const respuesta = await fetch(url);

    if (!respuesta.ok) {
      throw new Error(`Error HTTP ${respuesta.status}`);
    }

    const datos   = await respuesta.json();
    const lista   = datos.items || datos;
    const planeta = lista.find(
      p => p.name.toLowerCase() === nombre.toLowerCase()
    );

    if (!planeta) {
      // Si no encontramos el planeta, mostrar info mínima con el nombre
      pintarPlanetaMinimo(nombre);
      ocultarLoader();
      $content.classList.remove('hidden');
      return;
    }

    pintarPlaneta(planeta);
    await cargarPersonajesDePlaneta(planeta.name);

    ocultarLoader();
    $content.classList.remove('hidden');

  } catch (error) {
    console.error('Error al cargar planeta por nombre:', error);
    mostrarError(`No se pudo cargar el planeta "${nombre}". (${error.message})`);
  }
}

/* ============================================================
   PINTAR DATOS DEL PLANETA EN EL DOM
   ============================================================ */
function pintarPlaneta(planeta) {
  // ----- Imagen -----
  if (planeta.image) {
    $plImg.src = planeta.image;
    $plImg.alt = planeta.name || 'Planeta';
    $plImg.onerror = () => {
      $plImg.parentElement.innerHTML =
        '<span class="planeta-card__img-placeholder">🌍</span>';
    };
  } else {
    $plImg.parentElement.innerHTML =
      '<span class="planeta-card__img-placeholder">🪐</span>';
  }

  // ----- Nombre -----
  $plNombre.textContent = planeta.name || 'Planeta desconocido';
  document.title = `DBZ – Planeta ${planeta.name}`;

  // ----- Estado: destruido -----
  if (planeta.isDestroyed) {
    $plDestruido.classList.remove('hidden');
  }

  // ----- Descripción -----
  $plDescripcion.textContent =
    planeta.description || 'Sin descripción disponible.';
}

/* ============================================================
   PINTAR PLANETA CON INFO MÍNIMA (solo nombre)
   ============================================================ */
function pintarPlanetaMinimo(nombre) {
  $plImg.parentElement.innerHTML =
    '<span class="planeta-card__img-placeholder">🪐</span>';
  $plNombre.textContent = nombre;
  $plDescripcion.textContent = 'Información del planeta no disponible en la API.';
  document.title = `DBZ – Planeta ${nombre}`;
}

/* ============================================================
   CARGAR PERSONAJES QUE PERTENECEN AL PLANETA
   ============================================================ */
async function cargarPersonajesDePlaneta(nombrePlaneta) {
  try {
    // Traer todos los personajes y filtrar por planeta de origen
    let pagina  = 1;
    let todos   = [];
    let hayMas  = true;

    while (hayMas) {
      const url       = `${API_CHARACTERS}?page=${pagina}&limit=50`;
      const respuesta = await fetch(url);

      if (!respuesta.ok) break;

      const datos      = await respuesta.json();
      const items      = datos.items || datos;
      const totalPages = datos.meta?.totalPages ?? 1;

      todos  = todos.concat(items);
      hayMas = pagina < totalPages;
      pagina++;

      if (pagina > 20) break;
    }

    // Filtrar personajes cuyo planeta coincida
    const del_planeta = todos.filter(p => {
      const planeta = p.originPlanet || p.planet;
      return planeta?.name?.toLowerCase() === nombrePlaneta.toLowerCase();
    });

    if (del_planeta.length === 0) {
      $persSection.classList.add('hidden');
      return;
    }

    $persSection.classList.remove('hidden');
    $persGrid.innerHTML = '';

    del_planeta.forEach((p, idx) => {
      const card = crearCardPersonaje(p, idx);
      $persGrid.appendChild(card);
    });

  } catch (error) {
    // No crítico: simplemente no mostramos personajes
    console.warn('No se pudieron cargar personajes del planeta:', error);
    $persSection.classList.add('hidden');
  }
}

/* ============================================================
   CREAR CARD DE PERSONAJE (reutilizable, igual que en app.js)
   ============================================================ */
function crearCardPersonaje(p, idx) {
  const card = document.createElement('article');
  card.className = 'character-card';
  card.style.animationDelay = `${idx * 0.05}s`;

  const imgSrc = p.image || '';
  const ki     = p.ki    || '–';
  const raza   = p.race  || '–';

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
        Ki: <span>${ki}</span>
      </p>
      <button class="btn btn--primary character-card__btn" data-id="${p.id}">
        Ver detalle
      </button>
    </div>
  `;

  // Evento: navegar al detalle (vuelve a personaje.html)
  card.querySelector('.character-card__btn')
    .addEventListener('click', () => {
      window.location.href = `personaje.html?id=${p.id}`;
    });

  return card;
}

/* ============================================================
   HELPERS: LOADER / ERROR
   ============================================================ */
function mostrarLoader() {
  $loader.classList.remove('hidden');
  $content.classList.add('hidden');
  $errorMsg.classList.add('hidden');
}

function ocultarLoader() {
  $loader.classList.add('hidden');
}

function mostrarError(msg) {
  $errorText.textContent = msg || 'Error desconocido.';
  $errorMsg.classList.remove('hidden');
  ocultarLoader();
  $content.classList.add('hidden');
}
