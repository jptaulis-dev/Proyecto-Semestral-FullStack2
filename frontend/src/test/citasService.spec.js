import { citas as citasIniciales } from '../data/citas';
import {
  listarCitas,
  listarCitasDeDueno,
  obtenerCita,
  crearCita,
  actualizarCita,
  eliminarCita,
} from '../services/citasService';

describe('citasService (API REST y Spies)', () => {
  it('lista las citas iniciales correctamente', async () => {
    const lista = await listarCitas();
    expect(lista.length).toBe(citasIniciales.length);
  });

  it('filtra las citas pertenecientes a un dueño específico', async () => {
    const citas = await listarCitasDeDueno(1);
    expect(citas.length).toBeGreaterThan(0);
    expect(citas.every((c) => Number(c.duenoId) === 1)).toBeTrue();
  });

  it('obtiene una cita por su id o retorna null si no existe', async () => {
    const cita = await obtenerCita(citasIniciales[0].id);
    expect(cita).not.toBeNull();
    expect(cita.id).toBe(citasIniciales[0].id);
    expect(await obtenerCita(9999)).toBeNull();
  });

  it('crea una cita nueva en estado pendiente con id autoincremental', async () => {
    const nueva = await crearCita({
      mascotaId: 1,
      duenoId: 1,
      servicioCodigo: 'SV001',
      fecha: '2026-11-10',
      hora: '10:00',
      motivo: 'Control sano',
    });
    expect(nueva.estado).toBe('pendiente');
    const lista = await listarCitas();
    expect(lista.length).toBe(citasIniciales.length + 1);
  });

  it('envía petición POST a /api/citas al guardar una nueva cita (Spy)', async () => {
    const spyFetch = spyOn(window, 'fetch').and.callThrough();

    await crearCita({
      mascotaId: 2,
      duenoId: 1,
      servicioCodigo: 'VA003',
      fecha: '2026-11-15',
      hora: '11:00',
      motivo: 'Vacuna anual',
    });

    expect(spyFetch).toHaveBeenCalled();
    const [url, opts] = spyFetch.calls.mostRecent().args;
    expect(url).toContain('/api/citas');
    expect(opts.method).toBe('POST');
  });

  it('actualiza únicamente el estado de la cita indicada', async () => {
    const actualizada = await actualizarCita(citasIniciales[0].id, { estado: 'cancelada' });
    expect(actualizada.estado).toBe('cancelada');
    const lista = await listarCitas();
    expect(lista[1].estado).toBe(citasIniciales[1].estado);
  });

  it('elimina una cita existente y rechaza si el id no existe', async () => {
    expect(await eliminarCita(citasIniciales[0].id)).toBeTrue();
    const lista = await listarCitas();
    expect(lista.length).toBe(citasIniciales.length - 1);
    await expectAsync(eliminarCita(9999)).toBeRejected();
  });
});