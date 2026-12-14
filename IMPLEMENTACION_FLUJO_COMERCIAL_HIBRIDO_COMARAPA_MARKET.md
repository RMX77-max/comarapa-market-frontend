# Implementación del flujo comercial híbrido — Comarapa Market

## Resumen ejecutivo

La negociación puede coordinarse por WhatsApp, Mensajes o presencialmente. Se registran por separado el acuerdo, la custodia, el cobro, la entrega y el pago. La compra administrativa y la reventa conservan operaciones independientes. Este documento distingue los cambios implementados de las validaciones pendientes; no constituye una aprobación de despliegue.

## Diagnóstico inicial y decisiones

Se revisaron ambos repositorios, `AUDITORIA_CENTRO_OPERACIONES_COMARAPA_MARKET.md`, `IMPLEMENTACION_MODULO_PRESTAMOS_COMARAPA_MARKET.md`, el código y las pruebas existentes. Había cambios locales de varios módulos y un `PanelPrestamo.vue` reducido a datos ficticios e inutilizable. Se recuperó el expediente sin reintroducir el botón de mensajería de préstamos. Las conversaciones históricas siguen accesibles bajo sus permisos.

| Hallazgo | Corrección o decisión |
|---|---|
| El reemplazo del comprobante del comprador borraba el archivo anterior. | Historial privado, estado de revisión y descarga administrativa. |
| El PATCH heredado de pago al vendedor no aplicaba el mismo requisito de evidencia que el POST. | Handler único para el pago de una orden; regla monetaria compartida con adquisiciones. |
| Catálogo activo se confundía con disponibilidad física. | Verificación contextual por producto y conversación; reserva y comprobación de orden activa bajo bloqueo. |
| Una propuesta vinculada podía impedir una reventa negociada externamente. | Registrar canal, referencia y reconocimiento explícito de acuerdo externo, conservando la propuesta y el costo de origen. |
| WhatsApp de verificación, QR bancario y teléfonos de usuarios tenían finalidades distintas. | Configuración comercial central. Se toma el número de verificación como valor inicial cuando es válido y todavía no existe una configuración comercial. |
| Mensajes, órdenes, adquisiciones y Caja ya tenían entidades y controles propios. | Se mantienen sus relaciones, Storage privado, notificaciones y herramientas administrativas. |

## Arquitectura, modelos y esquema

- `Conversacion` conserva el contexto del participante. Una negociación abierta por administración vincula un comprador registrado y una publicación existente, sin notificar falsamente que el comprador inició una consulta. Abrir el contexto no crea una orden.
- `Orden` sigue siendo la venta; registra producto, comprador, vendedor, acuerdo, logística y obligaciones financieras. Puede señalar la verificación consumida y la `Adquisicion` de origen. `Adquisicion` conserva proveedor, unidad propia, pago, recojo y obligaciones de cancelación.
- `verificaciones_disponibilidad`: producto, conversación, responsable, resultado, fecha, canal y observación. El backend invalida una confirmación consumida, una anterior a una negativa de ese producto o que ya no coincide con la versión temporal de la publicación. No se introduce caducidad fija.
- `comprobantes_cobro`: la evidencia de entrada al cobro pertenece a la orden y distingue comprador, adjuntador, origen, fechas y estado. Los archivos están en `local`. La orden conserva el puntero vigente para clientes existentes. La evidencia histórica previa que todavía exista se conserva al reemplazarla; una versión borrada por el código anterior no es recuperable desde este esquema.
- `contacto_institucional`: una fila administrativa para nombre comercial, teléfono, habilitación y mensaje. Las respuestas comunes no incluyen teléfonos privados de participantes; las proyecciones administrativas exponen únicamente el dato requerido para contactar. Se ocultan los importes acordados con el comprador en el recurso de ventas del vendedor.
- `MovimientoCaja`: único registro monetario comercial. `PagoComercial` valida importes en centavos, fecha efectiva y evidencia QR para pagos de vendedor/proveedor. `Orden::recalcular` usa centavos para total y margen. El cobro conserva dos conceptos contables cuando hay envío: producto y envío, una vez cada uno dentro de la misma transacción. El envío cobrado no se incorpora automáticamente al margen del producto.
- En Préstamos, `eventos_prestamos` sigue siendo la fuente exclusiva de su financiación. Solo se recuperó la interfaz del expediente y se conectó el contacto opcional; las reglas financieras del módulo no cambiaron.

### Migraciones aditivas del backend

| Archivo (`database/migrations/`) | Contenido |
|---|---|
| `2026_12_06_000003_crear_comprobantes_de_cobro.php` | Historial de archivos de cobros. |
| `2026_12_06_000004_crear_contacto_institucional.php` | Configuración comercial central. |
| `2026_12_06_000005_registrar_disponibilidad_comercial.php` | Verificaciones y referencias de acuerdo y aceptación en órdenes. |
| `2026_12_06_000006_agregar_acuerdo_y_recepcion_a_adquisiciones.php` | Canal del acuerdo y confirmación de recepción del pago externo al proveedor. |

Los `down` se detienen si perderían registros de estas funcionalidades. No hay conversiones monetarias retrospectivas. El backend necesita el esquema actualizado antes de servir esta versión; las migraciones se ejecutaron en SQLite de pruebas.

### API y puntos de entrada

Rutas relativas a `/api/v1`. Las rutas administrativas requieren autenticación y rol administrativo.

| Método y ruta | Uso |
|---|---|
| `GET /contacto-institucional` · `PUT /administracion/contacto-institucional` | Consultar contacto comercial y administrar la configuración. |
| `POST /administracion/productos/{producto}/negociacion` | Seleccionar comprador existente y abrir o reutilizar contexto comercial. |
| `GET, POST /administracion/conversaciones/{id}/disponibilidad` | Consultar y registrar verificaciones. En caso negativo, puede retirarse la publicación libre y avisar al comprador. |
| `POST /administracion/conversaciones/{id}/operacion` | Confirmar venta o reventa. En venta intermediada exige una verificación vigente; en reventa exige unidad adquirida, recogida y disponible. |
| `POST /ordenes/{id}/comprobante` | Comprador con QR habilitado, o administración autorizada con origen externo. Deja en revisión. |
| `GET /ordenes/{id}/comprobante` · `GET /administracion/ordenes/{id}/comprobantes[/{version}]` | Archivo vigente para dueño/admin; historial y descarga histórica para administración. |
| `GET /ordenes/{id}/qr` | Descarga vigente, con autorización y QR habilitado. Si el QR de la orden fue desactivado, administración debe habilitar el vigente. |
| `PATCH /administracion/ordenes/{id}` | Cobro, rechazo de evidencia, recojo, aceptación, entrega, efectivo y entrega agrupados, incidencias y confirmación de recepción del vendedor. |
| `POST /administracion/ordenes/{id}/pago-vendedor` | Egreso con método, monto y fecha cuando se envían, evidencia QR obligatoria. Comparte las validaciones con la acción PATCH heredada. |
| `POST /administracion/conversaciones/{id}/adquisiciones` · `POST /administracion/adquisiciones/{id}/eventos` | Compra y eventos de proveedor. Pago, recojo o ambos al crear, con las reglas existentes. |
| `POST /necesidades-productos/{id}/ofrecer` | Abre o reutiliza el chat de proveedor y conserva el mensaje inicial sin duplicarlo; Inicio navega directamente si hay sesión. |

### Frontend, diseño y estados

- `ContactoWhatsapp.vue`, `ConfiguracionContacto.vue` y `servicioContacto.ts`: apertura directa, texto codificado y alternativa por Mensajes cuando existe una entrada apropiada. El enlace no registra actividad comercial. La gestión está en el panel QR de operaciones. Se reutilizan los teléfonos almacenados y solo se usa un número válido con el prefijo boliviano cuando corresponde.
- `DisponibilidadComercial.vue`, `AbrirNegociacion.vue`, `PanelOperacionVenta.vue`: consulta de producto y participantes, acuerdo, formulario de cobro, evidencia externa e historial. El visor de QR permite descarga; muestra **Compartir archivo** solo cuando Web Share admite el archivo. Abrir WhatsApp y enviar el archivo son acciones separadas.
- `PanelSolicitudComercial.vue`: adquisición, aviso mediante propuesta y reventa explícita. «Tengo este producto» usa el endpoint existente directamente desde Inicio; la ruta histórica sigue sirviendo tras autenticación. El presupuesto se conserva en el formulario y en proyecciones autorizadas.
- `estadoOperacion.ts`: recomendación reutilizada en el listado de operaciones y en Mensajes. Prioriza obligaciones reales y permite aviso de salida opcional. Sigue mostrando confirmación de vendedor o reclamo pendiente al finalizar la operación.
- `PaginaOrdenes.vue` refresca compras y ventas visibles cada 15 segundos y al regresar a la página, sin desmontar el detalle durante un refresco silencioso. Los préstamos y productos mantienen sus expedientes separados.
- Se reutilizan `DialogoDetalleSolicitud`, `ImagenPrivada`, el visor existente de comprobante, `SeguimientoOperacion` y los tokens de `src/css/app.scss`. Las variantes pequeñas y medianas se usan para verificar y confirmar; se mantiene la adaptación de panel lateral a móvil.

## Flujos implementados

### Disponibilidad

```mermaid
flowchart LR
  A[Consulta o negociación registrada] --> V[Administración consulta al propietario]
  V --> R{Resultado explícito}
  R -->|Confirmada| C[Habilita confirmación si sigue vigente]
  R -->|No disponible| N[Avisar al comprador y opcionalmente retirar]
  C -->|Cambios o nuevo acuerdo| V
```

### Venta tradicional

```mermaid
flowchart TD
  D[Disponibilidad verificada] --> V[Confirmar venta y reservar]
  V --> M{Modalidad de cobro}
  M -->|Contra entrega| R[Registrar recojo y aceptar]
  M -->|QR anticipado| P[Registrar cobro verificado]
  P --> R
  R --> E[Registrar entrega con aceptación y cobro]
  E --> L[Registrar pago al vendedor]
  L --> C[Completada; recepción del vendedor separada]
```

### Cobro dentro de la aplicación

```mermaid
flowchart LR
  Q[Habilitar y consultar QR] --> A[Comprador adjunta evidencia]
  A --> R[En revisión]
  R -->|Rechazo con motivo| A
  R -->|Ingreso verificado| C[Confirmar cobro y registrar Caja]
```

### Cobro coordinado por WhatsApp

```mermaid
flowchart LR
  W[Solicitar QR por enlace] --> M[Enviar archivo manualmente]
  M --> E[Administración adjunta evidencia recibida]
  E --> R[Revisión con versión vigente]
  R -->|Ingreso verificado| C[Mismo registro de cobro]
```

### Pago al vendedor

```mermaid
flowchart LR
  A[Cobro y entrega registrados] --> P[Confirmar pago efectivo o QR con evidencia]
  P --> E[Egreso y obligación de recepción]
  E --> R[Confirmación del vendedor o registro autorizado del canal]
  E --> I[Reclamo pendiente cuando corresponda]
```

### Adquisición

```mermaid
flowchart LR
  O[Oferta abre chat privado de proveedor] --> C[Compra acordada]
  C --> P[Registrar pago real al proveedor]
  C --> R[Registrar recojo físico]
  R --> U[Unidad disponible según custodia y reserva]
  P --> F[Compra completa al registrar también recojo]
  R --> F
```

### Reventa

```mermaid
flowchart LR
  A[Unidad adquirida y recogida] --> A1[Aviso o acuerdo directo]
  A1 --> V[Confirmar orden de reventa]
  V --> C[Cobro y entrega]
  C --> D{Comprador es el solicitante}
  D -->|Sí| S[Resolver solicitud vinculada]
  D -->|No| H[Conservar la necesidad original]
```

### Cancelaciones

```mermaid
flowchart TD
  X[Operación que no se concreta] --> O{Obligaciones pendientes}
  O -->|Sin cobro ni custodia pendiente| C[Cancelar y liberar según disponibilidad]
  O -->|Con custodia o cobro| I[Devolución pendiente]
  I --> R[Registrar devolución física si aplica]
  I --> P[Registrar reembolso real si aplica]
  R --> F[Finalizar si no quedan obligaciones]
  P --> F
```

### Integración financiera

```mermaid
flowchart LR
  V[Cobro validado o reembolso real] --> M[MovimientoCaja]
  A[Pago a proveedor o reintegro real] --> M
  P[Pago al vendedor] --> M
  C[Chat, acuerdo y logística] --> H[Historial operativo]
  L[Préstamos] --> F[Eventos y finanzas de préstamos]
```

## Pruebas, resultados y límites

- Laravel: `php artisan test --compact`, **92 pruebas y 952 aserciones** sobre SQLite. Verificación de venta y propuestas, adquisición, reventa, comprobante externo y reemplazo, control de importe y reintento, consulta administrativa de evidencia, privacidad, configuración, recuperación del contexto comercial y regresión de Préstamos/Caja.
- PostgreSQL 18 aislado, en otro puerto: **17 pruebas y 456 aserciones** de ventas, adquisiciones, contacto y préstamos. En una ejecución adicional se observaron dos conexiones esperando el mismo bloqueo en cada caso: confirmación de venta `201/409`, cobro con entrega `200/422`, pago a vendedor `200/422`. Quedaron una orden completada, un ingreso `cobro_venta` y un egreso `pago_vendedor`.
- Frontend: `npm.cmd test` (**9 pruebas**) y compilación SPA con TypeScript y ESLint. Se probó codificación de caracteres especiales y descarte de destinos inválidos.
- Chromium en dos sesiones autenticadas y con SQLite aislada: verificar disponibilidad, confirmar acuerdo presencial sin geolocalización compartida, registrar recojo, ver la compra y abrir un expediente de Préstamos en revisión. El detalle personal abrió dentro del viewport en los diez tamaños del encargo. El chat administrativo no presentó desbordamiento horizontal medido en esos tamaños; la apertura del nuevo formulario se comprobó en una parte de la matriz.
- Sin publicación en producción ni envíos o movimientos financieros reales. No se certificó apertura externa en dispositivo Capacitor, archivos compartidos nativamente, teclado virtual ni toda la matriz de vistas/modalidades. La concurrencia comprobada arriba no incluye carrera entre sustitución y confirmación de evidencia ni cancelación simultánea de adquisición y reventa.

### Riesgos y pendientes

- El registro de QR sin archivo conserva su vía histórica de conciliación con referencia bancaria y verificación explícita. Confirmar por archivo externo o por sustitución exige versión; el primer archivo del comprador mantiene compatibilidad con clientes administrativos antiguos. La Caja usa bloqueo de la orden y rechazo de duplicados; no se añadieron restricciones de conciliación bancaria universal.
- Las ventas, adquisiciones, devoluciones y reembolsos conservan la regla actual de importes completos. El costo de adquisición se usa en el margen de reventa sin generar otro egreso. No se introdujo crédito, registro de clientes sin cuenta, reembolsos parciales ni cambio de política sobre reapertura de solicitudes atendidas tras devoluciones.
- Continúan pendientes un indicador global consolidado de pendientes de todos los módulos, la migración visual de todos los modales históricos y los accesos de WhatsApp específicos en todos los listados administrativos. Las vistas disponibles ofrecen acceso al chat relacionado.
- El alcance de la evidencia nueva es el cobro de órdenes. Para pagos a vendedores y proveedores se usa el respaldo privado existente. No se introdujo una política nueva de retención de archivos.

## Validación manual en local

Usar una SQLite desechable y un `APP_CONFIG_CACHE` separado, con `APP_ENV=testing`, `DB_CONNECTION=sqlite`, `DB_URL` vacío, `DB_DATABASE` absoluto a la copia de pruebas, `QUEUE_CONNECTION=null`, `MAIL_MAILER=array`, y `PRESTAMOS_FORMALIZACION_HABILITADA=false`. Crear cuentas ficticias de administrador, comprador y vendedor/proveedor y una publicación ficticia aprobada. Revisar la conexión antes de `php artisan migrate --no-interaction`. Configurar `VITE_API_URL` con el backend QA y `CORS_ALLOWED_ORIGINS` con el frontend QA. Para validar enlaces sin contactar a terceros, inspeccionar el destino en el navegador o usar un número autorizado de pruebas. Usar comprobantes ficticios claramente marcados y un archivo QR exclusivamente de prueba.

| Rol | Ruta web (`/#`) y recorrido |
|---|---|
| Administración | `/administracion/publicaciones` → publicación aprobada → **Gestionar venta externa**, o `/administracion/mensajes/{id}?detalle=1` para una consulta existente. |
| Administración | `/administracion/operaciones?tab=ordenes` → revisar siguiente tarea y detalle; `/administracion/operaciones?tab=compras` para proveedores. |
| Administración | `/administracion/operaciones?tab=qr` → QR y Contacto institucional; `/administracion/operaciones?tab=caja` → comparar movimientos antes y después de cada hecho. |
| Administración | `/administracion/servicios?tab=productos&solicitud={id}` → ficha, ofertas, adquisición y conversación respectiva. |
| Comprador / vendedor | `/ordenes?tab=compras&orden={id}` y `/ordenes?tab=ventas`; `/mensajes/{id}` para chat y pago QR; `/ordenes?tab=solicitudes&tipo=productos&solicitud={id}` para seguimiento personal. |
| Regresión de préstamos | `/administracion/servicios?tab=prestamos&solicitud={id}` y `/ordenes?tab=solicitudes&tipo=prestamos&solicitud={id}`. |
