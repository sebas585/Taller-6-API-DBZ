/**
 * personaje.js – Lógica de personaje.html
 * RF2: Carga el detalle de un personaje por ID desde la URL.
 * RF3: Botón "Ver planeta" que redirige a planeta.html
 *
 * API: https://dragonball-api.com/api/characters/{id}
 */

/* ============================================================
   CONSTANTES
   ============================================================ */
const API_CHARACTER = 'https://dragonball-api.com/api/characters';

/* ============================================================
   REFERENCIAS AL DOM
   ============================================================ */
const $loader        = document.getElementById('loader');
const $errorMsg      = document.getElementById('errorMsg');
const $errorText     = document.getElementById('errorText');
const $content       = document.getElementById('personajeContent');
const $btnPlaneta    = document.getElementById('btnVerPlaneta');

// Campos del personaje
const $img           = document.getElementById('pj-img');
const $nombre        = document.getElementById('pj-nombre');
const $subtitulo     = document.getElementById('pj-subtitulo');
const $ki            = document.getElementById('pj-ki');
const $maxki         = document.getElementById('pj-maxki');
const $idBadge       = document.getElementById('pj-id');
const $descripcion   = document.getElementById('pj-descripcion');
const $planetaNombre = document.getElementById('pj-planeta-nombre');

// Transformaciones
const $transfSection = document.getElementById('transformacionesSection');
const $transfGrid    = document.getElementById('transformacionesGrid');

/* ============================================================
   INICIALIZACIÓN
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  // Leer el parámetro ?id= de la URL
  const params = new URLSearchParams(window.location.search);
  const id     = params.get('id');

  if (!id || isNaN(id)) {
    mostrarError('ID de personaje inválido. Vuelve al inicio y selecciona un personaje.');
    return;
  }

  cargarPersonaje(id);
});

/* ============================================================
   CARGAR PERSONAJE DESDE LA API (RF2)
   ============================================================ */
async function cargarPersonaje(id) {
  mostrarLoader();

  try {
    const url       = `${API_CHARACTER}/${id}`;
    const respuesta = await fetch(url);

    if (!respuesta.ok) {
      throw new Error(`Error HTTP ${respuesta.status} – personaje no encontrado.`);
    }

    const p = await respuesta.json();

    // Pintar todos los campos en el HTML
    pintarPersonaje(p);

    // Mostrar el contenido y ocultar loader
    ocultarLoader();
    $content.classList.remove('hidden');

  } catch (error) {
    console.error('Error al cargar personaje:', error);
    mostrarError(`No se pudo cargar el personaje. (${error.message})`);
  }
}

/* ============================================================
   PINTAR DATOS DEL PERSONAJE EN EL DOM
   ============================================================ */
function pintarPersonaje(p) {
  // ----- Imagen -----
  $img.src = p.image || '';
  $img.alt = p.name  || 'Personaje';
  $img.onerror = () => {
    $img.src = 'https://dragonball-api.com/characters/goku_normal.webp';
  };

  // ----- Nombre y subtítulo (raza · género · afiliación) -----
  $nombre.textContent = p.name || 'Sin nombre';

  const partes = [p.race, p.gender, p.affiliation].filter(Boolean);
  $subtitulo.textContent = partes.join(' · ') || '–';

  // ----- Stats -----
  $ki.textContent      = p.ki       || '–';
  $maxki.textContent   = p.maxKi    || '–';
  $idBadge.textContent = p.id       || '–';

  // ----- Descripción -----
  $descripcion.textContent = p.description || 'Sin descripción disponible.';

  // ----- Botón "Ver planeta" (RF3) -----
  configurarBotonPlaneta(p);

  // ----- Transformaciones -----
  pintarTransformaciones(p.transformations);

  // ----- Título de la pestaña del navegador -----
  document.title = `DBZ – ${p.name}`;
}

/* ============================================================
   CONFIGURAR BOTÓN VER PLANETA (RF3)
   ============================================================ */
function configurarBotonPlaneta(p) {
  const planeta = p.originPlanet || p.planet;

  if (!planeta) {
    // Ocultar botón si no hay planeta
    $btnPlaneta.classList.add('hidden');
    return;
  }

  // Mostrar nombre del planeta en el botón
  const nombrePlaneta = planeta.name || 'Planeta';
  $planetaNombre.textContent = nombrePlaneta;

  // Evento click: redirigir a planeta.html con el ID del planeta
  $btnPlaneta.addEventListener('click', () => {
    const planetaId = planeta.id;
    if (planetaId) {
      window.location.href = `planeta.html?id=${planetaId}`;
    } else {
      // Si no hay ID, pasar nombre como fallback
      window.location.href = `planeta.html?nombre=${encodeURIComponent(nombrePlaneta)}`;
    }
  });
}

/* ============================================================
   PINTAR TRANSFORMACIONES
   ============================================================ */
function pintarTransformaciones(transformaciones) {
  // Si no hay transformaciones, ocultar sección
  if (!transformaciones || transformaciones.length === 0) {
    $transfSection.classList.add('hidden');
    return;
  }

  $transfSection.classList.remove('hidden');
  $transfGrid.innerHTML = '';

  transformaciones.forEach((t, idx) => {
    const card = document.createElement('article');
    card.className = 'transf-card';
    card.style.animationDelay = `${idx * 0.06}s`;

    const imgSrc = t.image || '';
    const ki     = t.ki    || '–';

    card.innerHTML = `
      <div class="transf-card__img-wrap">
        <img
          class="transf-card__img"
          src="${imgSrc}"
          alt="${t.name || 'Transformación'}"
          loading="lazy"
          onerror="this.style.display='none'"
        />
      </div>
      <div class="transf-card__body">
        <p class="transf-card__name">${t.name || 'Sin nombre'}</p>
        <p class="transf-card__ki">Ki: ${ki}</p>
      </div>
    `;

    $transfGrid.appendChild(card);
  });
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
