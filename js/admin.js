// Panel de Administración - Sistema de Evaluación de Proveedores
// Silenciar logs informativos por seguridad (Evitar fugas visuales de nombres en F12)
console.log = function() {};
console.info = function() {};
console.warn = function() {};
console.debug = function() {};


let listaEvaluadoresAdmin = [];
let evaluadorAsignacionActivo = '';

// Función helper para detectar si es móvil
function esMovil() {
    return window.innerWidth <= 900;
}

// Valores por defecto (debe estar antes de cargarConfiguracion)
const configuracionDefault = {
    titulo: 'Evaluación de Proveedores ',
    descripcion: 'Este sistema permite evaluar el desempeño de nuestros proveedores mediante un proceso estructurado y objetivo, considerando diferentes aspectos según el tipo de proveedor (Producto o Servicio).',
    objetivo: 'Medir y mejorar continuamente la calidad de nuestros proveedores, asegurando que cumplan con los estándares requeridos en términos de calidad de productos/servicios, cumplimiento de plazos, comunicación y respuesta, y certificaciones y cumplimiento normativo.',
    itemsProducto: [
        { nombre: 'Condiciones Financieras de Pago', ponderacion: 10 },
        { nombre: 'Información de certificación o implementación respecto a alguna ISO', ponderacion: 4 },
        { nombre: 'Comunicación fluida con el cliente', ponderacion: 4 },
        { nombre: 'Reacción frente a nuevos requerimientos', ponderacion: 5 },
        { nombre: 'Información técnica de los productos (Calidad, Medio Ambiente y Seguridad)', ponderacion: 2 },
        { nombre: 'Cumplimiento de plazos de entrega, horarios de bodega y documentación', ponderacion: 65 },
        { nombre: 'Certificación del producto del proveedor', ponderacion: 10 }
    ],
    itemsServicio: [
        { nombre: 'Comportamiento seguro durante la prestación del servicio', ponderacion: 10 },
        { nombre: 'Cumplimiento de la oportunidad en la realización del servicio', ponderacion: 33 },
        { nombre: 'Calidad del servicio', ponderacion: 33 },
        { nombre: 'Comunicación fluida con el prestador del servicio', ponderacion: 7 },
        { nombre: 'Reacción del prestador frente a nuevos requerimientos', ponderacion: 10 },
        { nombre: 'Publicación del estado en regla de las partes relevantes y otra información relevante para el usuario AURA', ponderacion: 7 }
    ],
    // Asignación de proveedores por evaluador
    asignacionProveedores: {
        'Exequiel Ledezma': { PRODUCTO: ['PRODALAM', 'APRO', 'SERVICIOS 23', 'RECOMIN', 'PROSEV', 'TUBIX', 'LET RIVEROS', 'DYFAR'], SERVICIO: [] },
        'Pablo León': { PRODUCTO: ['SKAVA', 'MANANTIAL', 'PRISA', 'LUKSIC', 'NORMET', 'OFIGRAPH', 'MARSELLA', 'OVIEDO', 'SEGURYCEL'], SERVICIO: [] },
        'Julio Quintero': { PRODUCTO: ['ADASME', 'BCM SERVICIOS', 'MAQUIMAL', 'ROBOCON'], SERVICIO: [] },
        'Herve Guerrero': { PRODUCTO: ['APEX', 'DERCOMAQ', 'PERFOMEX', 'SALFA', 'FILTER'], SERVICIO: [] },
        'Felipe Velazquez': { PRODUCTO: ['ARTEMETALICA', 'EQ. MINEROS', 'RCR', 'TOTAL CHILE'], SERVICIO: [] },
        'Freddy Marquez': { PRODUCTO: ['AS COMPUTACION', 'IT CONS'], SERVICIO: [] },
        'Faviola Parraguez': { PRODUCTO: [], SERVICIO: ['SEBASTIAN CARTAGENA'] },
        'Hernán Opazo': { PRODUCTO: [], SERVICIO: ['RENTOKIL', 'CLIMA IDEAL', 'SEGURIDAD MMC'] },
        'Ramón Cabrera': { PRODUCTO: [], SERVICIO: ['AMYSA'] },
        'Manuel Bustamante': { PRODUCTO: [], SERVICIO: ['TRANSBUS', 'ESTAFETA'] },
        'Magdalena Avendaño': { PRODUCTO: [], SERVICIO: ['ALTO IMPACTO'] },
        'Patricia Torres': { PRODUCTO: [], SERVICIO: ['TRANSPORTE ARANGUIZ'] },
        'Leandro Sánchez': { PRODUCTO: [], SERVICIO: ['SISA'] },
        'Danitza Meneses': { PRODUCTO: [], SERVICIO: ['XTREME'] },
        'Cintia Salas': { PRODUCTO: [], SERVICIO: ['SERVISAN'] },
        'Sebastián Rodríguez': { PRODUCTO: [], SERVICIO: ['GLOBAL PARTNERS'] },
        'Dorca Núñez': { PRODUCTO: [], SERVICIO: ['RECICLAJE ECOTRANS', 'RECYCLING'] },
        'José Cárdenas': { PRODUCTO: [], SERVICIO: ['BUREAU VERITAS'] },
        'Matías Espinoza': { PRODUCTO: ['TUBIX', 'OFIGRAPH', 'MANANTIAL', 'DYFAR', 'RECOMIN', 'PROSEV', 'LET RIVEROS'], SERVICIO: [] },
        'Daniel Tamayo': { PRODUCTO: ['TOTAL CHILE', 'FILTER', 'ARTEMETALICA', 'RCR', 'SALFA'], SERVICIO: [] },
        'Adrián Paredes': { PRODUCTO: ['APRO', 'PRISA', 'SEGURYCEL', 'SKAVA', 'LUKSIC', 'APEX', 'MAESTRANZA SAN MIGUEL'], SERVICIO: [] },
        'Víctor González': { PRODUCTO: ['NORMET', 'ADASME', 'BCM SERVICIOS', 'ROBOCON'], SERVICIO: [] }
    },
    // Lista de todos los proveedores con su tipo
    proveedores: {}
};

// Cargar configuración guardada o usar valores por defecto
// Cargar configuración guardada o usar valores por defecto
let configuracion = configuracionDefault;
let anioAsignacionActivo = new Date().getFullYear();

function getAnioAsignacionActivo() {
    const fromSelect = Number(document.getElementById('filtroAnioAsignaciones')?.value);
    if (Number.isFinite(fromSelect) && fromSelect >= 2000) return fromSelect;
    const fromCfg = Number(configuracion?.anioEncuesta);
    if (Number.isFinite(fromCfg) && fromCfg >= 2000) return fromCfg;
    return Number(anioAsignacionActivo) || new Date().getFullYear();
}

// Iniciar carga asíncrona
(async () => {
    // Validar de forma estricta que la contraseña de administrador esté presente y sea válida
    const passwordAdmin = sessionStorage.getItem('adminPassword');
    const esValida = await validarPasswordAdmin(passwordAdmin);
    if (!esValida) {
        console.error('❌ Acceso no autorizado detectado. Redirigiendo...');
        sessionStorage.clear();
        window.location.replace('/admin');
        return;
    }

    // Mostrar el documento solo después de validar la contraseña con éxito
    document.documentElement.style.display = '';

    try {
        const loadedConfig = await cargarConfiguracion();
        if (loadedConfig) {
            configuracion = loadedConfig;
            console.log('✅ Configuración global actualizada:', configuracion);
            // Si hay funciones de renderizado inicial, podrían necesitar llamarse aquí o manejar el estado reactivo
            // Por ahora confiamos en que los clics del usuario ocurrirán después de la carga
        }
    } catch (err) {
        console.error('Error actualizando configuración global:', err);
    }
})();

async function cargarConfiguracion() {
    try {
        const config = await cargarConfiguracionEvaluacion();
        const anio = Number(config?.anioEncuesta) || new Date().getFullYear();
        anioAsignacionActivo = anio;
        const [asignaciones, proveedores] = await Promise.all([
            cargarAsignaciones(anio),
            cargarProveedores()
        ]);

        if (config) {
            return {
                ...configuracionDefault,
                ...config,
                asignacionProveedores: asignaciones || configuracionDefault.asignacionProveedores,
                proveedores: proveedores || {}
            };
        }
    } catch (e) {
        console.error('Error al cargar configuración desde Supabase:', e);
    }
    return configuracionDefault;
}

async function guardarConfiguracion() {
    console.log('💾 Ejecutando guardarConfiguracion()...');

    try {
        // Validar sumas antes de guardar
        const sumaProducto = configuracion.itemsProducto.reduce((sum, item) => sum + (parseInt(item.ponderacion) || 0), 0);
        const sumaServicio = configuracion.itemsServicio.reduce((sum, item) => sum + (parseInt(item.ponderacion) || 0), 0);

        if (sumaProducto > 100) {
            alert(`⚠️ No se puede guardar: La suma de ponderaciones de PRODUCTO es ${sumaProducto}%. Ajuste los valores para que no excedan el 100%.`);
            return;
        }
        if (sumaServicio > 100) {
            alert(`⚠️ No se puede guardar: La suma de ponderaciones de SERVICIO es ${sumaServicio}%. Ajuste los valores para que no excedan el 100%.`);
            return;
        }
        // Guardar configuración de evaluación (incluyendo todos los campos)
        console.log('💾 Guardando configuración de evaluación en Supabase...', {
            titulo: configuracion.titulo,
            objetivo: configuracion.objetivo
        });
        const resultado = await guardarConfiguracionEvaluacion({
            titulo: configuracion.titulo,
            descripcion: configuracion.descripcion,
            objetivo: configuracion.objetivo,
            itemsProducto: configuracion.itemsProducto,
            itemsServicio: configuracion.itemsServicio,
            anioEncuesta: configuracion.anioEncuesta,
            fechaInicioEncuesta: configuracion.fechaInicioEncuesta,
            fechaFinEncuesta: configuracion.fechaFinEncuesta,
            zonaHorariaEncuesta: configuracion.zonaHorariaEncuesta,
            minutosSesion: configuracion.minutosSesion
        });

        if (!resultado) {
            throw new Error('No se pudo guardar la configuración de evaluación');
        }

        console.log('✅ Configuración de evaluación guardada');

        // Guardar asignaciones
        // Las asignaciones se guardan solo desde "Guardar Asignaciones" (por año),
        // para no pisar el universo de otro período.

        mostrarMensaje('✅ Configuración guardada exitosamente en la base de datos.');
        console.log('✅ Guardado completo exitoso');
    } catch (error) {
        console.error('❌ Error al guardar configuración:', error);
        mostrarMensaje('❌ Error al guardar la configuración. Por favor, intente nuevamente.');
        throw error; // Re-lanzar para que se maneje en guardarConfiguracionCompleta
    }
}

function mostrarMensaje(mensaje) {
    const div = document.getElementById('mensajeGuardado');
    div.textContent = mensaje;
    div.style.display = 'block';
    setTimeout(() => {
        div.style.display = 'none';
    }, 3000);
}

// Inicializar cuando se carga la página
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializar);
} else {
    inicializar();
}

// Función para inicializar datos por defecto en Supabase (solo si está vacía)
async function inicializarDatosPorDefecto() {
    try {
        // Verificar rápidamente si hay evaluadores
        const evaluadoresExistentes = await cargarEvaluadores();
        if (evaluadoresExistentes.length > 0) {
            return; // Ya hay datos, no hacer nada
        }

        console.log('Inicializando datos por defecto...');

        // 1. Crear todos los evaluadores en paralelo (más rápido)
        const evaluadores = Object.keys(configuracionDefault.asignacionProveedores);
        await Promise.all(
            evaluadores.map(evaluador =>
                crearEvaluador(evaluador).catch(err =>
                    console.error(`Error al crear evaluador ${evaluador}:`, err)
                )
            )
        );

        // 2. Crear todos los proveedores (extraer de las asignaciones)
        const proveedoresMap = new Map(); // Usar Map para evitar duplicados
        Object.values(configuracionDefault.asignacionProveedores).forEach(asignacion => {
            asignacion.PRODUCTO.forEach(p => {
                if (!proveedoresMap.has(p)) {
                    proveedoresMap.set(p, 'PRODUCTO');
                }
            });
            asignacion.SERVICIO.forEach(p => {
                if (!proveedoresMap.has(p)) {
                    proveedoresMap.set(p, 'SERVICIO');
                }
            });
        });

        // 2. Crear todos los proveedores en paralelo (más rápido)
        await Promise.all(
            Array.from(proveedoresMap.entries()).map(([nombre, tipo]) =>
                crearProveedor(nombre, tipo).catch(err =>
                    console.error(`Error al crear proveedor ${nombre}:`, err)
                )
            )
        );

        // 3. Crear todas las asignaciones del año de la encuesta
        await guardarAsignaciones(
            configuracionDefault.asignacionProveedores,
            configuracionDefault.anioEncuesta || new Date().getFullYear()
        );
        console.log('✅ Asignaciones creadas');

        // 4. Guardar la configuración
        await guardarConfiguracionEvaluacion({
            titulo: configuracionDefault.titulo,
            descripcion: configuracionDefault.descripcion,
            objetivo: configuracionDefault.objetivo,
            itemsProducto: configuracionDefault.itemsProducto,
            itemsServicio: configuracionDefault.itemsServicio
        });
        console.log('✅ Configuración guardada');

        console.log('✅ Datos por defecto inicializados correctamente');
        alert('✅ Datos iniciales cargados en la base de datos.');
        // Recargar solo la configuración sin recargar toda la página
        configuracion = await cargarConfiguracion();
        await inicializarFormulario();
        // Recargar solo la configuración sin recargar toda la página
        configuracion = await cargarConfiguracion();
        await inicializarFormulario();
    } catch (error) {
        console.error('Error al inicializar datos por defecto:', error);
        alert('⚠️ Error al inicializar datos por defecto: ' + error.message);
    }
}

async function inicializar() {
    try {
        console.log('Iniciando panel de administración...');

        // Inicializar eventos primero (no bloquea)
        inicializarEventos();

        // Cargar formulario inmediatamente con datos disponibles
        await inicializarFormulario();

        // Verificar datos por defecto en segundo plano (no bloquea la UI)
        // Solo se ejecuta si no hay datos, y no recarga la página
        inicializarDatosPorDefecto().catch(err => {
            console.error('Error al inicializar datos por defecto:', err);
        });

        console.log('Panel de administración inicializado correctamente');
    } catch (error) {
        console.error('Error al inicializar panel de administración:', error);
        alert('Error al cargar el panel de administración: ' + error.message);
    }
}

async function inicializarFormulario() {
    // Cargar configuración desde Supabase
    try {
        configuracion = await cargarConfiguracion();
        console.log('Configuración cargada:', configuracion);
        console.log('Evaluadores en configuración:', Object.keys(configuracion.asignacionProveedores || {}).length);
        console.log('Proveedores en configuración:', Object.keys(configuracion.proveedores || {}).length);
    } catch (error) {
        console.error('Error al cargar configuración:', error);
        configuracion = { ...configuracionDefault };
    }

    // Cargar información general
    const tituloInput = document.getElementById('tituloPrincipal');
    const descripcionInput = document.getElementById('descripcionEvaluacion');
    const objetivoInput = document.getElementById('objetivoEvaluacion');
    const anioInput = document.getElementById('anioEncuesta');
    const fechaInicioInput = document.getElementById('fechaInicioEncuesta');
    const fechaFinInput = document.getElementById('fechaFinEncuesta');

    if (tituloInput) tituloInput.value = configuracion.titulo || configuracionDefault.titulo;
    if (descripcionInput) descripcionInput.value = configuracion.descripcion || configuracionDefault.descripcion;
    if (objetivoInput) {
        objetivoInput.value = configuracion.objetivo || configuracionDefault.objetivo;
    }

    // Cargar configuración de fechas
    const hoy = new Date();
    const anioActual = hoy.getFullYear();

    // Definir variables de hora y zona horaria
    const horaInicioInput = document.getElementById('horaInicioEncuesta');
    const horaFinInput = document.getElementById('horaFinEncuesta');
    const zonaHorariaInput = document.getElementById('zonaHorariaEncuesta');

    if (anioInput) {
        // Establecer año mínimo como el año actual (no permitir años anteriores)
        anioInput.min = anioActual;
        anioInput.value = configuracion.anioEncuesta || anioActual;

        // Si el año guardado es anterior al actual, usar el año actual
        const anioGuardado = parseInt(configuracion.anioEncuesta) || anioActual;
        if (anioGuardado < anioActual) {
            anioInput.value = anioActual;
        }

        // Establecer restricciones de fechas según el año
        const anio = parseInt(anioInput.value) || anioActual;
        const fechaMinima = hoy.toISOString().split('T')[0];
        const fechaMinAnio = `${anio}-01-01`;
        const fechaMaxAnio = `${anio}-12-31`;
        // La fecha mínima es el mayor entre hoy y el inicio del año
        const fechaMin = fechaMinAnio > fechaMinima ? fechaMinAnio : fechaMinima;

        if (fechaInicioInput) {
            fechaInicioInput.min = fechaMin;
            fechaInicioInput.max = fechaMaxAnio;
            // Separar fecha y hora si vienen juntas
            if (configuracion.fechaInicioEncuesta) {
                // Extraer fecha directamente de la cadena para evitar problemas de zona horaria
                const fechaHoraStr = configuracion.fechaInicioEncuesta;
                // Formato esperado: YYYY-MM-DDTHH:MM:SS o YYYY-MM-DDTHH:MM:SS.000Z
                const fechaParte = fechaHoraStr.split('T')[0]; // Extrae YYYY-MM-DD
                fechaInicioInput.value = fechaParte;
                if (horaInicioInput) {
                    // Extraer hora de la parte después de 'T'
                    const horaParte = fechaHoraStr.split('T')[1];
                    if (horaParte) {
                        // Formato: HH:MM:SS o HH:MM:SS.000Z
                        const hora = horaParte.split(':').slice(0, 2).join(':'); // Toma solo HH:MM
                        horaInicioInput.value = hora;
                    }
                }
            }
        }
        if (fechaFinInput) {
            fechaFinInput.min = fechaMin;
            fechaFinInput.max = fechaMaxAnio;
            // Separar fecha y hora si vienen juntas
            if (configuracion.fechaFinEncuesta) {
                // Extraer fecha directamente de la cadena para evitar problemas de zona horaria
                const fechaHoraStr = configuracion.fechaFinEncuesta;
                // Formato esperado: YYYY-MM-DDTHH:MM:SS o YYYY-MM-DDTHH:MM:SS.000Z
                const fechaParte = fechaHoraStr.split('T')[0]; // Extrae YYYY-MM-DD
                fechaFinInput.value = fechaParte;
                if (horaFinInput) {
                    // Extraer hora de la parte después de 'T'
                    const horaParte = fechaHoraStr.split('T')[1];
                    if (horaParte) {
                        // Formato: HH:MM:SS o HH:MM:SS.000Z
                        const hora = horaParte.split(':').slice(0, 2).join(':'); // Toma solo HH:MM
                        horaFinInput.value = hora;
                    }
                }
            }
            // Establecer fecha mínima basada en fecha de inicio si existe
            if (fechaInicioInput && fechaInicioInput.value) {
                // Usar la mayor entre fechaMin y fecha de inicio
                if (fechaInicioInput.value > fechaMin) {
                    fechaFinInput.min = fechaInicioInput.value;
                }
                // Si es el mismo día, establecer hora mínima
                if (fechaFinInput.value === fechaInicioInput.value &&
                    horaInicioInput && horaInicioInput.value && horaFinInput) {
                    horaFinInput.min = horaInicioInput.value;
                    // Si la hora de fin es anterior a la de inicio, ajustarla
                    if (horaFinInput.value && horaFinInput.value < horaInicioInput.value) {
                        horaFinInput.value = horaInicioInput.value;
                    }
                } else if (horaFinInput) {
                    // Si son fechas diferentes, quitar restricción de hora
                    horaFinInput.min = '';
                }
            }
        }
        if (zonaHorariaInput) {
            zonaHorariaInput.value = configuracion.zonaHorariaEncuesta || 'America/Santiago';
        }
        const minutosSesionInput = document.getElementById('minutosSesion');
        if (minutosSesionInput) {
            minutosSesionInput.value = configuracion.minutosSesion || 10;
        }
    }

    // Agregar validaciones en tiempo real
    if (anioInput) {
        anioInput.addEventListener('change', function () {
            const anio = parseInt(this.value);
            const anioActual = new Date().getFullYear();

            // Validar que no sea un año anterior al actual
            if (anio && anio < anioActual) {
                alert(`⚠️ No se puede seleccionar un año anterior a ${anioActual}. Se ajustó al año actual.`);
                this.value = anioActual;
                return;
            }

            if (anio) {
                // Actualizar restricciones de fechas según el año
                const hoy = new Date();
                hoy.setHours(0, 0, 0, 0);
                const fechaMinima = hoy.toISOString().split('T')[0];

                // Establecer fecha mínima y máxima según el año
                const fechaMinAnio = `${anio}-01-01`;
                const fechaMaxAnio = `${anio}-12-31`;

                if (fechaInicioInput) {
                    // La fecha mínima es el mayor entre hoy y el inicio del año
                    const fechaMin = fechaMinAnio > fechaMinima ? fechaMinAnio : fechaMinima;
                    fechaInicioInput.min = fechaMin;
                    fechaInicioInput.max = fechaMaxAnio;
                }
                if (fechaFinInput) {
                    // La fecha mínima es el mayor entre hoy, el inicio del año, y la fecha de inicio (si existe)
                    let fechaMin = fechaMinAnio > fechaMinima ? fechaMinAnio : fechaMinima;
                    if (fechaInicioInput && fechaInicioInput.value && fechaInicioInput.value > fechaMin) {
                        fechaMin = fechaInicioInput.value;
                    }
                    fechaFinInput.min = fechaMin;
                    fechaFinInput.max = fechaMaxAnio;
                }
            }
            validarFechasEncuesta();
        });

        // Validar también al escribir
        anioInput.addEventListener('input', function () {
            const anio = parseInt(this.value);
            const anioActual = new Date().getFullYear();
            if (anio && anio < anioActual) {
                this.value = anioActual;
            }
        });
    }
    if (fechaInicioInput) {
        fechaInicioInput.addEventListener('change', function () {
            // Actualizar fecha mínima de fecha fin cuando cambia fecha inicio
            if (this.value && fechaFinInput) {
                fechaFinInput.min = this.value;
                // Si la fecha de fin es anterior a la de inicio, limpiarla
                if (fechaFinInput.value && fechaFinInput.value < this.value) {
                    fechaFinInput.value = '';
                    if (horaFinInput) horaFinInput.value = '';
                }
                // Si la fecha de fin es la misma que la de inicio, actualizar hora mínima
                if (fechaFinInput.value === this.value && horaInicioInput && horaFinInput) {
                    if (horaInicioInput.value) {
                        horaFinInput.min = horaInicioInput.value;
                        // Si la hora de fin es anterior a la de inicio, ajustarla
                        if (horaFinInput.value && horaFinInput.value < horaInicioInput.value) {
                            horaFinInput.value = horaInicioInput.value;
                        }
                    }
                } else if (horaFinInput) {
                    // Si son fechas diferentes, quitar restricción de hora
                    horaFinInput.min = '';
                }
            }
            validarFechasEncuesta();
        });
    }

    if (horaInicioInput) {
        horaInicioInput.addEventListener('change', function () {
            // Si la fecha de fin es la misma que la de inicio, actualizar hora mínima de fin
            if (fechaInicioInput && fechaInicioInput.value &&
                fechaFinInput && fechaFinInput.value === fechaInicioInput.value &&
                horaFinInput) {
                if (this.value) {
                    // Establecer hora mínima para bloquear horas anteriores visualmente
                    horaFinInput.min = this.value;
                    // Si la hora de fin es anterior a la de inicio, ajustarla
                    if (horaFinInput.value && horaFinInput.value < this.value) {
                        horaFinInput.value = this.value;
                    }
                } else {
                    // Si no hay hora de inicio, quitar restricción
                    horaFinInput.min = '';
                }
            } else if (horaFinInput) {
                // Si son fechas diferentes, quitar restricción de hora
                horaFinInput.min = '';
            }
            validarFechasEncuesta();
        });

        // También validar cuando se carga la página si ya hay valores
        horaInicioInput.addEventListener('input', function () {
            // Actualizar en tiempo real mientras se escribe
            if (fechaInicioInput && fechaInicioInput.value &&
                fechaFinInput && fechaFinInput.value === fechaInicioInput.value &&
                horaFinInput && this.value) {
                horaFinInput.min = this.value;
            }
        });
    }

    if (fechaFinInput) {
        fechaFinInput.addEventListener('change', function () {
            // Si la fecha de fin es la misma que la de inicio, actualizar hora mínima
            if (fechaInicioInput && fechaInicioInput.value === this.value &&
                horaInicioInput && horaInicioInput.value && horaFinInput) {
                horaFinInput.min = horaInicioInput.value;
                // Si la hora de fin es anterior a la de inicio, ajustarla
                if (horaFinInput.value && horaFinInput.value < horaInicioInput.value) {
                    horaFinInput.value = horaInicioInput.value;
                }
            } else if (horaFinInput) {
                // Si son fechas diferentes, quitar restricción de hora
                horaFinInput.min = '';
            }
            validarFechasEncuesta();
        });
    }

    if (horaFinInput) {
        // Función para validar y ajustar la hora de fin
        const validarHoraFin = function () {
            if (fechaInicioInput && fechaInicioInput.value &&
                fechaFinInput && fechaFinInput.value === fechaInicioInput.value &&
                horaInicioInput && horaInicioInput.value && horaFinInput.value) {
                if (horaFinInput.value < horaInicioInput.value) {
                    // Si la hora es menor, ajustarla automáticamente
                    horaFinInput.value = horaInicioInput.value;
                }
            }
        };

        // Validar en tiempo real mientras se escribe o navega con teclas
        horaFinInput.addEventListener('input', validarHoraFin);

        // Validar también cuando se pierde el foco
        horaFinInput.addEventListener('change', function () {
            validarHoraFin();
            validarFechasEncuesta();
        });

        // Interceptar teclas para prevenir valores menores (especialmente ArrowUp/ArrowDown)
        horaFinInput.addEventListener('keydown', function (e) {
            // Si es el mismo día y hay hora de inicio, validar
            if (fechaInicioInput && fechaInicioInput.value &&
                fechaFinInput && fechaFinInput.value === fechaInicioInput.value &&
                horaInicioInput && horaInicioInput.value) {
                // Para ArrowUp y ArrowDown, validar después de que se procese
                if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    setTimeout(validarHoraFin, 10);
                }
            }
        });

        // Validar también cuando se hace clic en el campo (por si se usa el selector visual)
        horaFinInput.addEventListener('click', function () {
            setTimeout(validarHoraFin, 100);
        });

        // Validar cuando se hace scroll en el campo (algunos navegadores permiten esto)
        horaFinInput.addEventListener('wheel', function (e) {
            e.preventDefault();
            setTimeout(validarHoraFin, 10);
        });
    }

    // Validar al cargar y establecer restricciones iniciales
    setTimeout(() => {
        // Establecer restricciones iniciales si ya hay valores
        if (fechaInicioInput && fechaInicioInput.value &&
            fechaFinInput && fechaFinInput.value === fechaInicioInput.value &&
            horaInicioInput && horaInicioInput.value && horaFinInput) {
            horaFinInput.min = horaInicioInput.value;
            // Si la hora de fin es anterior, ajustarla
            if (horaFinInput.value && horaFinInput.value < horaInicioInput.value) {
                horaFinInput.value = horaInicioInput.value;
            }
        }
        validarFechasEncuesta();
    }, 100);

    // Cargar ítems de PRODUCTO
    const itemsProducto = configuracion.itemsProducto || configuracionDefault.itemsProducto;
    const containerProducto = document.getElementById('itemsProductoContainer');
    if (containerProducto) {
        containerProducto.innerHTML = '';
        itemsProducto.forEach((item, index) => {
            containerProducto.appendChild(crearEditorItem(item, index, 'producto'));
        });
        // Inicializar estado de inputs después de cargar
        setTimeout(() => {
            const suma = itemsProducto.reduce((sum, item) => sum + (item.ponderacion || 0), 0);
            const indicador = containerProducto.querySelector('.suma-ponderaciones');
            if (!indicador) {
                const nuevoIndicador = document.createElement('div');
                nuevoIndicador.className = 'suma-ponderaciones';
                nuevoIndicador.textContent = `Suma total: ${suma}%`;
                if (suma >= 100) {
                    nuevoIndicador.classList.add('suma-completa');
                }
                containerProducto.insertBefore(nuevoIndicador, containerProducto.firstChild);
            }
            // Inicializar estado de inputs (sin deshabilitar)
            const inputs = containerProducto.querySelectorAll('.ponderacion-input');
            inputs.forEach(input => {
                input.disabled = false;
            });
        }, 200);
    }

    // Cargar ítems de SERVICIO
    const itemsServicio = configuracion.itemsServicio || configuracionDefault.itemsServicio;
    const containerServicio = document.getElementById('itemsServicioContainer');
    if (containerServicio) {
        containerServicio.innerHTML = '';
        itemsServicio.forEach((item, index) => {
            containerServicio.appendChild(crearEditorItem(item, index, 'servicio'));
        });
        // Inicializar estado de inputs después de cargar
        setTimeout(() => {
            const suma = itemsServicio.reduce((sum, item) => sum + (item.ponderacion || 0), 0);
            const indicador = containerServicio.querySelector('.suma-ponderaciones');
            if (!indicador) {
                const nuevoIndicador = document.createElement('div');
                nuevoIndicador.className = 'suma-ponderaciones';
                nuevoIndicador.textContent = `Suma total: ${suma}%`;
                if (suma >= 100) {
                    nuevoIndicador.classList.add('suma-completa');
                }
                containerServicio.insertBefore(nuevoIndicador, containerServicio.firstChild);
            }
            // Inicializar estado de inputs (sin deshabilitar)
            const inputs = containerServicio.querySelectorAll('.ponderacion-input');
            inputs.forEach(input => {
                input.disabled = false;
            });
        }, 200);
    }

    await Promise.all([
        inicializarEvaluadores(),
        inicializarProveedores()
    ]);
    await inicializarAsignaciones();
}

function crearEditorItem(item, index, tipo) {
    const div = document.createElement('div');
    div.className = 'item-editor';
    div.dataset.index = index;
    div.dataset.tipo = tipo;

    // Contenido principal (Input de nombre)
    const contentDiv = document.createElement('div');
    contentDiv.className = 'item-editor-content';

    const nombreInput = document.createElement('input');
    nombreInput.type = 'text';
    nombreInput.className = 'item-nombre';
    nombreInput.value = item.nombre || '';
    nombreInput.placeholder = 'Describe el ítem de evaluación...';

    // Auto-save nombre
    nombreInput.onchange = async function () {
        item.nombre = this.value;
        console.log(`📝 Guardando cambio en ítem ${tipo}...`);
        try {
            await guardarConfiguracionEvaluacion(configuracion);
        } catch (e) {
            console.error('Error al guardar item:', e);
        }
    };

    contentDiv.appendChild(nombreInput);

    // Acciones (Ponderación + Eliminar)
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'item-editor-actions';
    actionsDiv.style.display = 'flex';
    actionsDiv.style.alignItems = 'center';
    actionsDiv.style.gap = '15px';

    // Contenedor Ponderación
    const ponderacionContainer = document.createElement('div');
    ponderacionContainer.className = 'ponderacion-container';

    const labelPond = document.createElement('span');
    labelPond.className = 'ponderacion-label';
    labelPond.textContent = 'Ponderación:';

    const ponderacionInput = document.createElement('input');
    ponderacionInput.type = 'number';
    ponderacionInput.className = 'ponderacion-input';
    ponderacionInput.value = item.ponderacion || 0;
    ponderacionInput.min = 0;
    ponderacionInput.max = 100;

    // Checkbox "Evaluado por Admin"
    const adminCheckContainer = document.createElement('div');
    adminCheckContainer.className = 'admin-check-container';
    adminCheckContainer.style.display = 'flex';
    adminCheckContainer.style.alignItems = 'center';
    adminCheckContainer.style.gap = '5px';
    adminCheckContainer.title = 'Marcar si este ítem debe ser evaluado por el administrador, no por el usuario.';

    const adminCheck = document.createElement('input');
    adminCheck.type = 'checkbox';
    adminCheck.className = 'admin-evaluated-checkbox';
    adminCheck.checked = item.adminEvaluated || false;
    adminCheck.id = `adminCheck_${tipo}_${index}`;

    const adminCheckLabel = document.createElement('label');
    adminCheckLabel.textContent = 'Admin';
    adminCheckLabel.htmlFor = `adminCheck_${tipo}_${index}`;
    adminCheckLabel.style.fontSize = '0.8rem';
    adminCheckLabel.style.cursor = 'pointer';

    adminCheck.onchange = async function () {
        item.adminEvaluated = this.checked;
        console.log(`🔒 Estado Admin cambiado en ítem ${tipo}: ${this.checked}`);
        try {
            await guardarConfiguracionEvaluacion(configuracion);
        } catch (e) {
            console.error('Error al guardar item:', e);
        }
    };

    adminCheckContainer.appendChild(adminCheck);
    adminCheckContainer.appendChild(adminCheckLabel);

    // Función para calcular la suma actual de ponderaciones
    function calcularSumaPonderaciones(tipo) {
        const items = tipo === 'producto' ? configuracion.itemsProducto : configuracion.itemsServicio;
        return items.reduce((sum, item) => sum + (parseInt(item.ponderacion) || 0), 0);
    }

    // Función para actualizar el estado de los inputs según la suma
    function actualizarEstadoInputs(tipo, inputActivo = null) {
        const suma = calcularSumaPonderaciones(tipo);
        const container = tipo === 'producto'
            ? document.getElementById('itemsProductoContainer')
            : document.getElementById('itemsServicioContainer');

        if (!container) return;

        const inputs = container.querySelectorAll('.ponderacion-input');
        const sumaIndicador = container.querySelector('.suma-ponderaciones');

        // Actualizar o crear indicador de suma
        let indicador = sumaIndicador;
        if (!indicador) {
            indicador = document.createElement('div');
            indicador.className = 'suma-ponderaciones';
            container.insertBefore(indicador, container.firstChild);
        }

        indicador.textContent = `Suma total: ${suma}%`;
        indicador.className = 'suma-ponderaciones';

        if (suma > 100) {
            indicador.classList.add('suma-excedida');
            indicador.classList.remove('suma-completa');
            indicador.textContent = `⚠️ Suma total: ${suma}% (Excede 100%)`;
            indicador.style.color = '#dc3545'; // Rojo
        } else if (suma === 100) {
            indicador.classList.add('suma-completa');
            indicador.classList.remove('suma-excedida');
            indicador.style.color = '#28a745'; // Verde
        } else {
            indicador.classList.remove('suma-completa', 'suma-excedida');
            indicador.style.color = ''; // Default
        }

        // Logic: Si la suma >= 100, deshabilitar los inputs vacíos (0)
        // Mantener habilitados los que tienen valor > 0 para permitir corrección/resta
        inputs.forEach(input => {
            const val = parseInt(input.value) || 0;

            if (suma >= 100) {
                if (val > 0 || input === inputActivo) {
                    input.disabled = false;
                    input.title = '';
                } else {
                    input.disabled = true;
                    input.title = 'Para habilitar este campo, debes reducir el porcentaje de otros ítems (Total actual: ' + suma + '%)';
                }
            } else {
                // Si es menor a 100, todo habilitado
                input.disabled = false;
                input.title = '';
            }
        });
    }

    // Evento onfocus: habilitar este input y deshabilitar los demás si suma es 100%
    ponderacionInput.onfocus = function () {
        actualizarEstadoInputs(tipo, this);
    };

    // Validación en tiempo real (Soft Validation)
    ponderacionInput.oninput = function () {
        const nuevoValor = parseInt(this.value) || 0;

        // Calcular suma de LOS OTROS ítems para determinar el cupo disponible
        const items = tipo === 'producto' ? configuracion.itemsProducto : configuracion.itemsServicio;
        const sumaOtros = items.reduce((sum, it, idx) => {
            // Importante: usar parseInt para asegurar suma numérica
            // En este punto, 'configuracion' tiene los valores viejos (excepto el que acabamos de tocar si no tuvieramos cuidado)
            // Pero como estamos dentro de oninput, 'this.value' es lo nuevo, y 'items' tiene lo viejo o lo nuevo dependiendo de cuándo asignemos.
            // Para seguridad, sumamos todo MENOS el index actual.
            return idx === index ? sum : sum + (parseInt(it.ponderacion) || 0);
        }, 0);

        const maxPermitido = 100 - sumaOtros;
        let valorFinal = nuevoValor;

        // Si el nuevo valor excede el cupo, clampear
        if (nuevoValor > maxPermitido) {
            valorFinal = maxPermitido;
            if (valorFinal < 0) valorFinal = 0; // Seguridad

            // Ajustar visualmente el input inmediatamente
            this.value = valorFinal;

            // Feedback sutil (ej: cambio de color momentáneo)
            this.style.backgroundColor = '#ffecec';
            this.style.transition = 'background-color 0.3s';
            setTimeout(() => this.style.backgroundColor = '', 300);
        }

        // Actualizar directamente en la fuente de verdad con el valor validado
        if (tipo === 'producto' && configuracion.itemsProducto && configuracion.itemsProducto[index]) {
            configuracion.itemsProducto[index].ponderacion = valorFinal;
        } else if (tipo === 'servicio' && configuracion.itemsServicio && configuracion.itemsServicio[index]) {
            configuracion.itemsServicio[index].ponderacion = valorFinal;
        }

        // Actualizar referencia local
        item.ponderacion = valorFinal;

        // Actualizar visuales
        actualizarEstadoInputs(tipo, this);
    };

    // Auto-save ponderación (Solo si es válido)
    ponderacionInput.onchange = async function () {
        const nuevoValor = parseInt(this.value) || 0;
        item.ponderacion = nuevoValor;
        actualizarEstadoInputs(tipo, this); // Refrescar visuales

        const suma = calcularSumaPonderaciones(tipo);
        if (suma <= 100) {
            console.log(`⚖️ Guardando ponderación en ítem ${tipo}...`);
            try {
                await guardarConfiguracionEvaluacion(configuracion);
            } catch (e) {
                console.error('Error al guardar ponderación:', e);
            }
        } else {
            console.warn('⚠️ No se guarda automáticamente porque la suma excede 100%');
            // Opcional: Mostrar un toast o mensaje pequeño
        }
    };

    // Inicializar estado al crear el input
    setTimeout(() => {
        actualizarEstadoInputs(tipo, null);
    }, 100);

    const spanPorcentaje = document.createElement('span');
    spanPorcentaje.textContent = '%';
    spanPorcentaje.style.color = '#666';
    spanPorcentaje.style.fontWeight = 'bold';

    ponderacionContainer.appendChild(labelPond);
    ponderacionContainer.appendChild(ponderacionInput);
    ponderacionContainer.appendChild(spanPorcentaje);

    // Botón Eliminar
    const btnEliminar = document.createElement('button');
    btnEliminar.type = 'button';
    btnEliminar.className = 'btn-remove';
    btnEliminar.innerHTML = '🗑️ Eliminar';
    btnEliminar.onclick = async function () {
        if (confirm('¿Eliminar este ítem? Se guardará automáticamente.')) {
            // Agregar clase de animación de salida
            div.classList.add('removing');

            // Esperar a que termine la animación antes de eliminar
            setTimeout(async () => {
                // Eliminar del array correspondiente
                if (tipo === 'producto') {
                    configuracion.itemsProducto.splice(index, 1);
                } else if (tipo === 'servicio') {
                    configuracion.itemsServicio.splice(index, 1);
                }

                // Recargar solo los items de este tipo (más rápido que recargar todo)
                const container = tipo === 'producto'
                    ? document.getElementById('itemsProductoContainer')
                    : document.getElementById('itemsServicioContainer');

                if (container) {
                    container.innerHTML = '';
                    const items = tipo === 'producto'
                        ? configuracion.itemsProducto
                        : configuracion.itemsServicio;

                    items.forEach((item, idx) => {
                        container.appendChild(crearEditorItem(item, idx, tipo));
                    });
                }

                // Auto-guardar
                try {
                    console.log(`🗑️ Eliminando ítem ${tipo}...`);
                    await guardarConfiguracionEvaluacion(configuracion);
                } catch (e) {
                    console.error('Error al eliminar/guardar item:', e);
                }
            }, 150); // Duración de la animación
        }
    };

    actionsDiv.appendChild(ponderacionContainer);
    actionsDiv.appendChild(adminCheckContainer);
    actionsDiv.appendChild(btnEliminar);

    div.appendChild(contentDiv);
    div.appendChild(actionsDiv);

    return div;
}


// Función global para eliminar ítems
window.eliminarItem = function (btn) {
    if (confirm('¿Está seguro de eliminar este ítem?')) {
        const editor = btn.closest('.item-editor');
        const tipo = editor.dataset.tipo;
        const index = parseInt(editor.dataset.index);

        if (tipo === 'producto') {
            if (!configuracion.itemsProducto) configuracion.itemsProducto = [];
            configuracion.itemsProducto.splice(index, 1);
        } else {
            if (!configuracion.itemsServicio) configuracion.itemsServicio = [];
            configuracion.itemsServicio.splice(index, 1);
        }

        inicializarFormulario().catch(err => console.error('Error al inicializar formulario:', err));
    }
};

// Inicializar lista de evaluadores
function normalizarEvaluadorAdmin(item) {
    if (!item) return { nombre: '', email: '' };
    if (typeof item === 'string') return { nombre: item, email: '' };
    return { nombre: item.nombre || '', email: item.email || '' };
}

async function inicializarEvaluadores() {
    const container = document.getElementById('evaluadoresList');
    if (!container) return;

    container.innerHTML = '';

    let evaluadoresList = [];
    try {
        evaluadoresList = (await cargarEvaluadores()).map(normalizarEvaluadorAdmin);
        if (evaluadoresList.length === 0 && configuracion.asignacionProveedores) {
            evaluadoresList = Object.keys(configuracion.asignacionProveedores)
                .sort()
                .map(nombre => ({ nombre, email: '' }));
        }
    } catch (error) {
        console.error('Error al cargar evaluadores:', error);
        const fuente = configuracion.asignacionProveedores || configuracionDefault.asignacionProveedores || {};
        evaluadoresList = Object.keys(fuente).sort().map(nombre => ({ nombre, email: '' }));
    }

    listaEvaluadoresAdmin = evaluadoresList;
    renderTablaEvaluadores(evaluadoresList);
}

function renderTablaEvaluadores(evaluadores) {
    const container = document.getElementById('evaluadoresList');
    const conteo = document.getElementById('conteoEvaluadores');
    if (!container) return;

    const lista = (evaluadores || []).map(normalizarEvaluadorAdmin);
    const texto = (document.getElementById('buscarEvaluador')?.value || '').trim().toLowerCase();
    const visibles = lista.filter(item =>
        item.nombre.toLowerCase().includes(texto) || (item.email || '').toLowerCase().includes(texto)
    );
    if (conteo) {
        conteo.textContent = visibles.length === 1 ? '1 persona' : `${visibles.length} personas`;
    }

    container.innerHTML = '';
    if (visibles.length === 0) {
        container.innerHTML = lista.length === 0
            ? '<p class="empty-message">No hay evaluadores registrados.</p>'
            : '<p class="empty-message">No hay evaluadores que coincidan con la búsqueda.</p>';
        return;
    }

    const table = document.createElement('table');
    table.className = 'data-table';
    const thead = document.createElement('thead');
    thead.innerHTML = '<tr><th>#</th><th>Nombre</th><th>Correo de acceso</th><th></th></tr>';
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    visibles.forEach((evaluador, index) => {
        const tr = document.createElement('tr');

        const numero = document.createElement('td');
        numero.className = 'col-num';
        numero.textContent = String(index + 1);

        const nombre = document.createElement('td');
        nombre.className = 'col-name';
        nombre.textContent = evaluador.nombre;

        const correo = document.createElement('td');
        correo.className = 'col-email';
        const correoTexto = document.createElement('span');
        const correoVisible = evaluador.email || '';
        correoTexto.textContent = correoVisible || 'Sin correo';
        correoTexto.className = correoVisible ? '' : 'muted email-missing';
        correo.appendChild(correoTexto);

        const acciones = document.createElement('td');
        acciones.className = 'col-actions';

        const btnEditar = document.createElement('button');
        btnEditar.type = 'button';
        btnEditar.className = 'btn-icon-row';
        btnEditar.title = 'Editar correo de acceso';
        btnEditar.setAttribute('aria-label', `Editar correo de ${evaluador.nombre}`);
        btnEditar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
        btnEditar.onclick = () => editarCorreoEvaluadorEnFila(correo, evaluador.nombre, correoVisible);

        const btnEliminar = document.createElement('button');
        btnEliminar.type = 'button';
        btnEliminar.className = 'btn-row btn-row-danger';
        btnEliminar.textContent = 'Eliminar';
        btnEliminar.onclick = function () {
            eliminarEvaluadorLocal(evaluador.nombre);
        };

        acciones.appendChild(btnEditar);
        acciones.appendChild(btnEliminar);

        tr.appendChild(numero);
        tr.appendChild(nombre);
        tr.appendChild(correo);
        tr.appendChild(acciones);
        tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    container.appendChild(table);
}

function editarCorreoEvaluadorEnFila(celda, nombre, correoActual) {
    celda.innerHTML = '';
    const input = document.createElement('input');
    input.type = 'email';
    input.className = 'inline-email';
    input.value = correoActual;
    input.placeholder = 'correo@empresa.cl';

    const guardar = document.createElement('button');
    guardar.type = 'button';
    guardar.className = 'btn-row';
    guardar.textContent = 'Guardar';

    const cancelar = document.createElement('button');
    cancelar.type = 'button';
    cancelar.className = 'btn-row';
    cancelar.textContent = 'Cancelar';
    cancelar.onclick = () => renderTablaEvaluadores(listaEvaluadoresAdmin);

    guardar.onclick = async () => {
        const finalEmail = input.value.trim();
        try {
            await actualizarEmailEvaluador(nombre, finalEmail);
            listaEvaluadoresAdmin = listaEvaluadoresAdmin.map(item => {
                const ev = normalizarEvaluadorAdmin(item);
                return ev.nombre === nombre ? { nombre, email: finalEmail } : ev;
            });
            renderTablaEvaluadores(listaEvaluadoresAdmin);
        } catch (error) {
            console.error('Error al actualizar el correo:', error);
            alert(error.message || 'No se pudo actualizar el correo.');
        }
    };

    const fila = document.createElement('div');
    fila.className = 'inline-email-row';
    fila.appendChild(input);
    fila.appendChild(guardar);
    fila.appendChild(cancelar);
    celda.appendChild(fila);
    input.focus();
}

function setFormNuevoEvaluadorVisible(visible) {
    const form = document.getElementById('formNuevoEvaluador');
    const toggle = document.getElementById('mostrarFormEvaluadorBtn');
    if (!form) return;
    form.hidden = !visible;
    if (toggle) toggle.classList.toggle('is-open', !!visible);
    if (visible) {
        document.getElementById('nuevoEvaluador')?.focus();
    }
}

// Eliminar evaluador
async function eliminarEvaluadorLocal(nombre) {
    if (confirm(`¿Está seguro de eliminar el evaluador "${nombre}"? Esto también eliminará todas sus asignaciones.`)) {
        try {
            await eliminarEvaluador(nombre);
            const asignacion = configuracion.asignacionProveedores || {};
            delete asignacion[nombre];
            configuracion.asignacionProveedores = asignacion;
            inicializarEvaluadores();
            await inicializarAsignaciones();
        } catch (error) {
            console.error('Error al eliminar evaluador:', error);
            alert('❌ Error al eliminar el evaluador.');
        }
    }
}

// Inicializar lista de proveedores
async function inicializarProveedores() {
    // Cargar proveedores desde Supabase
    try {
        let proveedores = await cargarProveedores();
        console.log('✅ Proveedores cargados desde Supabase:', Object.keys(proveedores).length, Object.keys(proveedores));

        // Si no hay proveedores en Supabase, crearlos desde las asignaciones por defecto
        if (Object.keys(proveedores).length === 0) {
            console.log('⚠️ No hay proveedores en Supabase, creándolos desde asignaciones por defecto...');

            // Usar siempre los valores por defecto para extraer los proveedores
            const asignacion = configuracionDefault.asignacionProveedores;

            console.log('📋 Asignaciones por defecto:', Object.keys(asignacion).length, 'evaluadores');

            // Recopilar todos los proveedores únicos de las asignaciones por defecto
            const proveedoresMap = new Map();
            Object.keys(asignacion).forEach(evaluador => {
                ['PRODUCTO', 'SERVICIO'].forEach(tipo => {
                    if (asignacion[evaluador] && asignacion[evaluador][tipo] && Array.isArray(asignacion[evaluador][tipo])) {
                        asignacion[evaluador][tipo].forEach(proveedor => {
                            if (proveedor && !proveedoresMap.has(proveedor)) {
                                proveedoresMap.set(proveedor, tipo);
                            }
                        });
                    }
                });
            });

            console.log(`📝 Total de proveedores únicos encontrados: ${proveedoresMap.size}`);
            console.log('📋 Lista de proveedores:', Array.from(proveedoresMap.entries()));

            if (proveedoresMap.size === 0) {
                console.error('❌ No se encontraron proveedores en las asignaciones por defecto');
            } else {
                // Crear cada proveedor en Supabase
                let proveedoresCreados = 0;
                for (const [nombre, tipo] of proveedoresMap) {
                    try {
                        await crearProveedor(nombre, tipo);
                        proveedores[nombre] = tipo;
                        proveedoresCreados++;
                        console.log(`✅ Proveedor ${proveedoresCreados}/${proveedoresMap.size} creado: ${nombre} (${tipo})`);
                        // Pequeña pausa para evitar problemas de concurrencia
                        await new Promise(resolve => setTimeout(resolve, 50));
                    } catch (error) {
                        console.error(`❌ Error al crear proveedor ${nombre}:`, error);
                        // Continuar con el siguiente aunque falle uno
                    }
                }
                console.log(`✅ Total proveedores creados: ${proveedoresCreados}/${proveedoresMap.size}`);

                // Después de crear los proveedores, guardar las asignaciones por defecto del año activo
                console.log('💾 Guardando asignaciones por defecto en Supabase...');
                try {
                    await guardarAsignaciones(
                        configuracionDefault.asignacionProveedores,
                        getAnioAsignacionActivo()
                    );
                    console.log('✅ Asignaciones guardadas correctamente');
                    // Actualizar la configuración con las asignaciones por defecto
                    configuracion.asignacionProveedores = { ...configuracionDefault.asignacionProveedores };
                } catch (error) {
                    console.error('❌ Error al guardar asignaciones:', error);
                }
            }
        }

        configuracion.proveedores = proveedores;
    } catch (error) {
        console.error('Error al cargar proveedores:', error);
        // Construir lista de proveedores desde asignaciones si no existe
        if (!configuracion.proveedores) {
            configuracion.proveedores = {};
        }

        const asignacion = configuracion.asignacionProveedores || configuracionDefault.asignacionProveedores;

        // Recopilar todos los proveedores de las asignaciones (solo si no están ya en la lista)
        Object.keys(asignacion).forEach(evaluador => {
            ['PRODUCTO', 'SERVICIO'].forEach(tipo => {
                if (asignacion[evaluador] && asignacion[evaluador][tipo]) {
                    asignacion[evaluador][tipo].forEach(proveedor => {
                        if (!configuracion.proveedores[proveedor]) {
                            configuracion.proveedores[proveedor] = tipo;
                        }
                    });
                }
            });
        });
        console.log('⚠️ Proveedores construidos desde asignaciones (fallback):', Object.keys(configuracion.proveedores).length);
    }

    renderTablaProveedores();
}

function datosProveedor(nombre) {
    const data = (configuracion.proveedores || {})[nombre];
    const tipo = typeof data === 'object' ? data.tipo : data;
    const email = typeof data === 'object' ? (data.email || '') : '';
    return { tipo, email };
}

function renderTablaProveedores() {
    const container = document.getElementById('proveedoresList');
    const conteo = document.getElementById('conteoProveedores');
    if (!container) return;

    const texto = (document.getElementById('buscarProveedor')?.value || '').trim().toLowerCase();
    const tipoFiltro = document.getElementById('filtroTipoProveedor')?.value || 'TODOS';
    const nombres = Object.keys(configuracion.proveedores || {}).sort((a, b) => a.localeCompare(b, 'es'));
    const visibles = nombres.filter(nombre => {
        const { tipo, email } = datosProveedor(nombre);
        const coincideTexto = nombre.toLowerCase().includes(texto) || (email || '').toLowerCase().includes(texto);
        const coincideTipo = tipoFiltro === 'TODOS' || tipo === tipoFiltro;
        return coincideTexto && coincideTipo;
    });

    if (conteo) {
        conteo.textContent = visibles.length === 1 ? '1 proveedor' : `${visibles.length} proveedores`;
    }

    container.innerHTML = '';
    if (visibles.length === 0) {
        container.innerHTML = nombres.length === 0
            ? '<p class="empty-message">No hay proveedores registrados.</p>'
            : '<p class="empty-message">No hay proveedores que coincidan con la búsqueda.</p>';
        return;
    }

    const table = document.createElement('table');
    table.className = 'data-table';
    const thead = document.createElement('thead');
    thead.innerHTML = '<tr><th>#</th><th>Nombre</th><th>Tipo</th><th>Correo</th><th></th></tr>';
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    visibles.forEach((proveedor, index) => {
        const { tipo, email } = datosProveedor(proveedor);
        const tr = document.createElement('tr');

        const numero = document.createElement('td');
        numero.className = 'col-num';
        numero.textContent = String(index + 1);

        const nombre = document.createElement('td');
        nombre.className = 'col-name';
        nombre.textContent = proveedor;

        const tipoCelda = document.createElement('td');
        const pill = document.createElement('span');
        pill.className = 'pill ' + (tipo === 'SERVICIO' ? 'pill-servicio' : 'pill-producto');
        pill.textContent = tipo === 'SERVICIO' ? 'Servicio' : 'Producto';
        tipoCelda.appendChild(pill);

        const correo = document.createElement('td');
        const correoTexto = document.createElement('span');
        const correoVisible = email && email !== 'Sin correo' ? email : '';
        correoTexto.textContent = correoVisible || '—';
        correoTexto.className = correoVisible ? '' : 'muted';
        correo.appendChild(correoTexto);

        const acciones = document.createElement('td');
        acciones.className = 'col-actions';

        const btnCorreo = document.createElement('button');
        btnCorreo.type = 'button';
        btnCorreo.className = 'btn-row';
        btnCorreo.textContent = 'Correo';
        btnCorreo.onclick = () => editarCorreoEnFila(correo, proveedor, correoVisible);

        const btnEvaluar = document.createElement('button');
        btnEvaluar.type = 'button';
        btnEvaluar.className = 'btn-row';
        btnEvaluar.textContent = 'Evaluar';
        btnEvaluar.onclick = () => abrirEvaluacionAdmin(proveedor, tipo);

        const btnEliminar = document.createElement('button');
        btnEliminar.type = 'button';
        btnEliminar.className = 'btn-row btn-row-danger';
        btnEliminar.textContent = 'Eliminar';
        btnEliminar.onclick = () => eliminarProveedorLocal(proveedor);

        acciones.appendChild(btnCorreo);
        acciones.appendChild(btnEvaluar);
        acciones.appendChild(btnEliminar);

        tr.appendChild(numero);
        tr.appendChild(nombre);
        tr.appendChild(tipoCelda);
        tr.appendChild(correo);
        tr.appendChild(acciones);
        tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    container.appendChild(table);
}

function editarCorreoEnFila(celda, proveedor, correoActual) {
    celda.innerHTML = '';
    const input = document.createElement('input');
    input.type = 'email';
    input.className = 'inline-email';
    input.value = correoActual;
    input.placeholder = 'correo@empresa.cl';

    const guardar = document.createElement('button');
    guardar.type = 'button';
    guardar.className = 'btn-row';
    guardar.textContent = 'Guardar';

    const cancelar = document.createElement('button');
    cancelar.type = 'button';
    cancelar.className = 'btn-row';
    cancelar.textContent = 'Cancelar';
    cancelar.onclick = () => renderTablaProveedores();

    guardar.onclick = async () => {
        const finalEmail = input.value.trim() || 'Sin correo';
        try {
            await actualizarEmailProveedor(proveedor, finalEmail);
                            if (typeof configuracion.proveedores[proveedor] === 'string') {
                                configuracion.proveedores[proveedor] = {
                                    tipo: configuracion.proveedores[proveedor],
                                    email: finalEmail
                                };
                            } else {
                                configuracion.proveedores[proveedor].email = finalEmail;
                            }
            renderTablaProveedores();
                    } catch (error) {
            console.error('Error al actualizar el correo:', error);
            alert('No se pudo actualizar el correo.');
        }
    };

    const fila = document.createElement('div');
    fila.className = 'inline-email-row';
    fila.appendChild(input);
    fila.appendChild(guardar);
    fila.appendChild(cancelar);
    celda.appendChild(fila);
    input.focus();
}

// Eliminar proveedor
// Eliminar proveedor
async function eliminarProveedorLocal(nombre) {
    if (confirm(`¿Está seguro de eliminar el proveedor "${nombre}"? Esto también lo eliminará de todas las asignaciones.`)) {
        try {
            // Calling service function
            if (window.eliminarProveedor) {
                await window.eliminarProveedor(nombre);
            } else {
                // Fallback if not globally available yet, though it should be
                console.warn('eliminarProveedor no encontrado, procediendo con eliminación local');
            }

            delete configuracion.proveedores[nombre];

            // Eliminar de todas las asignaciones
            const asignacion = configuracion.asignacionProveedores || {};
            Object.keys(asignacion).forEach(evaluador => {
                ['PRODUCTO', 'SERVICIO'].forEach(tipo => {
                    if (asignacion[evaluador][tipo]) {
                        const index = asignacion[evaluador][tipo].indexOf(nombre);
                        if (index > -1) {
                            asignacion[evaluador][tipo].splice(index, 1);
                        }
                    }
                });
            });

            await guardarConfiguracion(); // Save changes to config (assignments)
            await inicializarProveedores();
            await inicializarAsignaciones();
        } catch (error) {
            console.error('Error al eliminar proveedor:', error);
            alert('❌ Error al eliminar el proveedor.');
        }
    }
}

async function editarEmailProveedor(proveedor, nuevoEmail) {
    if (!nuevoEmail || nuevoEmail.trim() === '') return;

    const emailLimpio = nuevoEmail.trim();

    try {
        // Persist to Database via Supabase Service
        await actualizarEmailProveedor(proveedor, emailLimpio);

        // Update local state for instant feedback
        const data = configuracion.proveedores[proveedor];
        if (typeof data === 'string') {
            configuracion.proveedores[proveedor] = { tipo: data, email: emailLimpio };
        } else {
            configuracion.proveedores[proveedor].email = emailLimpio;
        }

        inicializarProveedores();
    } catch (e) {
        console.error('❌ Error en editarEmailProveedor:', e);
        alert('Error al guardar el correo. Por favor verifique su conexión.');
    }
}

async function poblarSelectAnioAsignaciones(preferred) {
    const select = document.getElementById('filtroAnioAsignaciones');
    if (!select) return getAnioAsignacionActivo();
    let meta = { anios: [], anioActual: new Date().getFullYear() };
    try {
        meta = await cargarAniosAsignaciones();
    } catch (error) {
        console.error('Error al listar años de asignaciones:', error);
    }
    const current = new Date().getFullYear();
    const preferredYear = Number(preferred) || Number(configuracion?.anioEncuesta) || meta.anioActual || current;
    const anios = [...new Set([
        ...(meta.anios || []),
        meta.anioActual,
        preferredYear,
        current,
        current + 1
    ].filter((y) => Number.isFinite(Number(y))))]
        .map(Number)
        .sort((a, b) => b - a);
    select.innerHTML = anios.map((y) => `<option value="${y}">${y}</option>`).join('');
    select.value = String(anios.includes(preferredYear) ? preferredYear : anios[0]);
    anioAsignacionActivo = Number(select.value);
    if (!select.dataset.bound) {
        select.dataset.bound = '1';
        select.addEventListener('change', async () => {
            anioAsignacionActivo = Number(select.value);
            await cargarAsignacionesDeAnio(anioAsignacionActivo);
        });
    }
    return anioAsignacionActivo;
}

async function cargarAsignacionesDeAnio(anio) {
    const container = document.getElementById('asignacionesContainer');
    if (container) container.innerHTML = '<p class="empty-message">Cargando asignaciones…</p>';
    let asignacion = {};
    try {
        asignacion = await cargarAsignaciones(anio);
    } catch (error) {
        console.error('Error al cargar asignaciones del año:', error);
        asignacion = {};
    }
    const nombresEvaluadores = (await cargarEvaluadores()).map(item => normalizarEvaluadorAdmin(item).nombre);
    nombresEvaluadores.forEach((nombre) => {
        if (!asignacion[nombre]) asignacion[nombre] = { PRODUCTO: [], SERVICIO: [] };
    });
    configuracion.asignacionProveedores = asignacion;
    anioAsignacionActivo = Number(anio) || getAnioAsignacionActivo();
    renderAsignaciones();
}

// Inicializar asignaciones
async function inicializarAsignaciones() {
    const container = document.getElementById('asignacionesContainer');
    if (!container) return;
    const anio = await poblarSelectAnioAsignaciones(configuracion?.anioEncuesta);
    await cargarAsignacionesDeAnio(anio);

    const btnCopiar = document.getElementById('copiarAsignacionesAnioBtn');
    if (btnCopiar && !btnCopiar.dataset.bound) {
        btnCopiar.dataset.bound = '1';
        btnCopiar.onclick = async () => {
            const destino = getAnioAsignacionActivo();
            const origen = destino - 1;
            if (!confirm(`¿Copiar asignaciones de ${origen} hacia ${destino}? Se reemplazarán las de ${destino}.`)) return;
            btnCopiar.disabled = true;
            try {
                const result = await copiarAsignacionesAnio(origen, destino);
                alert(`✅ Se copiaron ${result.copiadas || 0} asignaciones de ${origen} a ${destino}.`);
                await poblarSelectAnioAsignaciones(destino);
                await cargarAsignacionesDeAnio(destino);
            } catch (error) {
                console.error(error);
                alert('❌ No se pudieron copiar las asignaciones: ' + (error.message || 'Error'));
            } finally {
                btnCopiar.disabled = false;
            }
        };
    }
}

function renderAsignaciones() {
    const container = document.getElementById('asignacionesContainer');
    if (!container) return;

    const asignacion = configuracion.asignacionProveedores || {};
    const proveedores = configuracion.proveedores || {};
    const evaluadores = Object.keys(asignacion).sort((a, b) => a.localeCompare(b, 'es'));

    container.innerHTML = '';
    if (evaluadores.length === 0) {
        container.innerHTML = '<p class="empty-message">No hay evaluadores. Agrega evaluadores primero.</p>';
        return;
    }

    if (!evaluadorAsignacionActivo || !asignacion[evaluadorAsignacionActivo]) {
        evaluadorAsignacionActivo = evaluadores[0];
    }

    const layout = document.createElement('div');
    layout.className = 'asig-layout';

    const side = document.createElement('aside');
    side.className = 'asig-side';

    const encabezado = document.createElement('div');
    encabezado.className = 'asig-card-title';
    encabezado.innerHTML = '<span class="asig-title-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></span><strong>Evaluadores</strong>';
    const totalPersonas = document.createElement('span');
    totalPersonas.className = 'asig-total';
    totalPersonas.textContent = String(evaluadores.length);
    encabezado.appendChild(totalPersonas);

    const buscador = document.createElement('input');
    buscador.type = 'search';
    buscador.placeholder = 'Buscar evaluador...';
    buscador.id = 'buscarEvaluadorAsignacion';
    const lista = document.createElement('div');
    lista.className = 'asig-people';

    evaluadores.forEach(evaluador => {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'asig-person' + (evaluador === evaluadorAsignacionActivo ? ' active' : '');
        boton.dataset.nombre = evaluador;

        const avatar = document.createElement('span');
        avatar.className = 'asig-avatar';
        avatar.textContent = iniciales(evaluador);

        const nombre = document.createElement('span');
        nombre.className = 'asig-name';
        nombre.textContent = presentarNombre(evaluador);

        const total = (asignacion[evaluador].PRODUCTO || []).length + (asignacion[evaluador].SERVICIO || []).length;
        const badge = document.createElement('span');
        badge.className = 'asig-badge';
        badge.textContent = String(total);

        boton.appendChild(avatar);
        boton.appendChild(nombre);
        boton.appendChild(badge);
        boton.onclick = () => {
            evaluadorAsignacionActivo = evaluador;
            const textoBusqueda = document.getElementById('buscarEvaluadorAsignacion')?.value || '';
            renderAsignaciones();
            const campo = document.getElementById('buscarEvaluadorAsignacion');
            if (campo && textoBusqueda) {
                campo.value = textoBusqueda;
                campo.dispatchEvent(new Event('input'));
            }
        };
        lista.appendChild(boton);
    });

    buscador.addEventListener('input', () => {
        const texto = buscador.value.trim().toLowerCase();
        lista.querySelectorAll('.asig-person').forEach(boton => {
            boton.hidden = texto && !boton.dataset.nombre.toLowerCase().includes(texto);
        });
    });

    side.appendChild(encabezado);
    side.appendChild(buscador);
    side.appendChild(lista);

    const main = document.createElement('section');
    main.className = 'asig-main';
    main.appendChild(crearPanelAsignacion(evaluadorAsignacionActivo, proveedores, asignacion));

    layout.appendChild(side);
    layout.appendChild(main);
    container.appendChild(layout);
}

function iniciales(nombre) {
    const partes = presentarNombre(nombre).split(/\s+/).filter(Boolean);
    if (!partes.length) return '';
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function presentarNombre(nombre) {
    return String(nombre).toLocaleLowerCase('es-CL').replace(/(^|[\s./-])(\p{L})/gu, (_, separador, letra) => {
        return separador + letra.toLocaleUpperCase('es-CL');
    });
}

let tipoAsignacionActivo = 'PRODUCTO';

function crearPanelAsignacion(evaluador, proveedores, asignacion) {
    const panel = document.createElement('div');
    panel.className = 'asig-panel';

    if (!asignacion[evaluador]) asignacion[evaluador] = { PRODUCTO: [], SERVICIO: [] };
    ['PRODUCTO', 'SERVICIO'].forEach(tipo => {
        if (!Array.isArray(asignacion[evaluador][tipo])) asignacion[evaluador][tipo] = [];
    });

    const cabeza = document.createElement('div');
    cabeza.className = 'asig-main-head';
    cabeza.innerHTML = '<span class="asig-title-icon asig-title-icon-dark" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/></svg></span><div><h3>Asignar Períodos</h3><p>Selecciona los períodos y proveedores para asignar a los evaluadores.</p></div>';

    const pestanas = document.createElement('div');
    pestanas.className = 'asig-tabs';
    const buscador = document.createElement('input');
    buscador.type = 'search';
    buscador.className = 'asig-search';
    buscador.placeholder = 'Buscar proveedor...';
    const lista = document.createElement('div');
    lista.className = 'asig-checks';
    const trabajo = document.createElement('div');
    trabajo.className = 'asig-work';

    const actualizarBadge = () => {
        const badge = document.querySelector('.asig-person.active .asig-badge');
        if (!badge) return;
        const total = (asignacion[evaluador].PRODUCTO || []).length + (asignacion[evaluador].SERVICIO || []).length;
        badge.textContent = String(total);
    };

    const pintarPestanas = () => {
        pestanas.innerHTML = '';
        ['PRODUCTO', 'SERVICIO'].forEach(tipo => {
            const boton = document.createElement('button');
            boton.type = 'button';
            boton.className = 'asig-tab' + (tipo === tipoAsignacionActivo ? ' active' : '');
            const cantidad = asignacion[evaluador][tipo].length;
            const icono = document.createElement('span');
            icono.className = 'asig-tab-icon';
            icono.innerHTML = tipo === 'PRODUCTO'
                ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/></svg>'
                : '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.1 2.1-2.2-.5-.5-2.2 2.1-2.1z"/></svg>';
            const etiqueta = document.createElement('span');
            etiqueta.textContent = (tipo === 'PRODUCTO' ? 'Producto' : 'Servicio') + ' · ' + cantidad;
            boton.appendChild(icono);
            boton.appendChild(etiqueta);
            boton.onclick = () => {
                tipoAsignacionActivo = tipo;
                buscador.value = '';
                pintarPestanas();
                pintarLista();
            };
            pestanas.appendChild(boton);
        });
    };

    const pintarLista = () => {
        const tipo = tipoAsignacionActivo;
        const texto = buscador.value.trim().toLowerCase();
        const nombres = Object.keys(proveedores)
            .filter(nombre => datosProveedor(nombre).tipo === tipo)
            .filter(nombre => !texto || nombre.toLowerCase().includes(texto) || presentarNombre(nombre).toLowerCase().includes(texto))
            .sort((a, b) => {
                const aMarcado = asignacion[evaluador][tipo].includes(a) ? 0 : 1;
                const bMarcado = asignacion[evaluador][tipo].includes(b) ? 0 : 1;
                if (aMarcado !== bMarcado) return aMarcado - bMarcado;
                return a.localeCompare(b, 'es');
            });

        lista.innerHTML = '';
        if (nombres.length === 0) {
            const vacio = document.createElement('p');
            vacio.className = 'asig-empty';
            vacio.textContent = texto ? 'No hay proveedores con ese nombre.' : 'No hay proveedores de este tipo.';
            lista.appendChild(vacio);
            return;
        }

        nombres.forEach(nombre => {
            const fila = document.createElement('label');
            fila.className = 'asig-check';
            const casilla = document.createElement('input');
            casilla.type = 'checkbox';
            casilla.checked = asignacion[evaluador][tipo].includes(nombre);
            casilla.addEventListener('change', () => {
                const indice = asignacion[evaluador][tipo].indexOf(nombre);
                if (casilla.checked && indice === -1) asignacion[evaluador][tipo].push(nombre);
                if (!casilla.checked && indice > -1) asignacion[evaluador][tipo].splice(indice, 1);
                configuracion.asignacionProveedores = asignacion;
                fila.classList.toggle('is-on', casilla.checked);
                pintarPestanas();
                actualizarBadge();
            });
            const textoNombre = document.createElement('span');
            textoNombre.textContent = presentarNombre(nombre);
            textoNombre.title = presentarNombre(nombre);
            fila.appendChild(casilla);
            fila.appendChild(textoNombre);
            lista.appendChild(fila);
        });
    };

    buscador.addEventListener('input', pintarLista);
    pintarPestanas();
    pintarLista();
    actualizarBadge();

    trabajo.appendChild(lista);
    trabajo.appendChild(crearIlustracionAsignacion());
    panel.appendChild(cabeza);
    panel.appendChild(pestanas);
    panel.appendChild(buscador);
    panel.appendChild(trabajo);
    return panel;
}

function crearIlustracionAsignacion() {
    const lado = document.createElement('aside');
    lado.className = 'asig-art';
    lado.innerHTML = '<div class="asig-art-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 3h7l5 5v13a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M15 3v5h5"/><path d="M9 13h6"/><path d="M9 17h4"/></svg><span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" stroke-width="3"><path d="M5 12l5 5L20 7"/></svg></span></div><h4>Configura tus asignaciones</h4><p>Selecciona los evaluadores y proveedores para asignar los periodos de evaluación.</p>';
    return lado;
}

function inicializarEventos() {
    console.log('Inicializando eventos...');

    // Guardar Configuración General
    const btnGuardarGeneral = document.getElementById('guardarGeneralBtn');
    if (btnGuardarGeneral) {
        btnGuardarGeneral.onclick = guardarGeneral;
    }

    // Guardar Items Producto
    const btnGuardarItemsProducto = document.getElementById('guardarItemsProductoBtn');
    if (btnGuardarItemsProducto) {
        btnGuardarItemsProducto.onclick = guardarItemsProducto;
    }

    // Guardar Items Servicio
    const btnGuardarItemsServicio = document.getElementById('guardarItemsServicioBtn');
    if (btnGuardarItemsServicio) {
        btnGuardarItemsServicio.onclick = guardarItemsServicio;
    }

    // Guardar Asignaciones
    const btnGuardarAsignaciones = document.getElementById('guardarAsignacionesBtn');
    if (btnGuardarAsignaciones) {
        btnGuardarAsignaciones.onclick = guardarAsignacionesLocal;
    }

    // Agregar ítem PRODUCTO
    const btnAgregarProducto = document.getElementById('agregarItemProducto');
    if (btnAgregarProducto) {
        console.log('Botón agregar producto encontrado');
        btnAgregarProducto.onclick = async function () {
            console.log('Agregando ítem de producto...');
            if (!configuracion.itemsProducto) configuracion.itemsProducto = [];
            const nuevoItem = { nombre: '', ponderacion: 0 };
            configuracion.itemsProducto.push(nuevoItem);

            // Agregar inmediatamente al DOM sin recargar todo
            const container = document.getElementById('itemsProductoContainer');
            if (container) {
                const nuevoIndex = configuracion.itemsProducto.length - 1;
                const nuevoElemento = crearEditorItem(nuevoItem, nuevoIndex, 'producto');
                container.appendChild(nuevoElemento);

                // Hacer scroll al nuevo elemento
                nuevoElemento.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

                // Enfocar el input del nombre
                setTimeout(() => {
                    const inputNombre = nuevoElemento.querySelector('.item-nombre');
                    if (inputNombre) inputNombre.focus();
                }, 50);
            }

            // Auto-guardar en segundo plano
            try {
                await guardarConfiguracionEvaluacion(configuracion);
            } catch (e) {
                console.error('Error al guardar ítem producto:', e);
            }
        };
    } else {
        console.error('Botón agregar producto NO encontrado');
    }

    // Agregar ítem SERVICIO
    const btnAgregarServicio = document.getElementById('agregarItemServicio');
    if (btnAgregarServicio) {
        console.log('Botón agregar servicio encontrado');
        btnAgregarServicio.onclick = async function () {
            console.log('Agregando ítem de servicio...');
            if (!configuracion.itemsServicio) configuracion.itemsServicio = [];
            const nuevoItem = { nombre: '', ponderacion: 0 };
            configuracion.itemsServicio.push(nuevoItem);

            // Agregar inmediatamente al DOM sin recargar todo
            const container = document.getElementById('itemsServicioContainer');
            if (container) {
                const nuevoIndex = configuracion.itemsServicio.length - 1;
                const nuevoElemento = crearEditorItem(nuevoItem, nuevoIndex, 'servicio');
                container.appendChild(nuevoElemento);

                // Hacer scroll al nuevo elemento
                nuevoElemento.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

                // Enfocar el input del nombre
                setTimeout(() => {
                    const inputNombre = nuevoElemento.querySelector('.item-nombre');
                    if (inputNombre) inputNombre.focus();
                }, 50);
            }

            // Auto-guardar en segundo plano
            try {
                await guardarConfiguracionEvaluacion(configuracion);
            } catch (e) {
                console.error('Error al guardar ítem servicio:', e);
            }
        };
    } else {
        console.error('Botón agregar servicio NO encontrado');
    }

    const buscarEvaluador = document.getElementById('buscarEvaluador');
    if (buscarEvaluador) {
        buscarEvaluador.addEventListener('input', () => renderTablaEvaluadores(listaEvaluadoresAdmin));
    }

    const buscarProveedor = document.getElementById('buscarProveedor');
    if (buscarProveedor) {
        buscarProveedor.addEventListener('input', () => renderTablaProveedores());
    }

    const filtroTipoProveedor = document.getElementById('filtroTipoProveedor');
    if (filtroTipoProveedor) {
        filtroTipoProveedor.addEventListener('change', () => renderTablaProveedores());
    }

    const btnMostrarFormEvaluador = document.getElementById('mostrarFormEvaluadorBtn');
    if (btnMostrarFormEvaluador) {
        btnMostrarFormEvaluador.onclick = function () {
            const form = document.getElementById('formNuevoEvaluador');
            setFormNuevoEvaluadorVisible(!!form?.hidden);
        };
    }
    const btnCerrarFormEvaluador = document.getElementById('cerrarFormEvaluadorBtn');
    if (btnCerrarFormEvaluador) {
        btnCerrarFormEvaluador.onclick = function () {
            setFormNuevoEvaluadorVisible(false);
        };
    }

    // Agregar evaluador
    const btnAgregarEvaluador = document.getElementById('agregarEvaluadorBtn');
    if (btnAgregarEvaluador) {
        btnAgregarEvaluador.onclick = async function () {
            const nombre = document.getElementById('nuevoEvaluador').value.trim();
            const email = (document.getElementById('emailNuevoEvaluador')?.value || '').trim();

            if (!nombre) {
                alert('Por favor, ingrese un nombre para el evaluador.');
                return;
            }

            if (!email) {
                alert('Ingrese el correo de acceso (Google) del evaluador.');
                return;
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                alert('Ingrese un correo válido.');
                return;
            }

            if (!configuracion.asignacionProveedores) {
                configuracion.asignacionProveedores = {};
            }

            if (configuracion.asignacionProveedores[nombre]) {
                alert('Este evaluador ya existe.');
                return;
            }

            try {
                await crearEvaluador(nombre, email);
                configuracion.asignacionProveedores[nombre] = { PRODUCTO: [], SERVICIO: [] };
                document.getElementById('nuevoEvaluador').value = '';
                if (document.getElementById('emailNuevoEvaluador')) {
                    document.getElementById('emailNuevoEvaluador').value = '';
                }
                setFormNuevoEvaluadorVisible(false);
                await inicializarEvaluadores();
                await inicializarAsignaciones();
            } catch (error) {
                console.error('Error al crear evaluador:', error);
                alert(error.message || 'Error al crear el evaluador. Por favor, intente nuevamente.');
            }
        };
    }

    // Agregar proveedor
    const btnAgregarProveedor = document.getElementById('agregarProveedorBtn');
    if (btnAgregarProveedor) {
        btnAgregarProveedor.onclick = async function () {
            const nombreInput = document.getElementById('nuevoProveedor');
            const emailInput = document.getElementById('emailNuevoProveedor'); // New input
            const tipoInput = document.getElementById('tipoNuevoProveedor');

            const nombre = nombreInput.value.trim().toUpperCase();
            const email = emailInput ? emailInput.value.trim() : ''; // Get email
            const tipo = tipoInput.value;

            if (!nombre) {
                alert('Por favor ingrese un nombre para el proveedor');
                return;
            }

            if (!configuracion.proveedores) {
                configuracion.proveedores = {};
            }

            if (configuracion.proveedores[nombre]) {
                alert('Este proveedor ya existe.');
                return;
            }

            // Crear proveedor en Supabase
            try {
                await crearProveedor(nombre, tipo, email); // Pass email
                configuracion.proveedores[nombre] = { tipo, email }; // Store as object
                document.getElementById('nuevoProveedor').value = '';
                if (emailInput) emailInput.value = '';
                await inicializarProveedores();
                await inicializarAsignaciones();
            } catch (error) {
                console.error('Error al crear proveedor:', error);
                alert('❌ Error al crear el proveedor. Por favor, intente nuevamente.');
            }
        };
    }

    // Cerrar sesión
    const btnCerrarSesion = document.getElementById('cerrarSesionBtn');
    if (btnCerrarSesion) {
        btnCerrarSesion.onclick = function () {
            if (confirm('¿Está seguro de cerrar sesión?')) {
                sessionStorage.removeItem('adminAuthenticated');
                sessionStorage.removeItem('adminPassword');
                sessionStorage.removeItem('adminAuthTime');
                window.location.replace('/admin');
            }
        };
    }

    // Volver al formulario (limpiar sesión al salir)
    const btnVolver = document.getElementById('volverBtn');
    if (btnVolver) {
        console.log('Botón volver encontrado');
        btnVolver.onclick = function () {
            sessionStorage.removeItem('adminAuthenticated');
            sessionStorage.removeItem('adminPassword');
            sessionStorage.removeItem('adminAuthTime');
            window.location.replace('index.html');
        };
    }

    // Botón para cambiar contraseña
    const btnCambiarPassword = document.getElementById('cambiarPasswordBtn');
    if (btnCambiarPassword) {
        btnCambiarPassword.onclick = async function () {
            const passwordActual = document.getElementById('passwordActual').value;
            const nuevaPassword = document.getElementById('nuevaPassword').value;
            const confirmarPassword = document.getElementById('confirmarPassword').value;
            const mensajePassword = document.getElementById('mensajePassword');

            // Validaciones
            if (!passwordActual || !nuevaPassword || !confirmarPassword) {
                mensajePassword.textContent = '❌ Por favor complete todos los campos';
                mensajePassword.style.display = 'block';
                mensajePassword.style.background = 'rgba(220, 53, 69, 0.1)';
                mensajePassword.style.color = '#dc3545';
                mensajePassword.style.borderColor = '#dc3545';
                return;
            }

            if (nuevaPassword !== confirmarPassword) {
                mensajePassword.textContent = '❌ Las contraseñas nuevas no coinciden';
                mensajePassword.style.display = 'block';
                mensajePassword.style.background = 'rgba(220, 53, 69, 0.1)';
                mensajePassword.style.color = '#dc3545';
                mensajePassword.style.borderColor = '#dc3545';
                return;
            }

            if (nuevaPassword.length < 6) {
                mensajePassword.textContent = '❌ La nueva contraseña debe tener al menos 6 caracteres';
                mensajePassword.style.display = 'block';
                mensajePassword.style.background = 'rgba(220, 53, 69, 0.1)';
                mensajePassword.style.color = '#dc3545';
                mensajePassword.style.borderColor = '#dc3545';
                return;
            }

            // Deshabilitar botón mientras se procesa
            btnCambiarPassword.disabled = true;
            btnCambiarPassword.textContent = '⏳ Cambiando...';

            try {
                // Validar contraseña actual
                const esValida = await validarPasswordAdmin(passwordActual);

                if (!esValida) {
                    mensajePassword.textContent = '❌ La contraseña actual es incorrecta';
                    mensajePassword.style.display = 'block';
                    mensajePassword.style.background = 'rgba(220, 53, 69, 0.1)';
                    mensajePassword.style.color = '#dc3545';
                    mensajePassword.style.borderColor = '#dc3545';
                    document.getElementById('passwordActual').value = '';
                    document.getElementById('passwordActual').focus();
                    return;
                }

                // Actualizar contraseña
                const resultado = await actualizarPasswordAdmin(nuevaPassword, passwordActual);

                if (resultado) {
                    mensajePassword.textContent = '✅ Contraseña actualizada correctamente. Deberá usar la nueva contraseña en el próximo inicio de sesión.';
                    mensajePassword.style.display = 'block';
                    mensajePassword.style.background = 'rgba(40, 167, 69, 0.1)';
                    mensajePassword.style.color = '#28a745';
                    mensajePassword.style.borderColor = '#28a745';

                    // Limpiar campos
                    document.getElementById('passwordActual').value = '';
                    document.getElementById('nuevaPassword').value = '';
                    document.getElementById('confirmarPassword').value = '';
                } else {
                    mensajePassword.textContent = '❌ Error al actualizar la contraseña. Intente nuevamente.';
                    mensajePassword.style.display = 'block';
                    mensajePassword.style.background = 'rgba(220, 53, 69, 0.1)';
                    mensajePassword.style.color = '#dc3545';
                    mensajePassword.style.borderColor = '#dc3545';
                }
            } catch (error) {
                console.error('Error al cambiar contraseña:', error);
                mensajePassword.textContent = '❌ Error al cambiar la contraseña. Intente nuevamente.';
                mensajePassword.style.display = 'block';
                mensajePassword.style.background = 'rgba(220, 53, 69, 0.1)';
                mensajePassword.style.color = '#dc3545';
                mensajePassword.style.borderColor = '#dc3545';
            } finally {
                // Rehabilitar botón
                btnCambiarPassword.disabled = false;
                btnCambiarPassword.textContent = '🔑 Cambiar Contraseña';
            }
        };
    } else {
        console.error('Botón volver NO encontrado');
    }

    // Botón descargar Excel total
    const btnDescargarExcel = document.getElementById('descargarExcelModalBtn');
    if (btnDescargarExcel) {
        btnDescargarExcel.onclick = async function () {
            await descargarExcelAdmin();
        };
    }

    // Inicializar evaluaciones cuando se carga la sección
    const sectionEvaluaciones = document.getElementById('section-evaluaciones');
    if (sectionEvaluaciones) {
        // Usar MutationObserver para detectar cuando se muestra la sección
        const observer = new MutationObserver(function (mutations) {
            mutations.forEach(function (mutation) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                    const isVisible = sectionEvaluaciones.style.display !== 'none';
                    if (isVisible) {
                        inicializarEvaluaciones();
                    }
                }
            });
        });
        observer.observe(sectionEvaluaciones, { attributes: true });
    }

    // Inicializar sección de PDFs
    const sectionPDFs = document.getElementById('section-pdfs');
    if (sectionPDFs) {
        const observerPDFs = new MutationObserver(async (mutations) => {
            if (sectionPDFs.style.display !== 'none' && sectionPDFs.classList.contains('active-section')) {
                await inicializarPDFs();
            }
        });
        observerPDFs.observe(sectionPDFs, { attributes: true });
    }

    console.log('Eventos inicializados');
}

// Variables globales para items (necesarias para Excel)
let itemsProductoAdmin = [];
let itemsServicioAdmin = [];
let todasEvaluacionesAdmin = [];

// Inicializar evaluaciones
async function inicializarEvaluaciones() {
    try {
        // Cargar items desde la configuración
        const config = await cargarConfiguracionEvaluacion();
        if (config) {
            itemsProductoAdmin = config.itemsProducto || [];
            itemsServicioAdmin = config.itemsServicio || [];
        }

        // Cargar todas las evaluaciones
        todasEvaluacionesAdmin = await cargarEvaluaciones();

        await mostrarEvaluacionesAdmin();
    } catch (error) {
        console.error('Error al inicializar evaluaciones:', error);
    }
}

// Mostrar evaluaciones en el admin
async function mostrarEvaluacionesAdmin() {
    const filtroAnio = document.getElementById('filtroAnio');
    const contenidoAnio = document.getElementById('contenidoAnio');
    const container = document.getElementById('evaluacionesList');

    if (!filtroAnio || !contenidoAnio || !container) return;

    // Recargar evaluaciones si es necesario
    if (todasEvaluacionesAdmin.length === 0) {
        todasEvaluacionesAdmin = await cargarEvaluaciones();
    }

    if (todasEvaluacionesAdmin.length === 0) {
        filtroAnio.innerHTML = '<option value="">-- No hay evaluaciones guardadas --</option>';
        contenidoAnio.style.display = 'none';
        return;
    }

    // Obtener años únicos y llenar el selector
    const aniosUnicos = [...new Set(todasEvaluacionesAdmin.map(e => e.anio || new Date(e.fecha || Date.now()).getFullYear()))].sort((a, b) => b - a);

    filtroAnio.innerHTML = '<option value="">-- Seleccione un año --</option>';
    aniosUnicos.forEach(anio => {
        const option = document.createElement('option');
        option.value = anio;
        option.textContent = anio;
        filtroAnio.appendChild(option);
    });

    // Event listener para cuando cambie el año
    filtroAnio.onchange = function () {
        const anioSeleccionado = this.value;
        if (anioSeleccionado) {
            mostrarEvaluacionesPorAnio(parseInt(anioSeleccionado), todasEvaluacionesAdmin);
        } else {
            contenidoAnio.style.display = 'none';
        }
    };
}

// Mostrar evaluaciones filtradas por año
function mostrarEvaluacionesPorAnio(anio, todasEvaluaciones) {
    const contenidoAnio = document.getElementById('contenidoAnio');
    const container = document.getElementById('evaluacionesList');
    const descargarAnioBtn = document.getElementById('descargarAnioCompletoBtn');

    if (!contenidoAnio || !container) return;

    // Filtrar evaluaciones por año
    const evaluacionesAnio = todasEvaluaciones.filter(e => {
        const anioEval = e.anio || new Date(e.fecha || Date.now()).getFullYear();
        return anioEval === anio;
    });

    if (evaluacionesAnio.length === 0) {
        container.innerHTML = '<p style="padding: 20px; text-align: center; color: #666;">No hay evaluaciones para el año seleccionado.</p>';
        contenidoAnio.style.display = 'block';
        if (descargarAnioBtn) descargarAnioBtn.style.display = 'none';
        return;
    }

    // Mostrar contenido
    contenidoAnio.style.display = 'block';
    if (descargarAnioBtn) {
        descargarAnioBtn.style.display = 'block';
        descargarAnioBtn.onclick = () => descargarExcelPorAnioAdmin(anio);
    }

    // Mostrar evaluaciones
    container.innerHTML = '';
    evaluacionesAnio.sort((a, b) => {
        // Ordenar por evaluador, luego por proveedor, luego por fecha de guardado
        if (a.evaluador !== b.evaluador) {
            return a.evaluador.localeCompare(b.evaluador);
        }
        if (a.proveedor !== b.proveedor) {
            return a.proveedor.localeCompare(b.proveedor);
        }
        // Ordenar por created_at (fecha de guardado) - más reciente primero
        const fechaA = new Date(a.createdAt || a.created_at || a.fecha || 0);
        const fechaB = new Date(b.createdAt || b.created_at || b.fecha || 0);
        return fechaB - fechaA;
    });

    evaluacionesAnio.forEach(evalData => {
        const div = document.createElement('div');
        div.className = 'evaluacion-item';
        // Ajustar estilos según si es móvil
        if (esMovil()) {
            div.style.cssText = 'display: flex; flex-direction: column; align-items: stretch; padding: 12px; margin-bottom: 15px; background: white; border: 2px solid #e0e0e0; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);';
        } else {
            div.style.cssText = 'display: flex; justify-content: space-between; align-items: center; padding: 20px; margin-bottom: 15px; background: white; border: 2px solid #e0e0e0; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);';
        }

        const infoDiv = document.createElement('div');
        infoDiv.style.flex = '1';

        // Formatear fechas: fecha_evaluacion (del calendario) y created_at (fecha de guardado)
        let fechaEvaluacionFormateada = '';
        let fechaGuardadoFormateada = '';

        try {
            // fecha_evaluacion es la fecha seleccionada en el calendario
            const fechaEvaluacion = evalData.fechaEvaluacion || evalData.fecha;
            if (fechaEvaluacion) {
                // Crear fecha sin problemas de zona horaria
                let fechaObj;
                if (typeof fechaEvaluacion === 'string' && fechaEvaluacion.includes('T')) {
                    // Si viene como ISO string, parsear correctamente
                    const [datePart] = fechaEvaluacion.split('T');
                    const [year, month, day] = datePart.split('-').map(Number);
                    fechaObj = new Date(year, month - 1, day);
                } else {
                    fechaObj = new Date(fechaEvaluacion);
                }
                if (!isNaN(fechaObj.getTime())) {
                    // Solo mostrar fecha sin hora
                    fechaEvaluacionFormateada = fechaObj.toLocaleDateString('es-ES', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit'
                    });
                }
            }

            // created_at es la fecha y hora cuando se guardó en la BD
            const fechaGuardado = evalData.createdAt || evalData.created_at;
            if (fechaGuardado) {
                const fechaObj = new Date(fechaGuardado);
                if (!isNaN(fechaObj.getTime())) {
                    fechaGuardadoFormateada = fechaObj.toLocaleString('es-ES', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                    });
                }
            }
        } catch (e) {
            console.error('Error al formatear fechas:', e, evalData);
            fechaEvaluacionFormateada = evalData.fechaEvaluacion || evalData.fecha || 'Fecha no disponible';
            fechaGuardadoFormateada = evalData.createdAt || evalData.created_at || 'Fecha no disponible';
        }

        // Obtener valores de forma segura
        const evaluador = evalData.evaluador || 'No especificado';
        const proveedor = evalData.proveedor || 'No especificado';
        const tipo = evalData.tipo_proveedor || evalData.tipo || 'No especificado';
        const resultado = evalData.resultado_final || evalData.resultadoFinal || 0;
        const anio = evalData.anio || new Date(evalData.fecha || Date.now()).getFullYear();

        // Crear estructura más clara - ajustar estilos según si es móvil
        const esMobile = esMovil();
        const fontSizePrincipal = esMobile ? '0.85rem' : '1.1rem';
        const fontSizeResultado = esMobile ? '1rem' : '1.4rem';
        const fontSizeFechas = esMobile ? '0.8rem' : '1rem';
        const gapPrincipal = esMobile ? '8px' : '20px';
        const gapSecundario = esMobile ? '6px' : '10px';
        const paddingPrincipal = esMobile ? '4px 8px' : '5px 12px';
        const paddingResultado = esMobile ? '6px 10px' : '10px 20px';
        const paddingFechas = esMobile ? '5px 8px' : '8px 15px';
        const flexDirection = esMobile ? 'column' : 'row';
        const alignItems = esMobile ? 'stretch' : 'center';

        infoDiv.innerHTML = `
                <div style="display: flex; flex-direction: column; gap: ${gapSecundario};">
                    <div style="display: flex; flex-direction: ${flexDirection}; align-items: ${alignItems}; gap: ${gapPrincipal}; flex-wrap: wrap;">
                        <div style="font-size: ${fontSizePrincipal}; font-weight: 700; color: #2c3e50;">
                            👤 <strong>Evaluador:</strong> ${evaluador}
                        </div>
                        <div style="font-size: ${fontSizePrincipal}; font-weight: 700; color: #667eea;">
                            🏢 <strong>Proveedor:</strong> ${proveedor}
                        </div>
                        <div style="font-size: ${fontSizePrincipal}; font-weight: 700; color: ${tipo === 'PRODUCTO' ? '#4A90E2' : '#50C878'};">
                            ${tipo === 'PRODUCTO' ? '🟦' : '🟩'} <strong>Tipo:</strong> ${tipo}
                        </div>
                        <div style="font-size: ${fontSizePrincipal}; font-weight: 700; color: #ff6b35; background: rgba(255, 107, 53, 0.1); padding: ${paddingPrincipal}; border-radius: 6px;">
                            📅 <strong>Año:</strong> ${anio}
                        </div>
                    </div>
                    <div style="display: flex; flex-direction: ${flexDirection}; align-items: ${alignItems}; gap: ${gapPrincipal}; flex-wrap: wrap;">
                        <div style="font-size: ${fontSizeResultado}; font-weight: 800; color: #28a745; background: rgba(40, 167, 69, 0.15); padding: ${paddingResultado}; border-radius: 10px; border: 2px solid #28a745;">
                            📊 <strong>Resultado Final:</strong> ${parseFloat(resultado).toFixed(2)}%
                        </div>
                    </div>
                    <div style="display: flex; flex-direction: ${flexDirection}; align-items: ${alignItems}; gap: ${gapPrincipal}; flex-wrap: wrap; margin-top: ${esMobile ? '6px' : '10px'};">
                        <div style="color: #667eea; font-size: ${fontSizeFechas}; font-weight: 600; background: rgba(102, 126, 234, 0.1); padding: ${paddingFechas}; border-radius: 6px;">
                            📅 <strong>Fecha Evaluación:</strong> ${fechaEvaluacionFormateada || 'No disponible'}
                        </div>
                        <div style="color: #666; font-size: ${fontSizeFechas}; font-weight: 500; background: rgba(0, 0, 0, 0.05); padding: ${paddingFechas}; border-radius: 6px;">
                            💾 <strong>Guardado:</strong> ${fechaGuardadoFormateada || 'No disponible'}
                        </div>
                    </div>
                </div>
            `;

        // Contenedor de botones
        const botonesDiv = document.createElement('div');
        if (esMobile) {
            botonesDiv.style.cssText = 'display: flex; flex-direction: column; gap: 8px; width: 100%;';
        } else {
            botonesDiv.style.cssText = 'display: flex; gap: 10px; align-items: center; flex-shrink: 0;';
        }

        // Botón descargar individual
        const btnDescargar = document.createElement('button');
        btnDescargar.className = 'btn-add';
        if (esMobile) {
            btnDescargar.style.cssText = 'background: #667eea; color: white; border: none; padding: 10px 12px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.85rem; width: 100%; white-space: normal;';
        } else {
            btnDescargar.style.cssText = 'background: #667eea; color: white; border: none; padding: 12px 20px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.95rem; white-space: nowrap; min-width: fit-content;';
        }
        btnDescargar.innerHTML = '📥 Descargar Excel';
        btnDescargar.onclick = function () {
            descargarEvaluacionIndividualAdmin(evalData);
        };

        // Botón eliminar
        const btnEliminar = document.createElement('button');
        btnEliminar.className = 'btn-remove';
        if (esMobile) {
            btnEliminar.style.cssText = 'white-space: normal; width: 100%; padding: 10px 12px; font-size: 0.85rem;';
        } else {
            btnEliminar.style.cssText = 'white-space: nowrap;';
        }
        btnEliminar.textContent = '🗑️ Eliminar';
        btnEliminar.onclick = function () {
            eliminarEvaluacionPorIdAdmin(evalData.id);
        };

        botonesDiv.appendChild(btnDescargar);
        botonesDiv.appendChild(btnEliminar);

        div.appendChild(infoDiv);
        div.appendChild(botonesDiv);
        container.appendChild(div);
    });
}

// Eliminar evaluación
async function eliminarProveedorLocal(proveedor) {
    if (!confirm(`¿Estás seguro de que deseas eliminar al proveedor "${proveedor}"?`)) {
        return;
    }

    delete configuracion.proveedores[proveedor];
    await guardarConfiguracion();
    inicializarProveedores();
}

// Eliminar evaluación
async function eliminarEvaluacionPorIdAdmin(id) {
    if (!confirm('¿Está seguro de que desea eliminar esta evaluación?')) {
        return;
    }

    try {
        const success = await eliminarEvaluacion(id);
        if (success) {
            // Recargar evaluaciones primero
            todasEvaluacionesAdmin = await cargarEvaluaciones();

            // Recargar la vista de evaluaciones guardadas
            const filtroAnio = document.getElementById('filtroAnio');
            if (filtroAnio) {
                if (filtroAnio.value) {
                    mostrarEvaluacionesPorAnio(parseInt(filtroAnio.value), todasEvaluacionesAdmin);
                } else {
                    await mostrarEvaluacionesAdmin();
                }
            }

            // También actualizar la sección de PDFs
            const filtroAnioPDF = document.getElementById('filtroAnioPDF');
            if (filtroAnioPDF && typeof mostrarPDFsAdmin === 'function') {
                if (filtroAnioPDF.value) {
                    if (typeof mostrarPDFsPorAnio === 'function') {
                        mostrarPDFsPorAnio(parseInt(filtroAnioPDF.value), todasEvaluacionesAdmin);
                    }
                } else {
                    await mostrarPDFsAdmin();
                }
            }

            alert('✅ Evaluación eliminada exitosamente.');
        } else {
            alert('❌ Error al eliminar la evaluación.');
        }
    } catch (error) {
        console.error('Error al eliminar evaluación:', error);
        alert('❌ Error al eliminar la evaluación.');
    }
}

// Descargar Excel total
async function descargarExcelAdmin() {
    const evaluaciones = await cargarEvaluaciones();

    if (evaluaciones.length === 0) {
        alert('No hay evaluaciones guardadas para descargar.');
        return;
    }

    // Ordenar: primero por proveedor, luego por fecha (más reciente primero)
    evaluaciones.sort((a, b) => {
        if (a.proveedor !== b.proveedor) {
            return a.proveedor.localeCompare(b.proveedor);
        }
        // Ordenar por created_at (fecha de guardado) - más reciente primero
        const fechaA = new Date(a.createdAt || a.created_at || a.fecha || 0);
        const fechaB = new Date(b.createdAt || b.created_at || b.fecha || 0);
        return fechaB - fechaA;
    });

    crearYDescargarExcelAdmin(evaluaciones, 'Todas las Evaluaciones');
}

// Descargar Excel por año
async function descargarExcelPorAnioAdmin(anio) {
    const evaluaciones = await cargarEvaluaciones();
    const evaluacionesAnio = evaluaciones.filter(e => {
        const anioEval = e.anio || new Date(e.fecha || Date.now()).getFullYear();
        return anioEval === anio;
    });

    if (evaluacionesAnio.length === 0) {
        alert(`No hay evaluaciones para el año ${anio}.`);
        return;
    }

    // Ordenar por evaluador, luego por proveedor
    evaluacionesAnio.sort((a, b) => {
        if (a.evaluador !== b.evaluador) {
            return a.evaluador.localeCompare(b.evaluador);
        }
        return a.proveedor.localeCompare(b.proveedor);
    });

    crearYDescargarExcelAdmin(evaluacionesAnio, `Evaluaciones_${anio}`);
}

// Descargar Excel por proveedor
async function descargarExcelPorProveedorAdmin(nombreProveedor) {
    const evaluaciones = await cargarEvaluaciones();
    const evaluacionesProveedor = evaluaciones.filter(e => e.proveedor === nombreProveedor);

    if (evaluacionesProveedor.length === 0) {
        alert(`No hay evaluaciones para el proveedor ${nombreProveedor}.`);
        return;
    }

    // Ordenar por año (más reciente primero), luego por fecha
    evaluacionesProveedor.sort((a, b) => {
        const anioA = a.anio || new Date(a.fecha || Date.now()).getFullYear();
        const anioB = b.anio || new Date(b.fecha || Date.now()).getFullYear();
        if (anioA !== anioB) {
            return anioB - anioA;
        }
        // Ordenar por created_at (fecha de guardado) - más reciente primero
        const fechaA = new Date(a.createdAt || a.created_at || a.fecha || 0);
        const fechaB = new Date(b.createdAt || b.created_at || b.fecha || 0);
        return fechaB - fechaA;
    });

    crearYDescargarExcelAdmin(evaluacionesProveedor, nombreProveedor);
}

// Descargar evaluación individual
async function descargarEvaluacionIndividualAdmin(evaluacion) {
    const evaluador = evaluacion.evaluador || 'SinEvaluador';
    const proveedor = evaluacion.proveedor || 'SinProveedor';
    const anio = evaluacion.anio || new Date(evaluacion.fecha || Date.now()).getFullYear();
    const nombreArchivo = `Evaluacion_${evaluador.replace(/\s+/g, '_')}_${proveedor.replace(/\s+/g, '_')}_${anio}.xlsx`;

    crearYDescargarExcelAdmin([evaluacion], nombreArchivo.replace('.xlsx', ''));
}

// Crear y descargar Excel
function crearYDescargarExcelAdmin(evaluaciones, titulo) {
    // Preparar datos para Excel
    const datosExcel = [];

    evaluaciones.forEach(itemEvaluacion => {
        // Debug data
        console.log('Procesando para Excel:', itemEvaluacion);

        // Validar que sea un objeto real y no una función (como eval) ni null
        if (!itemEvaluacion || typeof itemEvaluacion !== 'object') {
            console.error('[Excel] Error crítico: El ítem en la lista no es un objeto válido. Es:', typeof itemEvaluacion, itemEvaluacion);
            return;
        }

        // Usar las propiedades mapeadas por cargarEvaluaciones (supabase-service.js)

        const tipo = itemEvaluacion.tipo || itemEvaluacion.tipo_proveedor || 'No especificado';

        // FIX: Usar configuracion.items... en lugar de variables globales no definidas
        const items = tipo === 'PRODUCTO' ? configuracion.itemsProducto : configuracion.itemsServicio;

        // La fecha viene mapeada como 'fecha' o 'fechaEvaluacion'
        let fechaStr = itemEvaluacion.fecha || itemEvaluacion.fechaEvaluacion || '';
        if (fechaStr && fechaStr.includes('T')) fechaStr = fechaStr.split('T')[0];

        const evaluador = itemEvaluacion.evaluador || 'No especificado';
        const proveedor = itemEvaluacion.proveedor || 'No especificado';
        const correo = itemEvaluacion.correoProveedor || itemEvaluacion.correo_proveedor || 'No especificado';
        const resultado = parseFloat(itemEvaluacion.resultadoFinal !== undefined ? itemEvaluacion.resultadoFinal : (itemEvaluacion.resultado_final || 0));
        const anio = itemEvaluacion.anio || new Date().getFullYear();

        const fila = {
            'Año': anio,
            'Fecha': fechaStr,
            'Evaluador': evaluador,
            'Proveedor': proveedor,
            'Correo Proveedor': correo,
            'Tipo': tipo,
            'Resultado Final (%)': resultado.toFixed(2)
        };

        // FIX: Iterar sobre los ítems de la configuración (igual que PDF) para asegurar columnas consistentes
        // Crear mapa de respuestas para búsqueda rápida
        const respuestasMap = {};
        const respuestas = itemEvaluacion.respuestas || [];

        // Debug
        console.log(`[Excel] Evaluacion ${itemEvaluacion.id}: Tipo=${tipo}, ItemsConfig=${items ? items.length : 0}, Respuestas=${Array.isArray(respuestas) ? respuestas.length : Object.keys(respuestas || {}).length}`);

        if (Array.isArray(respuestas)) {
            respuestas.forEach(r => respuestasMap[r.item] = r.valor);
        } else if (typeof respuestas === 'object' && respuestas !== null) {
            Object.assign(respuestasMap, respuestas);
        }

        // Determinar qué lista de items usar
        // COPIA de los items actuales para no modificar la referencia global
        let itemsParaExcel = items ? [...items] : [];

        // FIX: Agregar items históricos (que ya no están en la config actual pero sí tienen respuesta)
        // 1. Obtener nombres de items actuales
        const nombresItemsActuales = new Set(itemsParaExcel.map(i => i.nombre));

        // 2. Buscar en las respuestas llaves que no estén en items actuales
        Object.keys(respuestasMap).forEach(key => {
            if (!nombresItemsActuales.has(key)) {
                // Es un ítem histórico! Lo agregamos para que salga en el Excel
                console.log(`[Excel] Encontrado ítem histórico: "${key}" en evaluación ${itemEvaluacion.id}`);
                itemsParaExcel.push({
                    nombre: key,
                    ponderacion: 0,
                    esHistorico: true
                });
                nombresItemsActuales.add(key); // Evitar duplicados si la lógica se repite
            }
        });

        // Fallback: Si después de todo no hay items (ni config ni históricos), usar las llaves
        if (itemsParaExcel.length === 0) {
            console.warn('[Excel] Alerta: No hay items de configuración ni históricos. Usando llaves de respuestas completas.');
            itemsParaExcel = Object.keys(respuestasMap).map(key => ({ nombre: key, ponderacion: 0 }));
        }

        // Iterar items para llenar columnas
        if (itemsParaExcel && Array.isArray(itemsParaExcel)) {
            itemsParaExcel.forEach(item => {
                // Obtener valor del mapa (usando el nombre del ítem como clave)
                const val = respuestasMap[item.nombre];

                // Clave de columna incluye ponderación para claridad
                // Si es histórico, intentar usar su ponderacion guardada si existe
                let colName = item.nombre;

                // Buscar si tenemos ponderacion guardada en la respuesta
                // Necesitamos el objeto completo de respuesta, no solo el valor
                const respObj = (itemEvaluacion.respuestas || []).find(r => r.item === item.nombre);
                const ponderacionGuardada = respObj ? respObj.ponderacion : null;

                if (ponderacionGuardada !== undefined && ponderacionGuardada !== null) {
                    // Yuli: Usar ponderacion histórica si existe
                    colName = `${item.nombre} (${ponderacionGuardada}%)`;
                } else if (item.esHistorico) {
                    // Fallback para datos muy viejos sin ponderacion guardada
                    colName = `${item.nombre} (Histórico)`;
                } else if (item.ponderacion > 0) {
                    // Item actual normal
                    colName = `${item.nombre} (${item.ponderacion}%)`;
                }

                // Escribir valor. Si existe, añadir %.
                if (val !== undefined && val !== null) {
                    fila[colName] = val + '%';
                } else {
                    // Si es histórico y no tiene valor es raro (porque lo sacamos de las respuestas), 
                    // pero si es un item nuevo de la config que esta evaluación vieja no respondió, queda vacío.
                    fila[colName] = '';
                }
            });
        }

        datosExcel.push(fila);
    });

    // Validar si hay datos para exportar
    if (datosExcel.length === 0) {
        console.error('[Excel] No se generaron filas de datos válidas (posiblemente filtro de seguridad activado)');
        alert('Error: No se pudieron generar datos para el Excel. Consulte la consola.');
        return;
    }

    // Crear libro de trabajo
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(datosExcel);

    // Ajustar ancho de columnas
    const colWidths = [];
    const headers = Object.keys(datosExcel[0] || {});
    headers.forEach(header => {
        colWidths.push({ wch: Math.max(header.length, 20) });
    });
    ws['!cols'] = colWidths;

    // Agregar hoja al libro
    XLSX.utils.book_append_sheet(wb, ws, 'Evaluaciones');

    // Generar nombre de archivo
    const fecha = new Date().toISOString().split('T')[0];
    const nombreArchivo = titulo === 'Todas las Evaluaciones'
        ? `Evaluaciones_TOTAL_${fecha}.xlsx`
        : `Evaluacion_${titulo.replace(/\s+/g, '_')}_${fecha}.xlsx`;

    // Descargar archivo
    XLSX.writeFile(wb, nombreArchivo);

    alert(`Se descargaron ${evaluaciones.length} evaluación(es) en Excel.`);
}

// Función para validar fechas de la encuesta
function validarFechasEncuesta() {
    const mensajeDiv = document.getElementById('mensajeFechas');
    const anioInput = document.getElementById('anioEncuesta');
    const fechaInicioInput = document.getElementById('fechaInicioEncuesta');
    const horaInicioInput = document.getElementById('horaInicioEncuesta');
    const fechaFinInput = document.getElementById('fechaFinEncuesta');
    const horaFinInput = document.getElementById('horaFinEncuesta');

    if (!mensajeDiv || !anioInput) return;

    let errores = [];
    let advertencias = [];

    const anio = parseInt(anioInput.value);
    const ahora = new Date(); // Usar fecha y hora actuales
    const anioActual = ahora.getFullYear();

    // Validar año
    if (!anio || anio < 2020 || anio > 2100) {
        errores.push('El año debe estar entre 2020 y 2100');
    }

    // Validar que el año no sea anterior al actual
    if (anio && anio < anioActual) {
        errores.push(`El año no puede ser anterior a ${anioActual}`);
    }

    // Validar fecha de inicio
    if (fechaInicioInput && fechaInicioInput.value) {
        // Crear fecha desde el string de fecha (YYYY-MM-DD)
        const fechaStr = fechaInicioInput.value;
        const [anioFecha, mesFecha, diaFecha] = fechaStr.split('-').map(Number);
        let fechaInicio = new Date(anioFecha, mesFecha - 1, diaFecha);
        const anioInicio = fechaInicio.getFullYear();

        // Agregar hora si está especificada
        if (horaInicioInput && horaInicioInput.value) {
            const [horas, minutos] = horaInicioInput.value.split(':').map(Number);
            fechaInicio.setHours(horas, minutos, 0, 0);
        } else {
            fechaInicio.setHours(0, 0, 0, 0);
        }

        // No permitir fechas/horas hacia atrás (debe ser ahora o futura)
        // Comparar solo si la fecha es del año actual o anterior
        const anioActual = ahora.getFullYear();
        if (anioInicio === anioActual) {
            // Solo validar si es del mismo año
            if (fechaInicio < ahora) {
                errores.push('La fecha y hora de inicio no pueden ser anteriores a ahora');
            }
        }

        // Validar que corresponda al año de la encuesta
        if (anio && anioInicio !== anio) {
            errores.push(`La fecha de inicio debe corresponder al año ${anio}`);
        }
    }

    // Validar fecha de fin
    if (fechaFinInput && fechaFinInput.value) {
        // Crear fecha desde el string de fecha (YYYY-MM-DD)
        const fechaStr = fechaFinInput.value;
        const [anioFecha, mesFecha, diaFecha] = fechaStr.split('-').map(Number);
        let fechaFin = new Date(anioFecha, mesFecha - 1, diaFecha);
        const anioFin = fechaFin.getFullYear();

        // Agregar hora si está especificada
        if (horaFinInput && horaFinInput.value) {
            const [horas, minutos] = horaFinInput.value.split(':').map(Number);
            fechaFin.setHours(horas, minutos, 0, 0);
        } else {
            // Si no hay hora, usar fin del día (23:59:59)
            fechaFin.setHours(23, 59, 59, 999);
        }

        // No permitir fechas/horas hacia atrás (debe ser ahora o futura)
        // Comparar solo si la fecha es del año actual o anterior
        const anioActual = ahora.getFullYear();
        if (anioFin === anioActual) {
            // Solo validar si es del mismo año
            if (fechaFin < ahora) {
                errores.push('La fecha y hora de fin no pueden ser anteriores a ahora');
            }
        }

        // Validar que corresponda al año de la encuesta
        if (anio && anioFin !== anio) {
            errores.push(`La fecha de fin debe corresponder al año ${anio}`);
        }

        // Validar que fecha fin >= fecha inicio (incluyendo hora)
        if (fechaInicioInput && fechaInicioInput.value) {
            // Crear fecha de inicio con hora (usando la misma lógica que arriba)
            const fechaInicioStr = fechaInicioInput.value;
            const [anioInicio, mesInicio, diaInicio] = fechaInicioStr.split('-').map(Number);
            let fechaInicioCompleta = new Date(anioInicio, mesInicio - 1, diaInicio);

            // Agregar hora de inicio si está especificada
            if (horaInicioInput && horaInicioInput.value) {
                const [horasInicio, minutosInicio] = horaInicioInput.value.split(':').map(Number);
                fechaInicioCompleta.setHours(horasInicio, minutosInicio, 0, 0);
            } else {
                fechaInicioCompleta.setHours(0, 0, 0, 0);
            }

            // Comparar fecha+hora completa
            if (fechaFin < fechaInicioCompleta) {
                errores.push('La fecha y hora de fin deben ser posteriores o iguales a la fecha y hora de inicio');
            } else if (fechaFin.getTime() === fechaInicioCompleta.getTime()) {
                // Permitir que sean iguales (mismo día y hora)
                // No es un error, pero podría ser una advertencia si se desea
            }
        }
    }

    // Mostrar mensajes
    if (errores.length > 0) {
        mensajeDiv.style.display = 'block';
        mensajeDiv.style.backgroundColor = '#fee';
        mensajeDiv.style.color = '#c33';
        mensajeDiv.style.border = '1px solid #fcc';
        mensajeDiv.innerHTML = '<strong>⚠️ Errores:</strong><ul style="margin: 5px 0; padding-left: 20px;">' +
            errores.map(e => `<li>${e}</li>`).join('') + '</ul>';
    } else if (advertencias.length > 0) {
        mensajeDiv.style.display = 'block';
        mensajeDiv.style.backgroundColor = '#fff3cd';
        mensajeDiv.style.color = '#856404';
        mensajeDiv.style.border = '1px solid #ffc107';
        mensajeDiv.innerHTML = '<strong>ℹ️ Advertencias:</strong><ul style="margin: 5px 0; padding-left: 20px;">' +
            advertencias.map(a => `<li>${a}</li>`).join('') + '</ul>';
    } else {
        mensajeDiv.style.display = 'none';
    }
}

async function guardarGeneral() {
    const btn = document.getElementById('guardarGeneralBtn');
    if (!btn) return;
    const textoOriginal = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ Guardando...';
    btn.style.opacity = '0.7';

    try {
        // Validar fechas antes de guardar
        validarFechasEncuesta();
        const mensajeDiv = document.getElementById('mensajeFechas');
        if (mensajeDiv && mensajeDiv.style.display === 'block' && mensajeDiv.style.backgroundColor === '#fee') {
            if (!confirm('⚠️ Hay errores en la configuración de fechas. ¿Desea guardar de todas formas?')) {
                btn.disabled = false;
                btn.textContent = textoOriginal;
                btn.style.opacity = '1';
                return;
            }
        }

        // Recolectar datos generales
        configuracion.titulo = document.getElementById('tituloPrincipal').value.trim() || configuracionDefault.titulo;
        configuracion.descripcion = document.getElementById('descripcionEvaluacion').value.trim() || configuracionDefault.descripcion;
        const domObjetivo = document.getElementById('objetivoEvaluacion');
        configuracion.objetivo = domObjetivo ? domObjetivo.value.trim() : '';

        const anioInput = document.getElementById('anioEncuesta');
        if (anioInput) {
            configuracion.anioEncuesta = parseInt(anioInput.value) || new Date().getFullYear();
        }

        const fechaInicioInput = document.getElementById('fechaInicioEncuesta');
        const horaInicioInput = document.getElementById('horaInicioEncuesta');
        if (fechaInicioInput && fechaInicioInput.value) {
            const [anio, mes, dia] = fechaInicioInput.value.split('-').map(Number);
            let horas = 0, minutos = 0;
            if (horaInicioInput && horaInicioInput.value) {
                [horas, minutos] = horaInicioInput.value.split(':').map(Number);
            }
            configuracion.fechaInicioEncuesta = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}T${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}:00`;
        } else {
            configuracion.fechaInicioEncuesta = null;
        }

        const fechaFinInput = document.getElementById('fechaFinEncuesta');
        const horaFinInput = document.getElementById('horaFinEncuesta');
        if (fechaFinInput && fechaFinInput.value) {
            const [anio, mes, dia] = fechaFinInput.value.split('-').map(Number);
            let horas = 23, minutos = 59;
            if (horaFinInput && horaFinInput.value) {
                [horas, minutos] = horaFinInput.value.split(':').map(Number);
            }
            configuracion.fechaFinEncuesta = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}T${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}:00`;
        } else {
            configuracion.fechaFinEncuesta = null;
        }

        const zonaHorariaInput = document.getElementById('zonaHorariaEncuesta');
        if (zonaHorariaInput) {
            configuracion.zonaHorariaEncuesta = zonaHorariaInput.value || 'America/Santiago';
        }

        const minutosSesionInput = document.getElementById('minutosSesion');
        if (minutosSesionInput) {
            let mins = parseInt(minutosSesionInput.value, 10);
            if (!Number.isFinite(mins) || mins < 1) mins = 10;
            if (mins > 240) mins = 240;
            configuracion.minutosSesion = mins;
            minutosSesionInput.value = mins;
        }

        // Guardar en la base de datos
        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Tiempo de espera agotado al conectar con el servidor (10s).')), 10000)
        );
        await Promise.race([guardarConfiguracion(), timeoutPromise]);

        btn.disabled = false;
        btn.textContent = '✅ Guardado';
        btn.style.opacity = '1';
        btn.style.backgroundColor = '#10b981';
        setTimeout(() => {
            btn.textContent = textoOriginal;
            btn.style.backgroundColor = '';
        }, 2000);
    } catch (error) {
        console.error('❌ Error al guardar configuración general:', error);
        btn.disabled = false;
        btn.textContent = '❌ Error al guardar';
        btn.style.opacity = '1';
        btn.style.backgroundColor = '#ef4444';
        setTimeout(() => {
            btn.textContent = textoOriginal;
            btn.style.backgroundColor = '';
        }, 3000);
        alert('❌ Error al guardar: ' + (error.message || 'Error desconocido'));
    }
}

async function guardarItemsProducto() {
    const btn = document.getElementById('guardarItemsProductoBtn');
    if (!btn) return;
    const textoOriginal = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ Guardando...';
    btn.style.opacity = '0.7';

    try {
        // Recolectar ítems
        const items = [];
        document.querySelectorAll('#itemsProductoContainer .item-editor').forEach(editor => {
            const nombre = editor.querySelector('.item-nombre').value.trim();
            const ponderacion = parseInt(editor.querySelector('.ponderacion-input').value) || 0;
            const adminEvaluated = editor.querySelector('.admin-evaluated-checkbox')?.checked || false;
            if (nombre) {
                items.push({ nombre, ponderacion, adminEvaluated });
            }
        });

        // Validar ponderaciones
        const suma = items.reduce((sum, item) => sum + item.ponderacion, 0);
        if (suma !== 100 && items.length > 0) {
            if (!confirm(`⚠️ Advertencia: Las ponderaciones de PRODUCTO suman ${suma}% (deberían sumar exactamente 100%). ¿Desea continuar de todas formas?`)) {
                btn.disabled = false;
                btn.textContent = textoOriginal;
                btn.style.opacity = '1';
                return;
            }
        }

        configuracion.itemsProducto = items;

        // Guardar
        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Tiempo de espera agotado al conectar con el servidor (10s).')), 10000)
        );
        await Promise.race([guardarConfiguracion(), timeoutPromise]);

        btn.disabled = false;
        btn.textContent = '✅ Guardado';
        btn.style.opacity = '1';
        btn.style.backgroundColor = '#10b981';
        setTimeout(() => {
            btn.textContent = textoOriginal;
            btn.style.backgroundColor = '';
        }, 2000);
    } catch (error) {
        console.error('❌ Error al guardar ítems de producto:', error);
        btn.disabled = false;
        btn.textContent = '❌ Error al guardar';
        btn.style.opacity = '1';
        btn.style.backgroundColor = '#ef4444';
        setTimeout(() => {
            btn.textContent = textoOriginal;
            btn.style.backgroundColor = '';
        }, 3000);
        alert('❌ Error al guardar: ' + (error.message || 'Error desconocido'));
    }
}

async function guardarItemsServicio() {
    const btn = document.getElementById('guardarItemsServicioBtn');
    if (!btn) return;
    const textoOriginal = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ Guardando...';
    btn.style.opacity = '0.7';

    try {
        // Recolectar ítems
        const items = [];
        document.querySelectorAll('#itemsServicioContainer .item-editor').forEach(editor => {
            const nombre = editor.querySelector('.item-nombre').value.trim();
            const ponderacion = parseInt(editor.querySelector('.ponderacion-input').value) || 0;
            const adminEvaluated = editor.querySelector('.admin-evaluated-checkbox')?.checked || false;
            if (nombre) {
                items.push({ nombre, ponderacion, adminEvaluated });
            }
        });

        // Validar ponderaciones
        const suma = items.reduce((sum, item) => sum + item.ponderacion, 0);
        if (suma !== 100 && items.length > 0) {
            if (!confirm(`⚠️ Advertencia: Las ponderaciones de SERVICIO suman ${suma}% (deberían sumar exactamente 100%). ¿Desea continuar de todas formas?`)) {
                btn.disabled = false;
                btn.textContent = textoOriginal;
                btn.style.opacity = '1';
                return;
            }
        }

        configuracion.itemsServicio = items;

        // Guardar
        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Tiempo de espera agotado al conectar con el servidor (10s).')), 10000)
        );
        await Promise.race([guardarConfiguracion(), timeoutPromise]);

        btn.disabled = false;
        btn.textContent = '✅ Guardado';
        btn.style.opacity = '1';
        btn.style.backgroundColor = '#10b981';
        setTimeout(() => {
            btn.textContent = textoOriginal;
            btn.style.backgroundColor = '';
        }, 2000);
    } catch (error) {
        console.error('❌ Error al guardar ítems de servicio:', error);
        btn.disabled = false;
        btn.textContent = '❌ Error al guardar';
        btn.style.opacity = '1';
        btn.style.backgroundColor = '#ef4444';
        setTimeout(() => {
            btn.textContent = textoOriginal;
            btn.style.backgroundColor = '';
        }, 3000);
        alert('❌ Error al guardar: ' + (error.message || 'Error desconocido'));
    }
}

async function guardarAsignacionesLocal() {
    const btn = document.getElementById('guardarAsignacionesBtn');
    if (!btn) return;
    const textoOriginal = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ Guardando...';
    btn.style.opacity = '0.7';

    try {
        if (!configuracion.asignacionProveedores) {
            configuracion.asignacionProveedores = {};
        }
        const anio = getAnioAsignacionActivo();
        const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Tiempo de espera agotado al conectar con el servidor (10s).')), 10000)
        );
        await Promise.race([
            guardarAsignaciones(configuracion.asignacionProveedores, anio),
            timeoutPromise
        ]);

        btn.disabled = false;
        btn.textContent = `✅ Guardado ${anio}`;
        btn.style.opacity = '1';
        btn.style.backgroundColor = '#10b981';
        setTimeout(() => {
            btn.textContent = textoOriginal;
            btn.style.backgroundColor = '';
        }, 2000);
    } catch (error) {
        console.error('❌ Error al guardar asignaciones:', error);
        btn.disabled = false;
        btn.textContent = '❌ Error al guardar';
        btn.style.opacity = '1';
        btn.style.backgroundColor = '#ef4444';
        setTimeout(() => {
            btn.textContent = textoOriginal;
            btn.style.backgroundColor = '';
        }, 3000);
        alert('❌ Error al guardar: ' + (error.message || 'Error desconocido'));
    }
}

async function guardarConfiguracionCompleta() {
    console.log('💾 Iniciando guardado de configuración completa...');

    // Mostrar indicador de carga
    const btnGuardar = document.getElementById('guardarConfigBtn') ||
        document.getElementById('guardarConfigBtnSidebar') ||
        document.getElementById('guardarTodoMobile');
    const textoOriginal = btnGuardar?.textContent || 'Guardar Todo';
    if (btnGuardar) {
        btnGuardar.disabled = true;
        btnGuardar.textContent = '⏳ Guardando...';
        btnGuardar.style.opacity = '0.7';
    }

    try {
        // Validar fechas antes de guardar
        validarFechasEncuesta();
        const mensajeDiv = document.getElementById('mensajeFechas');
        if (mensajeDiv && mensajeDiv.style.display === 'block' && mensajeDiv.style.backgroundColor === '#fee') {
            if (!confirm('⚠️ Hay errores en la configuración de fechas. ¿Desea guardar de todas formas?')) {
                if (btnGuardar) {
                    btnGuardar.disabled = false;
                    btnGuardar.textContent = textoOriginal;
                    btnGuardar.style.opacity = '1';
                }
                return;
            }
        }

        // Guardar información general

        // Guardar información general

        configuracion.titulo = document.getElementById('tituloPrincipal').value.trim() || configuracionDefault.titulo;
        configuracion.descripcion = document.getElementById('descripcionEvaluacion').value.trim() || configuracionDefault.descripcion;

        const domObjetivo = document.getElementById('objetivoEvaluacion');
        configuracion.objetivo = domObjetivo ? domObjetivo.value.trim() : '';

        // Guardar configuración de fechas
        const anioInput = document.getElementById('anioEncuesta');
        const fechaInicioInput = document.getElementById('fechaInicioEncuesta');
        const horaInicioInput = document.getElementById('horaInicioEncuesta');
        const fechaFinInput = document.getElementById('fechaFinEncuesta');
        const horaFinInput = document.getElementById('horaFinEncuesta');
        const zonaHorariaInput = document.getElementById('zonaHorariaEncuesta');

        console.log('🔍 Verificando inputs de fecha:', {
            anioInput: !!anioInput,
            fechaInicioInput: !!fechaInicioInput,
            fechaInicioValue: fechaInicioInput?.value,
            horaInicioInput: !!horaInicioInput,
            horaInicioValue: horaInicioInput?.value,
            fechaFinInput: !!fechaFinInput,
            fechaFinValue: fechaFinInput?.value,
            horaFinInput: !!horaFinInput,
            horaFinValue: horaFinInput?.value,
            zonaHorariaInput: !!zonaHorariaInput
        });

        if (anioInput) {
            configuracion.anioEncuesta = parseInt(anioInput.value) || new Date().getFullYear();
        }

        // Combinar fecha y hora de inicio
        if (fechaInicioInput && fechaInicioInput.value) {
            // Parsear la fecha manualmente para evitar problemas de zona horaria
            const fechaStr = fechaInicioInput.value; // Formato: YYYY-MM-DD
            const [anio, mes, dia] = fechaStr.split('-').map(Number);

            console.log('📅 Procesando fecha inicio:', { fechaStr, anio, mes, dia });

            // Obtener horas y minutos
            let horas = 0;
            let minutos = 0;
            if (horaInicioInput && horaInicioInput.value) {
                [horas, minutos] = horaInicioInput.value.split(':').map(Number);
                console.log('📅 Hora inicio agregada:', { horas, minutos });
            }

            // Crear fecha directamente en UTC para evitar problemas de zona horaria
            // Formato: YYYY-MM-DDTHH:MM:SS (sin Z, para que Supabase lo interprete como local)
            const fechaInicioISO = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}T${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}:00`;
            configuracion.fechaInicioEncuesta = fechaInicioISO;
            console.log('📅 Fecha inicio formateada para BD:', configuracion.fechaInicioEncuesta);
        } else {
            configuracion.fechaInicioEncuesta = null;
            console.log('⚠️ No hay fecha de inicio configurada');
        }

        // Combinar fecha y hora de fin
        if (fechaFinInput && fechaFinInput.value) {
            // Parsear la fecha manualmente para evitar problemas de zona horaria
            const fechaStr = fechaFinInput.value; // Formato: YYYY-MM-DD
            const [anio, mes, dia] = fechaStr.split('-').map(Number);

            console.log('📅 Procesando fecha fin:', { fechaStr, anio, mes, dia });

            // Obtener horas y minutos
            let horas = 23;
            let minutos = 59;
            if (horaFinInput && horaFinInput.value) {
                [horas, minutos] = horaFinInput.value.split(':').map(Number);
                console.log('📅 Hora fin agregada:', { horas, minutos });
            }

            // Crear fecha directamente en formato ISO sin zona horaria
            // Formato: YYYY-MM-DDTHH:MM:SS (sin Z, para que Supabase lo interprete como local)
            const fechaFinISO = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}T${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}:00`;
            configuracion.fechaFinEncuesta = fechaFinISO;
            console.log('📅 Fecha fin formateada para BD:', configuracion.fechaFinEncuesta);
        } else {
            configuracion.fechaFinEncuesta = null;
            console.log('⚠️ No hay fecha de fin configurada');
        }

        // Guardar zona horaria
        if (zonaHorariaInput) {
            configuracion.zonaHorariaEncuesta = zonaHorariaInput.value || 'America/Santiago';
        }

        const minutosSesionInput = document.getElementById('minutosSesion');
        if (minutosSesionInput) {
            let mins = parseInt(minutosSesionInput.value, 10);
            if (!Number.isFinite(mins) || mins < 1) mins = 10;
            if (mins > 240) mins = 240;
            configuracion.minutosSesion = mins;
            minutosSesionInput.value = mins;
        }

        // Guardar ítems de PRODUCTO
        configuracion.itemsProducto = [];
        document.querySelectorAll('#itemsProductoContainer .item-editor').forEach(editor => {
            const nombre = editor.querySelector('.item-nombre').value.trim();
            const ponderacion = parseInt(editor.querySelector('.ponderacion-input').value) || 0;
            // Capturar la propiedad adminEvaluated del checkbox
            const adminEvaluated = editor.querySelector('.admin-evaluated-checkbox')?.checked || false;

            if (nombre) {
                configuracion.itemsProducto.push({ nombre, ponderacion, adminEvaluated });
            }
        });

        // Guardar ítems de SERVICIO
        configuracion.itemsServicio = [];
        document.querySelectorAll('#itemsServicioContainer .item-editor').forEach(editor => {
            const nombre = editor.querySelector('.item-nombre').value.trim();
            const ponderacion = parseInt(editor.querySelector('.ponderacion-input').value) || 0;
            // Capturar la propiedad adminEvaluated del checkbox
            const adminEvaluated = editor.querySelector('.admin-evaluated-checkbox')?.checked || false;

            if (nombre) {
                configuracion.itemsServicio.push({ nombre, ponderacion, adminEvaluated });
            }
        });

        // Guardar asignaciones de proveedores
        if (!configuracion.asignacionProveedores) {
            configuracion.asignacionProveedores = {};
        }

        // Recopilar todas las asignaciones desde los selects
        document.querySelectorAll('select[id^="asignacion_"]').forEach(select => {
            const evaluador = select.dataset.evaluador;
            const tipo = select.dataset.tipo;

            if (!configuracion.asignacionProveedores[evaluador]) {
                configuracion.asignacionProveedores[evaluador] = { PRODUCTO: [], SERVICIO: [] };
            }

            // Obtener proveedores seleccionados
            const seleccionados = Array.from(select.selectedOptions).map(opt => opt.value);
            configuracion.asignacionProveedores[evaluador][tipo] = seleccionados;
        });

        // Validar que las ponderaciones sumen 100%
        const sumaProducto = configuracion.itemsProducto.reduce((sum, item) => sum + item.ponderacion, 0);
        const sumaServicio = configuracion.itemsServicio.reduce((sum, item) => sum + item.ponderacion, 0);

        if (sumaProducto !== 100 && configuracion.itemsProducto.length > 0) {
            alert(`⚠️ Advertencia: Las ponderaciones de PRODUCTO suman ${sumaProducto}% (deberían sumar 100%)`);
        }

        if (sumaServicio !== 100 && configuracion.itemsServicio.length > 0) {
            alert(`⚠️ Advertencia: Las ponderaciones de SERVICIO suman ${sumaServicio}% (deberían sumar 100%)`);
        }

        // Log antes de guardar para verificar que las fechas estén en configuracion
        console.log('💾 Configuración completa antes de guardar:', {
            anioEncuesta: configuracion.anioEncuesta,
            fechaInicioEncuesta: configuracion.fechaInicioEncuesta,
            fechaFinEncuesta: configuracion.fechaFinEncuesta,
            zonaHorariaEncuesta: configuracion.zonaHorariaEncuesta,
            minutosSesion: configuracion.minutosSesion
        });

        // Establecer un límite de tiempo de 10 segundos para evitar que la UI quede congelada si Supabase no responde
        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Tiempo de espera agotado al conectar con el servidor (10s). Intente de nuevo.')), 10000)
        );
        
        await Promise.race([guardarConfiguracion(), timeoutPromise]);
        console.error('✅ Guardado completado exitosamente en base de datos');

        // Mostrar feedback visual de éxito
        if (btnGuardar) {
            btnGuardar.disabled = false;
            btnGuardar.textContent = '✅ Guardado';
            btnGuardar.style.opacity = '1';
            btnGuardar.style.backgroundColor = '#10b981';
            setTimeout(() => {
                btnGuardar.textContent = textoOriginal;
                btnGuardar.style.backgroundColor = '';
            }, 2000);
        }
    } catch (error) {
        console.error('❌ Error al guardar:', error);
        if (btnGuardar) {
            btnGuardar.disabled = false;
            btnGuardar.textContent = '❌ Error al guardar';
            btnGuardar.style.opacity = '1';
            btnGuardar.style.backgroundColor = '#ef4444';
            setTimeout(() => {
                btnGuardar.textContent = textoOriginal;
                btnGuardar.style.backgroundColor = '';
            }, 3000);
        }
        alert('❌ Error al guardar: ' + (error.message || 'Error desconocido'));
    }
}

// Función para abrir el modal de evaluación administrativa
async function abrirEvaluacionAdmin(proveedor, tipo) {
    const modalId = 'modalEvaluacionAdmin';
    let modal = document.getElementById(modalId);

    // Crear modal si no existe
    if (!modal) {
        modal = document.createElement('div');
        modal.id = modalId;
        modal.className = 'modal';
        modal.style.display = 'none';
        modal.style.position = 'fixed';
        modal.style.zIndex = '1000';
        modal.style.left = '0';
        modal.style.top = '0';
        modal.style.width = '100%';
        modal.style.height = '100%';
        modal.style.overflow = 'auto';
        modal.style.backgroundColor = 'rgba(0,0,0,0.5)';

        const modalContent = document.createElement('div');
        modalContent.className = 'modal-content';
        modalContent.style.backgroundColor = '#fefefe';
        modalContent.style.margin = '10% auto';
        modalContent.style.padding = '20px';
        modalContent.style.border = '1px solid #888';
        modalContent.style.width = '80%';
        modalContent.style.maxWidth = '600px';
        modalContent.style.borderRadius = '8px';

        const closeBtn = document.createElement('span');
        closeBtn.className = 'close';
        closeBtn.innerHTML = '&times;';
        closeBtn.style.color = '#aaa';
        closeBtn.style.float = 'right';
        closeBtn.style.fontSize = '28px';
        closeBtn.style.fontWeight = 'bold';
        closeBtn.style.cursor = 'pointer';
        closeBtn.onclick = function () {
            modal.style.display = 'none';
        };

        const header = document.createElement('h2');
        header.id = 'evalAdminTitulo';
        header.style.marginTop = '0';

        const body = document.createElement('div');
        body.id = 'evalAdminBody';
        body.style.marginTop = '20px';

        const footer = document.createElement('div');
        footer.id = 'evalAdminFooter';
        footer.style.marginTop = '20px';
        footer.style.textAlign = 'right';
        footer.style.borderTop = '1px solid #eee';
        footer.style.paddingTop = '15px';

        const saveBtn = document.createElement('button');
        saveBtn.id = 'evalAdminSaveBtn';
        saveBtn.textContent = 'Guardar Evaluaciones';
        saveBtn.className = 'btn-save';
        saveBtn.style.padding = '10px 20px';
        saveBtn.style.backgroundColor = '#4CAF50';
        saveBtn.style.color = 'white';
        saveBtn.style.border = 'none';
        saveBtn.style.borderRadius = '4px';
        saveBtn.style.cursor = 'pointer';
        saveBtn.style.fontSize = '16px';

        footer.appendChild(saveBtn);
        modalContent.appendChild(closeBtn);
        modalContent.appendChild(header);
        modalContent.appendChild(body);
        modalContent.appendChild(footer); // Mover botón al footer
        modal.appendChild(modalContent);
        document.body.appendChild(modal);

        // Cerrar al hacer clic fuera
        window.addEventListener('click', function (event) {
            if (event.target == modal) {
                modal.style.display = 'none';
            }
        });
    }

    // Configurar modal
    const titulo = document.getElementById('evalAdminTitulo');
    const body = document.getElementById('evalAdminBody');
    const saveBtn = document.getElementById('evalAdminSaveBtn');

    titulo.textContent = `Evaluación Admin: ${proveedor}`;
    body.innerHTML = '<p>Cargando ítems...</p>';
    saveBtn.disabled = true;
    saveBtn.style.opacity = '0.7';

    // Mostrar modal
    modal.style.display = 'block';

    // Cargar datos
    try {
        const items = tipo === 'PRODUCTO' ? configuracion.itemsProducto : configuracion.itemsServicio;
        // Filtrar ítems que TIENEN la marca de adminEvaluated
        const itemsAdmin = items.filter(i => i.adminEvaluated);

        // Cargar evaluaciones previas
        const evaluacionesPrevias = await cargarEvaluacionesAdmin(proveedor);

        if (itemsAdmin.length === 0) {
            body.innerHTML = '<p style="color: #666; font-style: italic;">No hay ítems configurados para evaluación administrativa en la categoría ' + tipo + '.</p>';
            return;
        }

        body.innerHTML = '';
        const form = document.createElement('div');

        itemsAdmin.forEach((item, index) => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'admin-item-row';
            itemDiv.style.marginBottom = '20px';
            itemDiv.style.padding = '15px';
            itemDiv.style.backgroundColor = '#f9f9f9';
            itemDiv.style.borderRadius = '6px';

            const label = document.createElement('label');
            label.textContent = item.nombre;
            label.style.display = 'block';
            label.style.fontWeight = 'bold';
            label.style.marginBottom = '8px';
            label.style.color = '#333';

            const input = document.createElement('input');
            input.type = 'number';
            input.className = 'admin-eval-input';
            input.dataset.item = item.nombre;
            input.style.width = '100%';
            input.style.padding = '10px';
            input.style.border = '1px solid #ddd';
            input.style.borderRadius = '4px';
            input.style.fontSize = '14px';
            input.min = '0';
            input.max = '100';
            input.step = '0.01'; // Permitir decimales
            input.placeholder = 'Ingrese calificación (0-100)';

            // Set previous value if exists
            if (evaluacionesPrevias[item.nombre] !== undefined) {
                input.value = evaluacionesPrevias[item.nombre];
            }

            itemDiv.appendChild(label);
            itemDiv.appendChild(input);
            form.appendChild(itemDiv);
        });

        body.appendChild(form);
        saveBtn.disabled = false;
        saveBtn.style.opacity = '1';

        // Guardar cambios
        saveBtn.onclick = async function () {
            saveBtn.disabled = true;
            saveBtn.textContent = 'Guardando...';

            const inputs = form.querySelectorAll('.admin-eval-input');
            let successCount = 0;
            let errorCount = 0;

            for (const input of inputs) {
                const itemNombre = input.dataset.item;
                const valor = input.value;

                if (valor === '') {
                    // Si está vacío, intentamos eliminar la evaluación existente (reset)
                    const deleted = await eliminarEvaluacionAdmin(proveedor, itemNombre);
                    if (deleted) successCount++; // Contamos como éxito si se borró o no existía
                } else {
                    // Validar rango
                    const numVal = parseFloat(valor);
                    if (isNaN(numVal) || numVal < 0 || numVal > 100) {
                        alert(`El valor para "${itemNombre}" debe ser un número entre 0 y 100.`);
                        errorCount++;
                        continue; // Saltar este ítem
                    }

                    const saved = await guardarEvaluacionAdmin(proveedor, itemNombre, numVal); // Usar numVal
                    if (saved) successCount++;
                    else errorCount++;
                }
            }

            if (errorCount === 0) {
                alert('✅ Evaluaciones guardadas correctamente.');
                modal.style.display = 'none';
                // Recargar asignaciones para actualizar estado
                cargarAsignacionesDeAnio(getAnioAsignacionActivo());
            } else {
                alert(`⚠️ Se guardaron ${successCount} evaluaciones, pero hubo ${errorCount} errores.`);
                saveBtn.disabled = false;
                saveBtn.textContent = 'Guardar Evaluaciones';
            }
        };

    } catch (error) {
        console.error('Error cargando evaluación admin:', error);
        body.innerHTML = '<p class="error" style="color:red">Error al cargar datos. ' + error.message + '</p>';
    }
}



// Función para eliminar proveedor (llamada desde el botón)
async function eliminarProveedorLocal(nombre) {
    if (!confirm('¿Está seguro de eliminar el proveedor "' + nombre + '"?')) {
        return;
    }

    try {
        const resultado = await eliminarProveedor(nombre);
        if (resultado) {
            // Eliminar de la configuración local
            if (configuracion.proveedores && configuracion.proveedores[nombre]) {
                delete configuracion.proveedores[nombre];
            }

            // Recargar la lista
            await inicializarProveedores();
            alert('✅ Proveedor eliminado correctamente.');
        } else {
            alert('❌ Error al eliminar el proveedor. Verifique la consola.');
        }
    } catch (error) {
        console.error('Error al eliminar proveedor:', error);
        alert('❌ Error al eliminar el proveedor: ' + error.message);
    }
}
