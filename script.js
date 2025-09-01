// Variables globales
let evaluaciones = JSON.parse(localStorage.getItem('evaluaciones')) || [];
let edadChart, sintomasChart;

// Navegación
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');
    
    if (sectionId === 'dashboard') {
        updateDashboard();
    }
}

// Event listeners para navegación
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const sectionId = this.getAttribute('href').substring(1);
            showSection(sectionId);
        });
    });

    // Formulario de evaluación
    document.getElementById('anemiaForm').addEventListener('submit', function(e) {
        e.preventDefault();
        evaluarAnemia();
    });

    // Cargar dashboard inicial
    updateDashboard();
});

// Función principal de evaluación
function evaluarAnemia() {
    const formData = new FormData(document.getElementById('anemiaForm'));
    const datos = {};
    
    // Recopilar datos básicos
    for (let [key, value] of formData.entries()) {
        if (key === 'sintomas' || key === 'historial') {
            if (!datos[key]) datos[key] = [];
            datos[key].push(value);
        } else {
            datos[key] = value;
        }
    }
    
    // Calcular puntuación de riesgo
    let puntuacion = 0;
    let factoresRiesgo = [];
    
    // Evaluar síntomas (peso alto)
    if (datos.sintomas) {
        const sintomasGraves = ['fatiga', 'palidez', 'mareos', 'respiracion'];
        const sintomasPresentes = datos.sintomas.filter(s => sintomasGraves.includes(s));
        puntuacion += sintomasPresentes.length * 15;
        if (sintomasPresentes.length > 0) {
            factoresRiesgo.push(`Síntomas graves presentes: ${sintomasPresentes.length}`);
        }
    }
    
    // Evaluar alimentación
    if (datos.carneRoja === 'nunca' || datos.carneRoja === 'ocasional') {
        puntuacion += 20;
        factoresRiesgo.push('Bajo consumo de carne roja');
    }
    
    if (datos.vegetales === 'raro' || datos.vegetales === 'ocasional') {
        puntuacion += 15;
        factoresRiesgo.push('Bajo consumo de vegetales ricos en hierro');
    }
    
    if (datos.dieta === 'vegana' || datos.dieta === 'vegetariana') {
        puntuacion += 10;
        factoresRiesgo.push('Dieta con restricciones de hierro');
    }
    
    // Evaluar historial médico
    if (datos.historial) {
        if (datos.historial.includes('anemia-familiar')) {
            puntuacion += 25;
            factoresRiesgo.push('Antecedentes familiares de anemia');
        }
        if (datos.historial.includes('menstruacion-abundante')) {
            puntuacion += 20;
            factoresRiesgo.push('Menstruación abundante');
        }
        if (datos.historial.includes('embarazo')) {
            puntuacion += 15;
            factoresRiesgo.push('Embarazo actual o reciente');
        }
    }
    
    // Evaluar análisis de laboratorio
    if (datos.hemoglobina) {
        const hb = parseFloat(datos.hemoglobina);
        const edad = parseInt(datos.edad);
        const sexo = datos.sexo;
        
        let hbNormal;
        if (edad < 5) hbNormal = 11.0;
        else if (edad < 12) hbNormal = 11.5;
        else if (sexo === 'femenino') hbNormal = 12.0;
        else hbNormal = 13.0;
        
        if (hb < hbNormal) {
            const deficit = hbNormal - hb;
            puntuacion += deficit * 20;
            factoresRiesgo.push(`Hemoglobina baja: ${hb} g/dL (normal: >${hbNormal})`);
        }
    }
    
    // Determinar nivel de riesgo
    let nivelRiesgo, mensaje, recomendaciones;
    
    if (puntuacion >= 60) {
        nivelRiesgo = 'alto';
        mensaje = 'RIESGO ALTO DE ANEMIA';
        recomendaciones = getRecomendacionesAlto();
    } else if (puntuacion >= 30) {
        nivelRiesgo = 'medio';
        mensaje = 'RIESGO MODERADO DE ANEMIA';
        recomendaciones = getRecomendacionesMedio();
    } else {
        nivelRiesgo = 'bajo';
        mensaje = 'RIESGO BAJO DE ANEMIA';
        recomendaciones = getRecomendacionesBajo();
    }
    
    // Guardar evaluación
    const evaluacion = {
        fecha: new Date().toLocaleDateString(),
        nombre: datos.nombre,
        edad: parseInt(datos.edad),
        sexo: datos.sexo,
        riesgo: nivelRiesgo,
        puntuacion: puntuacion,
        sintomas: datos.sintomas || [],
        factoresRiesgo: factoresRiesgo
    };
    
    evaluaciones.push(evaluacion);
    localStorage.setItem('evaluaciones', JSON.stringify(evaluaciones));
    
    // Mostrar resultados
    mostrarResultados(mensaje, nivelRiesgo, recomendaciones, factoresRiesgo);
}

function getRecomendacionesAlto() {
    return [
        'Consulte INMEDIATAMENTE con un médico especialista',
        'Solicite análisis de sangre completos (hemograma, ferritina, hierro sérico)',
        'Evite donaciones de sangre hasta nueva evaluación',
        'Incremente el consumo de alimentos ricos en hierro',
        'Considere suplementos de hierro bajo supervisión médica',
        'Monitoree síntomas diariamente',
        'Evite ejercicio intenso hasta mejorar los niveles',
        'Incluya vitamina C en cada comida para mejorar absorción'
    ];
}

function getRecomendacionesMedio() {
    return [
        'Programe una consulta médica en las próximas 2 semanas',
        'Solicite análisis de sangre para confirmar niveles',
        'Mejore su dieta incluyendo más hierro biodisponible',
        'Combine alimentos ricos en hierro con vitamina C',
        'Evite té y café durante las comidas',
        'Considere cocinar en ollas de hierro fundido',
        'Monitoree síntomas semanalmente',
        'Mantenga un registro de su alimentación'
    ];
}

function getRecomendacionesBajo() {
    return [
        'Mantenga una dieta balanceada rica en hierro',
        'Realice controles médicos anuales de rutina',
        'Continue consumiendo carnes magras y vegetales verdes',
        'Mantenga hábitos alimentarios saludables',
        'Practique ejercicio regular moderado',
        'Esté atento a cambios en su energía o bienestar',
        'Considere análisis preventivos cada 1-2 años'
    ];
}

function mostrarResultados(mensaje, nivel, recomendaciones, factores) {
    const diagnosticoDiv = document.getElementById('diagnostico');
    const recomendacionesDiv = document.getElementById('recomendaciones');
    
    diagnosticoDiv.className = `diagnosis ${nivel}`;
    diagnosticoDiv.innerHTML = `
        <h3>${mensaje}</h3>
        <p>Basado en los factores evaluados, su nivel de riesgo es <strong>${nivel.toUpperCase()}</strong></p>
        ${factores.length > 0 ? `<p><strong>Factores identificados:</strong> ${factores.join(', ')}</p>` : ''}
    `;
    
    recomendacionesDiv.innerHTML = `
        <h4>Recomendaciones Personalizadas:</h4>
        <ul>
            ${recomendaciones.map(rec => `<li>${rec}</li>`).join('')}
        </ul>
    `;
    
    document.getElementById('resultados').style.display = 'block';
    document.getElementById('resultados').scrollIntoView({ behavior: 'smooth' });
}

// Dashboard functions
function updateDashboard() {
    updateStats();
    updateCharts();
    updateRecentEvaluations();
}

function updateStats() {
    const total = evaluaciones.length;
    const alto = evaluaciones.filter(e => e.riesgo === 'alto').length;
    const medio = evaluaciones.filter(e => e.riesgo === 'medio').length;
    const bajo = evaluaciones.filter(e => e.riesgo === 'bajo').length;
    
    document.getElementById('totalEvaluaciones').textContent = total;
    document.getElementById('riesgoAlto').textContent = alto;
    document.getElementById('riesgoMedio').textContent = medio;
    document.getElementById('riesgoBajo').textContent = bajo;
}

function updateCharts() {
    updateEdadChart();
    updateSintomasChart();
}

function updateEdadChart() {
    const ctx = document.getElementById('edadChart').getContext('2d');
    
    if (edadChart) {
        edadChart.destroy();
    }
    
    const edadGroups = {
        '0-12': 0,
        '13-18': 0,
        '19-35': 0,
        '36-50': 0,
        '51+': 0
    };
    
    evaluaciones.forEach(e => {
        if (e.edad <= 12) edadGroups['0-12']++;
        else if (e.edad <= 18) edadGroups['13-18']++;
        else if (e.edad <= 35) edadGroups['19-35']++;
        else if (e.edad <= 50) edadGroups['36-50']++;
        else edadGroups['51+']++;
    });
    
    edadChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(edadGroups),
            datasets: [{
                data: Object.values(edadGroups),
                backgroundColor: [
                    '#FF6384',
                    '#36A2EB',
                    '#FFCE56',
                    '#4BC0C0',
                    '#9966FF'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function updateSintomasChart() {
    const ctx = document.getElementById('sintomasChart').getContext('2d');
    
    if (sintomasChart) {
        sintomasChart.destroy();
    }
    
    const sintomasCount = {};
    const sintomasLabels = {
        'fatiga': 'Fatiga',
        'palidez': 'Palidez',
        'mareos': 'Mareos',
        'frio': 'Frío en extremidades',
        'respiracion': 'Dificultad respiratoria',
        'palpitaciones': 'Palpitaciones',
        'cabello': 'Problemas capilares',
        'concentracion': 'Falta de concentración'
    };
    
    evaluaciones.forEach(e => {
        if (e.sintomas) {
            e.sintomas.forEach(sintoma => {
                sintomasCount[sintoma] = (sintomasCount[sintoma] || 0) + 1;
            });
        }
    });
    
    const sortedSintomas = Object.entries(sintomasCount)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 6);
    
    sintomasChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sortedSintomas.map(([key]) => sintomasLabels[key] || key),
            datasets: [{
                label: 'Frecuencia',
                data: sortedSintomas.map(([,value]) => value),
                backgroundColor: '#667eea'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

function updateRecentEvaluations() {
    const tbody = document.getElementById('evaluacionesBody');
    const recent = evaluaciones.slice(-10).reverse();
    
    tbody.innerHTML = recent.map(e => `
        <tr>
            <td>${e.fecha}</td>
            <td>${e.nombre}</td>
            <td>${e.edad}</td>
            <td><span class="risk-badge ${e.riesgo}">${e.riesgo.toUpperCase()}</span></td>
            <td>${e.sintomas ? e.sintomas.length : 0} síntomas</td>
        </tr>
    `).join('');
}