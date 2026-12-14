# Anexo técnico verificable — Comarapa Market

**Fecha de corte:** 30 de noviembre de 2026  
**Propósito:** servir como fuente técnica para la elaboración del proyecto de grado y sus anexos.  
**Fuentes verificadas:** código fuente actual del frontend y backend, rutas de Laravel, migraciones, modelos, controladores, historial Git, archivos de dependencias, configuración Android y ejecución local de pruebas automatizadas.

> Este documento no contiene contraseñas, claves privadas, tokens, credenciales de base de datos, direcciones IP privadas ni el contenido de archivos `.env`.

## 1. Resumen del sistema

Comarapa Market es una plataforma multiplataforma de intermediación comercial local. Permite publicar productos e inmuebles, consultar ofertas, registrar necesidades de compra y comunicarse con el equipo administrativo. La administración modera contenido, centraliza conversaciones, negocia precios, coordina cobros y entregas, registra pagos al vendedor, controla caja y mantiene auditoría de las acciones sensibles.

La solución se compone de:

- una API REST construida con Laravel;
- una aplicación web responsiva desarrollada con Vue 3 y Quasar;
- una aplicación Android empaquetada mediante Capacitor;
- PostgreSQL como base de datos relacional;
- Firebase Cloud Messaging para notificaciones push;
- Nginx y PHP-FPM en un VPS con Ubuntu Server;
- almacenamiento de imágenes y documentos mediante el sistema de archivos de Laravel.

## 2. Funcionalidades implementadas

### 2.1 Acceso, cuenta y seguridad

- Registro mediante número de teléfono, nombre y contraseña.
- Correo electrónico opcional para usuarios comunes y obligatorio para personal administrativo.
- Inicio de sesión mediante teléfono o correo electrónico.
- Tokens personales con Laravel Sanctum.
- Cierre de sesión y revocación del token actual.
- Recuperación manual asistida de contraseña mediante solicitud, código temporal y confirmación.
- Verificación manual del teléfono con código de duración limitada.
- Conservación de una solicitud activa para evitar generar códigos incompatibles durante el mismo proceso.
- Estado de cuenta: activa, suspendida o bloqueada.
- Cierre de sesiones activas cuando la administración sanciona una cuenta.
- Registro de aceptación y versión de términos y condiciones.
- Limitación de solicitudes mediante `throttle` en autenticación, recuperación, contenido y administración.
- Separación de permisos para usuario, administrador y superadministrador.

### 2.2 Perfil de usuario

- Fotografía de perfil.
- Imagen de portada.
- Biografía.
- Ubicación pública general.
- Indicador de teléfono verificado.
- Consulta de perfil propio y perfiles públicos.
- Cambio de contraseña.
- Preferencias de cobro del vendedor: efectivo o QR.
- Almacenamiento reutilizable del QR del vendedor.
- Dirección y enlace de ubicación de recolección preferidos.
- Publicaciones propias, guardados, compras, soporte y servicios especiales desde el perfil.
- Preferencia de tema claro u oscuro en el cliente.

### 2.3 Marketplace de productos

- Catálogo público de productos aprobados y disponibles.
- Acceso de visitantes sin cuenta para explorar el inicio, búsqueda y detalle.
- Búsqueda, filtrado por categoría y paginación/carga incremental.
- Categorías: Vehículos, Tecnología, Hogar, Ropa y Otros.
- Creación de publicaciones por usuarios verificados.
- Carga de una o varias imágenes.
- Título, descripción, categoría, ubicación, precio público y precio mínimo.
- Calificación del estado físico del producto de 1 a 10.
- Captura de dirección de recolección y enlace de ubicación.
- Edición y eliminación lógica de publicaciones propias.
- Separación entre cambios automáticos y cambios sensibles pendientes de moderación.
- Guardado de publicaciones para revisarlas posteriormente.
- Compartir publicación mediante mecanismos disponibles en el dispositivo.
- Reportar publicaciones o usuarios.
- Recomendaciones de productos relacionados.
- Visualización del perfil del vendedor.
- Publicaciones solicitadas o necesidades de compra diferenciadas de productos en venta.

### 2.4 Moderación de publicaciones

- Cola administrativa de publicaciones nuevas y actualizaciones sensibles.
- Aprobación, rechazo, solicitud de correcciones u ocultamiento.
- Motivo de moderación y registro del revisor y fecha.
- Notificación al propietario sobre la decisión.
- Edición de precios comerciales por administración.
- Auditoría de cambios anteriores y nuevos.
- Una publicación vendida deja de estar disponible en el catálogo.

### 2.5 Mensajería centralizada

- El comprador o interesado se comunica con el equipo de Comarapa Market, no directamente con el vendedor.
- Conversaciones asociadas a un producto o inmueble.
- Bandeja del usuario y bandeja administrativa.
- Mensajes enviados por usuario o administrador.
- Diferenciación visual entre mensajes propios y recibidos.
- Indicadores de conversaciones no leídas para usuario y administración.
- Actualización periódica del chat y notificaciones de nuevos mensajes.
- Envío de ubicación dentro de la conversación.
- Asociación de una conversación a una operación comercial.
- Archivo/cierre de conversaciones.

### 2.6 Operaciones de venta

- Creación de una operación desde una conversación por un administrador.
- Registro de precio publicado, precio mínimo del vendedor y precio final negociado.
- Registro separado del costo de envío y total cobrado.
- Dirección y ubicación de recolección y entrega.
- Método de pago del comprador.
- Activación controlada del QR institucional.
- Descarga del QR por el comprador.
- Carga y revisión del comprobante de pago.
- Confirmación o rechazo del comprobante.
- El producto se marca vendido únicamente al confirmarse el pago.
- Registro de recepción del producto y entrega al comprador.
- Pago al vendedor por efectivo o QR.
- QR del vendedor y comprobante de pago al vendedor.
- Confirmación o reporte del pago por parte del vendedor.
- Cierre completo o cancelación motivada de la operación.
- Notificaciones al comprador y vendedor durante las etapas relevantes.

### 2.7 Caja y trazabilidad financiera

- Registro de ingresos y egresos vinculados a una orden.
- Concepto, monto, método, referencia, notas, responsable y fecha.
- Resumen de productos vendidos, ingresos, egresos y saldo.
- Registro del total cobrado, pago al vendedor, gastos y utilidad.
- Historial de ventas y movimientos de caja.
- La integración no utiliza una pasarela de pago: el pago se valida de forma administrativa mediante QR o efectivo.

### 2.8 Inmuebles

- Publicación de inmuebles con título, ciudad, zona, tipo, operación, precio, descripción e imágenes.
- Moderación administrativa: pendiente, requiere cambios, aprobado, rechazado, oculto o cerrado.
- Detalle público de un inmueble aprobado.
- Conversación y consulta gestionadas por administración.
- Resultado de cierre: vendido, alquilado o anticrético.
- Registro del precio de cierre y del servicio cobrado.
- Parámetros comerciales existentes en base de datos: porcentaje de servicio de venta y cargo de alquiler.

### 2.9 Solicitudes especiales

- Solicitud de un producto que el usuario necesita comprar.
- Presupuesto, ciudad y descripción de la necesidad.
- Gestión administrativa y respuesta al solicitante.
- Solicitudes privadas respaldadas por garantía, implementadas técnicamente en web y backend.
- Imágenes del objeto ofrecido como garantía.
- **Restricción vigente:** esta última función no se muestra en Android mientras no se cumplan los requisitos documentales y regulatorios exigidos por Google Play para funciones financieras.

### 2.10 Soporte, reportes y notificaciones

- Solicitud de soporte general o vinculada a una publicación activa.
- Asignación de casos, estados, respuesta y notas internas.
- Reportes por categoría contra producto o usuario.
- Resolución administrativa de reportes.
- Notificaciones internas persistentes, lectura individual y lectura masiva.
- Notificaciones web y push Android mediante Firebase Cloud Messaging.
- Registro de varios dispositivos por usuario y eliminación de tokens inválidos.

### 2.11 Panel administrativo

- Resumen de usuarios, publicaciones, moderación y actividad.
- Gestión de usuarios y sanciones.
- Moderación de publicaciones.
- Auditoría administrativa.
- Mensajería centralizada.
- Creación y seguimiento de operaciones.
- Ventas, caja, QR institucional, soporte y reportes.
- Gestión de productos solicitados, inmuebles y solicitudes privadas.
- Gestión de solicitudes de verificación y recuperación.
- Diseño responsivo para escritorio, tablet y teléfono.

## 3. API REST implementada

La base lógica es `/api/v1`. Los endpoints protegidos requieren token Bearer de Sanctum. Los endpoints marcados como “verificado” exigen además teléfono verificado.

### 3.1 Endpoints públicos

| Método | Ruta | Finalidad |
|---|---|---|
| GET | `/estado` | Comprobar disponibilidad y versión de la API. |
| GET | `/categorias` | Listar categorías. |
| GET | `/productos` | Catálogo paginado y filtrable. |
| GET | `/productos/{producto}` | Detalle público del producto aprobado. |
| GET | `/inmuebles` | Listar inmuebles aprobados. |
| GET | `/inmuebles/{inmueble}` | Detalle público del inmueble. |
| GET | `/necesidades-productos` | Necesidades de compra publicadas. |
| GET | `/usuarios/{usuario}/perfil` | Perfil público. |
| POST | `/registro` | Crear cuenta y aceptar términos. |
| POST | `/iniciar-sesion` | Autenticar por teléfono o correo. |
| POST | `/recuperar-contrasena` | Crear solicitud de recuperación. |
| POST | `/recuperar-contrasena/estado` | Consultar estado de la solicitud. |
| POST | `/recuperar-contrasena/verificar` | Validar código autorizado. |
| POST | `/restablecer-contrasena` | Establecer nueva contraseña. |

### 3.2 Cuenta y perfil autenticados

| Método | Ruta | Finalidad |
|---|---|---|
| POST | `/cerrar-sesion` | Revocar sesión actual. |
| GET | `/usuario` | Obtener usuario autenticado. |
| GET | `/perfil` | Consultar perfil propio. |
| PUT | `/perfil` | Editar datos, fotos y biografía. |
| PUT | `/perfil/contrasena` | Cambiar contraseña. |
| GET | `/perfil/preferencias-venta` | Obtener cobro y recolección preferidos. |
| POST | `/perfil/preferencias-venta` | Guardar cobro, QR y ubicación preferidos. |

### 3.3 Productos

| Método | Ruta | Finalidad |
|---|---|---|
| POST | `/productos` | Crear producto; requiere teléfono verificado. |
| GET | `/mis-publicaciones` | Listar publicaciones propias. |
| PUT/PATCH | `/productos/{producto}` | Actualizar una publicación propia. |
| DELETE | `/productos/{producto}` | Eliminar lógicamente una publicación. |

### 3.4 Conversaciones y mensajes

| Método | Ruta | Finalidad |
|---|---|---|
| GET | `/conversaciones` | Bandeja del usuario. |
| POST | `/conversaciones` | Iniciar consulta; requiere teléfono verificado. |
| GET | `/conversaciones/{conversacion}` | Ver conversación autorizada. |
| POST | `/conversaciones/{conversacion}/mensajes` | Enviar mensaje. |

### 3.5 Notificaciones y dispositivos

| Método | Ruta | Finalidad |
|---|---|---|
| GET | `/notificaciones` | Listar notificaciones. |
| PATCH | `/notificaciones/leer-todas` | Marcar todas como leídas. |
| PATCH | `/notificaciones/{notificacion}/leer` | Marcar una como leída. |
| POST | `/dispositivos/push` | Registrar token de dispositivo. |
| DELETE | `/dispositivos/push` | Eliminar token de dispositivo. |

### 3.6 Órdenes, ventas y pagos

| Método | Ruta | Finalidad |
|---|---|---|
| GET | `/ordenes` | Consultar operaciones relacionadas con el usuario. |
| GET | `/ventas` | Consultar ventas del usuario. |
| POST | `/ordenes/{orden}/comprobante` | Subir comprobante del comprador. |
| GET | `/ordenes/{orden}/comprobante` | Descargar comprobante autorizado. |
| GET | `/ordenes/{orden}/qr` | Descargar QR institucional. |
| POST | `/ordenes/{orden}/qr-vendedor` | Subir QR del vendedor. |
| GET | `/ordenes/{orden}/qr-vendedor` | Descargar QR del vendedor. |
| GET | `/ordenes/{orden}/comprobante-pago-vendedor` | Ver comprobante del pago al vendedor. |
| PATCH | `/ordenes/{orden}/pago-vendedor` | Confirmar o reportar pago recibido. |

### 3.7 Soporte, reportes y servicios especiales

| Método | Ruta | Finalidad |
|---|---|---|
| POST | `/reportes` | Crear reporte. |
| POST | `/soporte` | Crear caso de soporte. |
| GET | `/soporte` | Historial de soporte. |
| GET | `/soporte/publicaciones-activas` | Productos propios asociables al caso. |
| POST | `/solicitudes-productos` | Crear necesidad de compra verificada. |
| GET | `/solicitudes-productos` | Consultar solicitudes propias. |
| POST | `/inmuebles` | Publicar inmueble; requiere verificación. |
| GET | `/mis-inmuebles` | Listar inmuebles propios. |
| POST | `/solicitudes-prestamos` | Crear solicitud privada verificada (solo web). |
| GET | `/solicitudes-prestamos` | Consultar solicitudes privadas propias. |
| GET | `/solicitudes-prestamos/{solicitud}/imagenes/{indice}` | Descargar garantía autorizada. |

### 3.8 Verificación de teléfono

| Método | Ruta | Finalidad |
|---|---|---|
| GET | `/telefono/verificacion` | Estado de verificación activa. |
| POST | `/telefono/verificacion` | Crear o conservar solicitud vigente. |
| POST | `/telefono/verificacion/confirmar` | Confirmar código recibido. |

### 3.9 Administración

Todos los endpoints siguientes requieren autenticación, rol administrativo y limitación de frecuencia:

| Método | Ruta | Finalidad |
|---|---|---|
| GET | `/administracion/resumen` | Métricas del panel. |
| GET | `/administracion/auditoria` | Historial de acciones administrativas. |
| GET | `/administracion/usuarios` | Buscar y filtrar usuarios. |
| PATCH | `/administracion/usuarios/{usuario}/estado` | Activar, suspender o bloquear. |
| PATCH | `/administracion/usuarios/{usuario}/rol` | Cambiar rol; solo superadministrador. |
| GET | `/administracion/publicaciones` | Cola y catálogo administrativo. |
| PATCH | `/administracion/publicaciones/{producto}/moderacion` | Resolver moderación. |
| PATCH | `/administracion/publicaciones/{producto}/precios` | Gestionar precios comerciales. |
| GET | `/administracion/conversaciones` | Bandeja administrativa. |
| GET | `/administracion/conversaciones/{conversacion}` | Ver conversación y contexto comercial. |
| POST | `/administracion/conversaciones/{conversacion}/mensajes` | Responder al usuario. |
| POST | `/administracion/conversaciones/{conversacion}/operacion` | Iniciar operación de venta. |
| GET | `/administracion/ordenes` | Listar operaciones. |
| PATCH | `/administracion/ordenes/{orden}` | Ejecutar transición comercial. |
| POST | `/administracion/ordenes/{orden}/pago-vendedor` | Registrar pago al vendedor. |
| GET | `/administracion/caja/resumen` | Resumen y movimientos de caja. |
| GET | `/administracion/configuracion-pago` | Consultar QR institucional. |
| POST | `/administracion/configuracion-pago` | Actualizar QR institucional. |
| GET | `/administracion/reportes` | Listar reportes. |
| PATCH | `/administracion/reportes/{reporte}` | Resolver reporte. |
| GET | `/administracion/soporte` | Listar soporte. |
| PATCH | `/administracion/soporte/{solicitud}` | Atender soporte. |
| GET | `/administracion/servicios-especiales` | Resumen de solicitudes e inmuebles. |
| PATCH | `/administracion/solicitudes-productos/{solicitud}` | Gestionar necesidad. |
| PATCH | `/administracion/solicitudes-prestamos/{solicitud}` | Gestionar solicitud privada. |
| PATCH | `/administracion/inmuebles/{inmueble}` | Moderar o cerrar inmueble. |
| GET | `/administracion/verificaciones-telefono` | Listar verificaciones pendientes. |
| PATCH | `/administracion/verificaciones-telefono/{solicitud}` | Aprobar o rechazar solicitud. |
| POST | `/administracion/verificaciones-telefono/{solicitud}/preparar-envio` | Preparar código vigente para envío. |

## 4. Estructura real de PostgreSQL

La estructura se gestiona mediante **39 migraciones versionadas**. La base contiene 26 tablas: 18 tablas de negocio/autenticación y 8 tablas internas del framework.

### 4.1 Tablas de dominio

| Tabla | Columnas principales | Relaciones y restricciones relevantes |
|---|---|---|
| `users` | id, name, email nullable/unique, telefono nullable/unique, password, rol, estado_cuenta, foto_perfil, foto_portada, biografia, ubicacion, telefono_verificado_en, terminos_aceptados_en, version_terminos, motivo_sancion, suspendido_hasta, metodo_pago_preferido, qr_pago_path, direccion_recoleccion_preferida, ubicacion_recoleccion_preferida_url, timestamps | Entidad central. Email puede ser nulo para usuario común. |
| `categorias` | id, nombre unique, slug unique, timestamps | Uno a muchos con productos. |
| `productos` | id, usuario_id, categoria_id, titulo, precio, precio_solicitado, precio_minimo, comision, precio_final, descripcion, estado_producto, ubicacion, direccion_recoleccion, ubicacion_recoleccion_url, imagen, imagenes JSON, estado, estado_moderacion, motivo_moderacion, actualizacion_pendiente JSON, actualizacion_solicitada_en, revisado_por, revisado_en, timestamps, deleted_at | FK a usuario, categoría y revisor; índices por estado, moderación y fecha; borrado lógico. |
| `conversaciones` | id, producto_id nullable, inmueble_id nullable, comprador_id, vendedor_id, usuario_id, administrador_id, tipo, estado, notas_internas, leida_administracion_en, leida_usuario_en, timestamps | Puede pertenecer a producto o inmueble; centralizada con administración. |
| `mensajes` | id, conversacion_id, remitente_id, contenido, timestamps | Eliminación en cascada con conversación; índice por fecha. |
| `notificaciones` | id, usuario_id, tipo, titulo, mensaje, ruta, datos JSON, leida_en, timestamps | Notificación persistente por usuario. |
| `auditorias_administrativas` | id, actor_id, accion, entidad_tipo, entidad_id, descripcion, valores_anteriores JSON, valores_nuevos JSON, direccion_ip, agente_usuario, created_at | Registro inmutable de acciones sensibles. |
| `solicitudes_soporte` | id, usuario_id, producto_id nullable, asignado_a, asunto, mensaje, estado, notas_internas, respuesta, timestamps | Puede vincularse a producto y administrador. |
| `reportes` | id, reportante_id, producto_id, usuario_reportado_id, asignado_a, categoria, descripcion, estado, resolucion, timestamps | Admite reporte de contenido o usuario. |
| `ordenes` | id, codigo unique, producto_id, conversacion_id, comprador_id, vendedor_id, administrador_id, precio, precio_publicado, precio_minimo_vendedor, precio_final, costo_envio, total_cobrado, comision, porcentaje_comision, pago_vendedor, gastos, utilidad, estado, metodo_pago, metodo_pago_vendedor, qr_habilitado, configuracion_pago_id, direcciones/ubicaciones, archivos de QR y comprobantes, marcas de tiempo de cada etapa, notas, motivo_cancelacion, timestamps | Operación comercial completa; varias FK restrictivas o anulables según trazabilidad. |
| `configuraciones_pago` | id, banco, titular, moneda, imagen_qr, activo, creado_por, timestamps | QR institucional administrado y versionable. |
| `movimientos_caja` | id, orden_id, registrado_por, tipo, concepto, monto, metodo_pago, referencia, notas, registrado_en, timestamps | Índices por orden/concepto y tipo/fecha. |
| `solicitudes_productos` | id, usuario_id, asignado_a, nombre, ciudad, presupuesto, descripcion, estado, respuesta, timestamps | Necesidades de compradores. |
| `inmuebles` | id, usuario_id, revisado_por, titulo, ciudad, zona, tipo_inmueble, tipo_operacion, precio_solicitado, precio_publico, porcentaje_servicio_venta, cargo_servicio_alquiler, condiciones_aceptadas_en, resultado_cierre, precio_cierre, monto_servicio_cobrado, servicio_cobrado_en, descripcion, imagenes JSON, estado, motivo_revision, timestamps, deleted_at | Moderación, cierre comercial y borrado lógico. |
| `solicitudes_prestamos` | id, usuario_id, revisado_por, nombre, ciudad, monto_solicitado, objeto_garantia, imagenes_garantia JSON, estado, respuesta, timestamps | Módulo privado disponible en web; oculto en Android. |
| `solicitudes_verificacion_telefono` | id, usuario_id, tipo, telefono, codigo_hash, codigo_enviado_en, secreto_cliente_hash, token_restablecimiento_hash, expira_en, aprobada_en, usada_en, rechazada_en, revisada_por, timestamps | Nunca almacena el código legible; conserva hashes y caducidad. |
| `dispositivos_push` | id, usuario_id, token unique, plataforma, ultimo_uso_en, timestamps | Permite múltiples dispositivos por usuario. |
| `personal_access_tokens` | id, relación polimórfica tokenable, name, token hash unique, abilities, last_used_at, expires_at, timestamps | Tokens de Laravel Sanctum. |

### 4.2 Tablas internas de Laravel

- `password_reset_tokens`: token de restablecimiento tradicional por correo; permanece por compatibilidad del framework.
- `sessions`: sesiones de navegador/servidor.
- `cache` y `cache_locks`: caché y bloqueos.
- `jobs`, `job_batches` y `failed_jobs`: colas, lotes y fallos.
- `migrations`: control de migraciones aplicadas.

### 4.3 Criterios de integridad

- Claves foráneas y políticas `cascade`, `restrict` o `nullOnDelete` según la necesidad de conservar trazabilidad.
- Restricciones únicas para correo, teléfono, código de orden, slug, tokens y dispositivos.
- Campos monetarios `decimal`, evitando números de punto flotante.
- JSON para conjuntos variables de imágenes, datos de notificación y actualizaciones pendientes.
- Borrado lógico en productos e inmuebles.
- Índices en estados, fechas, relaciones de conversación y consultas de moderación.

## 5. Modelos Laravel y relaciones

| Modelo | Relaciones principales |
|---|---|
| `User` | `hasMany` productos, conversaciones como comprador/vendedor/interesado, mensajes, notificaciones, dispositivos, soporte y solicitudes; métodos `esAdministrador()` y `esSuperadministrador()`. |
| `Categoria` | `hasMany(Producto)`. |
| `Producto` | `belongsTo` usuario, categoría y revisor; `hasMany` conversaciones; `SoftDeletes`. |
| `Inmueble` | `belongsTo` usuario y revisor; `hasMany` conversaciones; `SoftDeletes`. |
| `Conversacion` | `belongsTo` producto o inmueble, comprador, vendedor, usuario interesado y administrador; `hasMany` mensajes y órdenes; relación con último mensaje y operación activa. |
| `Mensaje` | `belongsTo` conversación y remitente. |
| `Orden` | `belongsTo` producto incluso eliminado, conversación, comprador, vendedor, administrador y configuración de pago; `hasMany` movimientos de caja. |
| `MovimientoCaja` | `belongsTo` orden y usuario que registró. |
| `Notificacion` | `belongsTo` usuario. |
| `DispositivoPush` | `belongsTo` usuario. |
| `ConfiguracionPago` | `belongsTo` creador administrativo. |
| `SolicitudProducto` | `belongsTo` usuario y administrador asignado. |
| `SolicitudPrestamo` | `belongsTo` usuario y revisor. |
| `SolicitudSoporte` | `belongsTo` usuario, producto y administrador asignado. |
| `Reporte` | `belongsTo` reportante, producto, usuario reportado y administrador asignado. |
| `SolicitudVerificacionTelefono` | `belongsTo` usuario y revisor. |
| `AuditoriaAdministrativa` | `belongsTo` actor y referencia lógica a la entidad afectada. |

## 6. Roles y permisos

### 6.1 Usuario

- Explora contenido público aun sin autenticarse.
- Al autenticarse administra su perfil, guardados, soporte y publicaciones.
- Necesita teléfono verificado para publicar, iniciar consultas comerciales o crear solicitudes sensibles.
- Solo edita y elimina sus propias publicaciones.
- No aprueba publicaciones ni cambia estados comerciales.
- Puede subir comprobante como comprador y confirmar/reportar pago como vendedor cuando corresponda.

### 6.2 Administrador

- Incluye todas las capacidades de usuario.
- Accede al panel administrativo, moderación, soporte, reportes, conversaciones, operaciones, pagos y caja.
- Puede suspender/bloquear cuentas y gestionar contenido.
- Puede iniciar y avanzar operaciones de venta.
- No puede promover ni degradar roles administrativos.

### 6.3 Superadministrador

- Incluye todos los permisos del administrador.
- Es el único autorizado por el controlador para cambiar roles.
- Puede asignar o retirar el rol de administrador.
- Se protege que el superadministrador no pierda accidentalmente el control mediante las reglas del endpoint.

## 7. Reglas de negocio confirmadas

1. Una publicación nueva inicia en moderación pendiente y no se muestra públicamente hasta ser aprobada.
2. El usuario propietario puede editar o eliminar su contenido, pero las modificaciones sensibles se aíslan en `actualizacion_pendiente` para no reemplazar inmediatamente la versión aprobada.
3. Cambios de bajo riesgo pueden aplicarse automáticamente; precio, imágenes u otros campos sensibles pueden volver a revisión.
4. Solo productos activos y aprobados admiten nuevas consultas u operaciones.
5. El vendedor no negocia directamente con el comprador: la administración centraliza la conversación.
6. El precio mínimo es privado para administración; el catálogo muestra el precio público.
7. No se aplica automáticamente una comisión fija del 5 % al vendedor. La operación conserva campos históricos, pero los importes reales se registran explícitamente según la negociación.
8. El pago del comprador es completo; no existe pago parcial.
9. El producto se considera vendido cuando administración confirma el pago, no al crear la conversación ni al subir un comprobante.
10. El costo de envío se agrega separadamente al precio negociado para obtener el total cobrado.
11. La entrega del producto y el pago al vendedor son hitos separados y auditables.
12. El pago al vendedor puede ser efectivo o QR; si es QR se conserva comprobante.
13. Una operación solo queda completada cuando se registraron entrega al comprador y pago al vendedor.
14. Una operación cancelada vuelve a liberar el producto si todavía corresponde y conserva el motivo.
15. Las imágenes de garantía son privadas y se entregan solo a usuarios autorizados.
16. El correo es opcional para usuarios comunes, pero se exige al elevar un usuario a rol administrativo.
17. Los códigos de verificación/recuperación se almacenan como hash, expiran y son de un solo uso.
18. Las publicaciones e inmuebles emplean borrado lógico para preservar referencias históricas.
19. Las acciones administrativas sensibles generan auditoría y, cuando corresponde, notificación al afectado.
20. Las solicitudes financieras privadas se mantienen fuera del APK de Google Play mientras no exista respaldo regulatorio suficiente.

## 8. Estados del sistema

### 8.1 Producto

- Disponibilidad: `activo`, `vendido`.
- Moderación: `pendiente`, `aprobada`, `rechazada`, `correccion`, `oculta`.
- Puede existir una `actualizacion_pendiente` sin retirar la versión aprobada visible.

### 8.2 Cuenta

- `activo`, `suspendido`, `bloqueado`.

### 8.3 Conversación

- `nueva`, `en_atencion`, `cerrada`, `archivada`.

### 8.4 Operación de venta

Flujo principal observado:

`precio_acordado` → `esperando_pago` → comprobante enviado → `pago_confirmado` → `producto_recibido` → `producto_entregado` y `vendedor_pagado` → `completada`.

Estados alternativos: `comprobante_rechazado` y `cancelada`. Los estados finales son `completada` y `cancelada`.

### 8.5 Solicitud de producto

- `pendiente`, `en_revision`, `publicada`, `atendida`, `rechazada`, `cerrada`.

### 8.6 Inmueble

- `pendiente`, `requiere_cambios`, `aprobado`, `rechazado`, `oculto`, `cerrado`.
- Resultado al cerrar: `vendido`, `alquilado`, `anticretico`.

### 8.7 Solicitud privada con garantía

- `pendiente`, `en_revision`, `requiere_informacion`, `aprobada`, `rechazada`, `cerrada`.

### 8.8 Soporte

- `abierta`, `en_proceso`, `resuelta`, `cerrada`.

### 8.9 Verificación/recuperación

Se representa mediante marcas temporales, no por una sola cadena: vigente, código preparado/enviado, aprobada, usada, rechazada o expirada.

## 9. Historial de desarrollo Git

### 9.1 Backend — hitos confirmados

| Fecha | Commit | Hito |
|---|---|---|
| 20-09-2026 | `7d269d1` | Creación inicial. |
| 20-09-2026 | `16390e8` | Imágenes y avance de mensajería. |
| 13-11-2026 | `cc1e6c3` | Administración y flujo de ventas. |
| 13-11-2026 | `0341718` | Preparación de API para producción. |
| 13-11-2026 | `15a79ae` | Zona horaria de Bolivia. |
| 19-11-2026 | `7255880` | Perfiles, ventas, ubicaciones y mensajería. |
| 20-11-2026 | `8b9c370` | Estado físico del producto. |
| 26-11-2026 | `2772620` | Firebase y notificaciones push. |
| 27-11-2026 | `0a268be` | Conservación de solicitudes activas de verificación. |
| 27-11-2026 | `b662345` | Correcciones de notificaciones web. |

### 9.2 Frontend — hitos confirmados

| Fecha | Commit | Hito |
|---|---|---|
| 20-09-2026 | `e2b4dd2` | Inicio del frontend. |
| 20-09-2026 | `e7b111b` | Avance de mensajería. |
| 13-11-2026 | `18873de` | Experiencia de marketplace y administración. |
| 13-11-2026 | `cd3fdde` | Despliegue Quasar en Netlify. |
| 13-11-2026 | `fdf73a8` | Tema claro predeterminado. |
| 13-11-2026 | `de569a0` | Logos y favicon. |
| 13-11-2026 | `158caf5` | Categorías en móvil. |
| 13-11-2026 | `2b70c23` | Contraste del encabezado. |
| 19-11-2026 | `b0b9e7b` | Perfiles, ubicaciones, ventas y mensajes. |
| 20-11-2026 | `e5c0b59` | Estado de producto y perfil móvil. |
| 25-11-2026 | `cd46499` | Dominio oficial. |
| 26-11-2026 | `a8224ca` | Preparación móvil y push. |
| 26-11-2026 | `89a0cf5` | Encabezado Android e icono adaptativo. |
| 26-11-2026 | `3ac2794` | Privacidad y eliminación de cuenta. |
| 27-11-2026 | `c823868` | Verificación y descripción del producto. |
| 27-11-2026 | `a3040a7` | Perfiles y actualizaciones automáticas. |
| 27-11-2026 | `b212e98` | Vista de perfil público. |
| 27-11-2026 | `7e395a2` | Modo oscuro y carga incremental. |

> Existen cambios locales posteriores a estos commits —términos, acceso público, mejoras de inmuebles y preferencias del vendedor— que fueron considerados al describir el sistema actual. Deben confirmarse en un commit antes de citar un identificador Git definitivo en la versión final del proyecto de grado.

## 10. Versiones tecnológicas verificadas

### 10.1 Backend y base de datos

- Laravel `12.69.2`.
- PHP local `8.2.12`; producción usa PHP-FPM `8.3`.
- Laravel Sanctum `4.3.3`.
- PHPUnit `11.5.56`.
- PostgreSQL `18` (servidor verificado previamente en versión 18.6).
- Composer `2.7.1` en producción.

### 10.2 Frontend

- Vue `3.5.43`.
- Quasar `2.33.0`.
- `@quasar/app-vite` `2.6.2`.
- TypeScript `5.9.3`.
- Pinia `3.0.4`.
- Axios `1.20.0`.
- Leaflet `1.9.4`.
- Vitest `5.1.1`.
- ESLint `9.39.5`.
- Node.js local `24.14.1`; servidor de compilación configurado con Node `22`.
- npm local `11.11.0`.

### 10.3 Android

- Capacitor Core, Android, Geolocation y Push Notifications `8.0.0`.
- Secure Storage `8.0.1`.
- Identificador: `com.comarapamarket.app`.
- `minSdk` 24; `compileSdk` y `targetSdk` 36.
- Android Gradle Plugin `8.13.0`.
- Gradle `8.14.3`.
- Versión Android actual en código: `versionName 1.0.5`, `versionCode 8`.

## 11. Reporte actualizado de pruebas automatizadas

### 11.1 Backend

Ejecución realizada el 30 de noviembre de 2026 mediante `php artisan test --compact`:

- **70 pruebas aprobadas**.
- **342 aserciones**.
- **0 fallos**.
- Duración aproximada: **13,71 segundos**.

Áreas cubiertas por la suite:

- autenticación y autorización;
- estado de la API y CORS;
- categorías y productos;
- publicaciones propias;
- perfil y preferencias de venta;
- conversaciones y mensajes;
- dispositivos push;
- panel administrativo;
- flujo de ventas y transiciones;
- soporte, reportes y servicios especiales.

Archivos de prueba existentes: `AdministracionTest`, `AutenticacionTest`, `CategoriaTest`, `ConversacionTest`, `CorsTest`, `DispositivosPushTest`, `EstadoApiTest`, `FlujoVentasAdministrativoTest`, `MisPublicacionesTest`, `OperacionesAdministrativasTest`, `PerfilTest`, `PreferenciasVentaTest`, `ProductoTest` y `ServiciosEspecialesTest`, además de la prueba base de ejemplo.

### 11.2 Frontend

- El proyecto dispone de Vitest para pruebas unitarias.
- ESLint se utiliza para análisis estático.
- La compilación de producción con Quasar/Vite se ha verificado durante los ciclos de despliegue y empaquetado Android.
- La cobertura automatizada del frontend es todavía menor que la del backend; se recomienda ampliar pruebas de componentes, tiendas Pinia, navegación protegida y flujos móviles antes de considerar una cobertura integral.

## 12. Infraestructura y despliegue sin credenciales

### 12.1 Producción

- VPS con Ubuntu Server 24.04 LTS.
- Nginx 1.24 como proxy/servidor web.
- PHP 8.3 mediante PHP-FPM.
- PostgreSQL 18 disponible únicamente de forma interna; el puerto 5432 no se expone públicamente.
- Supervisor para procesos persistentes y trabajadores de cola.
- Cron para el planificador de Laravel y tareas programadas.
- UFW con exposición mínima de SSH, HTTP y HTTPS.
- Certificados TLS automáticos de Let's Encrypt mediante Certbot.
- Frontend servido en `https://comarapamarket.com` y `https://www.comarapamarket.com`.
- API servida en `https://api.comarapamarket.com`.
- Redirección HTTP a HTTPS.
- CORS permite el dominio oficial y orígenes locales explícitamente configurados para desarrollo.
- Archivos públicos accesibles mediante el enlace `public/storage`; comprobantes y garantías sensibles permanecen en almacenamiento privado y se sirven mediante controladores autorizados.
- Firebase Cloud Messaging usa una cuenta de servicio almacenada fuera del repositorio.

### 12.2 Flujo de despliegue actual

1. Desarrollar y probar localmente con frontend y base de datos de pruebas.
2. Ejecutar pruebas backend, lint y compilación frontend.
3. Revisar cambios con Git y crear commits separados por propósito.
4. Enviar cambios a los repositorios privados.
5. En el VPS, activar mantenimiento del backend cuando haya migraciones sensibles.
6. Ejecutar `git pull`, instalar dependencias bloqueadas, aplicar migraciones con `--force`, limpiar/crear cachés y reiniciar colas/PHP-FPM.
7. Compilar el frontend con la URL de API de producción y actualizar el contenido servido por Nginx.
8. Desactivar mantenimiento y verificar endpoints de estado, categorías, productos, CORS, imágenes y autenticación.
9. Para Android, incrementar `versionCode`, sincronizar Capacitor, generar AAB firmado y publicarlo en el segmento de prueba correspondiente.

### 12.3 Variables de entorno requeridas por categoría

Sin exponer valores, producción requiere:

- aplicación: entorno, URL, clave, depuración desactivada y zona horaria;
- base de datos: controlador PostgreSQL, host interno, puerto, base, usuario y contraseña;
- frontend/CORS: URL oficial y lista de orígenes permitidos;
- archivos: discos público y privado;
- colas/caché/sesiones: controladores de producción;
- correo: transporte SMTP cuando se habilite recuperación por correo;
- Firebase: ruta segura a la cuenta de servicio y proyecto;
- cliente: `VITE_API_URL` o equivalente apuntando a la API oficial.

## 13. Limitaciones y pendientes relevantes

- La verificación por WhatsApp sigue siendo manual/asistida; no emplea todavía WhatsApp Business API oficial.
- La recuperación por correo/SMTP está aplazada.
- La función privada respaldada con garantía está deshabilitada en Android por cumplimiento de Google Play.
- Conviene aumentar la cobertura automatizada del frontend y agregar pruebas de carga controladas.
- Deben documentarse formalmente políticas de retención, respaldo y restauración.
- Se recomienda separar staging y producción cuando aumente el equipo o el tráfico.
- Antes de entregar el proyecto de grado debe actualizarse esta fecha de corte y sustituir los cambios locales por sus commits definitivos.

## 14. Trazabilidad de la lista solicitada

- [x] Listado completo de funcionalidades implementadas.
- [x] Rutas y endpoints de la API REST.
- [x] Migraciones y estructura real de PostgreSQL.
- [x] Modelos y relaciones de Laravel.
- [x] Roles y permisos del sistema.
- [x] Reglas de negocio implementadas.
- [x] Estados de publicaciones y operaciones comerciales.
- [x] Historial de desarrollo de Git.
- [x] Versiones de tecnologías utilizadas.
- [x] Reporte actualizado de pruebas automatizadas.
- [x] Configuración de infraestructura y despliegue sin credenciales.

