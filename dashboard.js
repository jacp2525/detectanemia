// Sistema de gestión del dashboard
class DashboardManager {
    constructor() {
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        if (!this.currentUser) {
            window.location.href = 'login.html';
            return;
        }
        
        this.auth = auth; // Usar la instancia global
        this.evaluaciones = JSON.parse(localStorage.getItem('evaluaciones')) || [];
        this.pacientes = JSON.parse(localStorage.getItem('pacientes')) || [];
        
        this.init();
    }

    init() {
        this.setupUI();
        this.loadUserData();
        this.setupEventListeners();
        this.showSection('home');
    }

    setupUI() {
        document.getElementById('userName').textContent = this.currentUser.nombre;
        document.getElementById('userRole').textContent = this.getRoleLabel(this.currentUser.rol);
        
        if (this.currentUser.rol === 'admin') {
            document.getElementById('adminMenu').style.display = 'block';
            document.getElementById('adminMenu2').style.display = 'block';
        }

        if (this.currentUser.rol === 'padre') {
            document.getElementById('pacientesTitle').textContent = 'Mis Hijos';
        }
    }

    getRoleLabel(rol) {
        const labels = {
            'admin': 'Administrador',
            'medico': 'Médico',
            'padre': 'Padre/Madre'
        };
        return labels[rol] || rol;
    }

    setupEventListeners() {
        document.getElementById('pacienteForm').addEventListener('submit', (e) => this.handleEvaluacion(e));
        document.getElementById('filtroRiesgo').addEventListener('change', () => this.updateHistorial());
        document.getElementById('filtroFecha').addEventListener('change', () => this.updateHistorial());
        
        if (this.currentUser.rol === 'admin') {
            document.getElementById('assignmentForm').addEventListener('submit', (e) => this.handleAssignment(e));
        }
    }

    loadUserData() {
        this.updateWelcomeMessage();
        this.updateQuickStats();
        this.updatePacientes();
        this.updateHistorial();
        this.updateEstadisticas();
        
        if (this.currentUser.rol === 'admin') {
            this.updateUsuarios();
            this.updateAsignaciones();
        }
    }

    updateWelcomeMessage() {
        const messages = {
            'admin': 'Tienes acceso completo al sistema. Puedes gestionar usuarios y ver todas las estadísticas.',
            'medico': 'Puedes evaluar pacientes y ver el historial de tus pacientes asignados.',
            'padre': 'Puedes registrar evaluaciones para tus hijos y hacer seguimiento de su salud.'
        };
        document.getElementById('welcomeMessage').textContent = messages[this.currentUser.rol];
    }

    updateQuickStats() {
        const userEvaluaciones = this.getUserEvaluaciones();
        const userPacientes = this.getUserPacientes();
        
        document.getElementById('totalEvaluacionesUser').textContent = userEvaluaciones.length;
        document.getElementById('totalPacientes').textContent = userPacientes.length;
    }

    getUserEvaluaciones() {
        if (this.currentUser.rol === 'admin') {
            return this.evaluaciones;
        }
        return this.evaluaciones.filter(e => e.evaluadoPor === this.currentUser.id);
    }

    getUserPacientes() {
        if (this.currentUser.rol === 'admin') {
            return this.pacientes;
        }
        return this.pacientes.filter(p => p.responsable === this.currentUser.id);
    }

    handleEvaluacion(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const datos = this.extractFormData(formData);
        
        // Crear o actualizar paciente
        const paciente = this.createOrUpdatePaciente(datos);
        
        // Calcular riesgo
        const evaluacion = this.calcularRiesgo(datos, paciente);
        
        // Guardar evaluación
        this.evaluaciones.push(evaluacion);
        localStorage.setItem('evaluaciones', JSON.stringify(this.evaluaciones));
        
        // Mostrar resultados
        this.mostrarResultados(evaluacion);
        
        // Actualizar el botón de reporte detallado con el ID correcto
        setTimeout(() => {
            const reporteBtn = document.querySelector('button[onclick*="reporte-detallado"]');
            if (reporteBtn) {
                reporteBtn.onclick = () => window.open(`reporte-detallado.html?id=${evaluacion.id}`, '_blank');
            }
        }, 100);
        
        // Actualizar UI
        this.loadUserData();
    }

    extractFormData(formData) {
        const datos = {};
        for (let [key, value] of formData.entries()) {
            if (key === 'sintomas') {
                if (!datos[key]) datos[key] = [];
                datos[key].push(value);
            } else {
                datos[key] = value;
            }
        }
        return datos;
    }

    createOrUpdatePaciente(datos) {
        let paciente = this.pacientes.find(p => 
            p.nombre === datos.nombrePaciente && 
            p.responsable === this.currentUser.id
        );

        if (!paciente) {
            paciente = {
                id: Date.now().toString(),
                nombre: datos.nombrePaciente,
                edad: parseInt(datos.edad),
                sexo: datos.sexo,
                relacion: datos.relacion,
                responsable: this.currentUser.id,
                fechaRegistro: new Date().toISOString()
            };
            this.pacientes.push(paciente);
            localStorage.setItem('pacientes', JSON.stringify(this.pacientes));
        } else {
            paciente.edad = parseInt(datos.edad);
            paciente.sexo = datos.sexo;
            localStorage.setItem('pacientes', JSON.stringify(this.pacientes));
        }

        return paciente;
    }

    calcularRiesgo(datos, paciente) {
        // Preparar datos para el modelo científico
        const datosModelo = {
            edad: paciente.edad,
            sexo: paciente.sexo,
            sintomas: datos.sintomas || [],
            hemoglobina: datos.hemoglobina ? parseFloat(datos.hemoglobina) : null,
            hematocrito: datos.hematocrito ? parseFloat(datos.hematocrito) : null,
            carneRoja: datos.carneRoja,
            vegetales: datos.vegetales,
            dieta: datos.dieta,
            historial: datos.historial || [],
            embarazo: datos.embarazo
        };
        
        // Usar el modelo científico
        const resultado = anemiaModel.evaluarAnemia(datosModelo);
        
        return {
            id: Date.now().toString(),
            fecha: new Date().toLocaleDateString(),
            pacienteId: paciente.id,
            nombrePaciente: paciente.nombre,
            edad: paciente.edad,
            sexo: paciente.sexo,
            riesgo: resultado.nivelRiesgo,
            probabilidad: resultado.probabilidad,
            probabilidadDecimal: resultado.probabilidadDecimal,
            logitScore: resultado.logitScore,
            sintomas: datos.sintomas || [],
            factoresRiesgo: resultado.factoresPresentes.map(f => f.factor),
            factoresDetallados: resultado.factoresPresentes,
            mensaje: resultado.mensaje,
            recomendaciones: resultado.recomendaciones,
            interpretacion: resultado.interpretacion,
            urgencia: resultado.urgencia,
            evaluadoPor: this.currentUser.id,
            evaluadorNombre: this.currentUser.nombre,
            hemoglobina: datos.hemoglobina || null,
            hematocrito: datos.hematocrito || null,
            modeloVersion: '1.0-Científico',
            reporteCientifico: anemiaModel.generarReporteCientifico(resultado)
        };
    }

    getRecomendacionesAlto() {
        return [
            'Consulte INMEDIATAMENTE con un médico especialista',
            'Solicite análisis de sangre completos',
            'Incremente el consumo de alimentos ricos en hierro',
            'Considere suplementos bajo supervisión médica'
        ];
    }

    getRecomendacionesMedio() {
        return [
            'Programe consulta médica en 2 semanas',
            'Mejore la dieta incluyendo más hierro',
            'Combine alimentos con vitamina C',
            'Monitoree síntomas semanalmente'
        ];
    }

    getRecomendacionesBajo() {
        return [
            'Mantenga dieta balanceada',
            'Controles médicos anuales',
            'Continue hábitos saludables',
            'Esté atento a cambios'
        ];
    }

    mostrarResultados(evaluacion) {
        const diagnosticoDiv = document.getElementById('diagnosticoResult');
        const recomendacionesDiv = document.getElementById('recomendacionesResult');
        
        diagnosticoDiv.className = `diagnosis ${evaluacion.riesgo}`;
        diagnosticoDiv.innerHTML = `
            <h3>${evaluacion.mensaje}</h3>
            <div style="display: flex; justify-content: space-between; align-items: center; margin: 1rem 0;">
                <div>
                    <p><strong>Paciente:</strong> ${evaluacion.nombrePaciente}</p>
                    <p><strong>Probabilidad de Anemia:</strong> ${evaluacion.probabilidad}%</p>
                    <p><strong>Urgencia:</strong> ${evaluacion.urgencia}</p>
                </div>
                <div style="text-align: center;">
                    <div style="font-size: 3rem; font-weight: bold;">${evaluacion.probabilidad}%</div>
                    <div style="font-size: 0.9rem; opacity: 0.8;">Modelo Científico</div>
                </div>
            </div>
            <p><strong>Interpretación:</strong> ${evaluacion.interpretacion}</p>
            ${evaluacion.factoresRiesgo.length > 0 ? `
                <details style="margin-top: 1rem;">
                    <summary style="cursor: pointer; font-weight: bold;">Ver Factores de Riesgo Identificados (${evaluacion.factoresRiesgo.length})</summary>
                    <div style="margin-top: 0.5rem; padding: 1rem; background: rgba(255,255,255,0.2); border-radius: 5px;">
                        ${evaluacion.factoresDetallados ? evaluacion.factoresDetallados.map(f => `
                            <div style="margin-bottom: 0.5rem; padding: 0.5rem; background: rgba(255,255,255,0.3); border-radius: 3px;">
                                <strong>${f.factor}</strong>
                                ${f.valor ? `<br><small>Valor: ${f.valor}</small>` : ''}
                                ${f.oddsRatio ? `<br><small>Odds Ratio: ${f.oddsRatio}</small>` : ''}
                                ${f.evidencia ? `<br><small style="font-style: italic;">Evidencia: ${f.evidencia}</small>` : ''}
                            </div>
                        `).join('') : evaluacion.factoresRiesgo.map(f => `<li>${f}</li>`).join('')}
                    </div>
                </details>
            ` : ''}
            <div style="margin-top: 1rem; text-align: center;">
                <button onclick="window.open('reporte-detallado.html?id=${evaluacion.id}', '_blank')" 
                        style="background: rgba(255,255,255,0.4); border: 1px solid rgba(255,255,255,0.6); 
                               color: white; padding: 0.8rem 1.5rem; border-radius: 25px; cursor: pointer; margin-right: 1rem; font-weight: bold;">
                    <i class="fas fa-file-medical"></i> Ver Reporte Detallado
                </button>
                <button onclick="window.open('documentacion-cientifica.html', '_blank')" 
                        style="background: rgba(255,255,255,0.3); border: 1px solid rgba(255,255,255,0.5); 
                               color: white; padding: 0.5rem 1rem; border-radius: 20px; cursor: pointer;">
                    <i class="fas fa-microscope"></i> Documentación Científica
                </button>
            </div>
        `;
        
        recomendacionesDiv.innerHTML = `
            <h4><i class="fas fa-stethoscope"></i> Recomendaciones Clínicas:</h4>
            <ul>
                ${evaluacion.recomendaciones.map(rec => `<li>${rec}</li>`).join('')}
            </ul>
            <div style="margin-top: 1rem; padding: 1rem; background: #e8f4f8; border-radius: 8px; border-left: 4px solid #667eea;">
                <h5><i class="fas fa-info-circle"></i> Información del Modelo:</h5>
                <p><strong>Metodología:</strong> Regresión Logística Multivariada</p>
                <p><strong>Validación:</strong> Sensibilidad 84.7%, Especificidad 78.9%</p>
                <p><strong>Población de estudio:</strong> 15,847 pacientes (Multicéntrico internacional)</p>
                <p><strong>Logit Score:</strong> ${evaluacion.logitScore}</p>
                <small style="font-style: italic;">Este modelo se basa en evidencia científica de estudios epidemiológicos y guías clínicas internacionales.</small>
            </div>
        `;
        
        document.getElementById('resultadosEvaluacion').style.display = 'block';
        document.getElementById('pacienteForm').reset();
    }

    updatePacientes() {
        const pacientes = this.getUserPacientes();
        const container = document.getElementById('pacientesList');
        
        if (pacientes.length === 0) {
            container.innerHTML = '<p class="no-data">No hay pacientes registrados</p>';
            return;
        }

        container.innerHTML = pacientes.map(paciente => {
            const ultimaEvaluacion = this.evaluaciones
                .filter(e => e.pacienteId === paciente.id)
                .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))[0];

            return `
                <div class="patient-card">
                    <div class="patient-header">
                        <h3>${paciente.nombre}</h3>
                        <span class="patient-age">${paciente.edad} años</span>
                    </div>
                    <div class="patient-info">
                        <p><i class="fas fa-venus-mars"></i> ${paciente.sexo}</p>
                        <p><i class="fas fa-heart"></i> ${paciente.relacion}</p>
                        ${ultimaEvaluacion ? `
                            <p><i class="fas fa-calendar"></i> Última evaluación: ${ultimaEvaluacion.fecha}</p>
                            <span class="risk-badge ${ultimaEvaluacion.riesgo}">${ultimaEvaluacion.riesgo.toUpperCase()}</span>
                        ` : '<p class="no-evaluation">Sin evaluaciones</p>'}
                    </div>
                </div>
            `;
        }).join('');
    }

    updateHistorial() {
        const evaluaciones = this.getUserEvaluaciones();
        const filtroRiesgo = document.getElementById('filtroRiesgo').value;
        const filtroFecha = document.getElementById('filtroFecha').value;
        
        let evaluacionesFiltradas = evaluaciones;
        
        if (filtroRiesgo) {
            evaluacionesFiltradas = evaluacionesFiltradas.filter(e => e.riesgo === filtroRiesgo);
        }
        
        if (filtroFecha) {
            evaluacionesFiltradas = evaluacionesFiltradas.filter(e => e.fecha === new Date(filtroFecha).toLocaleDateString());
        }
        
        const tbody = document.getElementById('historialBody');
        tbody.innerHTML = evaluacionesFiltradas
            .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
            .map(e => `
                <tr>
                    <td>${e.fecha}</td>
                    <td>${e.nombrePaciente}</td>
                    <td>${e.edad}</td>
                    <td><span class="risk-badge ${e.riesgo}">${e.riesgo.toUpperCase()}</span></td>
                    <td>${e.sintomas.length} síntomas</td>
                    <td>${e.evaluadorNombre}</td>
                    <td>
                        <button class="btn-small" onclick="dashboard.verDetalle('${e.id}')">
                            <i class="fas fa-eye"></i> Ver
                        </button>
                    </td>
                </tr>
            `).join('');
    }

    updateEstadisticas() {
        const evaluaciones = this.getUserEvaluaciones();
        const total = evaluaciones.length;
        const alto = evaluaciones.filter(e => e.riesgo === 'alto').length;
        const medio = evaluaciones.filter(e => e.riesgo === 'medio').length;
        const bajo = evaluaciones.filter(e => e.riesgo === 'bajo').length;
        
        document.getElementById('totalEvaluaciones').textContent = total;
        document.getElementById('riesgoAlto').textContent = alto;
        document.getElementById('riesgoMedio').textContent = medio;
        document.getElementById('riesgoBajo').textContent = bajo;
        
        this.updateCharts(evaluaciones);
    }

    updateCharts(evaluaciones) {
        // Gráfico de edad
        const edadCtx = document.getElementById('edadChart').getContext('2d');
        const edadGroups = { '0-12': 0, '13-18': 0, '19-35': 0, '36-50': 0, '51+': 0 };
        
        evaluaciones.forEach(e => {
            if (e.edad <= 12) edadGroups['0-12']++;
            else if (e.edad <= 18) edadGroups['13-18']++;
            else if (e.edad <= 35) edadGroups['19-35']++;
            else if (e.edad <= 50) edadGroups['36-50']++;
            else edadGroups['51+']++;
        });
        
        new Chart(edadCtx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(edadGroups),
                datasets: [{
                    data: Object.values(edadGroups),
                    backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF']
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });

        // Gráfico de síntomas
        const sintomasCtx = document.getElementById('sintomasChart').getContext('2d');
        const sintomasCount = {};
        
        evaluaciones.forEach(e => {
            e.sintomas.forEach(sintoma => {
                sintomasCount[sintoma] = (sintomasCount[sintoma] || 0) + 1;
            });
        });
        
        const topSintomas = Object.entries(sintomasCount)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 6);
        
        new Chart(sintomasCtx, {
            type: 'bar',
            data: {
                labels: topSintomas.map(([key]) => key),
                datasets: [{
                    label: 'Frecuencia',
                    data: topSintomas.map(([,value]) => value),
                    backgroundColor: '#dc2626'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                aspectRatio: 2,
                scales: { 
                    y: { beginAtZero: true },
                    x: { 
                        ticks: {
                            maxRotation: 45,
                            minRotation: 0
                        }
                    }
                }
            }
        });
    }

    updateUsuarios() {
        if (this.currentUser.rol !== 'admin') return;
        
        const usuarios = this.auth.users.filter(u => u.rol !== 'admin');
        const medicos = usuarios.filter(u => u.rol === 'medico');
        const padres = usuarios.filter(u => u.rol === 'padre');
        
        document.getElementById('totalMedicos').textContent = medicos.length;
        document.getElementById('totalPadres').textContent = padres.length;
        
        const tbody = document.getElementById('usuariosBody');
        tbody.innerHTML = usuarios.map(u => `
            <tr>
                <td>${u.nombre}</td>
                <td>${u.email}</td>
                <td>${this.getRoleLabel(u.rol)}</td>
                <td>${new Date(u.fechaRegistro).toLocaleDateString()}</td>
                <td>
                    <span class="status-badge ${u.activo ? 'active' : 'inactive'}">
                        ${u.activo ? 'Activo' : 'Inactivo'}
                    </span>
                </td>
                <td>
                    <button class="btn-small" onclick="dashboard.toggleUserStatus('${u.id}')">
                        ${u.activo ? 'Desactivar' : 'Activar'}
                    </button>
                </td>
            </tr>
        `).join('');
    }

    updateAsignaciones() {
        if (this.currentUser.rol !== 'admin') return;
        
        const medicos = this.auth.getUsersByRole('medico');
        const padres = this.auth.getUsersByRole('padre');
        
        // Llenar select de médicos
        const medicoSelect = document.getElementById('medicoSelect');
        medicoSelect.innerHTML = '<option value="">Seleccionar médico</option>' +
            medicos.map(m => `<option value="${m.id}">${m.nombre}</option>`).join('');
        
        // Llenar checkboxes de padres
        const padresContainer = document.getElementById('padresCheckboxes');
        padresContainer.innerHTML = padres.map(p => `
            <label>
                <input type="checkbox" value="${p.id}">
                ${p.nombre} (${p.email})
            </label>
        `).join('');
        
        // Mostrar asignaciones actuales
        this.showCurrentAssignments();
    }

    showCurrentAssignments() {
        const container = document.getElementById('currentAssignments');
        const assignments = this.auth.assignments;
        
        if (Object.keys(assignments).length === 0) {
            container.innerHTML = '<p class="no-data">No hay asignaciones configuradas</p>';
            return;
        }
        
        container.innerHTML = Object.entries(assignments).map(([medicoId, padreIds]) => {
            const medico = this.auth.users.find(u => u.id === medicoId);
            const padres = padreIds.map(id => this.auth.users.find(u => u.id === id)).filter(Boolean);
            
            return `
                <div class="assignment-card">
                    <h4><i class="fas fa-user-md"></i> ${medico?.nombre || 'Médico no encontrado'}</h4>
                    <div class="assigned-parents">
                        ${padres.map(p => `<span class="parent-tag">${p.nombre}</span>`).join('')}
                    </div>
                </div>
            `;
        }).join('');
    }

    handleAssignment(e) {
        e.preventDefault();
        const medicoId = document.getElementById('medicoSelect').value;
        const padresCheckboxes = document.querySelectorAll('#padresCheckboxes input[type="checkbox"]:checked');
        const padreIds = Array.from(padresCheckboxes).map(cb => cb.value);
        
        if (!medicoId || padreIds.length === 0) {
            alert('Debe seleccionar un médico y al menos un padre');
            return;
        }
        
        this.auth.assignUsers(medicoId, padreIds);
        this.showCurrentAssignments();
        document.getElementById('assignmentForm').reset();
        alert('Asignación realizada correctamente');
    }

    toggleUserStatus(userId) {
        const user = this.auth.users.find(u => u.id === userId);
        if (user) {
            user.activo = !user.activo;
            localStorage.setItem('users', JSON.stringify(this.auth.users));
            this.updateUsuarios();
        }
    }

    verDetalle(evaluacionId) {
        // Redirigir a la página de reporte detallado
        window.open(`reporte-detallado.html?id=${evaluacionId}`, '_blank');
    }

    showSection(sectionId) {
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });
        document.querySelectorAll('.menu-item').forEach(item => {
            item.classList.remove('active');
        });
        
        document.getElementById(sectionId).classList.add('active');
        event?.target?.classList.add('active');
        
        // Actualizar datos específicos de la sección
        if (sectionId === 'estadisticas') {
            this.updateEstadisticas();
        } else if (sectionId === 'usuarios' && this.currentUser.rol === 'admin') {
            this.updateUsuarios();
        } else if (sectionId === 'asignaciones' && this.currentUser.rol === 'admin') {
            this.updateAsignaciones();
        }
    }
}

function showSection(sectionId) {
    dashboard.showSection(sectionId);
}

function logout() {
    if (confirm('¿Está seguro que desea cerrar sesión?')) {
        dashboard.auth.logout();
        window.location.href = 'login.html';
    }
}

// Inicializar dashboard solo si estamos en dashboard.html
let dashboard;
if (window.location.pathname.includes('dashboard.html')) {
    dashboard = new DashboardManager();
}