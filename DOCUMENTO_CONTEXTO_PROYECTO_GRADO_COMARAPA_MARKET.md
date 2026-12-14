# Documento de contexto para proyecto de grado: Comarapa Market

> Estado: borrador técnico y funcional elaborado a partir del código fuente real del frontend y backend al 29 de noviembre de 2026.
>
> Propósito: servir como fuente de contexto para redactar posteriormente el proyecto de grado en formato APA 7. No constituye todavía la versión académica final.

## 1. Datos generales

- Carrera: Ingeniería de Sistemas.
- Modalidad: trabajo individual.
- Proyecto: Comarapa Market.
- Tipo de solución: plataforma digital de intermediación comercial local.
- Cobertura tecnológica: sitio web responsivo, aplicación Android y API REST.
- Dominio de producción: `https://comarapamarket.com`.
- API de producción: `https://api.comarapamarket.com/api/v1`.
- Zona principal de aplicación: municipio de Comarapa y localidades cercanas, Bolivia.
- Estado: sistema funcional desplegado, con proceso de pruebas y evolución continua.
- Licencia del código: software propietario.

## 2. Posibles títulos provisionales

El título definitivo debe ajustarse a las normas de la universidad y al alcance que se decida defender. Algunas alternativas son:

1. **Desarrollo e implementación de una plataforma web y móvil para la intermediación de compraventa de productos en el municipio de Comarapa.**
2. **Sistema multiplataforma para la gestión de publicaciones, consultas y operaciones comerciales de Comarapa Market.**
3. **Desarrollo de una plataforma digital de comercio local para la gestión y mediación de ventas en Comarapa.**
4. **Implementación de un marketplace web y móvil para fortalecer la comercialización local en el municipio de Comarapa.**
5. **Sistema de información web y móvil para la administración de publicaciones y operaciones de venta de Comarapa Market.**

La alternativa 1 es la más descriptiva. La alternativa 5 enfatiza más el componente de Ingeniería de Sistemas.

## 3. Resumen del proyecto

Comarapa Market es una plataforma web y móvil orientada a facilitar la publicación, búsqueda y negociación de productos e inmuebles en el entorno local de Comarapa. A diferencia de un marketplace donde compradores y vendedores coordinan directamente sin supervisión, el sistema utiliza un modelo de intermediación: los usuarios publican sus ofertas o manifiestan interés y el equipo administrativo de Comarapa Market centraliza la comunicación, modera el contenido, negocia condiciones y registra las operaciones realizadas.

La solución está compuesta por un frontend desarrollado con Vue 3, Quasar Framework y TypeScript; una aplicación Android empaquetada con Capacitor; y un backend REST desarrollado con Laravel 12 y PostgreSQL. La infraestructura de producción utiliza Ubuntu Server, Nginx, PHP-FPM, Supervisor, cron, certificados TLS y Firebase Cloud Messaging para las notificaciones push.

## 4. Contexto y problemática preliminar

En mercados locales, muchas operaciones de compraventa se realizan mediante recomendaciones personales, publicaciones dispersas en redes sociales y conversaciones informales. Este comportamiento puede generar los siguientes inconvenientes:

- La información de los productos se encuentra dispersa y pierde visibilidad rápidamente.
- No existe un catálogo local centralizado con categorías, precios e imágenes.
- Los interesados deben buscar en múltiples grupos o contactar a diferentes personas.
- Las publicaciones pueden permanecer activas aunque el artículo ya no esté disponible.
- No existe un proceso uniforme de revisión de contenido y precios.
- Es difícil mantener un historial verificable de consultas, ventas, cobros y pagos.
- Los administradores carecen de una herramienta central para moderar usuarios y publicaciones.
- La coordinación mediante mensajes personales dificulta separar la gestión comercial de las cuentas privadas.
- Algunos usuarios potenciales tienen mayor familiaridad con el número de celular que con el correo electrónico.
- La coordinación del recojo, entrega y pago requiere información que normalmente queda distribuida entre diferentes conversaciones.

Comarapa Market busca responder a esta situación mediante una plataforma centralizada, sencilla y adaptable a teléfonos, tabletas y computadoras, acompañada por un panel de administración que permite controlar el proceso comercial.

## 5. Formulación preliminar del problema

### 5.1 Pregunta principal sugerida

¿Cómo puede una plataforma web y móvil centralizar y mejorar la gestión de publicaciones, consultas y operaciones de compraventa local administradas por Comarapa Market en el municipio de Comarapa?

### 5.2 Preguntas específicas sugeridas

- ¿Cómo organizar un catálogo digital que permita buscar y clasificar productos e inmuebles?
- ¿Cómo facilitar el registro y uso del sistema para personas con distintos niveles de alfabetización digital?
- ¿Cómo centralizar las consultas de los compradores para que sean atendidas por administradores?
- ¿Cómo controlar la aprobación, modificación y retiro de publicaciones?
- ¿Cómo registrar precios negociados, pagos, comprobantes y movimientos de caja?
- ¿Cómo proteger la información privada de usuarios, ubicaciones, códigos QR y comprobantes?
- ¿Cómo proporcionar una experiencia consistente en web, Android, teléfonos, tabletas y computadoras?

## 6. Objetivos propuestos

### 6.1 Objetivo general

Desarrollar e implementar una plataforma web y móvil para centralizar la publicación, consulta, moderación y gestión de operaciones comerciales de productos e inmuebles administradas por Comarapa Market en el municipio de Comarapa.

### 6.2 Objetivos específicos

1. Analizar los procesos de publicación, consulta, negociación, cobro y pago utilizados por Comarapa Market.
2. Diseñar una arquitectura cliente-servidor que permita utilizar un mismo backend desde la plataforma web y la aplicación móvil.
3. Desarrollar un catálogo de productos e inmuebles con búsqueda, categorías, imágenes, precios y datos descriptivos.
4. Implementar autenticación, perfiles de usuario, verificación de teléfono y control de acceso según roles.
5. Implementar un proceso de moderación de publicaciones y administración de usuarios.
6. Centralizar la mensajería entre los usuarios interesados y el equipo administrativo.
7. Registrar las operaciones de venta, comprobantes, pagos al vendedor y movimientos de caja.
8. Incorporar notificaciones internas y push para comunicar eventos relevantes.
9. Aplicar medidas de seguridad para proteger credenciales, información privada y archivos sensibles.
10. Evaluar el funcionamiento del sistema mediante pruebas automatizadas y pruebas funcionales en distintos dispositivos.

## 7. Justificación preliminar

### 7.1 Justificación social

La plataforma facilita que personas de Comarapa y zonas cercanas puedan mostrar productos, identificar oportunidades de compra y acceder a un canal organizado de atención. El uso prioritario del teléfono celular y una interfaz visual sencilla responde a las características de los usuarios potenciales identificadas durante el desarrollo.

### 7.2 Justificación técnica

El proyecto integra tecnologías web, móviles, bases de datos, servicios REST, seguridad, geolocalización, almacenamiento de imágenes, notificaciones push y despliegue en servidores Linux. Esto permite aplicar conocimientos de análisis, diseño, programación, bases de datos, redes, pruebas y administración de sistemas.

### 7.3 Justificación económica

Un catálogo digital propio reduce la dependencia de canales dispersos y permite administrar oportunidades comerciales, negociaciones y registros de ventas desde una sola plataforma. También brinda información operativa sobre publicaciones, ingresos, egresos y pagos.

### 7.4 Justificación institucional

El sistema proporciona a Comarapa Market una herramienta propia para organizar su actividad, aplicar reglas de moderación y conservar trazabilidad administrativa.

## 8. Alcance funcional implementado

### 8.1 Acceso público

- Visualización del inicio y catálogo sin necesidad de iniciar sesión.
- Consulta de categorías.
- Búsqueda y filtrado de productos.
- Visualización del detalle de los productos aprobados y activos.
- Visualización de perfiles públicos de vendedores.
- Catálogo y detalle público de inmuebles aprobados.
- Acceso a documentos legales públicos: política de privacidad, términos y condiciones y eliminación de cuenta.

### 8.2 Registro y autenticación

- Registro de usuarios mediante nombre, teléfono y contraseña.
- Prefijo boliviano considerado en el flujo de teléfono.
- Correo electrónico opcional para usuarios comunes.
- Correo requerido para cuentas administrativas según la política definida.
- Inicio y cierre de sesión mediante tokens de Laravel Sanctum.
- Persistencia segura de sesión en la aplicación móvil.
- Recuperación de contraseña mediante flujo controlado por teléfono.
- Aceptación de términos y condiciones durante el registro.
- Limitación de intentos mediante rate limiting.

### 8.3 Perfil del usuario

- Nombre, ubicación, fotografía de perfil, portada y biografía.
- Indicador de teléfono verificado.
- Edición de perfil y contraseña.
- Perfil público con publicaciones del vendedor.
- Publicaciones propias.
- Publicaciones guardadas.
- Compras y operaciones asociadas.
- Solicitudes de soporte.
- Preferencias de apariencia clara u oscura.

### 8.4 Publicación de productos

- Registro de título, descripción, categoría y ciudad.
- Precio público y precio mínimo privado para negociación administrativa.
- Calificación del estado físico del producto en una escala de 1 a 10.
- Carga de una o varias imágenes, con un máximo definido por la aplicación.
- Referencia textual de recojo.
- Captura de ubicación mediante geolocalización.
- Verificación visual de la ubicación mediante mapa basado en OpenStreetMap/Leaflet.
- Selección de pago al vendedor: efectivo o QR.
- Carga privada del QR del vendedor.
- Reutilización del QR y ubicación guardados en publicaciones posteriores.
- Edición o eliminación por parte del propietario.
- Separación entre productos ofrecidos y productos solicitados.

### 8.5 Moderación de publicaciones

- Estado pendiente, aprobado, rechazado u oculto.
- Revisión administrativa de contenido y precios.
- Solicitud de cambios al propietario.
- Registro de motivo de moderación.
- Notificación al usuario cuando cambia el estado.
- Manejo de actualizaciones de publicaciones para evitar una carga administrativa innecesaria, conservando revisión cuando el cambio afecta datos sensibles.
- Historial de auditoría de acciones administrativas.

### 8.6 Productos solicitados

- Los usuarios pueden publicar necesidades de compra, presupuesto, categoría, descripción e imágenes.
- Estas publicaciones se diferencian visual y funcionalmente de los productos que se ofrecen a la venta.
- El usuario puede gestionar sus propias solicitudes.
- Los administradores pueden revisarlas desde servicios especiales.

### 8.7 Inmuebles

- Registro de título, ciudad, zona o barrio, tipo de inmueble y tipo de operación.
- Precio solicitado por el propietario y precio público definido durante la revisión.
- Descripción e imágenes.
- Aceptación de condiciones comerciales.
- Moderación administrativa antes de la publicación.
- Catálogo público y página de detalle.
- Consulta mediante el sistema de mensajería centralizada.
- Panel administrativo con información completa de la propiedad.
- Cierre de trato como vendido, alquilado o anticrético.
- Registro del precio de cierre y del cobro del servicio cuando corresponda.

### 8.8 Solicitudes privadas con garantía

Existe en la plataforma web un módulo de solicitudes privadas donde el usuario proporciona nombre, ciudad, monto requerido y fotografías del objeto ofrecido como garantía. Su información e imágenes son privadas y solamente pueden ser consultadas por el propietario y por administradores autorizados.

Por requisitos de publicación en Google Play relacionados con funciones financieras, esta característica se encuentra deshabilitada en la compilación Android mientras no se disponga de la documentación regulatoria correspondiente. Permanece disponible en la plataforma web. Esta distinción se controla en la configuración de compilación.

### 8.9 Mensajería centralizada

- El interesado inicia una consulta desde un producto o inmueble.
- El mensaje no se dirige directamente al vendedor; es atendido por el equipo de Comarapa Market.
- El administrador puede consultar simultáneamente el chat y la información comercial de la publicación.
- Diferenciación visual entre mensajes enviados y recibidos.
- Indicadores de conversaciones no leídas.
- Actualización periódica del contenido del chat sin recargar toda la aplicación.
- Posibilidad de compartir ubicación dentro de la conversación.
- Diseño responsivo con panel lateral en escritorio y modal de gestión en móvil.

### 8.10 Operación de venta de productos

- El administrador crea una operación desde una conversación.
- Registro del precio final negociado.
- Registro del costo de envío.
- Dirección y ubicación de entrega.
- Selección del método de pago.
- Presentación al comprador del importe del producto más el envío.
- Visualización y descarga del QR configurado para el cobro.
- Carga privada del comprobante de pago por el comprador.
- Revisión, aprobación o rechazo del comprobante por un administrador.
- El producto se considera vendido después de confirmar el pago completo.
- Registro del pago al vendedor mediante efectivo o QR.
- Presentación del QR previamente guardado por el vendedor cuando corresponda.
- Carga de comprobante del pago realizado al vendedor.
- Confirmación o reclamo del pago por parte del vendedor.
- Registro de ingresos, egresos y saldo en caja.
- No se aplica automáticamente una comisión porcentual fija a los productos; la operación conserva los importes reales negociados.

### 8.11 Notificaciones

- Notificaciones internas almacenadas en la base de datos.
- Indicador de notificaciones no leídas.
- Marcado individual o masivo como leído.
- Notificaciones sobre moderación, mensajes, verificaciones y operaciones.
- Notificaciones push en Android mediante Firebase Cloud Messaging.
- Registro de múltiples dispositivos por usuario.
- Envío asíncrono mediante colas para no retrasar la API.

### 8.12 Soporte y reportes

- Creación de solicitudes de soporte.
- Asociación opcional del soporte con una publicación activa.
- Consulta del estado de solicitudes propias.
- Gestión administrativa de solicitudes.
- Reporte de publicaciones o contenido inadecuado.
- Revisión y resolución de reportes por administradores.

### 8.13 Panel administrativo

- Dashboard con indicadores generales.
- Gestión y auditoría de usuarios.
- Moderación de publicaciones.
- Gestión de productos solicitados, inmuebles y solicitudes privadas.
- Bandeja central de conversaciones.
- Creación y seguimiento de operaciones de venta.
- Revisión de comprobantes.
- Registro de pagos a vendedores.
- Resumen y movimientos de caja.
- Configuración del QR de cobro de Comarapa Market.
- Gestión de soporte y reportes.
- Notificaciones administrativas.
- Interfaz adaptada a escritorio, tableta y móvil.

## 9. Roles y permisos

### 9.1 Usuario común

- Navegar por el catálogo.
- Registrarse e iniciar sesión.
- Administrar su perfil.
- Publicar, editar y eliminar sus productos.
- Publicar inmuebles y necesidades.
- Guardar publicaciones.
- Consultar productos e inmuebles.
- Conversar con el equipo administrativo.
- Consultar sus operaciones y comprobantes.
- Enviar solicitudes de soporte y reportes.

Las acciones sensibles, como publicar o iniciar una consulta comercial, requieren teléfono verificado.

### 9.2 Administrador

- Acceder al panel administrativo.
- Moderar publicaciones y usuarios.
- Atender conversaciones.
- Gestionar ventas, pagos, comprobantes y caja.
- Gestionar inmuebles, soporte y reportes.
- Consultar información privada estrictamente necesaria para la operación.
- No puede asignar o retirar los roles administrativos reservados al superadministrador.

### 9.3 Superadministrador

- Posee todos los permisos del administrador.
- Puede administrar roles y privilegios.
- Puede acceder a todas las áreas de control y configuración del sistema.

## 10. Reglas de negocio relevantes

1. El contenido público puede visualizarse sin cuenta, pero publicar, guardar o consultar requiere autenticación según la acción.
2. Publicar y comenzar consultas comerciales requiere que el teléfono esté verificado.
3. Un usuario no puede iniciar una consulta sobre su propia publicación.
4. Solamente se pueden consultar productos activos e inmuebles aprobados.
5. La comunicación comprador-vendedor se centraliza mediante administradores.
6. El precio mínimo de un producto es privado y solo debe ser visible para el vendedor y los administradores autorizados.
7. El QR y la ubicación exacta del vendedor son privados.
8. Un producto se considera vendido cuando el pago completo ha sido validado.
9. El costo de envío se suma al importe que paga el comprador.
10. El pago al vendedor se registra por separado y puede realizarse en efectivo o mediante QR.
11. Los inmuebles deben ser aprobados antes de aparecer en el catálogo.
12. La venta de un inmueble contempla una condición comercial informada por la empresa; el alquiler registra el cargo de servicio solamente cuando el trato se concreta.
13. Las imágenes de garantías, comprobantes y QR privados se entregan mediante endpoints autenticados y no mediante enlaces públicos directos.
14. Las acciones administrativas relevantes deben quedar auditadas.

## 11. Arquitectura del sistema

### 11.1 Estilo arquitectónico

La solución utiliza una arquitectura cliente-servidor de tres capas:

1. **Capa de presentación:** aplicación Vue/Quasar utilizada desde navegador y Android.
2. **Capa de aplicación y negocio:** API REST desarrollada con Laravel.
3. **Capa de persistencia:** PostgreSQL y almacenamiento de archivos público o privado según la naturaleza de los datos.

### 11.2 Diagrama lógico simplificado

```text
Usuario web ─────────────┐
                        │ HTTPS / JSON
Aplicación Android ──────┼────────> Nginx ──> Laravel API ──> PostgreSQL
                        │                         │
Panel administrativo ───┘                         ├──> Almacenamiento de archivos
                                                  ├──> Cola de trabajos / Supervisor
                                                  └──> Firebase Cloud Messaging
```

### 11.3 Separación de responsabilidades

- Vue y Quasar administran vistas, navegación, formularios y estado de interfaz.
- Axios comunica los clientes con la API.
- Laravel valida solicitudes, ejecuta reglas de negocio y autoriza acciones.
- Sanctum administra tokens de acceso.
- PostgreSQL conserva información transaccional y relaciones.
- El sistema de archivos almacena imágenes públicas y documentos privados.
- Supervisor mantiene activos los trabajadores de colas.
- cron ejecuta el planificador de tareas de Laravel.
- Firebase entrega notificaciones push a dispositivos Android.

## 12. Tecnologías utilizadas

### 12.1 Frontend y aplicación móvil

- Vue.js 3.
- Quasar Framework 2.
- TypeScript.
- Pinia para estado de cliente.
- Vue Router.
- Axios.
- Sass/SCSS.
- Poppins e Inter como tipografías.
- Leaflet y OpenStreetMap para mapas.
- Capacitor 8 para Android.
- Capacitor Geolocation.
- Capacitor Push Notifications.
- Capacitor Secure Storage.
- Android SDK y Gradle.

### 12.2 Backend

- PHP 8.3 en producción, con compatibilidad declarada desde PHP 8.2.
- Laravel 12.
- Laravel Sanctum.
- PostgreSQL 18 en producción.
- PHPUnit 11 para pruebas.
- Composer 2.

### 12.3 Infraestructura

- VPS con Ubuntu Server 24.04 LTS.
- Nginx.
- PHP-FPM 8.3.
- PostgreSQL.
- Supervisor.
- cron.
- UFW.
- Certificados TLS de Let's Encrypt.
- Git y GitHub para control de versiones.
- Dominio propio y subdominio para la API.
- Firebase Cloud Messaging.
- Google Play Console para distribución Android.

## 13. Modelo de datos conceptual

Las entidades principales identificadas en el código son:

- **Usuario:** identidad, credenciales, rol, perfil, estado, teléfono verificado y preferencias privadas de venta.
- **Categoría:** clasificación de productos.
- **Producto:** publicación comercial, precios, estado físico, imágenes, ubicación y moderación.
- **Conversación:** vínculo entre un interesado, una publicación y el equipo administrativo.
- **Mensaje:** contenido intercambiado dentro de una conversación.
- **Orden u operación:** negociación y seguimiento de una venta.
- **Movimiento de caja:** ingreso o egreso relacionado con una operación.
- **Notificación:** aviso interno dirigido a un usuario.
- **Dispositivo push:** token de un dispositivo registrado para notificaciones.
- **Inmueble:** publicación de propiedad con tipo, operación, precios y estado de revisión.
- **Solicitud de producto:** necesidad publicada por un usuario.
- **Solicitud privada con garantía:** información e imágenes privadas para evaluación administrativa.
- **Solicitud de soporte:** petición de ayuda del usuario.
- **Reporte:** denuncia sobre una publicación o contenido.
- **Configuración de pago:** QR utilizado por Comarapa Market para cobros.
- **Auditoría administrativa:** registro de acciones administrativas relevantes.

### 13.1 Relaciones principales

- Un usuario tiene muchas publicaciones de productos.
- Una categoría contiene muchos productos.
- Un usuario puede crear muchas consultas.
- Un producto o inmueble puede originar muchas conversaciones de interesados distintos.
- Una conversación contiene muchos mensajes.
- Una conversación de producto puede originar una operación de venta.
- Una operación genera movimientos de caja y archivos privados de pago.
- Un usuario puede registrar varios dispositivos push.
- Un usuario puede publicar varios inmuebles y solicitudes.

## 14. Seguridad implementada

- Comunicación cifrada mediante HTTPS.
- Autenticación con tokens Bearer de Laravel Sanctum.
- Hash seguro de contraseñas administrado por Laravel.
- Middleware de autenticación y autorización por roles.
- Políticas de acceso a conversaciones y archivos privados.
- Rate limiting diferenciado para autenticación, mensajes, recuperación y contenido.
- CORS restringido a orígenes autorizados; no se utiliza comodín en producción.
- PostgreSQL escuchando internamente sin exponer el puerto 5432 a Internet.
- Firewall UFW con acceso limitado a SSH, HTTP y HTTPS.
- Validación de tipos, tamaños y cantidad de archivos.
- Cabeceras HTTP de seguridad: protección de MIME, marcos, referencias y permisos del navegador.
- Separación entre almacenamiento público y privado.
- Credenciales de Firebase excluidas del repositorio.
- Variables sensibles administradas mediante `.env`.
- Auditoría de acciones administrativas.
- Sesión móvil almacenada con almacenamiento seguro.
- Restricción de acciones comerciales a teléfonos verificados.

## 15. Diseño de experiencia de usuario

- Diseño mobile-first y responsivo.
- Navegación inferior en teléfonos y navegación superior en escritorio.
- Tema claro y tema oscuro.
- Paleta de marca basada en verdes y colores de apoyo.
- Catálogo visual con tarjetas e imágenes.
- Interfaces adaptadas para pantallas táctiles.
- Formularios con validaciones y mensajes en español.
- Ocultamiento de opciones que no corresponden al rol o plataforma.
- Reutilización de QR y ubicación para evitar formularios repetitivos.
- Visualización progresiva mediante paginación o carga de más resultados.
- Panel administrativo adaptado a móvil mediante tarjetas y modales.

## 16. Pruebas y control de calidad

### 16.1 Backend

La suite automatizada actual contiene pruebas para:

- autenticación;
- categorías;
- productos;
- publicaciones propias;
- perfiles;
- conversaciones y mensajes;
- administración;
- operaciones comerciales;
- servicios especiales;
- CORS;
- notificaciones push y dispositivos;
- preferencias privadas de venta;
- estado de la API.

Resultado verificado al 29 de noviembre de 2026:

- **70 pruebas aprobadas.**
- **342 aserciones aprobadas.**
- **0 fallos en la ejecución verificada.**

### 16.2 Frontend

- Comprobación estática con ESLint.
- Verificación de tipos con TypeScript/Vue TSC durante la compilación.
- Compilación de producción con Quasar y Vite.
- Pruebas manuales en navegadores con distintos tamaños.
- Pruebas en Android Studio y dispositivos físicos.
- Distribución mediante segmentos de prueba de Google Play.

### 16.3 Pruebas adicionales recomendadas para el proyecto de grado

- Pruebas de usabilidad con usuarios de Comarapa.
- Medición de tiempo de realización de tareas.
- Encuesta de satisfacción basada en SUS u otro instrumento validado.
- Pruebas de carga controladas sobre endpoints de lectura.
- Pruebas de seguridad en un entorno local o de pruebas autorizado.
- Matriz de compatibilidad de teléfonos, tabletas y navegadores.
- Pruebas de recuperación ante fallos y restauración de respaldos.

## 17. Despliegue de producción

El frontend compilado y el backend Laravel se sirven desde un VPS. Nginx atiende el dominio principal y el subdominio de la API. PHP-FPM ejecuta Laravel y PostgreSQL almacena la información. Los certificados de Let's Encrypt habilitan HTTPS y su renovación automática. Supervisor mantiene activo el trabajador de colas utilizado por las notificaciones. cron ejecuta el planificador de Laravel.

El procedimiento de actualización es deliberadamente manual para reducir el riesgo de despliegues accidentales:

1. Verificar los cambios localmente.
2. Ejecutar pruebas y compilación.
3. Registrar cambios en Git y enviarlos a GitHub.
4. Obtener los cambios en el VPS.
5. Instalar dependencias de producción cuando corresponda.
6. Ejecutar migraciones con confirmación de producción.
7. Limpiar y reconstruir cachés.
8. Reiniciar colas y recargar servicios.
9. Verificar endpoints, CORS, imágenes y funcionamiento del cliente.

## 18. Restricciones y limitaciones actuales

- La verificación de teléfono utiliza un proceso administrado y todavía requiere intervención humana; se decidió no automatizar WhatsApp mediante métodos no oficiales para evitar el bloqueo del número.
- La recuperación de contraseña depende del flujo de verificación por teléfono.
- No se integra una pasarela de pago automática. Los pagos se coordinan y verifican mediante QR o efectivo.
- Las verificaciones de comprobantes son administrativas.
- Las tarifas de transporte se registran manualmente después de estimar la distancia.
- El módulo privado relacionado con garantía no se incluye en Android por requisitos regulatorios de Google Play.
- La plataforma requiere monitoreo y respaldos periódicos realizados por el equipo responsable.
- El alcance inicial se concentra en Comarapa y su contexto operativo.

## 19. Trabajos futuros posibles

- Integración oficial con WhatsApp Business Platform o un proveedor autorizado.
- Automatización regulada de la verificación de teléfono mediante OTP.
- Integración con un servicio de cálculo de rutas y tarifas de transporte.
- Tableros analíticos con indicadores históricos.
- Mayor cobertura geográfica.
- Mejoras de accesibilidad y evaluación con usuarios.
- Sistema de seguimiento de disponibilidad de publicaciones.
- Automatización de respaldos externos y pruebas de restauración.
- Canal de correo corporativo y recuperación alternativa.
- Observabilidad con métricas, alertas y seguimiento de errores.
- Integración de pagos electrónicos cuando exista viabilidad legal y operativa.

## 20. Metodología sugerida para documentar el desarrollo

La metodología debe ser aprobada por el tutor. Por la naturaleza incremental del proyecto, una opción defendible es una metodología ágil basada en iteraciones, complementada con técnicas de análisis y diseño de sistemas.

Una posible organización es:

1. Levantamiento de necesidades mediante reuniones con los responsables del emprendimiento.
2. Priorización de módulos y definición del producto mínimo viable.
3. Diseño de arquitectura, datos e interfaces.
4. Desarrollo iterativo de backend y frontend.
5. Pruebas funcionales por etapa.
6. Retroalimentación y mejora de la experiencia de usuario.
7. Preparación de infraestructura y despliegue.
8. Pruebas con usuarios y evaluación de resultados.

Si la universidad exige una metodología específica, este apartado debe adaptarse a esa guía y no asumirse como definitivo.

## 21. Estructura académica alineada con el documento guía

La copia válida del documento de referencia contiene cinco capítulos. Para mantener compatibilidad con el formato utilizado en la carrera, Comarapa Market puede organizarse de la siguiente manera.

### Secciones preliminares

- Portada institucional.
- Dedicatoria.
- Agradecimientos.
- Índice de contenido.
- Índice de figuras.
- Índice de tablas.
- Resumen.
- Introducción.

### Capítulo I. Presentación de la temática de investigación

- 1.1 Antecedentes.
- 1.1.1 Antecedentes de Comarapa Market.
- 1.1.1.1 Misión.
- 1.1.1.2 Visión.
- 1.1.1.3 Funciones de los actores del proceso comercial actual.
- 1.2 Planteamiento del problema.
- 1.2.1 Descripción del problema por áreas: publicación, búsqueda, comunicación, moderación, operación y control administrativo.
- 1.2.2 Árbol de problemas.
- 1.3 Formulación del problema.
- 1.4 Objetivos.
- 1.4.1 Objetivo general.
- 1.4.2 Objetivos específicos.
- 1.5 Justificaciones.
- 1.5.1 Justificación práctica.
- 1.5.2 Justificación teórica.
- 1.5.3 Justificación metodológica.
- 1.6 Delimitaciones del estudio.
- 1.6.1 Delimitación espacial y temporal.
- 1.6.2 Delimitación técnica, social, económica y temática.

### Capítulo II. Marco teórico

- 2.1 Metodologías de desarrollo de software: Scrum, Kanban y XP.
- 2.2 Tecnologías para el desarrollo de software.
- 2.2.1 Sistemas gestores de bases de datos, con comparación y selección de PostgreSQL.
- 2.2.2 Arquitecturas y patrones: cliente-servidor desacoplado, MVC, servicios y alternativas.
- 2.2.3 Lenguajes y entorno del servidor: PHP y tecnologías alternativas únicamente cuando sean parte de una comparación justificable.
- 2.2.4 Frameworks frontend: Vue y Quasar frente a alternativas relevantes.
- 2.2.5 Frameworks backend: Laravel frente a alternativas relevantes.
- 2.2.6 Herramientas de pruebas: PHPUnit, Vitest y alternativas de pruebas E2E.
- 2.3 Marketplaces, comercio local, intermediación comercial y gestión de información de ventas.
- 2.4 Seguridad, privacidad, geolocalización y notificaciones móviles.

### Capítulo III. Diseño metodológico

- 3.1 Enfoque de investigación.
- 3.2 Tipo de investigación.
- 3.3 Método de investigación.
- 3.4 Técnicas e instrumentos de medición.
- 3.5 Fuentes de información.
- 3.6 Diseño de la investigación.
- 3.6.1 Definición de variables.
- 3.6.2 Fases de investigación y desarrollo.
- 3.7 Universo y muestra.

No deben declararse enfoque mixto, encuestas, muestra o instrumentos si estos no fueron realmente aplicados. Estas decisiones deben definirse con el tutor y sustentarse con evidencia.

### Capítulo IV. Diseño de la ingeniería

- 4.1 Análisis de la situación actual.
- 4.1.1 Levantamiento de información.
- 4.1.2 Modelo lógico del proceso actual.
- 4.1.3 Identificación de requisitos.
- 4.2 Especificación de requerimientos funcionales y no funcionales.
- 4.3 Diseño del proceso propuesto.
- 4.4 Elección de la metodología de desarrollo.
- 4.5 Selección de componentes tecnológicos.
- 4.6 Modelado funcional e iterativo.
- 4.6.1 Historias de usuario de usuario común, administrador y superadministrador.
- 4.6.2 Priorización, puntos de función y estimación de esfuerzo, solamente si la universidad los exige y se calculan con datos reales.
- 4.7 Modelo de datos, DER y esquema relacional.
- 4.8 Diseño de interfaces web, Android y panel administrativo.
- 4.9 Fase de pruebas: unidad, integración, compatibilidad, validación, rendimiento y seguridad.

### Capítulo V. Análisis e interpretación de resultados

- 5.1 Introducción.
- 5.2 Resultados funcionales alcanzados.
- 5.3 Resultados de pruebas automatizadas.
- 5.4 Resultados de compatibilidad web y Android.
- 5.5 Resultados de usabilidad o validación con usuarios, si se realiza el estudio.
- 5.6 Aportes del software a la gestión de Comarapa Market.
- 5.7 Proyecciones de estabilización y expansión futura.

### Secciones finales

- Conclusiones vinculadas a cada objetivo específico.
- Recomendaciones.
- Referencias en APA 7.
- Anexos, si los exige la universidad.

## 22. Requerimientos funcionales iniciales para tablas académicas

- RF-01: El sistema debe permitir el registro de usuarios mediante teléfono y contraseña.
- RF-02: El sistema debe permitir iniciar y cerrar sesión.
- RF-03: El sistema debe permitir administrar el perfil del usuario.
- RF-04: El sistema debe mostrar públicamente productos e inmuebles aprobados.
- RF-05: El sistema debe permitir buscar y filtrar publicaciones.
- RF-06: El usuario verificado debe poder crear, editar y eliminar publicaciones propias.
- RF-07: El sistema debe permitir cargar múltiples imágenes por producto.
- RF-08: El sistema debe capturar y almacenar la ubicación de recojo.
- RF-09: El sistema debe permitir guardar publicaciones de interés.
- RF-10: El interesado debe poder iniciar una consulta sobre un producto o inmueble.
- RF-11: El administrador debe poder responder las consultas.
- RF-12: El administrador debe poder moderar publicaciones.
- RF-13: El administrador debe poder crear una operación de venta.
- RF-14: El comprador debe poder cargar un comprobante de pago.
- RF-15: El administrador debe poder aprobar o rechazar el comprobante.
- RF-16: El sistema debe registrar el pago realizado al vendedor.
- RF-17: El sistema debe registrar movimientos de caja.
- RF-18: El sistema debe emitir notificaciones internas y push.
- RF-19: El superadministrador debe poder gestionar roles.
- RF-20: El sistema debe conservar auditoría de acciones administrativas.

## 23. Requerimientos no funcionales iniciales

- RNF-01: Toda comunicación de producción debe utilizar HTTPS.
- RNF-02: La aplicación debe adaptarse a teléfonos, tabletas y computadoras.
- RNF-03: La interfaz debe estar disponible en español.
- RNF-04: Las contraseñas deben almacenarse mediante hash seguro.
- RNF-05: Las rutas privadas deben requerir autenticación.
- RNF-06: Las funciones administrativas deben estar protegidas por roles.
- RNF-07: Los archivos privados no deben exponerse mediante rutas públicas directas.
- RNF-08: Las entradas deben validarse en el backend.
- RNF-09: La API debe limitar solicitudes repetitivas mediante rate limiting.
- RNF-10: El sistema debe permitir respaldar la base de datos y archivos.
- RNF-11: Las notificaciones en segundo plano no deben bloquear la respuesta principal de la API.
- RNF-12: El sistema debe soportar los navegadores modernos y las versiones Android definidas para la publicación.

## 24. Diagramas recomendados

Para la versión académica conviene elaborar:

- Diagrama de contexto.
- Diagrama de casos de uso por actor.
- Diagrama de componentes.
- Diagrama de despliegue.
- Diagrama entidad-relación.
- Diagrama de actividad de publicación y moderación.
- Diagrama de actividad de una venta.
- Diagrama de secuencia de autenticación.
- Diagrama de secuencia de consulta y mensajería.
- Diagrama de secuencia de comprobación de pago.
- Diagrama de estados de producto, inmueble y operación.

## 25. Información que todavía debe aportar el estudiante

Los siguientes datos no pueden deducirse de manera confiable del código:

- Nombre oficial de la universidad.
- Facultad, carrera y modalidad exacta de titulación.
- Reglamento o plantilla institucional.
- Nombre completo del autor como debe aparecer académicamente.
- Nombre del tutor.
- Gestión académica y lugar de presentación.
- Historia y situación formal del emprendimiento Comarapa Market.
- Cantidad estimada de usuarios potenciales.
- Evidencias del estudio previo mencionado sobre el uso de teléfono y correo.
- Técnicas de recolección de datos utilizadas.
- Resultados de entrevistas, encuestas u observaciones.
- Presupuesto y cronograma real del proyecto.
- Métricas de uso de producción autorizadas para el documento.
- Criterios de evaluación exigidos por la universidad.

## 26. Recomendaciones para el uso de APA 7

- El código fuente demuestra la implementación, pero no sustituye las fuentes bibliográficas del marco teórico.
- Toda definición, modelo, metodología o afirmación externa debe citar una fuente académica o técnica confiable.
- Deben priorizarse artículos científicos, libros, normas y documentación oficial.
- La documentación oficial de Laravel, Vue, Quasar, PostgreSQL, OWASP, Android y Firebase puede utilizarse para describir tecnologías y prácticas, pero debe complementarse con bibliografía académica cuando corresponda.
- Las tablas y figuras propias deben numerarse y acompañarse de título y nota según APA 7.
- Los fragmentos de código extensos deberían ir en anexos.
- Las capturas de pantalla deben incluir título, número y nota de elaboración propia.
- No deben inventarse encuestas, resultados, porcentajes ni referencias.
- El listado final de referencias debe contener únicamente las fuentes realmente consultadas y citadas.

## 27. Evidencia técnica consultada

Este documento se elaboró mediante inspección de:

- configuración y dependencias del frontend;
- rutas y páginas de Vue;
- componentes y servicios TypeScript;
- configuración de Quasar y Capacitor;
- controladores, modelos, recursos y solicitudes Laravel;
- rutas REST;
- migraciones de base de datos;
- configuración de despliegue;
- pruebas automatizadas del backend;
- flujo de trabajo e infraestructura desarrollados durante el proyecto.

No se incluyeron contraseñas, claves privadas, credenciales de base de datos ni secretos de Firebase.

## 28. Documento académico de referencia analizado

Se analizó la copia válida de `DOCUMENTACION_CONSANSALVADOR.pdf`, compuesta por 173 páginas. Corresponde a un proyecto individual de Ingeniería de Sistemas de la Universidad Técnica Privada Cosmos y utiliza una estructura de cinco capítulos: presentación de la temática, marco teórico, diseño metodológico, diseño de la ingeniería y análisis de resultados.

La estructura se utilizó únicamente como guía organizativa. No se copiaron párrafos, resultados, referencias ni contenido específico del proyecto médico. El documento de Comarapa Market debe elaborarse con datos propios, fuentes verificables y evidencias reales del proceso de desarrollo.

