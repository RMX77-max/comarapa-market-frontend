# Implementación del módulo de Préstamos — Comarapa Market

## Resultado y despliegue

Préstamos se gestiona en **Centro de operaciones → Préstamos** (la bandeja única de Servicios especiales), con **Solicitudes, Activos, Finanzas e Historial**. El solicitante sigue sus expedientes en **Perfil → Mi actividad → Solicitudes**. El chat privado de cada solicitud permanece vinculado al mismo expediente cuando se registra un préstamo.

**La formalización comercial está apagada por defecto.** El módulo registra hechos externos; no entrega ni recibe dinero, no conecta con entidades bancarias y no convierte garantías en mercancía. Antes de habilitar condiciones y formalización comercial, corresponde validar jurídicamente en Bolivia el producto y sus términos, incluido el tratamiento de la garantía y la retención documental. No se establecieron tasas o penalizaciones predeterminadas.

### Configuración de Laravel

| Variable | Predeterminado | Efecto |
|---|---|---|
| `PRESTAMOS_SOLICITUDES_HABILITADAS` | `true` | Permite recibir solicitudes nuevas; `false` conserva la revisión y las consultas. El backend permite recuperar el resultado de un alta idempotente anterior. |
| `PRESTAMOS_FORMALIZACION_HABILITADA` | `false` | Habilita crear y revisar condiciones, comunicarlas, registrar aceptación, recibir garantías para formalizar y registrar entrega externa. No bloquea la consulta ni el servicio de obligaciones ya existentes: pagos, devolución de garantías y ajustes autorizados. |
| `PRESTAMOS_DIAS_AVISO_VENCIMIENTO` | Sin valor | Con un entero de 0 a 365, `prestamos:avisar-vencimientos` notifica cuotas con saldo entre hoy y ese horizonte. Usa el scheduler existente a las 09:00 en `America/La_Paz`; una notificación por cuota y fecha de vencimiento. Sin configurar no emite avisos. |
| `PRESTAMOS_RETENCION_RECHAZADOS_DIAS` | `90` | Rango de diagnóstico del comando heredado `prestamos:depurar-rechazados`. Ahora cuenta y conserva registros; se retiró del scheduler. No establece una política jurídica de conservación. |

La bandera Quasar `PRESTAMOS_HABILITADOS` continúa restringiendo la **entrada de nuevas solicitudes** en Capacitor. Se mantuvo el enlace histórico `/solicitar-prestamo?solicitud=…` como redirección a actividad también en esa plataforma. Seguimiento, Mensajes y pantallas administrativas se rigen por los permisos existentes; la bandera web es de navegación, mientras que las variables Laravel gobiernan la disponibilidad de escritura de la API. No se publicó un cliente móvil. En el entorno de destino, los límites del proxy y de PHP deben permitir envíos `multipart` de hasta seis imágenes de 5 MiB, más dos constancias de hasta 6 MiB en formalización conjunta.

## Arquitectura y migraciones

| Pieza | Responsabilidad |
|---|---|
| `SolicitudPrestamo` | Solicitud existente, datos iniciales, fotos privadas, evaluación, decisión, versión de revisión y campos que el usuario puede corregir. Los documentos de evaluación son optativos y solo se solicitan en correcciones. |
| `Prestamo` | Uno como máximo por solicitud aprobada, identificado como `PR-{id}`. Conserva capital e interés convenidos, modalidad, garantía acordada, permisos de anticipo, aceptación y marcas de entrega/cancelación. Calcula sus saldos y estado sin editar un saldo persistido. |
| `CuotaPrestamo` | Una fila para pago único, dos o más para cuotas. Cada obligación tiene fecha contractual e importe separado de capital e interés. Las cuotas pueden ser distintas entre sí. |
| `GarantiaPrestamo` | Un bien físico por préstamo, con recepción, responsable, descripción, serie opcional, conservación, ubicación interna opcional y devolución. Fotos, responsables y constancias se vinculan a los eventos. La ubicación interna se omite en el seguimiento del solicitante. |
| `EventoPrestamo` | Historial del préstamo y fuente exclusiva de movimientos financieros. Guarda versión indirecta por secuencia, fecha del hecho, fecha de registro, autor, constancias y, cuando corresponda, importes firmados e imputaciones por cuota. La reversión apunta al pago original y no lo borra. |
| `Conversacion` | Vínculo único mediante `solicitud_prestamo_id`; la orden de venta, el comprador y el vendedor no son necesarios para este chat. Sigue usando `ConversacionPolicy`, `Mensaje` y `Notificacion`. Un expediente abierto impide archivar el chat administrativo. |
| `GestionPrestamos`, `ControladorPrestamos` | Orquestación de transacciones y permisos/proyecciones. Se reutilizan `ControladorServiciosEspeciales`, `AuditoriaAdministrativa`, Sanctum y el middleware administrativo. |

Migraciones sobre el repositorio backend:

- `2026_12_06_000001_crear_gestion_de_prestamos.php`: campos de revisión, vínculo de conversación y cuatro tablas nuevas. Relaja los dos campos de participantes comerciales de `conversaciones` para chats de préstamo; las conversaciones existentes conservan sus valores.
- `2026_12_06_000002_agregar_documentos_a_solicitudes_prestamos.php`: referencias privadas a documentos de evaluación. Los archivos se guardan en el disco `local`.

Ambas migraciones son aditivas y no formalizan solicitudes anteriores ni generan dinero o asientos a partir de datos históricos. Sus métodos `down` bloquean la retirada del esquema cuando hay datos nuevos que se perderían. Se verificaron en SQLite y PostgreSQL aislados. Para un entorno autorizado, desplegar primero el backend con las migraciones mediante `php artisan migrate` sobre la conexión prevista; después, publicar el frontend compatible. La formalización debe permanecer desactivada hasta su validación comercial.

## Flujo operativo y estados

1. **Solicitud `SP-{id}`.** El formulario precarga nombre/localidad; identifica objeto y descripción por separado; admite entre una y seis fotos privadas con previsualización y eliminación individual. La API conserva compatibilidad con altas anteriores que no incluían descripción separada. El UUID se conserva mientras la instancia del formulario existe; un fallo no vacía los datos. El éxito desmonta el formulario validado y enfoca la confirmación con un enlace al expediente.
2. **Evaluación privada.** Se puede revisar, responder sin cambiar estado, pedir aclaraciones o autorizar una lista concreta de correcciones (incluidos archivos cuando sea necesario), aprobar, rechazar y cerrar. Las aclaraciones y correcciones vuelven a `en_revision`. `Estado esperado` y `version_revision` protegen a los clientes actuales frente a acciones desfasadas. Los clientes históricos pueden enviar el estado/fecha anterior según el contrato existente. Una resolución registra responsable, respuesta, fecha y auditoría; no genera financiación.
3. **Condiciones.** Se registra el capital acordado aunque difiera del solicitado. Se guardan el interés total y las condiciones escritas. Si se indica porcentaje, también debe indicarse la base y la periodicidad, sin calcular capitalización. Registrar condiciones, comunicarlas y acreditar su aceptación son acciones distintas. El acceso del usuario a condiciones empieza al comunicarlas. La aceptación exige constancia.
4. **Formalización.** Registrar garantía física no mueve dinero. La entrega externa requiere aceptación, garantía en custodia, fecha real, método, constancia y capital exacto. En formalización conjunta se exigen dos confirmaciones explícitas y dos constancias: se generan dos eventos en una sola transacción y un solo movimiento de capital. Una corrección del acuerdo aceptado o con custodia existente requiere superadministración, motivo y constancia, y restablece comunicación/aceptación. No modifica la garantía ya recibida ni permite reescribir el capital después de la entrega.
5. **Servicio y cierre.** El préstamo pasa a `activo` o `vencido` al registrar dinero entregado. `pagado` significa saldo cero con garantía pendiente; `finalizado` requiere su devolución. `cancelado` se usa para acuerdos sin entrega y sin custodia pendiente, incluido el caso de resolución documentada de custodia sin desembolso por superadministración. Durante custodia normal se conserva la garantía como bien de terceros. La devolución no genera movimientos.
6. **Incidencias.** Superadministración puede reprogramar una cuota pendiente con constancia, sin cambiar su importe, y revertir un pago antes de devolver la garantía, con motivo y constancia. La reversión reabre el saldo cuando corresponde. No se permite borrar un movimiento, cambiar directamente el saldo, reapropiarse de la garantía ni reabrir un expediente ya finalizado mediante esas acciones.

```mermaid
flowchart LR
    S["Solicitud y chat privado"] --> R["Evaluación, aclaración o corrección"]
    R -->|Aprobada| C["Condiciones registradas"]
    R -->|Rechazada o cerrada| X["Historial de solicitud"]
    C --> A["Comunicadas → aceptación con constancia"]
    A --> G["Garantía en custodia"]
    G --> D["Entrega externa registrada"]
    D --> P["Activo o vencido según obligaciones"]
    P -->|Saldo cero| O["Pagado: garantía pendiente"]
    O -->|Registrar devolución física| F["Finalizado"]
    O -->|Reversión autorizada antes de restituir| P
```

## Control financiero independiente

- Los valores contractuales, imputaciones y movimientos se guardan y calculan en **centavos enteros**. Los comandos reciben cantidades decimales en bolivianos con hasta dos decimales. La UI formatea el resultado; el backend valida los importes.
- La suma de las cuotas debe igualar **por separado** el capital y el interés contractuales; el total a devolver es su suma. El interés se guarda explícitamente y no se deduce del porcentaje escrito. No se genera interés adicional por retraso.
- `capital pendiente = capital entregado − capital recuperado neto de reversiones`; `interés pendiente = interés acordado − interés recibido neto de reversiones`, desde la entrega. `Total por cobrar = capital pendiente + interés pendiente`. Antes de entregar el dinero, el calendario es contractual, pero no figura como cartera pendiente de cobro.
- La imputación por cuota y por componente es explícita. El importe debe ser positivo y coincidir con la suma de las imputaciones; se controla el saldo actual y se evita un sobrepago histórico al introducir fechas previas. Se admiten importes parciales y pagos anticipados si el acuerdo los permite. Cada obligación atrasada se calcula según su fecha y su saldo en `America/La_Paz`; la fecha de próximo vencimiento es la primera obligación aún pendiente desde hoy.
- La vista Finanzas calcula acumulados, obligaciones actuales y totales del periodo por separado. El **flujo neto del periodo con correcciones** es `capital recuperado + intereses recibidos − capital entregado`, con las reversiones en su fecha. Una reversión es una corrección del registro original, no una transferencia automática ni prueba de salida bancaria. Los filtros de concepto, préstamo, solicitante y método afinan la lista, no los indicadores del periodo. No se muestra dinero disponible ni se reconoce capital recuperado como ganancia.
- `dinero_entregado`, `pago_recibido` y `reversion_pago` son los únicos conceptos financieros de esta implementación, consultados en `eventos_prestamos`. `MovimientoCaja`, el endpoint de Caja y los indicadores de Caja del tablero no consultan estas tablas. Las garantías no crean `Producto`. No se escribe dinero desde Mensajes.
- `lockForUpdate`, versiones y claves de reintento protegen mutaciones concurrentes. Un reintento con la misma clave y los mismos datos devuelve el resultado persistido; si cambia el detalle, devuelve conflicto. Índices únicos impiden múltiples préstamos por solicitud, múltiples chats por solicitud, más de una garantía por préstamo y una segunda reversión del mismo pago. El proceso pone archivos nuevos bajo acceso privado y los retira si su transacción falla.

## Endpoints y permisos

Rutas relativas a `/api/v1`. Las nuevas operaciones comerciales usan confirmación explícita, `clave` UUID y versión vigente. Los recursos de consulta solo se devuelven a su dueño o al rol autorizado.

| Ruta | Acceso y finalidad |
|---|---|
| `POST/GET /solicitudes-prestamos` | Solicitante: alta y listado propio; alta con el control telefónico ya existente. |
| `GET /solicitudes-prestamos/{id}/{historial,contexto}` | Dueño o administración: historial y expediente. |
| `GET /solicitudes-prestamos/{id}/{imagenes,documentos}/{índice}` | Dueño o administración: archivos sin URL de almacenamiento pública. |
| `POST /solicitudes-prestamos/{id}/{aclaracion,correcciones}` | Dueño: aclaración o corrección de campos/archivos autorizados. |
| `POST /solicitudes-prestamos/{id}/conversacion` | Dueño o administración: abre o reutiliza el chat. Su mensaje y sus archivos siguen las APIs existentes. |
| `GET /prestamos/{id}` y `GET /prestamos/{id}/archivos/{evento}/{índice}` | Dueño con condiciones comunicadas (o acuerdo cancelado visible) o administración; se valida pertenencia del evento y proyección de archivos. |
| `GET /administracion/solicitudes-prestamos`, `PATCH /administracion/solicitudes-prestamos/{id}` | Administración: búsqueda y filtros paginados, revisión. |
| `POST /administracion/solicitudes-prestamos/{id}/condiciones` | Administración con bandera activa; superadministración para corregir acuerdo aceptado o con custodia. |
| `GET /administracion/prestamos`, `GET /administracion/prestamos/finanzas` | Administración: expedientes, custodia, historial y finanzas. |
| `POST /administracion/prestamos/{id}/eventos/{acción}` | Acciones: `comunicar`, `aceptar`, `recibir_garantia`, `entregar`, `formalizar`, `pagar`, `devolver_garantia`, `cancelar`, `revertir_pago`, `reprogramar`, `resolver_sin_desembolso`. Las tres últimas son exclusivas de superadministración. |

La UI y los avisos usan `/administracion/servicios?tab=prestamos&solicitud=…` y `/ordenes?tab=solicitudes&tipo=prestamos&prestamo=…` (o `solicitud=…` durante evaluación). Se reutiliza la campana y la cola push existente si está configurada.

## Sistema visual y uso en próximos módulos

- `src/css/app.scss` ofrece `--tam-titulo-pagina`, `--tam-titulo-dialogo`, `--tam-titulo-seccion`, `--tam-titulo-tarjeta`, `--tam-texto`, `--tam-texto-secundario`, `--tam-etiqueta`, `--tam-importe` y `--tam-estado`. Aplicar los tokens al nivel semántico correspondiente, con los colores del tema. No aplicar tamaños de página a un modal ni incorporar una regla global sobre todos los `<h1>` que altere vistas existentes.
- Usar `src/components/DialogoDetalleSolicitud.vue` como base de Quasar: montar con `v-if`, dar un `id-titulo` único, `titulo`, `referencia` opcional y `tamano="pequeno|mediano|grande"`. El slot `estado` es opcional, el contenido va en el slot principal y las acciones en `acciones`. Al guardar, `ocupado` conserva el diálogo y bloquea el cierre. El componente emite `cerrar`; Quasar administra foco y Escape. Permitir que únicamente el cuerpo haga scroll y mantener las acciones en el área inferior.
- El tamaño pequeño sirve para decisiones; mediano, para formularios breves o pagos; grande, para expedientes con pestañas y calendario. Son anchos máximos de referencia (440/600/860 px), limitados por viewport. El grande se maximiza en móvil; los botones de cierre y acciones tienen área táctil de 44 px, y se respetan alturas dinámicas y safe areas. `amplio` sigue disponible para consumidores anteriores.
- Se reutilizan `EstadoSolicitud`, `ResumenSolicitud`, `HistorialSolicitud`, `GaleriaSolicitud`, `ImagenPrivada` y las pestañas de Quasar. `PanelPrestamo` ofrece las mismas acciones en Servicios especiales y Mensajes; `ArchivosPrestamo` concentra descargas autorizadas. El historial, las cuotas y la garantía son secciones del mismo expediente.

## Verificaciones y límites

| Verificación | Resultado |
|---|---|
| Laravel en SQLite aislado | `php artisan test --compact`: 90 pruebas, 900 aserciones. `GestionPrestamosTest` cubre reintentos, solicitudes, fotos, documentos, chat privado, revisión, capital distinto, pago único/cuotas, anticipos, pagos inválidos, reversión, custodia, vencimiento, recordatorios, corrección de acuerdo y cierre. |
| Laravel en PostgreSQL 18 aislado | Migraciones y `GestionPrestamosTest`: 4 pruebas, 151 aserciones. En contención real se comprobaron dos conexiones en espera para cada una de tres operaciones: creación de condiciones, registro de entrega y registro de pago. Cada caso devolvió HTTP 200 y 409; persistieron una entrega, un pago y cero movimientos en Caja general. |
| Invariante de Caja | Comparación de filas, ingresos, egresos, flujo y `caja_mes` antes y después de un préstamo con devolución y reversión; conservaron sus valores. El caso de prueba parte de un movimiento preexistente de Caja. |
| Frontend | `npm.cmd test`: 8 pruebas; también pasaron TypeScript, ESLint y `npm.cmd run build` SPA. |
| Chromium autenticado | Admin: expediente, pago parcial con decimales ingresados con coma y saldo actualizado, Finanzas y panel de Mensajes. Usuario: alta sin datos válidos, foto/imagen previa, envío con dos intentos, una solicitud registrada, confirmación enfocada y cero campos en error; detalle y pestaña Pagos, ampliación de foto privada y cierre por Escape. Formulario admin de pago y detalle personal medidos en **320×568, 360×800, 390×844, 430×932, 768×1024, 1024×768, 1280×720, 1366×768, 1440×900 y 1920×1080**. Sin desbordamiento horizontal medido y con pie de acciones dentro del viewport. Como regresión del diálogo compartido, se abrió Productos solicitados con un título largo en 320×568, 768×1024 y 1440×900: cierre visible, sin desbordamiento. Se usaron dos sesiones y datos sintéticos aislados. |

El teclado virtual, las safe areas reales de un móvil físico y la entrega push en un dispositivo no se certificaron. Las pruebas de navegador cubren los recorridos indicados; la formalización, la devolución y la reversión también se comprobaron mediante la API en las suites de integración. El listado administrativo de préstamos filtra por estados derivados al cargar sus relaciones y pagina el resultado; si crece el historial, conviene perfilar esa consulta antes de cambiar el modelo de saldos.

El procedimiento de ejecución de garantía, automatización de transferencias, renegociación de capital tras entregar dinero, correcciones después de la restitución y conciliación bancaria quedan fuera de este alcance. No se migraron bases operativas, no se desplegó el producto ni se registraron operaciones reales.
