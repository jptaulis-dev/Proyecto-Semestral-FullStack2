import {
  listarHistorial,
  listarHistorialDeMascotas,
  listarMedicamentos,
  obtenerMedicamento,
  crearRegistroHistorial,
} from '../services/historialService';
import { historialInicial } from '../data/historial';
import { medicamentos } from '../data/medicamentos';

describe('historialService', () => {
  it('lista el historial inicial desde la API', async () => {
    const lista = await listarHistorial();
    expect(lista.length).toBe(historialInicial.length);
  });

  it('filtra el historial por los ids de mascota indicados', async () => {
    const id = Number(historialInicial[0].mascotaId);
    const lista = await listarHistorialDeMascotas([id]);
    expect(lista.length).toBeGreaterThan(0);
    expect(lista.every((h) => Number(h.mascotaId) === id)).toBeTrue();
    expect((await listarHistorialDeMascotas([])).length).toBe(0);
  });

  it('crea un registro con id nuevo, mascotaId numérico y lo agrega al inicio', async () => {
    const maxId = Math.max(0, ...historialInicial.map((h) => h.id));
    const nuevo = await crearRegistroHistorial({ mascotaId: '3', motivo: 'Control' });
    expect(nuevo.id).toBe(maxId + 1);
    expect(nuevo.mascotaId).toBe(3);
    const lista = await listarHistorial();
    expect(lista[0]).toEqual(nuevo);
    expect(lista.length).toBe(historialInicial.length + 1);
  });

  it('envía petición POST a /api/historial al registrar atención (spy)', async () => {
    const espia = spyOn(window, 'fetch').and.callThrough();
    await crearRegistroHistorial({ mascotaId: 1, motivo: 'Control' });
    expect(espia).toHaveBeenCalled();
    const [url, opts] = espia.calls.mostRecent().args;
    expect(url).toContain('/api/historial');
    expect(opts.method).toBe('POST');
  });

  it('propaga error si la API responde con fallo al listar historial (mock)', async () => {
    spyOn(window, 'fetch').and.returnValue(
      Promise.resolve(
        new Response(JSON.stringify({ message: 'Error interno' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        })
      )
    );
    await expectAsync(listarHistorial()).toBeRejectedWithError('Error interno');
  });

  it('entrega una copia de los medicamentos, sin exponer el original', () => {
    const lista = listarMedicamentos();
    lista.push({ codigo: 'FALSO' });
    expect(listarMedicamentos().length).toBe(medicamentos.length);
  });

  it('busca un medicamento por código y devuelve null si no existe', () => {
    expect(obtenerMedicamento(medicamentos[0].codigo)).toEqual(medicamentos[0]);
    expect(obtenerMedicamento('NO-EXISTE')).toBeNull();
  });
});