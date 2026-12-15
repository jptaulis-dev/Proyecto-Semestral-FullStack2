// Mock en memoria de la API REST para pruebas unitarias en Karma
const extraerLista = (mod) => {
  const arr = Object.values(mod || {}).find(Array.isArray);
  return arr ? JSON.parse(JSON.stringify(arr)) : [];
};

const clonar = (valor) => JSON.parse(JSON.stringify(valor));

const semillas = {
  usuarios: extraerLista(require('../data/usuarios')),
  duenos: extraerLista(require('../data/duenos')),
  mascotas: extraerLista(require('../data/mascotas')),
  citas: extraerLista(require('../data/citas')),
  historial: extraerLista(require('../data/historial')),
};

let db = {};

function reiniciarDbMock() {
  db = {
    usuarios: clonar(semillas.usuarios),
    duenos: clonar(semillas.duenos),
    mascotas: clonar(semillas.mascotas),
    citas: clonar(semillas.citas),
    historial: clonar(semillas.historial),
  };
}

function jsonResponse(data, status = 200) {
  if (status === 204) {
    return Promise.resolve(new Response(null, { status: 204 }));
  }
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  );
}

function crearMockFetch() {
  return (url, options = {}) => {
    const method = (options.method || 'GET').toUpperCase();
    const ruta = String(url || '').replace(/^https?:\/\/[^/]+/, '');
    const body = options.body ? JSON.parse(options.body) : {};

    // Login
    if (ruta.endsWith('/api/auth/login') && method === 'POST') {
      const email = String(body.email || '').trim().toLowerCase();
      const user = db.usuarios.find((u) => String(u.email).toLowerCase() === email);
      const claveValida =
        user &&
        (user.password ? user.password === body.password : body.password === 'password123');
      if (!user || !claveValida) {
        return jsonResponse({ message: 'Credenciales inválidas' }, 400);
      }
      return jsonResponse({ token: 'mock-jwt-token', usuario: clonar(user) }, 200);
    }

    // Dueño por usuario
    const matchDuenoUsuario = ruta.match(/^\/api\/duenos\/por-usuario\/(\d+)$/);
    if (matchDuenoUsuario && method === 'GET') {
      const uid = Number(matchDuenoUsuario[1]);
      const dueno = db.duenos.find(
        (d) => Number(d.usuarioId) === uid || Number(d.id) === uid
      );
      return dueno ? jsonResponse(clonar(dueno)) : jsonResponse({ message: 'No encontrado' }, 404);
    }

    // CRUD genérico para /api/{recurso} y /api/{recurso}/{id}
    const matchRecurso = ruta.match(/^\/api\/(usuarios|duenos|mascotas|citas|historial)(?:\/(\d+))?$/);
    if (matchRecurso) {
      const recurso = matchRecurso[1];
      const id = matchRecurso[2] ? Number(matchRecurso[2]) : null;
      const lista = db[recurso];

      if (method === 'GET' && id === null) {
        return jsonResponse(clonar(lista));
      }
      if (method === 'GET' && id !== null) {
        const item = lista.find((x) => Number(x.id) === id);
        return item ? jsonResponse(clonar(item)) : jsonResponse({ message: 'No encontrado' }, 404);
      }
      if (method === 'POST') {
        const maxId = Math.max(0, ...lista.map((x) => Number(x.id) || 0));
        const nuevo = { ...body, id: maxId + 1 };
        if (recurso === 'historial') {
          lista.unshift(nuevo);
        } else {
          lista.push(nuevo);
        }
        return jsonResponse(clonar(nuevo), 201);
      }
      if (method === 'PUT' && id !== null) {
        const idx = lista.findIndex((x) => Number(x.id) === id);
        if (idx === -1) {
          return jsonResponse({ message: 'No encontrado' }, 404);
        }
        lista[idx] = { ...lista[idx], ...body, id };
        return jsonResponse(clonar(lista[idx]), 200);
      }
      if (method === 'DELETE' && id !== null) {
        const idx = lista.findIndex((x) => Number(x.id) === id);
        if (idx === -1) {
          return jsonResponse({ message: 'No encontrado' }, 404);
        }
        lista.splice(idx, 1);
        return jsonResponse(null, 204);
      }
    }

    return jsonResponse([], 200);
  };
}

reiniciarDbMock();
if (typeof window !== 'undefined') {
  window.fetch = crearMockFetch();
}
if (typeof beforeEach === 'function') {
  beforeEach(() => {
    reiniciarDbMock();
    if (typeof window !== 'undefined') {
      window.fetch = crearMockFetch();
    }
  });
}

const context = require.context('./', true, /\.spec\.jsx?$/);
context.keys().forEach(context);

// Carga todo el código fuente para que la cobertura mida el proyecto completo
const fuente = require.context('../', true, /^\.\/(?!test\/|main\.jsx).*\.jsx?$/);
fuente.keys().forEach(fuente);