import {
  listarUsuarios,
  crearUsuario,
  actualizarUsuario,
  alternarEstadoUsuario,
} from '../services/usuariosService';
import { usuariosIniciales } from '../data/usuarios';

describe('usuariosService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('lista los usuarios iniciales desde la API', async () => {
    const lista = await listarUsuarios();
    expect(lista.length).toBe(usuariosIniciales.length);
  });

  it('crea un usuario activo con id nuevo', async () => {
    const maxId = Math.max(0, ...usuariosIniciales.map((u) => u.id));
    const nuevo = await crearUsuario({
      nombre: 'Prueba',
      email: 'prueba@correo.cl',
      rol: 'RECEPCION',
    });
    expect(nuevo.id).toBe(maxId + 1);
    expect(nuevo.activo).toBeTrue();
    const lista = await listarUsuarios();
    expect(lista.length).toBe(usuariosIniciales.length + 1);
  });

  it('actualiza solo el usuario indicado', async () => {
    const id = usuariosIniciales[0].id;
    const actualizado = await actualizarUsuario(id, { nombre: 'Nombre Nuevo' });
    expect(actualizado.nombre).toBe('Nombre Nuevo');
    if (usuariosIniciales.length > 1) {
      const lista = await listarUsuarios();
      const otro = lista.find((u) => u.id === usuariosIniciales[1].id);
      expect(otro).toEqual(usuariosIniciales[1]);
    }
  });

  it('rechaza con error al actualizar un usuario que no existe', async () => {
    await expectAsync(actualizarUsuario(99999, { nombre: 'X' })).toBeRejected();
  });

  it('alterna el estado activo y lo restaura al repetir', async () => {
    const id = usuariosIniciales[0].id;
    const inicial = !!usuariosIniciales[0].activo;
    const primero = await alternarEstadoUsuario(id);
    expect(primero.activo).toBe(!inicial);
    const segundo = await alternarEstadoUsuario(id);
    expect(segundo.activo).toBe(inicial);
  });

  it('envía petición POST a /api/usuarios con Authorization Bearer (spy)', async () => {
    localStorage.setItem('vsm_token', 'token-demo');
    const espia = spyOn(window, 'fetch').and.callThrough();
    await crearUsuario({ nombre: 'Prueba', email: 'p@correo.cl', rol: 'DUENO' });
    expect(espia).toHaveBeenCalled();
    const [url, opts] = espia.calls.mostRecent().args;
    expect(url).toContain('/api/usuarios');
    expect(opts.method).toBe('POST');
    expect(opts.headers.Authorization).toBe('Bearer token-demo');
  });
});