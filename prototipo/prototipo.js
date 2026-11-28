const form = document.getElementById('form-prototipo');
const resultado = document.getElementById('resultado-prototipo');

if (form && resultado) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const paciente = document.getElementById('paciente').value.trim();
    const selectTratamiento = document.getElementById('tratamiento');
    const tratamiento = selectTratamiento.value;
    const duracion = selectTratamiento.options[selectTratamiento.selectedIndex].dataset.duracion;
    const fecha = document.getElementById('fecha').value;

    if (!paciente || !fecha) {
      resultado.textContent = 'Por favor, completa tu nombre y una fecha válida.';
      return;
    }

    resultado.textContent = `Pre-reserva registrada para ${paciente}: ${tratamiento} (${duracion} min) el día ${fecha}.`;
  });
}