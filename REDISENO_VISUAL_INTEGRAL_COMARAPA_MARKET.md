# Rediseño visual integral de Comarapa Market

## Diagnóstico y alcance

El frontend utiliza Vue 3, Quasar 2, TypeScript, Pinia y Vue Router en modo hash. El mismo código se usa para web y para Capacitor. La auditoría tomó las rutas activas de `src/router/routes.ts`, los controles de acceso de `src/router/index.ts`, los cuatro layouts y el estado local del repositorio. No había `AGENTS.md` para este proyecto. El árbol ya contenía cambios en Inicio, publicidad, operaciones, mensajería, servicios y delivery; se conservaron como base.

Inicio ya usaba Inter, Poppins, una escala tipográfica fluida, un feed comercial y tarjetas especializadas. Fuera de Inicio, los problemas principales eran los contenedores administrativos con ancho máximo, los títulos heterogéneos, los formularios a una columna en escritorio, las filas sin separación clara entre datos y acciones, y los importes sobre superficies visualmente equivalentes. Había reglas de modo oscuro en `src/css/app.scss` y en varios módulos; algunos fondos locales seguían fijos en el tema claro.

La entrega modifica presentación y composición. No cambia rutas, consultas a la API, campos, validaciones, permisos, cálculos, condiciones de acciones ni privacidad. Caja comercial y préstamos mantienen sus indicadores y operaciones independientes. El presupuesto privado solo se destaca en la vista administrativa donde ya existía.

## Sistema de diseño

| Elemento | Implementación |
| --- | --- |
| Marca | Logo existente. Verde institucional `#06482F`, verde de comunicación `#216749`, verde activo `#398653` y azul marino `#152643`. Se conservan los tokens de marca ya usados por Inicio y el `primary` de Quasar. |
| Superficies | Verde suave `#DDEBDD`, azul suave `#E1E8F2`, crema `#F5F0E0`, ámbar `#F5E5C5`, rojo suave `#F5DFDF`, rojo semántico `#A43B3B` y blanco. Los tonos suaves y su texto tienen variantes oscuras; el menú institucional conserva su contraste. |
| Tipografía | Poppins en títulos e Inter en texto. Título de página de 22–32 px, sección cercana a 18–24 px, tarjeta de 16–18 px, modal de 18–24 px e importe financiero de 20–28 px. Se usan tokens con `rem` y `clamp()`, y dígitos tabulares en importes. |
| Espaciado y superficies | `--espacio-pagina` (10–28 px), `--espacio-panel`, `--radio-panel`, `--alto-tactil` y `--sombra-panel`. La administración usa todo el ancho posterior al menú. Los formularios pequeños conservan un límite de lectura. |
| Tarjetas | `superficie-gestion` para expedientes, filas estructuradas y formularios; `dato-financiero` con tono semántico; `tarjeta-comercial` compartida entre `TarjetaPublicacion` y `TarjetaProducto`. `ImagenTarjetaPublicacion` reutiliza la detección de imágenes diminutas de Inicio. |
| Registros | Cabeceras azul marino en Ventas, Caja, Usuarios y Auditoría, filas alternadas en listados y estructura adaptable de identificación, importe, estado y acciones. Filtros sobre `barra-filtros`. |
| Acciones y estados | Verde para la acción principal, azul marino para consulta, verde secundario para comunicación y superficies suaves para acciones secundarias y de revisión. Los estados se combinan con texto, color y, cuando ya corresponde, iconos. |
| Formularios y diálogos | Secciones visuales para fotografías, datos comerciales, ubicación y pago en Vender. QInput, QSelect y QFile mantienen su validación. `DialogoDetalleSolicitud` conserva su desplazamiento interno y foco, con tamaños de 440, 600 y 1000 px. Los QDialog existentes comparten estilos de encabezado, pie y controles sin obligarlos a un único ancho. |
| Adaptación | CSS Grid, Flexbox y consultas de contenedor bajo `pagina-admin`; Buscar usa 2–6 columnas con el menú de filtros existente en móvil y categorías a la izquierda en escritorio. Mensajería mantiene el ajuste existente al viewport visual, la bandeja, el chat y el contexto. |

## Inventario y matriz de seguimiento

Las rutas se muestran sin el prefijo `/#`. En **PC / tablet / móvil**, `M` indica medición de geometría en Chrome con los tamaños indicados abajo; `—` indica que esa variante no se verificó. La columna funcional identifica únicamente lo ejecutado: **Apertura** significa navegación y renderizado con la API local, no validación integral del flujo. Los componentes de página están en `src/pages/`, salvo donde se indica otro directorio.

| Módulo / vista | Ruta | Componentes | Estado del rediseño | PC | Tablet | Móvil | Validación funcional | Observaciones |
| --- | --- | --- | --- | :--: | :--: | :--: | --- | --- |
| Marketplace · Inicio | `/inicio` | `PaginaInicio`, `TarjetaPublicacion`, `ImagenTarjetaPublicacion` | Integrado | M | M | M | Apertura | Feed, carrusel y publicidad existentes. |
| Marketplace · Buscar | `/buscar` | `PaginaBuscar`, `CampoBusqueda`, `TarjetaProducto` | Adaptado | M | M | M | Apertura y filtros | Se conserva la consulta existente. |
| Marketplace · Producto | `/productos/:id` | `PaginaDetalleProducto` | Adaptado | M | M | M | Apertura | Galería y ficha en columnas. El reporte de producto sigue en este detalle. |
| Marketplace · Vendedor | `/vendedores/:id` | `PaginaPerfilVendedor` | Adaptado | M | M | M | Apertura | Portada, identidad y publicaciones. |
| Marketplace · Inmobiliaria | `/inmuebles` | `PaginaInmueblesRedisenada` | Adaptado | M | M | M | Apertura | Formulario de publicación existente. |
| Marketplace · Inmueble | `/inmuebles/:id` | `PaginaDetalleInmueble` | Adaptado | M | M | M | Apertura | Consulta y visita conservadas. |
| Acceso · Inicio de sesión | `/iniciar-sesion` | `DisenoAutenticacion`, `PaginaInicioSesion`, `app.scss` | Estilos compartidos | M | M | M | Acceso de pruebas | Solo invitados. |
| Acceso · Registro | `/registro` | `PaginaRegistro`, `app.scss` | Estilos compartidos | M | M | M | Apertura | Solo invitados; incluye verificación existente. |
| Acceso · Recuperación | `/recuperar-contrasena` | `PaginaRecuperarContrasena`, `app.scss` | Estilos compartidos | M | M | M | Apertura | Sin solicitud de código. |
| Acceso · Restablecimiento | `/restablecer-contrasena` | `PaginaRestablecerContrasena`, `app.scss` | Estilos compartidos | M | M | M | Apertura | Sin consumir un token de recuperación. |
| Error · Ruta desconocida | `/:catchAll(.*)*` | `PaginaNoEncontrada` | Adaptado | M | M | M | Apertura | Renderiza fuera de los layouts. |
| Cuenta · Perfil y verificación | `/perfil` | `PaginaPerfil` | Adaptado | M | M | M | Apertura | El diálogo de verificación depende de la cuenta. |
| Cuenta · Editar perfil | `/perfil/editar` | `PaginaEditarPerfil` | Adaptado | M | M | M | Apertura | Fotos y datos en dos bloques. |
| Cuenta · Apariencia | `/ajustes` | `PaginaAjustes`, `app.scss` | Adaptado | M | M | M | Cambio a oscuro | Conserva Claro, Oscuro y Automático. |
| Cuenta · Notificaciones | `/notificaciones` | `PaginaNotificaciones` | Adaptado | M | M | M | Apertura | Compartida con administración y delivery. |
| Cuenta · Guardados | `/guardados` | `PaginaGuardados`, `TarjetaProducto` | Adaptado | M | M | M | Apertura | Incluye estado vacío. |
| Cuenta · Publicar / republicar | `/publicar`, `?republicar=:id` | `PaginaNuevaPublicacion`, `FormularioProducto` | Adaptado | M | M | M | Nueva: apertura y validación | Republicación hereda la composición; no probada con un producto vendido. |
| Cuenta · Editar publicación | `/publicaciones/:id/editar` | `PaginaEditarPublicacion`, `FormularioProducto` | Adaptado | — | — | — | — | Falta ejercicio con una publicación activa propia. |
| Cuenta · Mis publicaciones | `/mis-publicaciones` | `PaginaMisPublicaciones`, `TarjetaProducto` | Adaptado | M | M | M | Apertura | Acciones según estado y paginación existentes. |
| Cuenta · Mis compras | `/ordenes?tab=compras` | `PaginaOrdenes`, `SeguimientoOperacion` | Adaptado | M | M | M | Apertura | `/compras` sigue siendo un redireccionamiento. |
| Cuenta · Mis ventas | `/ordenes?tab=ventas` | `PaginaOrdenes`, `SeguimientoOperacion` | Adaptado | M | M | M | Apertura | Estado y cobro existentes. |
| Cuenta · Mis solicitudes | `/ordenes?tab=solicitudes` | `PaginaOrdenes`, `MisSolicitudes`, `ResumenSolicitud`, `EstadoSolicitud` | Adaptado | M | M | M | Apertura | Incluye detalles por `tipo` y `solicitud`; no se recorrió cada expediente. |
| Cuenta · Soporte | `/soporte` | `PaginaSoporte` | Adaptado | M | M | M | Apertura | Formulario e historial existentes. |
| Cuenta · Solicitar producto | `/solicitar-producto` | `PaginaSolicitarProducto` | Adaptado | M | M | M | Apertura | Presupuesto privado. |
| Cuenta · Ofrecer un producto | `/necesidades/:id/ofrecer` | `PaginaOfrecerProductoSolicitado` | Adaptado | — | — | — | — | La ruta crea o recupera una conversación; no se invocó durante la revisión. |
| Cuenta · Solicitar préstamo | `/solicitar-prestamo` | `PaginaPrestamosRedisenada` | Adaptado | M | M | M | Apertura web | Con la función deshabilitada sigue redirigiendo a Mis solicitudes. |
| Mensajería · Bandeja personal | `/mensajes` | `PaginaCentroMensajes`, `ElementoConversacion` | Adaptado | M | M | M | Apertura | Cuenta autenticada. |
| Mensajería · Conversación personal | `/mensajes/:id` | `PaginaCentroMensajes`, `PaginaConversacion`, `BurbujaMensaje` | Adaptado | M | M | M | Apertura | Sin enviar mensajes ni adjuntos. |
| Admin · Resumen | `/administracion` | `PaginaPanelAdministrativo`, `DisenoAdministracion` | Adaptado | M | M | M | Apertura | Permiso `resumen`. |
| Admin · Publicaciones | `/administracion/publicaciones` | `PaginaModeracionPublicaciones` | Adaptado | M | M | M | Apertura | Permiso `publicaciones` y enlaces por producto. |
| Admin · Publicidad | `/administracion/publicidad` | `PaginaPublicidadAdministracion` | Adaptado | M | M | M | Apertura | Permiso `publicidad`; diálogo Nuevo anuncio medido por separado. |
| Admin · Auditoría | `/administracion/auditoria` | `PaginaAuditoriaAdministrativa` | Adaptado | M | M | M | Apertura | Permiso `auditoria`. |
| Admin · Usuarios | `/administracion/usuarios` | `PaginaUsuariosAdministracion` | Adaptado | M | M | M | Apertura | Permiso `usuarios`; acciones de superadministración sujetas al rol. |
| Admin · Soporte | `/administracion/operaciones?modulo=soporte` | `PaginaOperacionesAdministrativas` | Adaptado | M | M | M | Apertura | `/administracion/soporte` sigue redirigiendo. |
| Admin · Reportes | `/administracion/operaciones?modulo=reportes` | `PaginaOperacionesAdministrativas` | Adaptado | M | M | M | Apertura | `/administracion/reportes` sigue redirigiendo. |
| Admin · Ventas | `/administracion/operaciones?modulo=ventas` | `PaginaOperacionesAdministrativas`, `PanelOperacionVenta` | Adaptado | M | M | M | Apertura | El enlace de chat mantiene su destino. |
| Admin · Compras | `/administracion/operaciones?modulo=compras` | `ComprasAdministrativas`, `ResumenAdquisicion` | Adaptado | M | M | M | Apertura | La fila usa los datos actuales del listado, que no incluyen fotografía. |
| Admin · Pagos | `/administracion/operaciones?modulo=pagos` | `PagosPendientes`, `PagoVendedor` | Adaptado | M | M | M | Apertura | El pago del vendedor sigue independiente del chat del comprador. |
| Admin · Caja | `/administracion/operaciones?modulo=caja` | `PaginaOperacionesAdministrativas` | Adaptado | M | M | M | Apertura en claro y oscuro | No se altera la definición de flujo neto. |
| Admin · QR | `/administracion/operaciones?modulo=qr` | `PaginaOperacionesAdministrativas`, `ConfiguracionContacto` | Adaptado | M | M | M | Apertura | QR completo; sin guardar cambios de pago o contacto. |
| Admin · Productos solicitados | `/administracion/servicios?tab=productos` | `PaginaServiciosEspecialesAdministracion`, `DetalleProductoSolicitadoAdmin` | Adaptado | M | M | M | Apertura | Presupuesto privado y diálogo informativo. |
| Admin · Inmuebles | `/administracion/servicios?tab=inmuebles` | `PaginaServiciosEspecialesAdministracion` | Adaptado | M | M | M | Apertura | Moderación, interesados y cierre conservan sus accesos. |
| Admin · Citas | Pestaña de Inmuebles; chat con `?cita=` | `AgendaInmobiliaria`, `CitasConversacion` | Adaptado | M | M | M | Apertura de agenda | No se enviaron reprogramaciones ni cancelaciones. |
| Admin · Préstamos | `/administracion/servicios?tab=prestamos` | `AdministracionPrestamos`, `DetallePrestamo`, `FormularioRegistroPrestamo`, `FormularioEventoPrestamo` | Adaptado | M | M | M | Apertura del listado y alta | Solicitudes, Activos e Historial siguen disponibles; sin desembolsos ni registros de pago. |
| Admin · Entregas | `/administracion/envios` | `PaginaEnviosAdministracion` | Adaptado | M | M | M | Apertura y diálogo de asignación | Permiso `envios`; sin asignar ni confirmar rendiciones. |
| Admin · Bandeja | `/administracion/mensajes` | `PaginaCentroMensajes`, `ElementoConversacion` | Adaptado | M | M | M | Apertura | Permiso `mensajes`. |
| Admin · Conversación | `/administracion/mensajes/:id` | `PaginaConversacion`, `BurbujaMensaje`, `PanelOperacionVenta` | Adaptado | M | M | M | Apertura | Panel contextual, menú y WhatsApp existentes. |
| Admin · Notificaciones | `/administracion/notificaciones` | `PaginaNotificaciones` | Adaptado | M | M | M | Apertura | Campana existente. |
| Delivery · Jornada | `/delivery` | `DisenoDelivery`, `delivery/PaginaEnviosDelivery` | Adaptado | — | — | — | Guardia de acceso | La cuenta de prueba disponible no tiene rol delivery. |
| Delivery · Notificaciones | `/delivery/notificaciones` | `DisenoDelivery`, `PaginaNotificaciones` | Adaptado | — | — | — | — | Comparte la vista validada en otros accesos; falta validar su contexto delivery. |
| Diálogos · Alta | Publicidad, Entregas y Préstamos | `PaginaPublicidadAdministracion`, `PaginaEnviosAdministracion`, `FormularioRegistroPrestamo` | Adaptado | M | M | M | Apertura | Pruebas de tamaño con diálogos abiertos en el viewport correspondiente. |
| Diálogos · Detalle, confirmación y error | Componentes invocados desde las vistas anteriores | `DialogoDetalleSolicitud`, `EstadoContenido`, QDialog y QNotify | Base compartida | — | — | — | Parcial | No se abrieron todas las variantes condicionadas por datos, permisos ni resultados de una transacción. |

Las rutas de Operaciones y Servicios conservan los permisos `operaciones` y `servicios`. Las páginas `PaginaInmuebles.vue` y `PaginaSolicitarPrestamo.vue` no son las vistas activas: el router usa sus versiones `Redisenada`. Las páginas legales servidas desde `public/` son documentos independientes.

## Archivos de la intervención

- **Base visual:** `src/css/app.scss`, `src/css/quasar.variables.scss`, `src/css/superficies.scss`; `src/layouts/DisenoAdministracion.vue`, `src/layouts/DisenoDelivery.vue`.
- **Administración:** `src/pages/administracion/PaginaPanelAdministrativo.vue`, `PaginaModeracionPublicaciones.vue`, `PaginaPublicidadAdministracion.vue`, `PaginaAuditoriaAdministrativa.vue`, `PaginaUsuariosAdministracion.vue`, `PaginaOperacionesAdministrativas.vue`, `PaginaServiciosEspecialesAdministracion.vue` y `PaginaEnviosAdministracion.vue`.
- **Marketplace y cuenta:** `src/pages/PaginaInicio.vue`, `PaginaBuscar.vue`, `PaginaDetalleProducto.vue`, `PaginaDetalleInmueble.vue`, `PaginaPerfilVendedor.vue`, `PaginaPerfil.vue`, `PaginaEditarPerfil.vue`, `PaginaNuevaPublicacion.vue`, `PaginaEditarPublicacion.vue`, `PaginaGuardados.vue`, `PaginaMisPublicaciones.vue`, `PaginaOrdenes.vue`, `PaginaNotificaciones.vue`, `PaginaAjustes.vue`, `PaginaSoporte.vue`, `PaginaSolicitarProducto.vue`, `PaginaOfrecerProductoSolicitado.vue`, `PaginaInmueblesRedisenada.vue`, `PaginaPrestamosRedisenada.vue` y `PaginaNoEncontrada.vue`.
- **Mensajería y delivery:** `src/pages/PaginaCentroMensajes.vue`, `src/pages/PaginaConversacion.vue`, `src/pages/delivery/PaginaEnviosDelivery.vue`.
- **Componentes compartidos:** `src/components/AdministracionPrestamos.vue`, `AgendaInmobiliaria.vue`, `BurbujaMensaje.vue`, `CampoBusqueda.vue`, `CitasConversacion.vue`, `ComprasAdministrativas.vue`, `DetallePrestamo.vue`, `DialogoDetalleSolicitud.vue`, `ElementoConversacion.vue`, `EstadoContenido.vue`, `EstadoSolicitud.vue`, `FormularioEventoPrestamo.vue`, `FormularioProducto.vue`, `FormularioRegistroPrestamo.vue`, `ImagenProductoVacia.vue`, `ImagenTarjetaPublicacion.vue`, `PagosPendientes.vue`, `PanelOperacionVenta.vue`, `ResumenSolicitud.vue`, `TarjetaProducto.vue` y `TarjetaPublicacion.vue`.

## Pruebas, evidencia y límites

- `npm.cmd test`: 7 archivos, 9 pruebas aprobadas. `npm.cmd run typecheck` y `npm.cmd run lint`: sin errores. Compilaciones correctas de SPA (`npm.cmd run build`) y de la interfaz Android de Capacitor (`npm.cmd run build -- -m capacitor -T android --skip-pkg`), desde copias temporales. No se empaquetó un APK.
- **Resoluciones:** 320 × 568, 360 × 800, 390 × 844, 430 × 932, 768 × 1024, 1024 × 768, 1280 × 720, 1366 × 768, 1440 × 900, 1600 × 900 y 1920 × 1080. La pasada final produjo 572 mediciones sobre 52 vistas y variantes sin desborde horizontal detectado en los contenedores medidos. Se revisaron capturas representativas de escritorio, tablet y móvil. Chrome de escritorio emuló las dimensiones; no fue una prueba de dispositivo Android/iOS ni del teclado virtual nativo.
- **Evidencia local:** `%LOCALAPPDATA%\Temp\opencode\comarapa-evidencia-final\` contiene las capturas reales en 390 × 844, 768 × 1024 y 1440 × 900, junto con `matriz.json`, `interacciones.json` y `detalles.json`. El repaso específico confirmó el alta de préstamo abierta a 320 y 360 px, las filas de Publicaciones con datos al elegir «Todas», y la apertura del detalle de venta en escritorio. Las imágenes administrativas se guardaron fuera del repositorio porque muestran información ya existente de usuarios y pagos.
- **Regresión:** lectura de los módulos con la API local, acceso mediante cuenta de pruebas, guardias de navegación, validación de publicación vacía y filtros de Buscar en escritorio y móvil. No se ejecutaron escrituras comerciales, financieras o logísticas. No se validó cada tipo de estado con registros en todos los estados ni todas las combinaciones de permisos.
- **Hallazgos fuera del alcance funcional:** Buscar recibe paginación desde el servicio y el store, pero su vista no ofrece un control de página; se conserva tal como está. La ruta pública de oferta abre una conversación directamente y no existe una ficha pública independiente del producto solicitado. El listado de adquisiciones administrativas no entrega una foto por registro.
- **Registro de desarrollo:** Vite registró avisos repetidos de `ResizeObserver` durante la sesión local. El registro no identifica el componente de origen ni demuestra que esos avisos causaran el reinicio. Las capturas y las mediciones registradas siguen disponibles.
- **Pendientes de validación:** sesión y vistas del rol delivery en un dispositivo, edición y republicación con una publicación propia, verificación con cuenta no verificada, modales condicionados por estados específicos y validación de teclado virtual. La existencia de pruebas unitarias y de capturas no equivale a certificar cada flujo de compra, cobro, préstamo o entrega de punta a punta.
