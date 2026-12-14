# Simplificación definitiva de Préstamos — Comarapa Market

## Diagnóstico

Se contrastaron los tres documentos de implementación anteriores con Vue, Laravel, las migraciones, las rutas y las pruebas. El circuito anterior exigía una solicitud digital, separaba condiciones, comunicación, aceptación, garantía y desembolso en operaciones sucesivas y pedía imputar los pagos manualmente. Los eventos financieros, la custodia, las cuotas, el cálculo de saldos, las notificaciones y los permisos ya estaban implementados y se conservaron. La ausencia del botón de desembolso también dependía de `PRESTAMOS_FORMALIZACION_HABILITADA`, que se mantiene desactivada por defecto.

## Uso del módulo

En **Administración → Servicios especiales → Préstamos**:

| Vista o acción | Uso |
|---|---|
| **Solicitudes** | Ver fotos e información en un modal de consulta; gestionar aprobación, rechazo o solicitudes de información mediante las acciones de la fila. Abrir WhatsApp o Mensajes. Una solicitud que ya tiene expediente enlaza a él. |
| **Préstamos activos** | Buscar por nombre, código, cédula o teléfono. Filtrar al día, vencidos o pagados pendientes de garantía. Los tres indicadores —Prestado, Cobrado, Por cobrar— cubren los resultados de los filtros en todas las páginas. |
| **Historial** | Consultar préstamos finalizados o cancelados y, con el selector **Solicitudes**, las solicitudes rechazadas, cerradas o vinculadas a expedientes históricos. Los importes reflejan hechos registrados. |
| **Nuevo préstamo** | Elegir una persona existente o registrar un cliente sin cuenta. El mismo formulario se abre con **Registrar préstamo** en una solicitud pendiente, en revisión o aprobada que todavía no tiene expediente. |

Ambos botones permiten abrir el formulario aunque el registro de desembolsos esté deshabilitado. En ese caso, el formulario explica que no se puede guardar y que los datos introducidos no se conservan al cerrarlo.

**Registrar préstamo** deja constancia del dinero entregado y de la garantía recibida fuera de la aplicación. Se ingresa capital, tasa total acordada, método de entrega, datos del objeto y vencimientos. El total se calcula una sola vez como capital más el interés de esa tasa; dejarla vacía equivale a no cobrar interés. El alta no pide constancias ni casillas adicionales. Se utilizan las fotos de la solicitud si no se adjuntan nuevas. La aprobación por sí sola queda en la solicitud, sin deuda ni desembolso. Los acuerdos históricos pendientes conservan sus controles originales para no repetir hechos ya acreditados.

```mermaid
flowchart LR
    A[Solicitud digital] --> B[Ver información]
    B --> C[Aprobar sin movimiento]
    B -->|Acuerdo, garantía y entrega confirmados| F[Registrar préstamo]
    C -->|Entrega efectiva| F
    D[Nuevo préstamo] --> E[Seleccionar cuenta o cliente; o registrar cliente]
    E --> F
    F --> G[Transacción: acuerdo, garantía, cuotas y un desembolso]
    G --> H[Préstamos activos]
```

**Pagos y garantía.** La fila y el detalle ofrecen **Registrar pago**. El formulario sugiere el saldo de la primera obligación pendiente, permite cambiarlo y muestra el nuevo saldo. El botón registra el importe y método elegidos con fecha automática; los préstamos del formulario unificado aplican el importe sin campos de distribución. QR y transferencia requieren evidencia adjunta, y pulsar **Registrar pago** confirma que el abono fue verificado. Los documentos recibidos por WhatsApp o Mensajes pueden descargarse y adjuntarse; no hay sincronización. Cuando todo se paga, la acción cambia a **Registrar devolución de garantía**. Esa devolución muestra al receptor identificado y solo requiere pulsar el botón; fecha, confirmación y observaciones manuales no se solicitan. En los préstamos del formulario unificado quedan registrados responsable, fecha y receptor sin pedir adjuntos; los expedientes anteriores conservan su validación de constancia. La devolución finaliza el préstamo sin asiento monetario.

```mermaid
flowchart TD
    A[Préstamo entregado] --> B[Registrar pago real]
    B --> C[Aplicar a cuotas y registrar evento de pago]
    C --> D{Saldo pendiente}
    D -->|Mayor que cero| E[Al día o vencido según fecha y saldo]
    E --> B
    D -->|Cero| F[Pagado con garantía en custodia]
    F --> G[Registrar devolución física]
    G --> H[Finalizado en Historial]
```

## Arquitectura e integridad

- **Clientes:** `ClientePrestamo` guarda nombre, cédula, teléfono y localidad opcional. La cédula admite letras, números y un sufijo separado por guion; se registra en mayúsculas con índice único. La búsqueda por coincidencia parcial propone candidatos y requiere selección; no vincula personas. La creación concurrente con la misma cédula y datos coincidentes reutiliza el registro; con datos diferentes exige revisión. Una cuenta existente puede seleccionarse directamente. La vinculación posterior de cliente a cuenta se ofrece vía API para superadministración con verificación de identidad y motivo auditado; no hay vinculación automática.
- **Relaciones y migración:** `2026_12_06_000008_clientes_y_registro_de_prestamos.php` agrega `clientes_prestamos`, permite que `prestamos.solicitud_prestamo_id` sea nulo conservando su restricción de unicidad, y agrega referencias opcionales a cliente/cuenta más clave y huella únicas de alta. Los registros históricos conservan sus relaciones y estados. La migración se aplicó en bases QA y en PostgreSQL local (`127.0.0.1:5432/comarapa_market`) para que el entorno de uso local tuviera el esquema que requiere el código.
- **Entidades reutilizadas:** `SolicitudPrestamo`, `Prestamo`, `CuotaPrestamo`, `GarantiaPrestamo`, `EventoPrestamo`, `AuditoriaAdministrativa`, `User`, `Notificacion` y las conversaciones de solicitudes. El alta escribe cada hecho dentro de la misma transacción, incluidos responsable y fecha de registro; si falla, elimina los adjuntos nuevos de esa operación. Un UUID permite reintentar la misma operación. Una huella de los datos y constancias evita un alta idéntica con otro UUID. Los cambios de préstamos usan bloqueo y versión. Los comprobantes no efectivos con huella ya vigente se rechazan en el mismo expediente.
- **Cuotas y dinero:** pago único crea una obligación. En cuotas, el calendario ofrece semanal (7 días), quincenal (15 días), mensual (mismo día, o último día disponible) y fechas personalizadas. Importes y fechas pueden editarse antes de guardar. Los importes se validan en centavos; el reparto del redondeo conserva el total. El alta simplificada calcula el interés una vez sobre el capital y permite registrar pagos recibidos antes del vencimiento. Se aplica el pago en orden de vencimiento, con un reparto proporcional de capital e interés. Los préstamos anteriores conservan sus restricciones de anticipos y repartos contractuales. La imputación excepcional requiere permiso de superadministración y motivo.
- **Saldo y estados:** el saldo equivale al total contractual menos los pagos válidos, netos de reversión. La fecha de referencia es Bolivia. La primera obligación pendiente incluye una vencida que requiera atención. Los préstamos avanzan a Pagado con saldo cero y Finalizado cuando se registra la devolución; un acuerdo anterior sin desembolso no genera obligaciones activas. Se distingue fecha efectiva de fecha administrativa. El historial financiero conserva las reversiones con motivo y responsable.
- **Control separado:** `eventos_prestamos` sigue siendo la fuente financiera. Entrega genera una salida; pago, una entrada; reversión, un ajuste. Capital recuperado e interés se conservan por separado. Solicitudes, programación de cuotas y custodia no escriben en `movimientos_caja`. La consulta financiera interna se conserva sin pestaña principal.
- **Privacidad y comunicación:** las búsquedas de clientes son administrativas. La titularidad del expediente se comprueba en el detalle y en cada descarga privada. Las notificaciones se dirigen a una cuenta titular existente. Las acciones de WhatsApp solo abren texto contextual; los clientes sin cuenta no generan conversaciones ni destinatarios internos.

## Archivos y endpoints

- **Frontend:** `src/components/AdministracionPrestamos.vue`, `FormularioRegistroPrestamo.vue`, `FormularioEventoPrestamo.vue`, `DetallePrestamo.vue`, `PanelPrestamo.vue`, `MisSolicitudes.vue`; `src/services/servicioPrestamos.ts` y la entrada de Préstamos en `src/pages/administracion/PaginaServiciosEspecialesAdministracion.vue`.
- **Diseño reutilizado:** `DialogoDetalleSolicitud` (cierre, foco, área desplazable y tamaños), `ContactoWhatsapp`, `ImagenPrivada`, `GaleriaSolicitud`, `ArchivosPrestamo`, `EstadoSolicitud`, `ResumenSolicitud` y los tokens de `src/css/app.scss`. El límite de altura del diálogo delega el modo maximizado a Quasar.
- **Backend:** `app/Services/GestionPrestamos.php`, `app/Http/Controllers/ControladorPrestamos.php`, `app/Models/Prestamo.php`, `app/Models/ClientePrestamo.php`, la migración indicada y `routes/api.php`. El registro de solicitud del usuario se mantiene.

| Método y ruta bajo `/api/v1` | Acceso y función |
|---|---|
| `GET /administracion/clientes-prestamos?buscar=…` | Administración: busca clientes y cuentas, sin asociarlas. |
| `POST /administracion/clientes-prestamos/{cliente}/vinculacion` | Superadministración: `usuario_id`, `identidad_verificada` y `motivo`. |
| `POST /administracion/prestamos` | Administración: alta unificada y transaccional; formulario multipart con constancias, cuotas y clave idempotente. |
| `GET /administracion/prestamos` | Administración: sección, filtros, paginación, totales y disponibilidad comercial; filtro por titular para historial individual. |
| `GET /administracion/solicitudes-prestamos` | Administración: solicitudes actuales o históricas y expediente asociado. |
| `PATCH /administracion/solicitudes-prestamos/{solicitud}` | Administración: revisión con control de versión. |
| `POST /administracion/prestamos/{prestamo}/eventos/{accion}` | Administración: pagos, devoluciones y acciones autorizadas; reversiones y reprogramación requieren superadministración. |
| `GET /prestamos-propios` | Cuenta autenticada: préstamos propios sin solicitud, paginados. Los vinculados a solicitudes se consultan en el seguimiento existente. |
| `GET /prestamos/{prestamo}` y `GET /prestamos/{prestamo}/archivos/{evento}/{indice}` | Titular o administración: detalle o archivo privado. |

## Validación y configuración

- **Laravel:** 97 pruebas, 1.082 aserciones en cada ejecución, tanto en SQLite como en PostgreSQL 18 aislado. Se cubrieron alta presencial y digital, aprobación sin desembolso, reutilización, solicitud opcional, cuotas, pagos parciales y anticipados, QR, reversión, vencimiento, privacidad, vinculación autorizada y conservación de Caja. Las dos suites necesitan directorios de almacenamiento separados si se ejecutan a la vez: `Storage::fake()` reinicia el disco de prueba.
- **Ejemplo obligatorio:** Bs 2.000 entregados, Bs 2.100 acordados, tres cuotas de Bs 700. Pagos de Bs 700, 300, 400 y 700 dejaron pendientes Bs 1.400, 1.100, 700 y 0. Se registró la devolución y apareció en Historial. Verificado en la suite y en Chromium con datos ficticios.
- **Contención real de PostgreSQL:** dos procesos simultáneos. Alta presencial con la misma clave `200/200` y un préstamo; dos altas distintas para la misma cédula `200/200` y un cliente; dos altas de la misma solicitud `200/409`; pago simultáneo `200/409`; devolución simultánea `200/409`. Se confirmó un solo hecho por operación repetida y ningún asiento en Caja.
- **Frontend:** 9 pruebas, `vue-tsc --noEmit`, ESLint y build SPA aprobados. En Chromium se probó el recorrido administrativo presencial, el alta desde una solicitud digital y el movimiento a Historial. La solicitud digital de ese recorrido se creó por la API autenticada; las acciones administrativas se hicieron en la interfaz.
- **Calendario y seguimiento:** Chromium generó las frecuencias semanal, quincenal, mensual y personalizada. Un plan de Bs 2.100,01 se repartió en Bs 700,01 + 700,00 + 700,00; el plan mensual desde el 31 de enero pasó por el 28 de febrero y volvió al 31 de marzo. La vista personal abierta reflejó un pago externo al volver a la pestaña, sin reenviar comprobantes ni confirmar desde la cuenta del cliente.
- **Tamaños CSS en Chromium:** 320×568, 360×800, 390×844, 430×932, 768×1024, 1024×768, 1280×720, 1366×768, 1440×900 y 1920×1080. Se midieron Activos, búsqueda y alta de cliente, calendario, pago, detalle, garantía, Historial y detalle personal. Una primera pasada detectó desbordes a 320–430 px; se ajustaron la pista de la cuadrícula y los límites del diálogo. En la repetición, las filas o diálogos medidos quedaron dentro del ancho dispuesto y los cuerpos no mostraron desborde horizontal.

**Capturas de QA:** [Registro unificado y calendario](validacion-prestamos/registro-unificado-qa.png) · [Registrar pago](validacion-prestamos/registro-pago-unificado-qa.png) · [Seguimiento personal actualizado](validacion-prestamos/seguimiento-personal-qa.png).

| Ruta manual | Validación |
|---|---|
| `/#/administracion/servicios?tab=prestamos` | Préstamos activos, Nuevo préstamo, Solicitudes e Historial. |
| `/#/administracion/servicios?tab=prestamos&prestamo={id}` | Detalle administrativo; `&pagoPrestamo=pagar` abre el pago si existe saldo. |
| `/#/solicitar-prestamo` | Solicitud digital del usuario. |
| `/#/ordenes?tab=solicitudes&tipo=prestamos&prestamo={id}` | Detalle propio, cuotas, pagos, garantía y contacto institucional. Mientras está visible refresca cada 30 segundos y al regresar a la pestaña. |

Antes de probar en un entorno, verificar en ese mismo backend la base seleccionada y `php artisan migrate:status`. Aplicar las migraciones pendientes de la funcionalidad antes de abrir la interfaz. Para este cambio, la requerida es `2026_12_06_000008_clientes_y_registro_de_prestamos`.

`PRESTAMOS_SOLICITUDES_HABILITADAS` controla solicitudes nuevas. `PRESTAMOS_FORMALIZACION_HABILITADA` protege todo desembolso nuevo, presencial o digital; está habilitada en el entorno local y en QA. Las obligaciones ya formalizadas siguen disponibles. `PRESTAMOS_HABILITADOS` de Quasar conserva el alcance anterior para Capacitor. Los vencimientos no requieren una tarea programada; se derivan al consultar. Usar `APP_URL`, CORS y almacenamiento privado coherentes con el entorno y límites de carga que admitan los adjuntos requeridos.

**Límites:** la vinculación posterior tiene API auditada; no se agregó otra pantalla administrativa. El sistema registra los hechos declarados; la comprobación bancaria, verificación presencial de identidad y validación comercial siguen siendo externas. Los reintentos idempotentes se probaron repitiendo solicitudes, no cortando físicamente la red. Las pruebas de tamaño en navegador no acreditan Capacitor físico, teclado virtual ni apertura nativa de WhatsApp. No se desplegaron cambios a producción. Los recorridos sintéticos en la base local se revirtieron al finalizar.
