# Auditoría funcional y técnica — Centro de operaciones y Servicios especiales

**Fecha:** 6 de diciembre de 2026. **Alcance:** los dos repositorios locales y el comportamiento actualmente observable. No es una certificación de producción ni un arqueo de Caja.

## 1. Resumen ejecutivo

- **Préstamos es una bandeja de evaluación privada.** Recibe una solicitud, fotos de garantía y aclaraciones de texto; permite resolver y notificar. No administra préstamos otorgados, custodia, contratos, desembolsos, cuotas, intereses ni devoluciones.
- **Inmuebles tiene moderación, interesados, citas y cierre.** El código actual bloquea la fila del inmueble y rechaza un segundo cierre. Hay constancia de cierres repetidos en una revisión local anterior, pero no de doble cobro. El contrato API conserva una vía que combina cierre y cobro sin exigir método; el cierre tampoco concilia las citas futuras.
- **Productos solicitados ya tiene dos caminos comerciales:** intermediación sobre una publicación y adquisición propia seguida de reventa. La adquisición y la orden son entidades separadas; el proveedor de una adquisición no cobra otra vez al completarse la reventa. El salto de «Tengo este producto» pasa por una ruta técnica que abre el chat sin segundo clic.
- **El presupuesto estructurado está fuera de la proyección pública.** Queda riesgo de publicación de contenido sensible escrito en título, localidad o descripción: se admite el texto original cuando la publicación se hace sin enviar una ficha revisada. Las referencias privadas se autorizan en servidor.
- **Caja registra hechos financieros y presenta flujos por periodo.** La etiqueta histórica `saldo` significa flujo neto del periodo. Los pendientes son actuales; el conteo de entregas no descuenta devoluciones y la utilidad de una orden no equivale al flujo real ni a una utilidad neta contable.
- **Prioridad:** proteger el historial probatorio, unificar la regla de cierre/cobro inmobiliario, revisar los cambios de estado y los bloqueos cruzados entre adquisición, orden y propuesta, y definir el significado comercial de la aprobación de préstamo antes de ampliar el módulo.

## 2. Método, evidencia y alcance de la verificación

Se siguieron rutas, componentes, servicios Axios, validadores, recursos JSON, transacciones, relaciones, migraciones en disco y pruebas existentes. Las referencias `F:` apuntan a este repositorio; `B:` al repositorio hermano `../comarapa-market-backend`. Las rutas API de las tablas son relativas a `/api/v1`; `A/` significa `/administracion/`. Los números de línea corresponden a la copia de trabajo revisada.

| Código | Significado |
|---|---|
| **V** | Implementada y verificada en ejecución para el escenario indicado. **V previa** identifica una ejecución histórica en entorno aislado, no repetida en esta auditoría. |
| **I** | Implementada según el código; no verificada en ejecución en el escenario indicado. |
| **P** | Implementada parcialmente. |
| **E** | Implementada con error identificable en código; el impacto en registros reales puede no estar verificado. |
| **N** | No implementada en el alcance revisado. |
| **R** | Redundante o duplicada. |
| **D** | Pendiente de definición comercial. Puede coexistir con otra clasificación. |

**Ejecutado en esta auditoría:** `npm.cmd test` (6 archivos, 8 pruebas), `npm.cmd run typecheck` y `npm.cmd run lint`, sin errores. En Chromium se midieron Inicio e Inmuebles públicos en **320×720, 390×844, 768×1024, 1024×768, 1280×800 y 1920×1080**: las páginas renderizaron y `scrollWidth - clientWidth` fue cero. En el servidor local de prueba, un GET público a `/necesidades-productos` devolvió HTTP 200 y una fila con solo `id`, `nombre`, `ciudad`, `descripcion`, `created_at`, `imagenes_referencia`; no se inspeccionaron valores personales. Esta comprobación cubre la estructura, no si alguien escribió un importe dentro del texto de una publicación.

**Evidencia previa separada:** la etapa de adquisiciones registró 86 pruebas Laravel/749 aserciones y una contención PostgreSQL de dos compras con un éxito, un conflicto y un egreso. La etapa anterior de inmobiliaria registró dos cierres en contención con éxito/conflicto y, por separado, dos cobros de comisión con un solo movimiento. Se consultó el código de `ServiciosEspecialesTest`, `AdquisicionesTest`, `FlujoVentasAdministrativoTest`, `ConversacionTest`, `OperacionesAdministrativasTest`, `PerfilTest` y `DispositivosPushTest`; sus aserciones documentan alcance, no una nueva ejecución. No se ejecutó PHPUnit con `RefreshDatabase`, ninguna migración, mutación comercial, envío de avisos ni consulta a producción. No se revalidaron autenticados en navegador, propiedades de datos reales, colas, FCM, escaneo QR, orientación de un dispositivo físico ni teclado virtual; la evaluación de esas vistas es estática o histórica según se indique.

## 3. Arquitectura y fuentes de verdad

| Capa | Piezas y responsabilidad |
|---|---|
| Frontend | Vue/Quasar/TypeScript, Vue Router y Pinia. `F:src/router/routes.ts:55–253` y `router/index.ts:40+`: autenticación, administración y recuperación de ruta. `DisenoAdministracion.vue` y `DisenoPrincipal.vue`: navegación, campana y acceso al perfil. Servicios en `F:src/services/servicio{Api,ServiciosEspeciales,Operaciones,Adquisiciones,CitasInmobiliarias,Mensajes,Notificaciones,Perfil}.ts`. `servicioApi` añade Bearer, normaliza URLs y trata 401. |
| Backend | Laravel/Sanctum. `B:routes/api.php:56–166` separa público, autenticado y administrativo. Policy de conversación: su `usuario_id` o administración; no se concede acceso por figurar como `vendedor_id`. Recursos `RecursoConversacion`, `RecursoOrden`, `RecursoMensaje` y proyecciones de los controladores determinan exposición. |
| Fuentes comerciales | `SolicitudPrestamo`, `SolicitudProducto`, `PropuestaProducto`, `Inmueble`, `CitaInmobiliaria`, `Conversacion`, `Producto`, `Adquisicion` y `Orden`. El texto libre no es una transición económica. Cada orden tiene marcas de eventos además de `estado`. La oferta estructurada es JSON `conversaciones.oferta_producto`; no es una compra. |
| Fuentes de dinero y soporte | `MovimientoCaja` es el diario de ingresos/egresos registrados; no implica conciliación bancaria. `Orden`/`Adquisicion`/`Inmueble` guardan lo acordado y marcas de obligaciones. `AuditoriaAdministrativa` conserva actor, acción, entidad, cambios y fecha; `Notificacion` es señal operativa, no evidencia de cobro. QR/comprobantes se relacionan generalmente con la entidad de negocio, no con una copia inmutable por cada asiento. |
| Esquema revisado | `2026_10_14_000001` conversaciones administradas; `000003` solicitudes de producto, `000004` inmuebles, `000005–000006` solicitudes de préstamo y fotos; `2026_11_13_000001–000002` órdenes y Caja; `2026_11_17_000001` ampliación comercial; `2026_11_29_000001` inmuebles en conversaciones; `2026_12_03_000001–000004` cobro/devolución, atención, ausencia de cobro e imágenes de chat; `2026_12_04_000001–000011` Caja inmobiliaria, aclaraciones, citas, propuestas, idempotencia, eventos, vínculos, referencias/ofertas y adquisiciones. Se revisó el código de migración, no el esquema desplegado. |

```mermaid
erDiagram
    USUARIO ||--o{ CONVERSACION : "interlocutor principal"
    CONVERSACION ||--o{ MENSAJE : contiene
    PRODUCTO o|--o{ CONVERSACION : "consulta de catálogo"
    INMUEBLE o|--o{ CONVERSACION : "consulta inmobiliaria"
    INMUEBLE ||--o{ CITA : recibe
    CONVERSACION ||--o{ CITA : coordina
    SOLICITUD_PRODUCTO o|--o{ CONVERSACION : "proveedor o comprador"
    SOLICITUD_PRODUCTO ||--o{ PROPUESTA : recibe
    CONVERSACION o|--o{ PROPUESTA : "vínculo opcional"
    CONVERSACION ||--o{ ORDEN : origina
    CONVERSACION ||--o{ ADQUISICION : "chat proveedor"
    SOLICITUD_PRODUCTO ||--o{ ADQUISICION : conserva
    PRODUCTO ||--o| ADQUISICION : "unidad propia"
    ADQUISICION o|--o{ ORDEN : reventas
    USUARIO ||--o{ SOLICITUD_PRESTAMO : solicita
```

## 4. Inventario de vistas, roles y distribución

| Vista / ruta | Rol | Componentes y contenido | Acciones y observaciones |
|---|---|---|---|
| Tablero `/administracion` | Administración | `PaginaPanelAdministrativo.vue`; usuarios, publicaciones, órdenes y Caja mensual. | Accesos. **I/R:** indicadores de Caja repetidos con cálculo por zona distinta. |
| Centro `/administracion/operaciones?tab=soporte\|reportes\|ordenes\|compras\|caja\|qr` | Administración | `PaginaOperacionesAdministrativas.vue`; `ComprasAdministrativas`, `SeguimientoOperacion`, `VistaComprobanteOperacion`, `ResumenAdquisicion`. | Consultar, filtrar, gestionar soporte/reportes, QR y abrir chats; réplicas de datos en detalle/chat. **P**. |
| Servicios `/administracion/servicios?tab=productos\|inmuebles\|prestamos` | Administración | `PaginaServiciosEspecialesAdministracion.vue`; listados compactos, buscadores, fotos, `DetalleProductoSolicitadoAdmin`, `AgendaInmobiliaria`, `HistorialPrestamo`. | Moderar, responder, decidir, abrir interesados/citas y registrar comisión. **I/P**; filtro de préstamo/servicios condicionado por plataforma. |
| Inicio `/inicio` | Público | `PaginaInicio.vue`, tarjetas, «Se busca», accesos a inmobiliaria y préstamo. | «Tengo este producto» tras autenticación. **V** para render y esquema público; clic verificado antes. |
| Inmobiliaria `/inmuebles`, `/inmuebles/:id` | Público; usuario autenticado para publicación/consulta | `PaginaInmueblesRedisenada.vue` y `PaginaDetalleInmueble.vue`; catálogo, galería, filtros y publicaciones propias dentro de inmobiliaria. | Publicar, visitar ficha y consultar. **V** para listado público render; edición del propietario ausente. |
| Préstamo `/solicitar-prestamo` | Usuario autenticado; solo cuando bandera web habilitada | `PaginaPrestamosRedisenada.vue`; formulario, fotos y confirmación. | Crear y abrir Mi actividad. **V previa** para confirmación en navegador; Laravel cubre propiedad/adjuntos. |
| Producto `/solicitar-producto`, `/necesidades/:id/ofrecer` | Usuario autenticado | `PaginaSolicitarProducto.vue`; formulario y previsualización. `PaginaOfrecerProductoSolicitado.vue`; transición con progreso, error y reintento. | Crear solicitud o iniciar/reutilizar chat. **V previa** para salto desde login. |
| Mensajes `/mensajes[/:id]`, `/administracion/mensajes[/:id]` | Propio / administración | `PaginaCentroMensajes`, `PaginaConversacion`, `ElementoConversacion`, `BurbujaMensaje`, `PanelOperacionVenta`, `PanelSolicitudComercial`, `PanelGestionInmueble`, `CitasConversacion`. | Conversar y realizar acciones contextuales; tres zonas en escritorio, móvil con conversación y panel aparte. **V previa/P**. |
| Notificaciones `/notificaciones`, `/administracion/notificaciones` | Dueño de las notificaciones | `PaginaNotificaciones.vue` y `BotonNotificaciones.vue`; lectura, recuento, navegación. | Abre `ruta` y marca leída; máximo 50 visibles. **P**. |
| Perfil `/perfil`, `/perfil/editar`, `/ajustes`, `/vendedores/:id` | Propio; ficha de vendedor pública | `PaginaPerfil`, `PaginaEditarPerfil`, `PaginaAjustes`, `PaginaPerfilVendedor`. | Cuenta, verificación, preferencias y Mi actividad; ficha pública filtrada. **I**. |
| Mi actividad `/ordenes?tab=compras\|ventas\|solicitudes` y alias `/compras` | Usuario autenticado | `PaginaOrdenes`, `MisSolicitudes`, `DetalleSolicitudPersonal`, `RespuestaSolicitud`, `PropuestasSolicitudProducto`, `SeguimientoOperacion`. | Buscar/transitar al chat; QR/comprobantes, confirmación/reclamo del vendedor; detalle privado de solicitudes. **P**: consultas inmobiliarias dependen de la primera página de chats. |
| Apoyo `/administracion/publicaciones`, `/administracion/auditoria`, `/soporte` | Administración o propio según ruta | Moderación de catálogo, auditorías y soporte personal. | Trazabilidad y asistencia; no son módulos alternativos de Caja. **I**. |

## 5. Centro de operaciones

| Funcionalidad | Existe | Estado real | Evidencia en código | Problema | Mejora necesaria |
|---|---|---|---|---|---|
| Navegación y layout | Sí | I | `F:router/routes.ts:84–117`, `layouts/DisenoAdministracion.vue`, `PaginaOperacionesAdministrativas.vue:2–19,168–190` | Accesos a Servicios también desde navegación y tablero. El centro enlaza, no replica las bandejas especiales. | Mantener un destino por gestión y enlaces contextuales. |
| Soporte y reportes | Sí | P | `PaginaOperacionesAdministrativas.vue:20–36,298–299` → `servicioOperaciones` → `A/soporte`, `A/reportes`; `ControladorSoporteAdministrativo`, `ControladorReportesAdministrativo` | Responder/resolver usa `prompt` nativo; sin estado visual de guardado ni captura local de error en esas funciones. | Formulario breve, confirmación y error recuperable. |
| Ventas y compras | Sí | P | Centro:38–75,119–156; `ComprasAdministrativas.vue`; `A/ordenes`, `A/adquisiciones` | Las dos son administrativas; las acciones comerciales están en Mensajes. Algunas cifras se repiten y pueden refrescarse por separado. | Detalle canónico por operación y acceso directo a su próxima acción. |
| Caja y QR | Sí | I | Centro:76–112,269–300; `A/caja/resumen`, `A/configuracion-pago` | Carga inicial de cinco bloques incluso si la pestaña activa no los usa; compras carga aparte. Guardar QR no muestra por sí mismo un error local. | Carga por demanda; feedback y coherencia de periodo. |
| Agenda y revisión de solicitudes | Sí | R parcial | Accesos del Centro; `PaginaServiciosEspecialesAdministracion.vue:24–148`; `CitasConversacion.vue` | Agenda general e inmueble filtrado reutilizan componente; la visita se gestiona desde chat. Cierre y cobro están en pantallas diferentes. | Mantener agenda para consulta, con acceso inequívoco al trámite válido. |

La venta requiere cambiar de pantalla para resolver cobro, entrega y liquidación; adquisición, para pagar/recoger; inmueble, para cerrar desde el chat y volver a Trato para registrar la comisión. Caja tiene lectura/filtros, no un botón genérico de asiento. Los indicadores «actual» no se limitan al rango seleccionado de Caja. Soporte/reportes se auditaron solo como integrantes del centro.

## 6. Servicios especiales

| Funcionalidad | Existe | Estado real | Evidencia en código | Problema | Mejora necesaria |
|---|---|---|---|---|---|
| Bandejas, búsqueda y notificación con detalle | Sí | I/P | `F:PaginaServiciosEspecialesAdministracion.vue:24–67,324–407`; `listarServiciosAdmin` → `GET A/servicios-especiales`; `B:Administracion/ControladorServiciosEspeciales.php:21–63` | El endpoint carga las tres colecciones, fotos, propuestas, interesados/citas agregados y vínculos en una sola llamada; filtra en cliente. El aviso inmobiliario trae `inmueble_id` en datos, no en la ruta de apertura del modal. | Paginación y detalle por recurso cuando el volumen lo justifique; enlaces con ID. |
| Historial y resolución | Sí | P | `HistorialSolicitud.vue`, `HistorialPrestamo.vue`; `GET /solicitudes-{prestamos,productos}/{id}/historial`; `actualizarSolicitud` | Historial derivado de auditoría, limitado a 100; el administrativo de productos incorpora propuestas/ofertas, no todos los hechos de compra/venta; préstamo admin repite última respuesta al desplegar. | Presentación de eventos por origen; enlazar historial comercial, sin duplicar datos. |
| Estado y acceso multiplataforma | Sí | P | `F:quasar.config.ts:36`, `router/routes.ts:167–176`, `MisSolicitudes.vue` | En Capacitor se oculta préstamo incluso para gestión y seguimiento; la API no usa esa bandera. | Definir alcance por plataforma y destino válido de sus avisos. |

## 7. Préstamos

### Formulario, datos y ciclo

`F:PaginaPrestamosRedisenada.vue:55–181` → `crearSolicitudPrestamo` (`servicioServiciosEspeciales.ts`) → `POST /solicitudes-prestamos` → `B:ControladorServiciosEspeciales::crearPrestamo`, líneas 212–256. Autoría del token, middleware telefónico y límite de contenido. `RequerirTelefonoVerificado` rechaza un teléfono presente sin verificar; no equivale a exigir que toda cuenta tenga teléfono.

| Campo visible | Clave y tipo | Validación y valor inicial | Almacenamiento / visibilidad |
|---|---|---|---|
| Nombre completo | `nombre`, texto | Obligatorio, ≤150 servidor; perfil o vacío. | `solicitudes_prestamos.nombre`; usuario dueño y administración; cabecera admin, no sustituye `usuario_id`. |
| Ciudad | `ciudad`, texto | Obligatoria, ≤120; perfil o «Comarapa». | Columna `ciudad`; ambos detalles. |
| Cantidad que necesita | `monto_solicitado`, decimal | Obligatorio, >0, hasta 2 decimales y 9.999.999.999,99; inicialmente `null`. | Columna decimal; listado y detalle; no es deuda ni dinero entregado. |
| Objeto que dejará como garantía | `objeto_garantia`, texto | Obligatorio, ≤3000, vacío. | Columna; detalle personal/admin. No es inventario ni avalúo. |
| Fotografías de la garantía | `imagenes[]`, archivos | 1–6, JPEG/PNG/WebP, 5 MiB c/u, hasta 8000×8000 en servidor. Lista vacía inicial, previsualización local. | Rutas en `imagenes_garantia`, disco `local`; endpoint autoriza dueño/admin y devuelve `private, no-store`. `GaleriaSolicitud` amplía/navega. |
| Clave de reintento | `clave_creacion`, UUID | Generado al enviar y retenido durante la instancia; opcional en API. | Oculta en respuesta; única por usuario. Bloquea fila de usuario cuando se usa; una recarga no conserva la clave. |
| Autor y trazabilidad | `usuario_id`, `revisado_por`, `estado`, fechas | Usuario de sesión, revisor al modificar; BD inicial `pendiente`. | Autor/revisor en BD; nombre declarado se muestra, la identidad administrativa no se ofrece como un dato separado en el modal personal. |

No hay captura de finalidad, plazo, contacto adicional, dirección exacta, valoración, contrato o documentos PDF; no se detectó campo visible de creación que la app envíe y Laravel descarte. El perfil aporta nombre/localidad como valores iniciales, no como vinculación automática de posteriores cambios. Administración carga nombre/email de cuenta por relación, pero el modal muestra nombre declarado y no usa el email. La respuesta y la aclaración son datos posteriores, no campos de alta. En éxito sale del formulario, revoca previsualizaciones y enfoca la confirmación con «Ver mis solicitudes»/«Volver al inicio»; en error notifica y conserva campos/fotos. Idempotencia evita reintentos con la misma clave, no dos solicitudes nuevas intencionales.

```mermaid
flowchart LR
    F["Formulario privado"] --> V["Validar y reutilizar UUID si existe"]
    V --> P["Guardar solicitud pendiente y fotos privadas"]
    P --> N["Aviso a administración con ID"]
    N --> A["Bandeja y detalle"]
    A --> R["Respuesta sin cambio, revisión, aclaración o resolución"]
    R --> H["Auditoría y aviso personal"]
    H --> M["Perfil → Mi actividad → Solicitudes"]
    M --> Q{"¿Información solicitada?"}
    Q -->|Sí| T["Enviar texto con versión"]
    T --> A
    Q -->|No| D["Consulta del detalle e historial"]
```

### Acciones, estados y obligaciones

Todas las acciones de revisión visibles van a `revisarPrestamo` vía `PATCH A/solicitudes-prestamos/{id}`. El servidor bloquea la fila, compara `estado_esperado` si se envió, aplica solo cambios efectivos, asigna revisor y agrega auditoría `prestamo_revisado` y una notificación; devuelve éxito o error y el detalle admin se cierra/recarga en éxito. No genera mensaje de chat ni movimiento en Caja. Ver `B:Administracion/ControladorServiciosEspeciales.php:96–135,268–271` y `F:PaginaServiciosEspecialesAdministracion.vue:159–190,342–350,415–435`.

| Funcionalidad | Existe | Estado real | Evidencia en código | Problema | Mejora necesaria |
|---|---|---|---|---|---|
| Marcar en revisión | Sí | I | Acción `en_revision`; desde no finales; texto opcional. | La API no tiene una matriz por origen, solo finales y valores permitidos. | Formalizar transiciones y qué significa cada estado. |
| Enviar respuesta | Sí | V previa | `responder` omite `estado`; respuesta requerida al enviarla sola (≤3000); `actualizarSolicitud`. | Respuesta idéntica no cambia la fila ni avisa; dos revisores pueden responder sobre el mismo estado y vencer por último escritor, aunque auditoría conserve cambios. | Comparar versión para edición concurrente y diferenciar respuesta del estado. |
| Solicitar información | Sí | V previa | `requiere_informacion`, texto obligatorio; `POST /solicitudes-prestamos/{id}/aclaracion`, `guardarAclaracion` (dueño, estado y `updated_at`). | Solo texto ≤3000; no adjunta ni edita garantía, nombre, localidad o monto; no usa Mensajes. `updated_at` puede tener precisión insuficiente para cambios dentro del mismo segundo. | Definir revisión de datos/archivos y versión explícita si se amplía. |
| Solicitar cambios como corrección de campos | No | N/P | Solo existe el circuito de aclaración anterior. | El solicitante no puede corregir estructuralmente los datos. | Distinguir aclarar de corregir, si negocio lo requiere. |
| Aprobar / aceptar | Aprobación sí | V previa | `aprobada`; texto opcional. Mensaje predeterminado: la decisión no registra desembolso. | No hay acción separada «Aceptar», financiación o evaluación documentada más allá de texto/fotos. | Explicar lo que aprueba; definir actor y siguiente paso, si existe. |
| Rechazar | Sí | V previa | `rechazada` requiere explicación; final. | No admite recurso, reapertura ni nueva decisión sobre el mismo trámite. | Definir procedimiento de revisión posterior si corresponde. |
| Cancelar/cerrar, volver a pendiente | API parcial | P | `cerrada` y `pendiente` en validación; no se ofrecen como acciones en el modal; cancelar formulario solo abandona la edición. | No hay cancelación del solicitante, ni reapertura implementada. | Alinear catálogo de acciones, no habilitar anulaciones sin reglas. |
| Fotos, consulta e historial | Sí | V previa/P | `GET` propio, `/historial`, `/imagenes/{indice}`; `DetalleSolicitudPersonal`, `HistorialSolicitud`, `GaleriaSolicitud`. | La lista admin es completa sin paginar; sus etiquetas y el resumen de respuesta se repiten frente al historial. | Reusar resumen/modal e indicar volumen e historial disponible. |
| Desembolso, cobro, cuotas, intereses, custodia | No | N/D | `SolicitudPrestamo`; no FK en `MovimientoCaja`, no endpoints de dinero en `routes/api.php:114–118,160`. | Aprobar no permite concluir que haya préstamo otorgado. | Definir producto antes de diseñar obligaciones. |

**Estados de BD y API:** columna `string(30)` con `pendiente` por defecto (`2026_10_14_000005:19`), no enum/check en esa migración. Backend admite `pendiente`, `en_revision`, `requiere_informacion`, `aprobada`, `rechazada`, `cerrada`; UX filtra los seis, renderiza etiquetas de `presentacionSolicitud.ts`, y solo ofrece las acciones descritas. Las notificaciones usan un tipo genérico y enlace; no son almacén canónico del estado. Repetir la misma aprobación podría devolver éxito sin efecto si no hay cambio y el estado esperado coincide/se omite; con snapshot antiguo recibe 409. No se puede rechazar una aprobada ni sobrescribir su respuesta con una distinta por el flujo actual.

```mermaid
flowchart TD
    A["Alta → pendiente"] --> G["Grupo no final: pendiente / en_revision / requiere_informacion"]
    G -->|PATCH: transición disponible en API| G
    G -->|"Usuario aclara: requiere_informacion → en_revision"| G
    G -->|Aprobar| P["aprobada"]
    G -->|Rechazar con texto| R["rechazada"]
    G -->|"Cerrar: API, sin botón de préstamo"| C["cerrada"]
    P --> X["Sin transición posterior; repetición idéntica puede ser no-op"]
    R --> X
    C --> X
```

**Seguimiento:** `/ordenes?tab=solicitudes&tipo=prestamos&solicitud=…` se abre desde Perfil → Mi actividad o por redirección histórica de `/solicitar-prestamo?solicitud=…`. No queda historial debajo del formulario de alta. `DetalleSolicitudPersonal` muestra garantía, importe, localidad, fecha, estado, galería y última respuesta; excluye el texto repetido del historial personal cuando encuentra su evento, conserva el evento de cambio de estado. Si pide información, abre diálogo de aclaración; después recarga solicitudes. Si el ID no está disponible para la sesión, el componente no abre el modal y no explica el motivo específicamente. En Capacitor la ruta histórica de préstamo no se registra.

## 8. Inmuebles: publicación, interesados y citas

`F:PaginaInmueblesRedisenada.vue:111–168,219,266–305` → `crearInmueble` → `POST /inmuebles` → `B:ControladorServiciosEspeciales.php:275–337`. Campos: título ≤150, ciudad ≤120, zona opcional ≤150, tipos `casa/terreno/departamento/local/quinta/otro`, operación `venta/alquiler/anticretico`, precio solicitado positivo, descripción ≤5000, 1–8 imágenes (JPEG/PNG/WebP, 5 MiB, 8000×8000), aceptación obligatoria. Fecha de aceptación, usuario propietario, moderador y motivo quedan en BD. Precio público es separado cuando se establece; consultas públicas devuelven precio público **o solicitado como respaldo**, localidad/zona, texto, fotos y resumen de propietario, no email/teléfono del recurso admin. Inicio enlaza a Inmobiliaria; no presenta un listado inmobiliario equivalente al catálogo dedicado.

| Funcionalidad | Existe | Estado real | Evidencia en código | Problema | Mejora necesaria |
|---|---|---|---|---|---|
| Publicar y moderar | Sí | V previa/P | `GET /inmuebles`, `/inmuebles/{id}`, `/mis-inmuebles`; `PATCH A/inmuebles/{id}`; `ControladorServiciosEspeciales::revisarInmueble:137–179`. | Estados `pendiente`, `requiere_cambios`, `aprobado`, `rechazado`, `oculto`, `cerrado`. UI ofrece aprobar/requerir cambios/rechazar; API tolera motivo opcional; no hay edición/reenvío del propietario. Fotos se guardan en disco público desde el alta, aunque la API esconda la ficha. | Separar borrador y publicación; validar condiciones del propietario y acceso de medios pendientes. |
| Interesados y negociación | Sí | V previa | `PaginaDetalleInmueble` → `crearConversacionInmueble` → `POST /conversaciones`; `Conversacion::inmueble`; `GET A/inmuebles/{id}/interesados` (20). | Cada interesado tiene su conversación; no hay tabla paralela de interesados ni pipeline por trato. El cierre no cambia los estados de todos los chats. | Mostrar interesado del cierre, condición de los demás y sus citas sin inferir negociación del texto. |
| Agendar y listar citas | Sí | V previa | `CitasConversacion` → `agendarCita` → `POST A/conversaciones/{id}/citas`; `AgendaInmobiliaria` → `GET A/citas-inmobiliarias`; controlador:20–79,140–162. | Agenda de lista, no calendario; ni franjas configurables ni recordatorios programados; sin filtro exclusivo de inasistencia. | Definir agenda operativa y qué notificación aporta valor. |
| Confirmar/cancelar/cambiar/realizada/inasistencia | Sí | V previa/P | `actualizarCita` → `PATCH /conversaciones/{chat}/citas/{cita}`; `ControladorCitaInmobiliaria:82–185`. | UI compartida y backend por rol; Motivo vive en auditoría/mensaje, no en la fila de cita; cita cancelada pierde mutabilidad normal. | Contrastar todas las acciones por rol, historial de cambios y cierres. |
| Cerrar trato | Sí | V previa | `PanelGestionInmueble.vue:61–95` → `revisarInmueble` → `PATCH A/inmuebles/{id}`; `lockForUpdate`, `tieneCierre`. | Endpoint permite cierre sin interesado, la UI envía uno. Cita futura puede seguir activa tras el cierre. | Definir cuándo se permite cerrar fuera de chat y resolver las citas asociadas. |
| Registrar comisión | Sí | V previa/E contrato | Trato en Servicios → `registrarComisionInmueble` → `POST A/inmuebles/{id}/comision`; `guardarComision():208–227`; migración `2026_12_04_000001`. | La vía antigua de `registrar_cobro` dentro del cierre llama a la misma función con datos vacíos, sin exigir método. No hay parcial/corrección ni archivo probatorio específico. | Unificar confirmación de recepción y método; conciliación de históricos. |

```mermaid
flowchart LR
    P["Propietario envía ficha y fotos"] --> D["pendiente → moderación"]
    D -->|"requiere_cambios/rechazado"| R["Aviso y vista propia; sin edición"]
    D -->|aprobado| C["Catálogo inmobiliario"]
    C --> Q["Interesado → chat admin"]
    Q --> A["Agenda opcional"]
    Q --> T["Un cierre global del inmueble"]
    T --> F["Fuera del catálogo; comisión si corresponde"]
```

**Cita registrada:** `inmueble_id`, `conversacion_id`, `administrador_id`, inicio/fin, lugar, estado, UUID de creación, versión y timestamps (`2026_12_04_000003`). Inicio `Y-m-dTH:i` en Bolivia, en el futuro, duración 15–240 minutos, lugar ≤255; intervalos adyacentes pueden tocarse. Se verifica solapamiento de citas activas para el inmueble **o** responsable, con bloqueos de fila y UUID único por conversación/responsable. Al actualizar requiere versión, pertenencia de la cita al chat y rol. Confirmar exige pendiente y cita futura; solicitar nuevo horario desde pendiente/confirmada; reprogramar vuelve a pendiente; realizada/inasistencia después del inicio, salvo con reprogramación solicitada. Cancelar requiere motivo (≤300); ambas partes pueden cancelar. Se escribe auditoría, mensaje estructurado `cita_inmobiliaria` y aviso al otro lado con `?cita=ID`. Sin saldo.

```mermaid
flowchart LR
    A["Admin agenda: inmueble disponible + horario libre"] --> P["pendiente"]
    P --> C["confirmada"]
    P --> N["reprogramacion_solicitada"]
    C --> N
    N -->|"Admin propone otro horario"| P
    C -->|"Admin reprograma"| P
    P --> X["cancelada"]
    C --> X
    N --> X
    P -->|Después del inicio| V["realizada / inasistencia"]
    C -->|Después del inicio| V
```

### Cierre duplicado: conclusión, alcance y comisiones

- **Código actual:** el modal oculta la acción fuera de `aprobado`, usa guarda de envío y estado local; `revisarInmueble()` bloquea la fila antes de `tieneCierre()`. Este último detecta `estado=cerrado`, `resultado_cierre` o `servicio_cobrado_en`; si existe, rechaza **también** republicar. `cerrado_en` se escribe pero por sí solo no participa en el predicado: revisar si hay históricos discordantes. Cierre exige resultado del tipo; venta exige precio final; si llega un ID de conversación, debe pertenecer al inmueble. El propietario recibe aviso a `/inmuebles`, no al trato exacto; no hay mensaje financiero automático ni actualización global de interesados/citas.
- **Causa raíz funcional identificada:** en el comportamiento histórico podía registrarse un cierre sobre un inmueble ya cerrado; la protección actual valida el cierre persistido dentro de la transacción que lo escribe. En PostgreSQL local, la revisión previa identificó las auditorías 154 y 155 del inmueble #1, ambas con precio de cierre de Bs 1.500; la segunda ya tenía un cierre previo y no había asiento vinculado. No se releyeron filas en esta auditoría ni se infiere doble cobro. La fecha, versión desplegada y causa exacta en cada ambiente no se reconstruyeron aquí. La prueba existente `ServiciosEspecialesTest.php:127–175` cubre repetición, republicación, autorización y una comisión; la contención real en PostgreSQL es **V previa**, no reejecutada. Un botón obsoleto en otro chat sí puede intentar la acción antes de recargar, y el servidor debe rechazarlo.
- **Importes:** solicitado, publicado y final son distintos. `Inmueble::comisionAcordada()` usa `round(precio_cierre × porcentaje / 100, 2)` para venta; cargo fijo de alquiler; anticrético u otro, 0. Migración `2026_11_17_000001:39–40`: defaults 3% y Bs 100; los textos públicos asumen esos defaults aunque la fórmula usa los valores de la fila. Comisión registrada es `monto_servicio_cobrado` + `servicio_cobrado_en`; es declaración operativa, no cotejo de banco. Pendiente = comisión calculada para inmueble `cerrado` si ambos campos están vacíos. Existen históricos mostrados sin asiento; un importe o fecha histórica bloquea la repetición. Si un histórico se presenta cerrado por inferencia del recurso pero no tiene `estado=cerrado`, `registrarComisionInmueble` y `comision_pendiente` pueden discrepar de la vista.
- **Concurrencia:** cierre se representa en el propio inmueble y no en filas repetibles; comisión es movimiento con FK `inmueble_id` única, más bloqueo y validación de marcas. `registrar_cobro=true` es compatibilidad de API; no es el recorrido visible normal, pero permite un ingreso junto al cierre sin método. No hay reversión inmobiliaria específica.

```mermaid
flowchart TD
    A["Chat: Cerrar trato"] --> B["Bloquear fila de inmueble"]
    B --> C{"¿Ya cerrado o estado distinto de aprobado?"}
    C -->|Sí| R["409 o 422; sin nuevo registro"]
    C -->|No| D["Validar resultado, precio y chat si se envía"]
    D --> E["Cerrar; auditoría y aviso al propietario"]
    E --> F["Flujo visible: comisión pendiente si corresponde"]
    F --> G["Registrar cobro recibido: efectivo/QR"]
    E -.->|"Compatibilidad registrar_cobro=true"| H["Misma función de comisión sin método obligatorio"]
    G --> I["Ingreso único, fecha, responsable, importe"]
    H --> I
```

## 9. Productos solicitados

| Funcionalidad | Existe | Estado real | Evidencia en código | Problema | Mejora necesaria |
|---|---|---|---|---|---|
| Solicitar y seguir | Sí | I | `PaginaSolicitarProducto.vue` → `servicioServiciosEspeciales` → `POST/GET /solicitudes-productos`, aclaración e historial propios; `B:ControladorServiciosEspeciales.php:32–171`. | Nombre, localidad, descripción y hasta 4 fotos (5 MiB, 4000×4000). No se captura presupuesto en el formulario; la API aún lo acepta como decimal opcional y se muestra en contextos privados cuando existe. Aclaración solo de texto. | Definir si recuperar presupuesto privado y cómo corregir una solicitud. |
| Moderar, publicar y ocultar | Sí | V/P | `DetalleProductoSolicitadoAdmin` → `PATCH A/solicitudes-productos/{id}`; `actualizarSolicitudProducto:65–93`; `SolicitudProducto::fichaPublica`; `GET /necesidades-productos`. | Ocho fichas visibles más recientes; publicación en Inicio es un indicador independiente. `contenido_publico` es opcional; si falta, puede salir el texto original. La auditoría de revisión se registra antes de guardar ficha/visibilidad: cambiar solo la ficha puede dejar el cambio sin evento propio. | Exigir confirmación de la proyección pública y registrar cambios de publicación/retirada. |
| Ver fotos de referencia | Sí | I | GET público `/necesidades-productos/{id}/imagenes/{indice}` requiere visible + permiso de fotos, recodifica a PNG con GD; GET de `solicitudes-productos` exige dueño/admin. | La foto pública puede mostrar datos dentro de la imagen; sin GD no se sirve. No se verificó el runtime de fotos en esta auditoría. | Revisar contenido publicado y probar retirada de acceso/infraestructura GD. |
| «Tengo este producto» | Sí | V previa | `PaginaInicio` → `PaginaOfrecerProductoSolicitado` → `POST /necesidades-productos/{id}/ofrecer`; `ControladorOfertasSolicitud::abrir`, `2026_12_04_000010`. | Ruta intermedia de progreso/error, sin confirmación adicional. Dueño no puede autoofertar. Reutiliza chat del proveedor y no repite el mensaje inicial; una oferta nueva requiere visibilidad y solicitud elegible. | Preservar regreso tras login, reintento y enlace directo al chat. |
| Registrar oferta y negociar | Sí | I | `OfertasSolicitud` → `PUT A/solicitudes-productos/{id}/ofertas/{chat}`; `ControladorOfertasSolicitud::guardar`. | Administración estructura descripción, importe, observaciones, estado y publicación si aplica. Proveedor conversa y adjunta imágenes; el texto y la oferta no crean compra, reserva ni Caja. | Mostrar quién debe actuar y un enlace al chat sin mezclar participantes. |
| Proponer, interesarse o pedir cambios | Sí | I/P | `DetalleProductoSolicitadoAdmin`/`PanelSolicitudComercial` → `POST A/solicitudes-productos/{id}/propuestas`; `PropuestasSolicitudProducto` → `PATCH /solicitudes-productos/{id}/propuestas/{propuesta}`; `ControladorPropuestaProducto.php:18–119`. | Una propuesta `enviada` simultánea; dueño responde `interes`, `cambios_solicitados` con texto o `rechazada`. Interés comprueba disponibilidad pero no reserva ni paga; regresa a `en_revision`, las otras respuestas a `en_busqueda`. El aviso al equipo por respuesta no abre necesariamente el modal exacto. | Aclarar vigencia, sustitución y alcance del compromiso; enlace a la respuesta. |
| Convertir en orden | Sí | P/E | Propuesta interesada → chat con `propuesta_id` (`ControladorConversacion::crear`) → `POST A/conversaciones/{id}/operacion` → `ControladorOrdenesAdministrativo::crear/crearReventa`. | Intermediación iguala precio confirmado pero no exige el envío ofrecido, a diferencia de reventa. Una cancelación normal pasa a final `operacion_no_concretada`; tras devolver una reventa ya entregada, la solicitud puede quedar `atendida`. | Definir y aplicar la misma regla de acuerdo, recuperación y cierre en ambos caminos. |

El alta notifica al equipo con ID; la revisión usa `estado_esperado`, bloqueo, auditoría y aviso al solicitante; la aclaración comparte el mecanismo de préstamo. La propuesta propia genera además mensaje estructurado para el comprador; la propuesta de una publicación de tercero permite continuar en chat tras manifestar interés; el acuerdo de precio/compra necesita una segunda acción explícita del equipo. Crear una orden vinculada oculta la ficha y retira propuestas enviadas. Marcar `atendida` manualmente también está permitido desde la bandeja, sin exigir una orden: se necesita distinguir atención administrativa de entrega. La lista pública filtra por visibilidad, no por igualdad con `publicada`; enviar y responder propuesta cambia el estado sin cambiar esa bandera. `operacion_no_concretada` es final; una reventa cancelada antes de completar puede regresar a búsqueda sin volver a publicar de oficio.

**Flujo actual**

```mermaid
flowchart TD
    S["Alta privada → pendiente"] --> A["Revisión / aclaración / búsqueda"]
    A --> P["Publicado en Inicio: ficha pública y fotos optativas"]
    P --> O["Tengo este producto → login si procede → chat proveedor"]
    O --> Q["Oferta registrada"]
    A --> U["Propuesta de publicación disponible"]
    Q --> U
    Q --> C["Adquisición propia"]
    C --> R["Recojo → propuesta de producto propio o trato directo"]
    U --> I["Solicitante: interés / cambios / rechazo"]
    R --> I
    I -->|Interés| T["Chat comprador y orden explícita"]
    I -->|Cambios o rechazo| A
    R -->|Reventa directa habilitada si no hay propuesta en ese chat| T
    T --> E["Entrega → atendida"]
    T -->|Incidencia| F["No concretada o vuelta a búsqueda, según camino"]
```

**Flujo deseado, sujeto a decisión comercial**

```mermaid
flowchart LR
    S["Solicitud privada"] --> P["Revisar y aprobar una ficha pública explícita"]
    P --> O["Vincular oferta sin compartir datos entre partes"]
    O --> D{"Intermediación o adquisición"}
    D --> I["Confirmar propuesta y condiciones de intermediación"]
    D --> C["Comprar y registrar pago/recojo independientemente"]
    C --> R["Confirmar condiciones de reventa"]
    I --> T["Crear orden vinculada con condiciones vigentes"]
    R --> T
    T --> E["Entrega o incidencia: resolver estado y obligaciones"]
    E --> H["Historial coherente para cada participante"]
```

## 10. Adquisiciones y reventa

| Funcionalidad | Existe | Estado real | Evidencia en código | Problema | Mejora necesaria |
|---|---|---|---|---|---|
| Registrar compra acordada | Sí | V previa | `PanelSolicitudComercial` → `registrarCompra` → `POST A/conversaciones/{chat}/adquisiciones`; `ControladorAdquisiciones.php:80–145`. | Solo chat de proveedor no archivado; UUID de reintento, costo positivo, nombre, método, referencia de recojo, notas y foto opcionales; puede copiar foto del proveedor del mismo chat. Crea `Adquisicion` y `Producto` propio oculto/reservado. La misma clave en el mismo chat devuelve la compra previa sin comparar el nuevo contenido. | Mostrar el resultado persistido en reintento y decidir cuándo admitir compras adicionales. |
| Pagar, pedir QR y recoger | Sí | V previa/P | `eventoAdquisicion` → `POST A/adquisiciones/{id}/eventos`; `pagar/recoger/solicitarQr:210–276`. | QR requiere comprobante; pedir/recibir QR no es pago. Pago registra egreso, auditoría y aviso al proveedor; recojo activa unidad oculta, audita y no mueve dinero. Fecha declarada en Bolivia, no futura, sin orden temporal obligatorio entre pago/recojo. Unidad recogida se puede revender mientras proveedor sigue pendiente. | Definir si es crédito autorizado y quién lo controla. |
| Contactar comprador y revender | Sí | V previa/P | `contactarSolicitante` → `POST A/solicitudes-productos/{id}/contactar`; `crearOperacionDesdeConversacion` → `crearReventa:209–251`. | Reutiliza chat `compra_solicitud`, puede usar otro comprador. La adquisición debe pertenecer a la solicitud, estar recogida y no cancelada; producto activo. Con propuesta de esa unidad en ese chat exige interés, precio y envío si se ofreció. Sin propuesta admite trato directo. La orden arranca `producto_recibido` y no liquida proveedor. | Definir prioridad del solicitante original y qué puede ver cada comprador. |
| Cancelar, devolver al proveedor, recibir reintegro | Sí | I/P | `ControladorAdquisiciones.php:239–264`; evento `cancelar` requiere motivo y bloquea si hay venta vinculada que no está cancelada, reembolsada o devuelta. | Tras cancelar, devolución física (si hubo recojo) y reintegro total (si hubo pago) son independientes; devolución no mueve Caja, reintegro sí. Sin parcial ni comprobante propio del reintegro. | Mostrar y resolver cada obligación con evidencia y tratamiento de diferencias. |
| Inventario y compras administrativas | Sí | P/D | `ComprasAdministrativas`, `ResumenAdquisicion` → `GET A/adquisiciones` (20 por página); contexto y auditoría de compra en chat. | Filtros de pago, recojo, disponibles, vendidas y canceladas. Sin catálogo público propio, inventario de cantidades ni consolidación de retornos; estado vendido depende del producto actual. | Inventario interno si justificado; conservar unidad y trazabilidad de reventas anteriores. |

El servidor bloquea la solicitud al crear y una compra no cancelada o con devolución/reintegro pendientes impide otra. Eventos bloquean la adquisición; `2026_12_04_000011` tiene UUID/código y producto únicos y unicidad de concepto por adquisición en Caja. Cada compra tiene un proveedor; cada reventa tiene un comprador y es una `Orden` distinta. Salvo los eventos que escriben un mensaje estructurado o una notificación, el historial de compra se alimenta de auditoría administrativa; por eso el silencio en el chat no implica que no hubo un movimiento. El contexto de adquisición, las notas internas y la lista de chats son administrativos; descargas se autorizan aparte. Existe una asimetría: compra nueva tiene en cuenta canceladas con obligaciones pendientes, mientras la creación de orden de intermediación solo descarta adquisiciones no canceladas (líneas 123–131). Esto permite escenarios distintos para una misma solicitud y exige decidir si ambas rutas deben compartir la restricción. No se reprodujo.

```mermaid
flowchart TD
    O["Chat proveedor → compra acordada"] --> P["Pago al proveedor: egreso"]
    O --> R["Recojo: unidad disponible, aún oculta"]
    R --> C["Chat comprador → orden de reventa"]
    C --> E["Cobro y entrega: ingresos; sin pago de vendedor en orden"]
    C --> X["Cancelar / devolver reventa según etapa"]
    X --> R
    O --> A["Cancelar adquisición si no hay venta bloqueante"]
    A --> D["Devolver producto si se recogió"]
    A --> I["Recibir reintegro total si se pagó: ingreso"]
```

## 11. Ventas

| Funcionalidad | Existe | Estado real | Evidencia en código | Problema | Mejora necesaria |
|---|---|---|---|---|---|
| Crear acuerdo y reservar | Sí | I | `PanelOperacionVenta` → `crearOperacionDesdeConversacion` → `POST A/conversaciones/{id}/operacion`; `ControladorOrdenesAdministrativo.php:94–207`. | Admin define precio, envío, entrega y método; precio entre mínimo y publicado en intermediación. Bloquea chat/producto y comprueba disponibilidad; reserva, notifica ambas partes y audita. `reserva_vence_en` en modelo no demuestra caducidad automática. | Definir expiración y reintento de creación; conservar snapshot del acuerdo. |
| Recibir, trasladar, aceptar y entregar | Sí | I | `actualizarOperacion` → `PATCH A/ordenes/{id}`; acciones `confirmar_recepcion`, `marcar_en_camino`, `registrar_aceptacion`, `confirmar_entrega`. | Recepción antes de aceptación; QR anticipo de intermediación exige cobrar antes de recibir. Para ventas nuevas, entrega exige pago y aceptación; aceptación es declaración del administrador. `en_camino` es opcional. | Mostrar eventos confirmados y responsable, además del estado de cabecera. |
| Cobrar efectivo/QR | Sí | I | Mismo PATCH (`habilitar_qr`, `confirmar_pago`, `confirmar_ingreso_qr`, `verificar_sin_cobro`); `ControladorOrden.php:145–218` para subir/ver comprobante y QR. | El comprador sube comprobante; el equipo verifica. Rechazo avisa y permite reintento, sin inferir ausencia de pago. El hash de versión del comprobante que manda UI es opcional en el PATCH. | Exigir versión para revisión, conservar versiones y registrar evidencia de conciliación. |
| Liquidar al vendedor y reclamar | Sí | I/E | `POST A/ordenes/{id}/pago-vendedor`, `POST /ordenes/{id}/qr-vendedor`, `PATCH /ordenes/{id}/pago-vendedor`; `ControladorOrden.php:48–143`, controlador admin:391–447,578–598,707–723. | Liquida tras cobro y entrega. El formulario exige QR del vendedor y comprobante cuando el método es QR; el PATCH administrativo `registrar_pago_vendedor` registra pago y egreso sin esas validaciones. Venta queda `completada` incluso si falta confirmación del vendedor. | Unificar validación y mostrar confirmación/reclamo como obligación separada. |
| Gastos | API y lectura | P | PATCH `registrar_gasto` (`:273–286,600–608`), UUID, valida contenido de reintento; `MovimientoCaja` y seguimiento. | No se halló botón que emita esta acción en componentes Vue; no admite registrar sobre una orden final. | Definir si se habilita y cómo documentar gastos tardíos. |
| Cancelar, devolver o reembolsar | Sí | I/P | `PanelOperacionVenta`; PATCH `cancelar`, `iniciar_devolucion`, `confirmar_devolucion`, `registrar_reembolso`; `:610–705`. | Sin cobro ni producto de tercero recibido: posible cancelación. Con obligaciones: devolución física y reembolso total según hechos; venta de tercero entregada queda fuera de este flujo, reventa sí admite devolución tras completarse. Motivo y auditoría; no hay parcial. | Definir postventa para intermediación, reintegro parcial y recuperación de la solicitud. |

`PATCH` bloquea `Orden` y devuelve el recurso actualizado; el panel actualiza contexto, muestra próxima acción y repone guardas al recargar. Las acciones de Caja se ejecutan dentro de esa transacción y auditan `operacion_{accion}`; avisos según el hito. La carga del comprobante comprador solo cambia archivo/estado y avisa al equipo; reemplaza el archivo anterior (`ControladorOrden.php:157–176`), por lo que un asiento o auditoría no preservan por sí solos el documento exacto de una revisión anterior. Mantener la transferencia histórica y la rama sin `momento_pago` en pruebas: el código admite anteriores órdenes activas y marca producto vendido al cobro histórico, antes de entrega.

```mermaid
flowchart TD
    O["Acuerdo → orden y reserva"] --> M{"Modo"}
    M -->|Efectivo contra entrega| A["Recibir → aceptar"]
    M -->|QR contra entrega| B["Recibir → aceptar → habilitar QR"]
    M -->|QR anticipado| C["Habilitar QR → revisar pago"]
    B --> V["Comprobante o verificación en cuenta"]
    C --> V
    V -->|Rechazado| Y["Reintento o constatar ausencia de cobro"]
    V -->|Confirmado| P["Ingresos de producto y envío"]
    A --> P
    P --> E["Recepción y aceptación si faltan → entrega"]
    E -->|Intermediación| L["Pagar al vendedor → completada; confirmación o reclamo"]
    E -->|Reventa| F["Completada sin pago de vendedor"]
    O -.-> Z["Cancelación o devolución según cobro y custodia"]
    Y --> Z
    P -.-> Z
    F -.-> Z
    Z --> R["Retorno físico y/o reembolso total si corresponde"]
```

**Puntos de consistencia para verificar.** La orden usa marcas de recepción/aceptación/cobro además de un solo `estado`; cambios que pisan la cabecera no deben invalidar evidencia. El listado filtra entregas, cobros, comprobantes, vendedores, confirmaciones, finalizadas e incidencias con combinaciones distintas (`:31–91`), no son categorías disjuntas. En reventa ya entregada, `iniciarDevolucion()` llama al método que solo reabre una solicitud en `en_operacion`; la entrega ya la dejó `atendida`. El retorno físico y reembolso pueden concluir sin corregir ese estado. Es una discrepancia en código, pendiente de fijar comercialmente si procede reabrir o mantener atención histórica con un indicador de devolución.

## 12. Caja y fórmulas financieras

| Funcionalidad | Existe | Estado real | Evidencia en código | Problema | Mejora necesaria |
|---|---|---|---|---|---|
| Periodo y movimientos | Sí | I/P | Centro → `obtenerResumenCaja` → `GET A/caja/resumen`; `resumenCaja:340–389`; filtros por ambos límites en Bolivia, inclusivos, por defecto mes hasta hoy. | Todas las filas del periodo en memoria; tablero calcula mes con `now()` de la aplicación. La fila incluye concepto, actor, método, referencia y fecha, sin copia probatoria ni enlace universal al origen. «Ajustes» es un filtro de lectura; no se encontró flujo para crear ese tipo. | Misma zona, paginación y navegación a documento/operación; aclarar alcance del filtro. |
| Ingresos y egresos | Sí | V previa/P | `MovimientoCaja`, `movimiento`, `guardarComision`, `ControladorAdquisiciones::movimiento`. | Creación distribuida por controladores; reglas de unicidad distintas (bloqueo/validación para órdenes, índice para comisión/adquisición, UUID para gasto). No hay arqueo, asientos manuales ni reversión universal. | Mantener escritura en el hecho de negocio y definir correcciones auditables. |
| Pendientes | Sí | P | `resumenCaja:357–376`, `filtrarOrdenes:70–91`. | Cobro, vendedores, adquisiciones, reintegros y reembolsos son obligaciones actuales fuera del filtro de fecha; no incluye comisión inmobiliaria pendiente en esta agregación. No son flujo contabilizado. | Títulos inequívocos y cuadro separado de obligaciones, con enlace. |
| Entregas y utilidad | Sí | P | `Orden::recalcular:104–124`; `productos_vendidos` cuenta fecha de entrega; reembolso ajusta utilidad de orden. | Cuenta entregas incluso luego devueltas. Utilidad es margen operativo calculado, no flujo de Caja ni resultado contable. | Renombrar métricas y fijar definición de ventas netas/devueltas. |

| Magnitud | Fórmula y momento de registro |
|---|---|
| Total de orden | `redondear(precio_final + costo_envio, 2)`; `total_cobrado` existe desde el acuerdo: solo es cobro real al existir `pago_confirmado_en` y los asientos. |
| Cobro de venta y envío | `cobro_venta = precio_final`; `cobro_envio = costo_envio` cuando positivo; dos ingresos en la misma confirmación. Cobrado en ventas = suma de ambos conceptos del periodo; no descuenta reembolsos. |
| Intermediación | `pago_vendedor = precio_minimo_vendedor` de la orden (puede ser el acordado con el proveedor de una propuesta); `utilidad = precio_final − pago_vendedor − gastos`. `porcentaje_comision` y `comision` se recalculan a cero; el margen es la diferencia de precios. |
| Reventa | `pago_vendedor = 0`; `utilidad = precio_final − costo_adquisicion − gastos`. El costo se toma aunque esté sin pagar; el envío cobrado no suma a utilidad. El egreso por adquisición se registra al pagar y el reintegro total al recibirlo; un recojo o devolución física no altera Caja. |
| Reembolso de venta | Egreso por `total_cobrado` (producto + envío), con motivo y una vez por orden; utilidad pasa a `−gastos`. La adquisición sigue con sus marcas y obligaciones. |
| Comisión | Venta: `redondear(precio_cierre × porcentaje / 100, 2)`; alquiler: cargo fijo de la fila; ingreso `comision_inmobiliaria` solo al registrar recepción, incluida la compatibilidad indicada en §8. |
| Flujo del periodo | `redondear(Σ ingresos − Σ egresos, 2)`, alias `saldo`. Incluye `cobro_venta`, `cobro_envio`, `comision_inmobiliaria`, `reintegro_adquisicion` y egresos `pago_vendedor`, `gasto`, `reembolso_venta`, `pago_adquisicion`. No incorpora saldo inicial. |
| Obligaciones | Cobro: suma de total en ventas activas sin pago, excluyendo devolución; vendedor: importe en intermediaciones cobradas/entregadas no pagadas según filtro; reembolso: total cobrado en devolución pendiente sin reembolso. Compras: costos sin pago y no canceladas; reintegro: costos pagados de canceladas sin reintegrar. |

Ejemplo ilustrativo, sin datos del sistema: reventa Bs 150, envío Bs 10, adquisición Bs 100 y gasto Bs 5. Utilidad de orden Bs 45; si todos los hechos se registran dentro del mismo periodo, flujo Bs 55. Si proveedor aún no cobró, los Bs 100 son obligación actual y no egreso del periodo. El método en Caja de una orden se deriva de su método de pago (o método de liquidación para `pago_vendedor`); no se pregunta otro método específico al reembolsar ni al registrar gasto por esa vía.

```mermaid
flowchart LR
    S["Venta: cobro / vendedor / gasto / reembolso"] --> M["MovimientoCaja"]
    A["Adquisición: pago / reintegro"] --> M
    I["Inmueble: comisión recibida"] --> M
    M --> P["Filtrar por fecha del hecho"]
    P --> F["Ingresos, egresos, flujo neto"]
    O["Entidades: marcas de obligaciones"] --> D["Pendientes actuales"]
    F --> V["Vista Caja"]
    D --> V
    T["Texto libre, acuerdo, QR o comprobante sin confirmar"] --> X["Sin asiento"]
```

## 13. Mensajes

| Funcionalidad | Existe | Estado real | Evidencia en código | Problema | Mejora necesaria |
|---|---|---|---|---|---|
| Bandeja, búsqueda y filtros | Sí | V previa/P | `PaginaCentroMensajes` → `listarConversaciones` → `GET /conversaciones` o `A/conversaciones`; `ControladorConversacion:138–203`. | 20 por página; administración tiene búsqueda, filtros y conteos; Mi actividad usa solo la carga inicial. Intervalo de 5 s en bandeja y 2 s en chat. | Reusar paginación y medir costo antes de cambiar la estrategia de actualización. |
| Abrir chat, historial y enviar | Sí | V previa | `PaginaConversacion` → `obtenerConversacion/enviarMensaje` → `GET /conversaciones/{id}` y `POST …/mensajes`; `ControladorConversacion:256–317`, `ControladorMensaje:20–101`. | Carga hasta 50 mensajes y puede pedir anteriores; abrir normalmente marca lectura (no tratar como GET sin efectos). Texto, imagen privada y geolocalización compartida por el usuario como enlace en un mensaje. Respuestas rápidas preparan texto, no ejecutan el trámite. | Accesibilidad del compositor y legibilidad de marcadores de evento con historial largo. |
| Gestión administrativa | Sí | I/P | Menú de chat → `gestionarConversacion` → `PATCH A/conversaciones/{id}`, `GET …/asignables`; controlador:205–253. | Leer/no leída, pendiente/resuelta, archivar/restaurar y asignación a personal activo, auditados. Lectura admin compartida. Archivo bloquea órdenes activas/reclamo/atención pendiente; no controla citas o compras pendientes por esa misma regla. | Definir quién debe conservar atención y qué vínculos impiden archivar. |
| Paneles y eventos de negocio | Sí | V previa/P | `PanelOperacionVenta`, `PanelSolicitudComercial`, `PanelGestionInmueble`, `CitasConversacion`, `BurbujaMensaje`. | Mezcla historial de coordinación y botones de operaciones, pero cada acción llama su endpoint. Un evento estructurado puede enlazar cita, propuesta o compra; las actualizaciones no se reflejan todas como mensajes. | Enlace en ambos sentidos a un detalle canónico y distinguir mensajes de hitos persistidos. |

El envío comprueba policy antes y después de bloquear chat, guarda mensaje, sincroniza lecturas y avisa al interlocutor o al equipo según asignación; adjuntar imagen no registra cobro. El archivo pertenece a un mensaje del chat y su GET exige la misma policy. Las solicitudes de información de préstamos viven en historial/avisos independientes, sin chat.

## 14. Notificaciones

| Funcionalidad | Existe | Estado real | Evidencia en código | Problema | Mejora necesaria |
|---|---|---|---|---|---|
| Campana, listado y lectura | Sí | I/P | `BotonNotificaciones`, `PaginaNotificaciones` → `servicioNotificaciones` → `GET /notificaciones`, `PATCH /notificaciones/{id}/leer`, `PATCH /notificaciones/leer-todas`; `ControladorNotificacion.php:11–46`. | Solo 50 visibles, contador sobre todas las no leídas. Campana consulta cada 30 s con página visible; errores silenciosos allí, página con reintento. | Paginar y conservar un centro de avisos comunes para ambas navegaciones. |
| Abrir detalle relacionado | Sí | P | `ruta`, `datos` y `router/routes.ts`: solicitud con `?solicitud=`, cita con `?cita=`, ventas con `?tab=ventas`, chat con ID. | Algunos avisos llevan ID solo en `datos`; llevan a la lista general. Históricos de préstamo dependen de la bandera; enlaces de orden/venta pueden necesitar abrir el detalle manualmente. | Especificar un destino por tipo, compatibilidad y fallback visible para ID inaccesible. |
| Push | Sí | I | `Notificacion::booted` → `EnviarNotificacionPush` tras commit condicionado a configuración → FCM y `/dispositivos/push`. | El aviso persistido puede existir sin push por configuración, cola, dispositivo o preferencias. El job distingue mensajes, operaciones y otros tipos. | Verificar preferencia, apertura y entrega en entorno dedicado; no usar push como comprobante. |

## 15. Perfil

| Funcionalidad | Existe | Estado real | Evidencia en código | Problema | Mejora necesaria |
|---|---|---|---|---|---|
| Cuenta, edición y seguridad | Sí | I | `PaginaPerfil`, `PaginaEditarPerfil`, `PaginaAjustes` → `servicioPerfil`; `GET/PUT /perfil`, `PUT /perfil/contrasena`, `/telefono/verificacion`; `ControladorPerfil`, `ControladorFlujoTelefono`. | Roles y estado de verificación orientan los accesos; verificación de teléfono es flujo propio. Fotos de perfil/portada públicas por diseño. | Verificar coherencia del cambio de teléfono/sesión y mensajes de bloqueo en entrada a trámites. |
| Preferencias de venta y QR privado | Sí | I | `servicioPreferenciasVenta` → `GET/POST /perfil/preferencias-venta`; `ControladorPreferenciasVenta`. | El QR guardado puede copiarse a la orden; adquisición consulta el QR guardado del proveedor. Una preferencia no confirma pago. | Distinguir QR vigente del respaldo histórico de cada pago. |
| Perfil público y entrada Mi actividad | Sí | I | `/vendedores/:id` → `GET /usuarios/{id}/perfil`; `PaginaPerfil` enlaza `ordenes`; `ControladorPerfil::mostrarPublico`. | Perfil público y datos de cuenta tienen distintas proyecciones. La entrada agrupada mejora descubrimiento pero todavía hay accesos históricos. | Conservar nombres y redirecciones consistentes. |

## 16. Actividad personal

| Funcionalidad | Existe | Estado real | Evidencia en código | Problema | Mejora necesaria |
|---|---|---|---|---|---|
| Mis compras y ventas | Sí | I | `PaginaOrdenes` → `listarOrdenes/listarVentas` → `GET /ordenes`, `GET /ventas`; `ControladorOrden:18–45`, `RecursoOrden`. | Órdenes por comprador/vendedor; datos y comprobantes por rol. Compras soporta detalle por `?orden=`, Ventas expande ítem; cargas sin paginar. | Conservar detalle y estado por rol al volver desde mensajes/avisos. |
| Mis solicitudes y aclaración | Sí | V previa/P | `MisSolicitudes`, `DetalleSolicitudPersonal`, `HistorialSolicitud`; GET `/solicitudes-prestamos`, `/solicitudes-productos`, historiales e imágenes autorizadas. | Filtros y modal; unifica préstamos/productos/consultas inmobiliarias como vistas, sin mezclar entidades. ID propio no encontrado no tiene feedback específico en modal. | Diferenciar sin datos, sin permiso, enlace obsoleto y error de red. |
| Consultas, citas y publicaciones propias | Parcial | P | `MisSolicitudes` usa `listarConversaciones()` y filtra inmuebles; abre chat. `PaginaInmueblesRedisenada` usa `/mis-inmuebles`. | Consulta/cita vive en chat y ficha del propietario en inmobiliaria; las consultas antiguas fuera de los 20 chats cargados pueden faltar. | Consulta paginada por tipo y acceso claro a «Mis inmuebles». |

## 17. Seguridad, integridad, UX y reutilización

| Hallazgo | Evidencia, alcance y tratamiento |
|---|---|
| Autorización | `B:routes/api.php:61–166` aplica Sanctum y grupo admin con límite; `ConversacionPolicy` y guardas por dueño/chat/entidad sostienen el acceso individual. Asignar un chat a un administrador organiza el trabajo; la policy permite a otros administradores verlo. Controles Vue y bandera de plataforma solo gobiernan presentación. Confirmar en pruebas aisladas la matriz dueño/participante/admin/tercero y revisar mínima exposición en avisos y auditoría. |
| Medios | Garantía, imágenes de chat, comprobantes y QR de vendedores usan disco `local` y autorización de ruta; referencia de producto puede divulgarse explícitamente. Fotos inmobiliarias y QR de cobro configurado usan disco `public`: no equiparar endpoint autorizado con archivo privado. Considerar retención y migración de medios antes de cambiar URLs históricas. La API de configuración valida banco, titular, BOB e imagen, e inactiva la anterior; dos guardados concurrentes ameritan verificar la invariante de un QR activo. |
| Auditoría probatoria | Auditorías de cierre no son recibos. Preservar archivos asociados a confirmaciones y sus versiones; adjuntos reemplazables, notas sin respaldo adjunto y correcciones inexistentes complican conciliación. Validar descuento de datos sensibles de snapshots antes de ampliar su acceso y no corregir filas históricas sin fuente primaria. |
| Concurrencia | Existen bloqueos y unicidades específicas. PostgreSQL en fase futura: repetir mismo comando, competencia entre compra/orden/propuesta, cancelación vs. reventa, archivo vs. nueva obligación, sustitución de comprobante vs. revisión, y cierre/cita/comisión. Verificar cada resultado y ausencia de efectos dobles en Caja y avisos. |
| Distribución y responsividad | Centro adapta cuadrículas a 900/600 px, Servicios usa vista compacta a 600 px; `DialogoDetalleSolicitud` tiene cabecera/acciones fijas respecto del cuerpo, scroll interno, altura `dvh` y modo maximizado en móvil. Mensajes usa `visualViewport`, compone a dos y tres zonas según el espacio y abre panel contextual aparte en móvil. Las mediciones actuales fueron de render público; comprobar autenticadas, scroll interno, rotación, teclado, foco al abrir/cerrar y textos largos antes de dar por aceptada la UX. |
| Carga, error, vacío y éxito | Los formularios de préstamo y producto muestran confirmación y acceso a actividad; las bandejas ofrecen reintento y estados vacíos. Revisar operaciones sobre datos desactualizados, modales con acción en curso y errores de QR/soporte/reportes; evitar presentar una cifra estimada como hecho consumado. |
| Reutilizar | `DialogoDetalleSolicitud`, `GaleriaSolicitud`, `EstadoSolicitud`, `HistorialSolicitud`, `RespuestaSolicitud`, `SeguimientoOperacion`, `VistaComprobanteOperacion`, `ImagenPrivada`, `AgendaInmobiliaria` y `estadoOperacion.ts` ya resuelven parte del patrón. Homologar títulos, pendientes y estados donde representen la misma cosa. Las distintas audiencias (proveedor, comprador, operador) necesitan proyecciones separadas; evitar duplicar operación/Caja detrás de sus vistas. |
| Controles de presentación | Tarjetas resumen, badges de estado y etiquetas son lectura; tabs y botones de navegación solo cambian destino; respuestas rápidas del chat rellenan texto. Las mutaciones reales están en las matrices. `registrar_gasto`, cierre/cobro combinado y ciertas transiciones aparecen en la API sin botón equivalente. |

## 18. Decisiones de negocio que requieren definición

| Tema | Situación actual | Incertidumbre | Alternativas | Impacto |
|---|---|---|---|---|
| Significado de aprobar préstamo | Decisión de solicitud; no desembolsa. | ¿Es evaluación previa o compromiso de financiar? ¿Quién resuelve y puede reconsiderar? | Bandeja informativa explícita; preaprobación con vencimiento; producto financiero separado con contrato y hechos de Caja. | Textos, permisos, estados, soporte, nuevas entidades y obligaciones si hay financiación. |
| Datos y garantías de préstamo | Texto y fotos privadas, aclaración de texto. | ¿Quién puede corregir o adjuntar qué y por cuánto tiempo? | Conservar circuito; incorporar correcciones versionadas; expediente documental independiente. | Privacidad, almacenamiento, retención e historial. |
| Inmuebles y comisión | Un cierre global; cobro separado en UI; compatibilidad combinada en API; 3%/Bs 100 por defecto. | ¿Cuándo se cierra sin interesado? ¿Cuándo se cobra, modifica, devuelve o aplica a anticrético? | Confirmación separada y obligatoria; admitir cierre+cobro con las mismas exigencias; pactar tarifa por inmueble y anexar evidencia. | Contrato, Caja, citas, avisos y conciliación histórica. |
| Publicación de necesidad | Ficha independiente opcional, fotos optativas, sin presupuesto público estructurado. | ¿Presupuesto privado obligatorio/opcional? ¿Quién aprueba fotos y retirada? | Conservar formulario actual; recuperar importe privado; exigir ficha explícita revisada y opción de retirar. | Privacidad y compatibilidad de publicaciones anteriores. |
| Propuestas e intermediación | Interés no reserva; envío ofrecido se exige en reventa con propuesta, no en intermediación. | ¿Qué condiciones son vinculantes y cuándo vence la oferta? | Indicativa sin reserva; aceptación con condiciones obligatorias y versión; reserva explícita con expiración. | Nuevo significado de estados, disponibilidad y reintentos. |
| Adquisición y reventa | Una unidad oculta por compra; puede revenderse recogida aunque siga impaga; comprador puede ser distinto del solicitante. | ¿Se permite crédito, múltiples compras, catálogo propio y venta a terceros? | Flujo exclusivo por solicitud; inventario interno con ventas independientes; catálogo público separado. | Costo, acceso por rol, deuda de proveedores, reservas e inventario. |
| Incidencias y retoma de solicitud | Reversión total; obligaciones físicas y monetarias separadas; reventa entregada puede dejar solicitud atendida después de retorno. | ¿Reabrir, mantener atención histórica o mostrar ambos? ¿Qué pasa con parcialmente devuelto/reintegrado? | Reapertura controlada; nuevo trámite vinculado; registrar incidencias y ajustes parciales. | Caja, estado de solicitud, trazabilidad del producto y atención postventa. |
| Métricas y conciliación | Flujo neto por periodo, entregas brutas y pendientes actuales. | ¿Cuándo se reconoce venta neta? ¿Se necesita saldo real, método del reintegro y conciliación con banco/efectivo? | Renombrar indicadores; exportar diario conciliable; saldos/ajustes separados si el alcance crece. | Reportes, cortes, documentación y permisos contables. |
| Mensajes y avisos | Chat de atención, archivos y eventos; rutas históricas y push configurable. | ¿Quién conserva responsabilidad y qué avisos deben llegar a cada canal/plataforma? | Campana canónica más enlaces profundos; avisos selectivos y recordatorios; inbox personal de obligaciones. | Acceso, volumen de avisos, compatibilidad web/Capacitor. |

## 19. Prioridades y plan preliminar

Los nombres en la columna de archivos son puntos iniciales de cambio futuro. Las decisiones anteriores condicionan el diseño; no se aplicó ninguna de estas fases.

| Fase / prioridad y motivo | Dependencias y archivos candidatos | Riesgo y migraciones futuras | Pruebas y criterio de aceptación |
|---|---|---|---|
| **0 · P0. Fijar línea base y conciliar históricos**: antes de corregir, distinguir auditoría de dinero recibido. | Permisos de lectura y evidencia existente; `AuditoriaAdministrativa`, `MovimientoCaja`, `Inmueble`, migraciones `000001`/`000008`; contrastar revisión desplegada local/producción si se autoriza. | Alto si se deduce cobro de una auditoría. Sin migración en esta fase; no alterar registros históricos. | Inventario anonimizado por cierre, evidencia de recepción, marca y asiento; cada discrepancia queda justificada o pendiente sin reasignar cobros. |
| **1 · P0. Unificar validaciones de cobro y proteger evidencias**: una vía heredada puede saltar los requisitos de la vista. | Decisiones de comisión, liquidación y retención; `Administracion/ControladorServiciosEspeciales.php`, `ControladorOrdenesAdministrativo.php`, `ControladorOrden.php`, `PanelGestionInmueble`, `PanelOperacionVenta`, `VistaComprobanteOperacion`. | Alto: clientes antiguos, archivos previos y cambios simultáneos. Si se adopta historial probatorio, migración aditiva para comprobantes/versiones; verificar integridad antes de imponer restricciones; sin fabricar anexos anteriores. | `ServiciosEspecialesTest`, `FlujoVentasAdministrativoTest` más casos de rutas heredadas, cambio de comprobante y contención PostgreSQL. Un único cierre y asiento, mismas guardas por cualquier entrada, lectura histórica disponible. |
| **2 · P1. Alinear productos, adquisición y órdenes**: mismo hecho debe dejar estados y montos coherentes. | Decidir precio/envío, compras pendientes, crédito, retiro público y devoluciones. `ControladorPropuestaProducto`, `ControladorAdquisiciones`, ambos controladores de Servicios Especiales, `ControladorOrdenesAdministrativo`, `PanelSolicitudComercial`, `MisSolicitudes`. | Alto en estados y visibilidad históricos. Sin migración si basta lógica; si hay estados/eventos nuevos, cambios aditivos y clasificación explícita de históricos. | Tests de privacidad, ficha pública, oferta y confirmación; compra concurrente, compra/orden cruzadas, venta a tercero, devolución tras entrega, dos chats y conectividad intermitente. Condiciones concordantes y retorno con obligaciones inequívocas, sin duplicar existencias ni Caja. |
| **3 · P1. Aclarar el producto Préstamos**: evitar que una resolución se interprete como desembolso. | Acordar definición y bandera web/Capacitor; `PaginaPrestamosRedisenada`, `MisSolicitudes`, `HistorialPrestamo`, ambos controladores de Servicios Especiales, router y Quasar. | Medio si clarifica UI/transiciones; alto si crea financiación real. Sin migración para copy; versionado aditivo si se amplía expediente; gestión financiera en alcance propio. | Flujo dueño/admin, archivos, UUID, aclaración, decisión final, conflictos, enlaces antiguos y trato multiplataforma. Aprobar no mueve dinero; resultado y siguiente paso inequívocos. |
| **4 · P1. Caja y seguimiento de obligaciones**: reducir lectura contable incorrecta. | Línea base y definición de periodos/estado; `resumenCaja`, `ControladorPanelAdministrativo`, `PaginaOperacionesAdministrativas`, `ComprasAdministrativas`, `SeguimientoOperacion`. | Medio: cambiar `saldo` o `productos_vendidos` afecta consumidores. Introducir métricas nuevas antes de deprecar alias; migrar solo si hay ajustes o metadatos de conciliación acordados. | Casos con fecha Bolivia, devolución otro mes, pagos/reintegros separados, órdenes históricas, comisiones y gastos. El total coincide con sus movimientos y el indicador identifica fecha y origen. |
| **5 · P2. Navegación, mensajería y accesibilidad**: reducir pasos y vistas discordantes. | Fases 1–4 para semántica; `PaginaCentroMensajes`, `PaginaConversacion`, `DialogoDetalleSolicitud`, `BotonNotificaciones`, `PaginaNotificaciones`, `MisSolicitudes`, `routes.ts` y layouts. | Medio: romper avisos antiguos, perder foco o lectura; sin migraciones salvo paginación/índices justificados por medición. | Chromium 320–1920 px y móvil físico, orientación, teclado, foco, tiempos, permisos, carga/vacío/error/éxito, URL histórica y back. Próxima acción y origen visibles, sin desborde ni pérdida de borrador. |

## 20. Cierre

La auditoría documenta doce módulos y sus conexiones. Los flujos esenciales existen, con límites claros: **evaluar no es desembolsar; cerrar un inmueble no acredita comisión; mostrar QR o recibir un comprobante no acredita cobro; comprar y revender son operaciones independientes**. Los riesgos más urgentes son las validaciones divergentes entre rutas administrativas, la preservación de comprobantes y la coherencia de solicitudes al revertir una operación. Se recomienda resolver esos contratos y el significado de aprobación en préstamo antes de ampliar los módulos.
