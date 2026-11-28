const form = document.getElementById('form-prototipo');
const resultado = document.getElementById('resultado-prototipo');

function mostrarResultado(texto, esError) {
  resultado.textContent = texto;
  resultado.classList.toggle('error', esError);
}

if (form && resultado) {
  form.addEventListener('submit', (event) => {
    event.preventDefault(); 

    const paciente = document.getElementById('paciente').value.trim();
    const selectTratamiento = document.getElementById('tratamiento');
    const tratamiento = selectTratamiento.value;
    const duracion = selectTratamiento.options[selectTratamiento.selectedIndex].dataset.duracion;
    const fecha = document.getElementById('fecha').value;

    if (!paciente || !fecha) {
      mostrarResultado('Por favor, completa tu nombre y una fecha válida.', true);
      return;
    }

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const [anio, mes, dia] = fecha.split('-').map(Number);
    const fechaElegida = new Date(anio, mes - 1, dia);

    if (fechaElegida < hoy) {
      mostrarResultado('La fecha no puede ser anterior a hoy.', true);
      return;
    }

    mostrarResultado(`Pre-reserva registrada para ${paciente}: ${tratamiento} el día ${fecha}.`, false);
    form.reset();
  });
}