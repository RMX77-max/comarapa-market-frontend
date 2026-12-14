# Rediseño de Inicio y Gestión de Publicidad — Comarapa Market

**Estado:** composición comercial implementada y verificada con la compilación SPA y la API local. La [sección 15](#15-composición-comercial-final) describe el resultado vigente y enlaza las capturas reales. Las secciones anteriores documentan iteraciones previas.
**Alcance autorizado:** rediseño de la página de Inicio y módulo administrativo de publicidad. El resto de flujos comerciales (publicar, buscar, detalle, mensajes, préstamos, inmuebles, operaciones) se conserva sin cambios.

---

## 1. Resumen

El Inicio pasó de un hero institucional grande con tarjetas de altura variable a un inicio comercial compacto:

1. Carrusel publicitario (anuncios reales administrables).
2. Categorías reales en fila compacta + acceso “Ver todas”.
3. Tres tarjetas de servicios especiales (Inmobiliaria, Préstamos, ¿Buscas algo?).
4. “Publicaciones recientes” con filtros y cuadrícula densa (2 / 3 / 4 / 5 columnas).
5. Publicidad intercalada entre publicaciones, sin espacios vacíos.

Todo se alimenta con datos reales del backend mediante un endpoint mixto nuevo (`/inicio/feed`) y la publicidad se administra desde **Administración → Publicidad**.

---

## 2. Diagnóstico que motivó el cambio

Problemas reales encontrados al revisar el código y la base local:

- Banner de bienvenida demasiado alto que empujaba las publicaciones fuera de la primera pantalla.
- Cuadrícula con 4 columnas y tarjetas altas: poca densidad de publicaciones.
- Categorías con estilos distintos entre sí y una categoría “Inmuebles” que no existe en la base; los inmuebles son un servicio especial.
- No existía ningún módulo de publicidad (ni tablas, ni endpoints, ni pantalla administrativa).
- Publicaciones con imágenes de **1×1 px** en la base (`demo-*.png`) que se veían como rectángulos negros porque la imagen “cargaba” sin error.
- La campana de notificaciones consultaba `/notificaciones` sin sesión; el 401 global expulsaba a un visitante a la pantalla de login. Impedía validar Inicio como usuario público.

---

## 3. Arquitectura implementada

### 3.1. Backend (Laravel 12 / PostgreSQL)

| Elemento | Archivo | Función |
|---|---|---|
| Feed mixto público | `app/Http/Controllers/ControladorInicio.php` → `feed()` | Une productos activos y aprobados, solicitudes con `visible_en_inicio` e inmuebles aprobados; paginación por página y orden por fecha |
| Publicidad pública | `ControladorInicio::publicidad()` | Devuelve solo anuncios activos y vigentes, ordenados |
| CRUD administrativo | `app/Http/Controllers/Administracion/ControladorPublicidad.php` | Listar, crear, editar, activar/desactivar y archivar (soft delete) |
| Modelo | `app/Models/Anuncio.php` | Vigencia por fechas con zona horaria de Bolivia, URLs de imagen, soft deletes |
| Migración | `database/migrations/2026_12_10_120000_crear_anuncios.php` | Tabla `anuncios` (no destructiva) |
| Permiso | `app/Models/User.php` | Nuevo permiso administrativo `publicidad` |
| Middleware | `app/Http/Middleware/RequerirPermisoAdministrativo.php` | Resuelve el permiso del prefijo `/administracion/publicidad` |

**Rutas nuevas**

```text
GET    /api/v1/inicio/feed                 (público)
GET    /api/v1/publicidad                  (público, filtro ?ubicacion=carrusel|intercalado)
GET    /api/v1/administracion/publicidad   (permiso publicidad)
POST   /api/v1/administracion/publicidad
PUT    /api/v1/administracion/publicidad/{anuncio}
PATCH  /api/v1/administracion/publicidad/{anuncio}/estado
DELETE /api/v1/administracion/publicidad/{anuncio}
```

**Reglas de visibilidad**

- Productos: `estado = 'activo'` y `estado_moderacion = 'aprobada'`.
- Solicitudes: `visible_en_inicio = true`; se expone la ficha pública, nunca el presupuesto privado.
- Inmuebles: `estado = 'aprobado'`.
- Anuncios: `activo = true` y fecha actual dentro de `[fecha_inicio, fecha_fin]` (campos opcionales).

La migración solo crea la tabla `anuncios` y sus índices. No modifica ni elimina datos existentes.

### 3.2. Frontend (Vue 3 + Quasar)

| Archivo | Rol |
|---|---|
| `src/models/PublicacionInicio.ts` | Tipos del feed mixto y de los anuncios públicos |
| `src/services/servicioInicio.ts` | `listarFeedInicio()` y `listarPublicidad()` |
| `src/components/CarruselInicio.vue` | Carrusel real + respaldo institucional compacto si no hay anuncios |
| `src/components/TarjetaPublicacion.vue` | Tarjeta única para producto, “Se busca” e inmueble |
| `src/components/BannerPublicitario.vue` | Banner intercalado a ancho completo de la cuadrícula |
| `src/config/publicidad.ts` | Frecuencia centralizada de intercalado e intervalo del carrusel (`INTERVALO_CARRUSEL`) |
| `src/pages/PaginaInicio.vue` | Nueva estructura del Inicio |
| `src/pages/administracion/PaginaPublicidadAdministracion.vue` | Listado, formulario, vista previa y acciones |
| `src/services/servicioPublicidad.ts` | Cliente del CRUD administrativo (FormData) |
| `src/models/Publicidad.ts` | Tipos y opciones de ubicación |

Además se ajustaron: `EncabezadoPrincipal.vue` (opción activa en verde), `DisenoAdministracion.vue` (menú Publicidad), `routes.ts` e `index.ts` (ruta y redirección por permiso), `Usuario.ts` y `PaginaUsuariosAdministracion.vue` (permiso visible al asignar), y `BotonNotificaciones.vue` (no consulta si no hay sesión).

---

## 4. Inicio rediseñado

### 4.1. Estructura

1. **Carrusel**: ancho completo en escritorio (230–300 px de alto), 200 px en tablet y 112–148 px en móvil con 10 px de margen lateral e indicadores debajo. Si no hay anuncios activos muestra un banner institucional de respaldo: nunca queda un espacio vacío ni un mensaje de “sin publicidad”.
2. **Categorías**: exactamente las cinco reales (Vehículos, Tecnología, Hogar, Ropa, Otros) más “Ver todas”. No se inventaron categorías; “Inmuebles” no aparece como categoría.
3. **Servicios especiales**: Inmobiliaria, Préstamos (solo si `PRESTAMOS_HABILITADOS=true`) y ¿Buscas algo?; navegan a las rutas existentes.
4. **Publicaciones recientes**:
   - Filtros: Todo, Productos, Se busca, Inmuebles.
   - Cuadrícula: 2 columnas en móvil, 3 en tablet, 4 en escritorio medio, 5 en escritorio amplio.
   - Carga progresiva con scroll infinito y sin duplicados (clave `tipo-id`).
   - Botón “Ver todas las publicaciones” hacia la búsqueda existente.

### 4.2. Tarjetas

- **Producto**: imagen 4:3, precio en verde institucional, título a 2 líneas, condición (`9/10 · Casi nuevo`) y localidad.
- **Se busca**: fondo rosado discreto, etiqueta “Se busca”, descripción breve, localidad y acción **“Tengo este producto”**. El presupuesto privado no se muestra.
- **Inmueble**: etiqueta “Inmueble”, precio público y etiqueta “Venta”/“Alquiler”.

Las imágenes rotas o de 1×1 px se detectan por `naturalWidth/naturalHeight` y se sustituyen por un placeholder institucional, evitando los rectángulos negros.

### 4.3. Publicidad en Inicio

- **Carrusel**: admite varios anuncios y rota solo cada 5 s cuando hay dos o más; flechas e indicadores en tablet/escritorio, puntos propios en móvil, deslizamiento, infinito y teclado. Se pausa al pasar el puntero, al enfocar o tocar y al cambiar manualmente; `prefers-reduced-motion` solo desactiva la animación, no la rotación. La imagen se muestra completa (`contain`) sobre una copia desenfocada para no recortar contenido.
- **Intercalado**: ocupa una fila completa de la cuadrícula y se etiqueta “Publicidad”.
- **Frecuencia** (`src/config/publicidad.ts`): una fila completa de tarjetas × 2 filas.
  - 2 columnas → cada 6 publicaciones.
  - 3 / 4 columnas → cada 6 / 8.
  - 5 columnas → cada 10.
- Si hay varios anuncios se rotan; si no hay anuncios, no se inserta nada.

---

## 5. Administración de publicidad

Ruta: `/#/administracion/publicidad` (requiere rol administrador y permiso `publicidad`; el superadministrador lo tiene por defecto).

- Listado con vista previa, nombre interno, ubicación, orden, vigencia, estado y enlace.
- Filtro por ubicación: Todos, Carrusel, Entre publicaciones.
- Acciones: crear, editar, activar/desactivar, archivar (soft delete) y paginación.
- Formulario:
  - Nombre interno (obligatorio).
  - Ubicación (carrusel / intercalado).
  - Enlace opcional: ruta interna (`/buscar`) o URL `http(s)`; se rechazan otros protocolos.
  - Fechas “Desde” y “Hasta” opcionales, con validación de orden.
  - Orden de aparición y visibilidad.
  - Imagen principal (JPG/PNG/WebP hasta 5 MB) e imagen móvil opcional.
  - **Vista previa** de la imagen antes de guardar, con proporción según la ubicación.

La imagen móvil se usa solo si existe; si no, se reutiliza la principal.

---

## 6. Capturas reales

Las siguientes capturas fueron tomadas de la aplicación en ejecución (Chrome headless con métricas de dispositivo reales), no son mockups. Corresponden a la primera pasada; las capturas de la última pasada están en la sección 13.8.

### 6.1. Escritorio — 1440 × 950

![Inicio en escritorio](docs/capturas-inicio/inicio-escritorio.png)

### 6.2. Escritorio — publicaciones y banner intercalado

![Publicaciones y publicidad intercalada](docs/capturas-inicio/inicio-escritorio-publicaciones.png)

### 6.3. Tablet — 834 × 1050

![Inicio en tablet](docs/capturas-inicio/inicio-tablet.png)

### 6.4. Celular — 390 × 844

![Inicio en celular](docs/capturas-inicio/inicio-celular.png)

### 6.5. Celular — cuadrícula de 2 columnas

![Publicaciones en celular](docs/capturas-inicio/inicio-celular-publicaciones.png)

### 6.6. Administración de publicidad

![Listado de publicidad](docs/capturas-inicio/admin-publicidad.png)

### 6.7. Formulario de anuncio con vista previa

![Formulario de anuncio](docs/capturas-inicio/admin-publicidad-formulario.png)

---

## 7. Validaciones ejecutadas

### 7.1. API

Con datos reales de la base local (prueba con `por_pagina=6`):

```text
filtro=todo       → 31 publicaciones (29 productos, 1 búsqueda, 1 inmueble), 6 páginas
filtro=productos  → 29 publicaciones
filtro=busquedas  → 1 publicación
filtro=inmuebles  → 1 publicación
```

- `/publicidad` devuelve solo anuncios activos y vigentes.
- Al poner `fecha_fin` en el pasado, el anuncio deja de aparecer en el endpoint público.
- Al desactivar los dos anuncios, el Inicio mantiene el respaldo institucional y no inserta banners vacíos.
- Al reactivarlos, el carrusel y el intercalado vuelven a mostrarse.

### 7.2. Frontend

- **Filtros**: “Productos” → 12 tarjetas de producto; “Se busca” → 1 tarjeta; “Inmuebles” → 1 tarjeta; “Todo” → 12 tarjetas con los tres tipos.
- **Categorías**: “Vehículos” navega a `/#/buscar?categoria=1`.
- **Tarjeta de producto**: navega a `/#/productos/48`.
- **“Tengo este producto”**: navega a `/#/necesidades/3/ofrecer` (pide sesión, como el flujo original).
- **Scroll infinito**: la cuadrícula pasó de 12 a 24 tarjetas sin duplicados.
- **Imágenes 1×1**: ya no se muestran como superficies negras.
- **Consola**: sin errores de JavaScript ni overlay de Vite.

### 7.3. Calidad de código

```text
vue-tsc --noEmit  → exit 0
eslint (archivos nuevos y modificados) → exit 0
```

### 7.4. Responsividad comprobada

| Ancho | Columnas de la cuadrícula |
|---|---|
| 390 px | 2 |
| 834 px | 3 |
| 1000 px | 4 |
| 1440 px | 5 |

En móvil el carrusel usa 10 px de margen lateral y 112–148 px de alto, muestra la imagen completa y sus indicadores debajo; el encabezado de sección queda en una fila con “Ver más”, las cinco categorías y los tres servicios ocupan una sola fila y la primera fila de publicaciones aparece a 530–560 px del borde superior (390 × 844: 547 px), dentro de la primera pantalla.

---

## 8. Seguridad y privacidad

- Crear, editar, activar y archivar anuncios requiere el permiso administrativo `publicidad`.
- Las validaciones de imagen (tipo, tamaño), enlace (ruta interna o `http/https`) y fechas se ejecutan en el backend.
- El endpoint público solo devuelve anuncios activos y vigentes con los campos necesarios.
- El feed no expone presupuestos privados de solicitudes ni datos privados de vendedores.
- Las operaciones de archivado usan soft delete: no se pierde el historial.

---

## 9. Archivos creados y modificados

**Backend (nuevos):** `ControladorInicio.php`, `Administracion/ControladorPublicidad.php`, `Models/Anuncio.php`, migración `2026_12_10_120000_crear_anuncios.php`.

**Backend (modificados):** `routes/api.php`, `Models/User.php`, `Http/Middleware/RequerirPermisoAdministrativo.php`.

**Frontend (nuevos):** `models/PublicacionInicio.ts`, `models/Publicidad.ts`, `services/servicioInicio.ts`, `services/servicioPublicidad.ts`, `config/publicidad.ts`, `components/CarruselInicio.vue`, `components/TarjetaPublicacion.vue`, `components/BannerPublicitario.vue`, `pages/administracion/PaginaPublicidadAdministracion.vue`.

**Frontend (modificados):** `pages/PaginaInicio.vue`, `components/EncabezadoPrincipal.vue`, `components/BotonNotificaciones.vue`, `layouts/DisenoAdministracion.vue`, `router/routes.ts`, `router/index.ts`, `models/Usuario.ts`, `pages/administracion/PaginaUsuariosAdministracion.vue`.

---

## 10. Datos de prueba y mantenimiento

- En la base local se crearon **dos anuncios reales** para verificar el flujo completo (carrusel e intercalado) y sus imágenes en `storage/app/public/publicidad/`. Se pueden archivar desde la misma pantalla cuando ya no se necesiten; no forman parte del código.
- La frecuencia de intercalado se ajusta en un solo archivo: `src/config/publicidad.ts`.
- El carrusel y la publicidad intercalada comparten las mismas proporciones: 1200 × 240 px (5:1) en escritorio, 1200 × 300 px (4:1) en tablet y 1200 × 400 px (3:1) en móvil. La imagen cubre la franja completa sin deformarse; una proporción diferente puede producir un recorte controlado en los bordes.
- Los tokens de prueba usados para las capturas fueron eliminados al finalizar.

---

## 11. Limitaciones (alcance inicial)

- No incluye cobro, métricas, segmentación ni contratos publicitarios; es un gestor de banners.
- No se agregaron pruebas automatizadas nuevas para publicidad: la validación fue funcional/manual más `vue-tsc` y ESLint.
- El carrusel ocupa todo el ancho y la imagen cubre completamente su marco. Si el archivo no tiene la proporción recomendada, se recortan de forma controlada sus bordes, sin deformación ni fondos duplicados.
- En pantallas de 320 px el nombre de categoría baja a 10 px para evitar recortes; desde 375 px se mantiene en 11–12 px.
- Las capturas corresponden al entorno local con datos reales de esa base; no se generaron publicaciones ficticias en código.

---

## 12. Validación manual sugerida

1. Abrir `http://localhost:9001/#/inicio` como visitante (sin sesión).
2. Revisar que el carrusel cambie solo de anuncio cada ~5 s, y que se detenga al pasar el puntero o tocar; probar flechas, puntos y deslizamiento.
3. Revisar categorías, servicios y filtros; bajar para ver el banner intercalado y la primera fila de publicaciones.
4. Probar en 320, 360, 390, 430, 834, 1440 y 1920 px de ancho.
5. Entrar como administrador y abrir `/#/administracion/publicidad`.
6. Crear un anuncio con imagen, activarlo y comprobar que aparece en Inicio; desactivarlo y comprobar el respaldo.
7. Activar “reducir movimiento” en el sistema y comprobar que el carrusel sigue rotando, sin animación de deslizamiento.

---

## 13. Segunda pasada: carrusel, ancho completo y móvil compacto

**Fecha de verificación:** 13/12/2026. Sin cambios de backend, base de datos, modelos, migraciones, endpoints, formularios, validaciones ni reglas de compra, venta, pagos, préstamos, entrega, mensajería o administración.

### 13.1. Causa del carrusel detenido

El carrusel ya declaraba `autoplay`, pero la condición era `anuncios > 1 && !prefers-reduced-motion`. Chrome headless —y cualquier equipo con “reducir movimiento” activo— informa `reduce`, así que la rotación nunca se activaba. Se reprodujo con CDP: con `reduce` el anuncio no cambiaba; emulando `no-preference` rotaba cada 5 s.

Además, la imagen usaba `cover` y en móvil `object-position: left center`, lo que recortaba títulos y llamadas a la acción de los banners reales.

### 13.2. Solución

- `INTERVALO_CARRUSEL = 5000` en `src/config/publicidad.ts` como única fuente del intervalo.
- La rotación depende solo de que haya 2 o más anuncios y de que el carrusel no esté pausado; ya no depende de la preferencia de movimiento.
- `prefers-reduced-motion` se sigue leyendo con `matchMedia` y un listener de cambios, pero ahora solo desactiva la transición (`:animated`), sin detener la rotación.
- La pausa se activa con el puntero (solo en dispositivos sin touch), el foco, el toque y al elegir una diapositiva; se reanuda al salir o al terminar el gesto.
- Flechas e indicadores QCarousel solo en ≥600 px; en móvil se muestran puntos propios debajo del carrusel, sin flechas.
- `swipeable`, `infinite`, apertura de banners con Enter/Espacio y sin temporizadores duplicados: la carga de más publicaciones no reinicia la rotación.

### 13.3. Ancho y presentación de imágenes

- Inicio dejó de usar `contenedor-pagina`: el carrusel ocupa el ancho real disponible y el resto de secciones conserva su contenedor independiente, por lo que el encabezado, logo, navegación, categorías, servicios, publicaciones y tipografía no cambian.
- La altura ya no es fija: se obtiene del ancho real mediante `aspect-ratio`. Se usa 5:1 desde 1100 px, 4:1 entre 600 y 1099 px y 3:1 por debajo de 600 px.
- La imagen se muestra completa con `object-fit: contain` sobre una superficie sólida discreta. Se usa `imagen_movil` en móvil cuando existe y `imagen` en tablet y escritorio. No se crean copias desenfocadas, no se deforma la imagen y no se recorta información comercial.

### 13.4. Inicio móvil (<600 px)

- Encabezado verde compacto (108 px) con acceso “¿Qué estás buscando?” que abre la búsqueda existente; se oculta al bajar (58 px). Solo se muestra en <600 px: tablet y escritorio conservan su encabezado.
- Carrusel con 10 px de margen lateral, esquinas de 14 px e indicadores debajo.
- Categorías: las cinco reales en una fila (icono arriba, nombre abajo), 68 px de alto, fondos suaves diferenciados y “Ver todas” junto al título, ya no como tarjeta.
- Servicios: tres en una fila —Inmobiliaria azul marino, Préstamos verde y Solicitar producto ámbar oscuro— con icono y texto blancos. En escritorio se conserva “¿Buscas algo?”.
- “Publicaciones recientes” con “Ver más” en la misma fila, filtros compactos y cuadrícula de 2 columnas.
- La primera fila de publicaciones aparece a 530–560 px (390 × 844: 547 px), dentro de la primera pantalla.
- Navegación inferior de 74 px: indicador activo verde suave en forma de píldora, Vender en círculo verde oscuro elevado, respeto a `env(safe-area-inset-bottom)` y etiquetas de 11–12 px sin recortes.

### 13.5. Tipografía y tokens

- Categorías: 10 px a 320, 10.8 a 360, 11.25 a 375, 11.7 a 390 y 12 a 412/430 (máximo 12).
- Servicios: 11–13 px. Títulos de sección: 18 px en móvil.
- Nuevos tokens en `src/css/app.scss`: `--panel-verde-claro` (`#eaf4e7`) para Hogar y `--ambar-comercial` (`#8a5a12`) para Solicitar producto, con variante oscura. Los componentes usan tokens, no hex repetidos.
- Tema oscuro verificado en 390 y 1440 px.

### 13.6. Archivos de esta pasada

`src/components/CarruselInicio.vue`, `src/pages/PaginaInicio.vue`, `src/components/EncabezadoPrincipal.vue`, `src/components/BarraNavegacion.vue`, `src/config/publicidad.ts`, `src/css/app.scss` y este documento.

### 13.7. Validaciones de esta pasada

- Rotación real observada con CDP bajo `prefers-reduced-motion: reduce` (valor por defecto del entorno): escritorio `0 → 1 → 0` y móvil `1 → 0 → 1`, con ~5 s entre cambios.
- Pausa con el puntero: `0` antes, `0` durante 6.5 s con el puntero encima y `1` al salir.
- Flechas: `0 → 1` (siguiente) y `1 → 0` (anterior). Puntos móviles: el clic en el segundo punto cambia la diapositiva.
- Un solo anuncio: sin flechas, sin puntos y sin rotación. Sin anuncios: respaldo institucional, sin huecos.
- `imagen_movil` en móvil e `imagen` en escritorio, comprobado interceptando el endpoint público con CDP (sin modificar datos).
- 11 resoluciones medidas (320×568, 360×800, 375×812, 390×844, 412×915, 430×932, 1280×720, 1366×768, 1440×900, 1600×900 y 1920×1080): 0 px de desbordamiento horizontal.
- Navegación: buscador → `#/buscar`; categoría → `#/buscar?categoria=1`; Ver todas/Ver más → `#/buscar`; Inmobiliaria → `#/inmuebles`; Préstamos y Solicitar producto → inicio de sesión con redirección (comportamiento existente).
- `npm.cmd test`: 7 archivos y 9 pruebas correctas. `vue-tsc --noEmit`: exit 0. `eslint`: exit 0. `quasar build` (SPA): correcto.

### 13.8. Capturas reales

Escritorio, antes y después:

![Inicio de escritorio antes de esta pasada](docs/capturas-inicio/inicio-escritorio.png)

![Inicio de escritorio después](docs/capturas-inicio/final-inicio-escritorio.png)

Carrusel a ancho completo y rotación automática (dos momentos separados ~5 s):

![Carrusel full width](docs/capturas-inicio/final-inicio-escritorio-carrusel.png)

![Carrusel rotado automáticamente](docs/capturas-inicio/final-inicio-escritorio-carrusel-rotado.png)

Móvil 360, 390 y 430:

![Inicio móvil 360](docs/capturas-inicio/final-inicio-movil-360.png)

![Inicio móvil 390](docs/capturas-inicio/final-inicio-movil-390.png)

![Inicio móvil 430](docs/capturas-inicio/final-inicio-movil-430.png)

Categorías y servicios en una fila:

![Categorías y servicios](docs/capturas-inicio/final-inicio-movil-categorias-servicios.png)

Primera fila de publicaciones:

![Primeras publicaciones en móvil](docs/capturas-inicio/final-inicio-movil-publicaciones.png)

Navegación inferior:

![Navegación inferior móvil](docs/capturas-inicio/final-inicio-movil-navegacion.png)

Tema oscuro y tablet:

![Inicio móvil en tema oscuro](docs/capturas-inicio/final-inicio-movil-oscuro.png)

![Inicio en tablet](docs/capturas-inicio/final-inicio-tablet-768.png)

### 13.9. Limitaciones de esta pasada

- Si la proporción del banner no coincide con la franja, aparecen márgenes sobre una superficie sólida: no hay recorte, pero el anuncio no puede llenar simultáneamente todo el ancho y alto sin deformarse.
- La rotación no tiene un botón visible de pausa; se detiene al enfocar, tocar o pasar el puntero, y con “reducir movimiento” sigue rotando sin animación.
- En 320 px la categoría usa 10 px para no recortar “Tecnología”.
- No se añadieron pruebas unitarias nuevas; la verificación fue con CDP, pruebas existentes, tipado, lint y build.

## 14. Conclusión

El Inicio quedó más compacto y denso, con datos reales y sin romper los flujos existentes. La publicidad se integra sin saturar, desaparece sola al vencer o desactivarse y nunca deja huecos vacíos. La gestión administrativa permite mantener los banners sin tocar código, con validaciones y permisos alineados al resto del sistema. En esta última pasada el carrusel rota solo, ocupa todo el ancho en escritorio sin recortar los banners y el Inicio móvil muestra categorías, servicios y publicaciones en la primera pantalla.

## 15. Composición comercial final

### Diagnóstico y cambios

- **Carrusel:** la copia desenfocada y el fondo verde del carrusel anterior ocupaban los laterales y extendían visualmente el encabezado en móvil. La nueva pista comienza al terminar el encabezado, ocupa todo el ancho disponible en escritorio y muestra una sola imagen centrada con `object-fit: contain`. Cuando sobra espacio se ve la superficie sólida. En móvil los puntos quedan debajo de la imagen sobre el fondo de Inicio. Con varios anuncios hay rotación circular cada 5000 ms, flechas en escritorio y puntos y gesto táctil en móvil; al reducir movimiento se mantiene la rotación sin la transición de diapositivas. Con un solo anuncio se ocultan los controles y se detiene la rotación.
- **Categorías y servicios:** Vehículos (verde), Tecnología (azul), Hogar (verde claro), Ropa (rosa) y Otros (ámbar), con la misma paleta en accesos y agrupaciones. Se muestran los cinco accesos juntos y «Ver todas» está junto al título. Inmobiliaria usa azul marino, Préstamos verde institucional y Solicitar producto ámbar oscuro; iconos y texto blancos. Servicios muestra icono, texto secundario y flecha en escritorio; en móvil, tres accesos completos con icono y título, con el texto secundario oculto.
- **Recientes:** se lee una sola primera página del feed existente (hasta 12 registros por consulta); según el ancho se muestran hasta 4, 6, 8 o 10 tarjetas, como máximo dos filas. Se mantienen Todo, Productos, Se busca e Inmuebles. «Ver todas» abre Buscar. Inicio ya no solicita más páginas al desplazarse.
- **Explora por categoría:** usa la respuesta acotada de `/inicio/descubrir`, incluidas sus secciones, y agrupa por la categoría de cada publicación. Elimina duplicados en las fuentes y prioriza publicaciones que no estén ya visibles en Recientes. Cuando faltan alternativas puede repetir una publicación para completar la pareja. En escritorio amplio se muestran tres agrupaciones por fila; en tablet, una o dos; en móvil, una con dos tarjetas lado a lado. Con una única publicación se muestra una sola tarjeta (Ropa en los datos locales); si no hay candidatas, se omite la agrupación. «Ver más» abre Buscar con el filtro `categoria`.
- **QCards:** superficies cálidas, fotos de proporción 4:3 con carga diferida, nombre de hasta dos líneas, precio resaltado en bolivianos, localidad y datos secundarios existentes. «Se busca» lleva tratamiento rosa y no renderiza el presupuesto privado. Inmuebles muestra el tipo de operación y su precio público. La vista de detalle conserva el nombre completo.
- **Publicidad intercalada:** se usan hasta dos anuncios activos, uno al terminar Recientes y otro en el límite entre filas de agrupaciones cuando hay varias. El anuncio ocupa su propio bloque panorámico, incluye «Publicidad» y conserva la imagen completa.
- **Móvil:** se ajustaron tamaño y alineación del logo original, notificaciones y legibilidad del buscador. La barra inferior usa cinco opciones (Inicio, Buscar, Vender, Mensajes y Perfil), iconos de 24 px, etiquetas de 12 px y objetivos de 68 px de alto. El espacio seguro inferior se añade en la barra y `QLayout` reserva el espacio del pie. A partir de 1100 px se usa exclusivamente la navegación de escritorio.

### Tamaños recomendados de publicidad

| Ubicación | Tamaño | Proporción |
| --- | --- | --- |
| Carrusel de escritorio (imagen principal) | 1200 × 240 px | 5:1 |
| Carrusel en tablet (adaptación de la imagen principal) | 1200 × 300 px | 4:1 |
| Carrusel en celular (imagen opcional) | 1200 × 400 px | 3:1 |
| Publicidad intercalada de escritorio | 1200 × 240 px | 5:1 |
| Publicidad intercalada de tablet | 1200 × 300 px | 4:1 |
| Publicidad intercalada móvil | 1200 × 400 px | 3:1 |

Los tamaños se recomiendan en el formulario existente; no son requisitos de validación. Tablet no tiene un campo separado. Si falta la imagen para celular se reutiliza la principal.

### Archivos y estilos

| Archivo | Función |
| --- | --- |
| `src/pages/PaginaInicio.vue` | Composición, filtros, vista previa, agrupación de datos y posición de anuncios. Reutiliza `servicioInicio.ts`, `tiendaProductos` y las rutas existentes. |
| `src/components/AgrupacionComercial.vue` | Presentación de cada categoría y enlace a Buscar. Reutiliza `TarjetaPublicacion.vue`. |
| `src/components/TarjetaPublicacion.vue` | QCard de publicación con variante para agrupaciones. Reutiliza `ImagenTarjetaPublicacion.vue` y el formateador de precios. |
| `src/components/CarruselInicio.vue`, `BannerPublicitario.vue`, `src/config/publicidad.ts` | Reutilización de `QCarousel`, banners y configuración de proporciones y ritmo. |
| `src/pages/administracion/PaginaPublicidadAdministracion.vue` | Ayuda visual, sugerencias según ubicación y vista previa sin recorte. |
| `src/components/EncabezadoPrincipal.vue`, `BarraNavegacion.vue` | Marca y notificaciones existentes, buscador móvil y navegación adaptativa. |
| `src/css/app.scss`, `superficies.scss` | Superficie cálida en claro y oscuro, tonos compartidos de categorías y escala tipográfica. |

En pantallas normales los títulos de sección recorren 18–28 px según ancho, los grupos 17–22 px, los nombres de producto 14–17 px, el precio 17–22 px y el texto secundario 12–13 px. Los títulos de servicio recorren 12–17 px y las acciones principales 13–14 px. Los tamaños de texto usan `rem` y las cabeceras y filtros pueden pasar a otra línea cuando el texto aumenta. El contenido usa 10 px de margen lateral en móvil y 16–28 px en tablet y escritorio.

### Verificación y resultados

- `npm run test`: 7 archivos, 9 pruebas aprobadas; no se editaron las pruebas existentes. `npm run lint`, `npm run typecheck` y `npm run build`: aprobados.
- Chromium con la SPA compilada y datos de la API local: **0 px de desbordamiento horizontal** en 320×568, 360×800, 390×844, 430×932, 768×1024, 1024×768, 1280×720, 1366×768, 1440×900, 1600×900 y 1920×1080. También **0 px en 320×568 con texto al 200 %**. Se comprobaron ambas orientaciones de tablet, cinco accesos de categoría, cinco etiquetas de navegación móvil, dos anuncios intercalados y el carrusel inmediatamente debajo del encabezado.
- Con dos anuncios reales se comprobó el ciclo primero → segundo → primero en el modo normal y al reducir movimiento, además de las flechas, los puntos y el gesto táctil. Se probaron los filtros de Inicio, la ausencia de precio en «Se busca», las rutas de detalle de producto e inmueble, el acceso a Buscar desde categorías y la búsqueda por texto (`taza`). La API de catálogo devolvió páginas 1 y 2 con distintos resultados y respondió al filtro de categoría; Buscar no expone un control de paginación en esta versión. El tema oscuro se comprobó a 390×844.
- Como visitante se comprobaron las redirecciones a inicio de sesión desde Vender, las ofertas de «Se busca», Préstamos, Solicitar producto, Mensajes, Perfil, Guardados y Administración de publicidad. Sin sesión de usuario o administrador, quedan fuera de la prueba manual los flujos internos de esas pantallas y el guardado del formulario administrativo. Algunos registros locales de demostración solo tienen una imagen de 1×1 px: las capturas muestran el marcador real en esos casos. Se conservan los archivos publicitarios existentes, por lo que algunos dejan bandas neutras cuando su proporción es distinta.

### Capturas reales de la SPA

| Vista | Capturas |
| --- | --- |
| Inicio completo | [Escritorio 1440×900](docs/capturas-inicio/comercial/1440-inicio-completo.png) · [Tablet vertical 768×1024](docs/capturas-inicio/comercial/768-inicio-completo.png) · [Tablet horizontal 1024×768](docs/capturas-inicio/comercial/1024-inicio-completo.png) · [Móvil 390×844](docs/capturas-inicio/comercial/390-inicio-completo.png) |
| Primera pantalla | [Escritorio](docs/capturas-inicio/comercial/1440-inicio.png) · [Tablet](docs/capturas-inicio/comercial/768-inicio.png) · [Móvil](docs/capturas-inicio/comercial/390-inicio.png) · [Móvil en oscuro](docs/capturas-inicio/comercial/390-inicio-oscuro.png) |
| Carrusel | [Escritorio](docs/capturas-inicio/comercial/1440-carrusel.png) · [Móvil](docs/capturas-inicio/comercial/390-carrusel.png) |
| Categorías | [Escritorio](docs/capturas-inicio/comercial/1440-categorias.png) · [Móvil](docs/capturas-inicio/comercial/390-categorias.png) |
| Servicios | [Escritorio](docs/capturas-inicio/comercial/1440-servicios.png) · [Móvil](docs/capturas-inicio/comercial/390-servicios.png) |
| Publicaciones | [Recientes](docs/capturas-inicio/comercial/1440-recientes.png) · [Producto](docs/capturas-inicio/comercial/tarjeta-producto.png) · [Se busca](docs/capturas-inicio/comercial/tarjeta-busqueda.png) · [Inmueble](docs/capturas-inicio/comercial/tarjeta-inmueble.png) |
| Agrupaciones y anuncios | [Agrupaciones](docs/capturas-inicio/comercial/1440-agrupaciones.png) · [Publicidad intercalada](docs/capturas-inicio/comercial/1440-intercalado.png) |
| Barra inferior | [Cinco opciones](docs/capturas-inicio/comercial/390-navegacion.png) |
| Secciones inferiores | [Escritorio](docs/capturas-inicio/comercial/1440-secciones-inferiores.png) · [Tablet vertical](docs/capturas-inicio/comercial/768-secciones-inferiores.png) · [Tablet horizontal](docs/capturas-inicio/comercial/1024-secciones-inferiores.png) · [Móvil](docs/capturas-inicio/comercial/390-secciones-inferiores.png) |

## 16. Corrección definitiva del carrusel responsivo

### 16.1. Causa real

El anuncio anterior de 1920 × 480 px tiene proporción 4:1. Una imagen con proporción distinta a la franja no puede llenar simultáneamente ancho y alto sin recorte o deformación. El componente usa `object-fit: cover`, por lo que llena el marco y recorta de forma controlada los bordes en lugar de mostrar espacios vacíos.

También era necesario garantizar que los paneles internos creados por Quasar (`q-carousel__slides-container`, `q-panel` y `q-carousel__slide`) heredaran el 100 % del ancho y alto calculados por el marco; de lo contrario, una altura predeterminada interna podía contradecir la proporción exterior.

### 16.2. Solución implementada

- El marco utiliza exclusivamente `aspect-ratio`: 5:1 en escritorio (≥1100 px), 4:1 en tablet (600–1099 px) y 3:1 en móvil (<600 px).
- `QCarousel`, sus paneles y cada diapositiva ocupan el 100 % del marco calculado. `height="100%"` es relativo a ese marco y no constituye una altura fija en píxeles.
- La imagen ocupa el 100 % de la caja y usa `object-fit: cover`, `object-position: center` y `max-width: none`.
- Un banner con la proporción recomendada llena el marco sin perder contenido. Los archivos anteriores también cubren toda la superficie y pueden recortarse de forma controlada en sus bordes, sin deformarse ni producir franjas vacías.
- Las flechas mantienen un objetivo táctil de 44 px, pero su círculo visual es más pequeño y semitransparente. Los indicadores miden 7 px y el activo se ensancha a 13 px.
- Con un único anuncio no se renderizan flechas ni indicadores y no se activa la rotación. Con varios anuncios se conserva el ciclo de 5000 ms, navegación manual, gesto táctil y pausa durante interacción.

### 16.3. Administración

El formulario muestra únicamente las recomendaciones que corresponden a la ubicación elegida:

- Escritorio: 1200 × 240 px (5:1).
- Móvil: 1200 × 400 px (3:1).
- Publicidad intercalada: utiliza las mismas proporciones responsivas del carrusel (5:1, 4:1 y 3:1).

No se añadió un campo de tablet ni se modificó la base de datos. Cuando falta la imagen móvil se reutiliza la principal y la advertencia de proporción también evalúa ese caso. La diferencia se informa con una tolerancia del 1 % y nunca bloquea el guardado.

### 16.4. Archivos modificados

- `src/components/CarruselInicio.vue`.
- `src/pages/administracion/PaginaPublicidadAdministracion.vue`.
- `REDISENO_INICIO_Y_PUBLICIDAD_COMARAPA_MARKET.md`.

No se modificaron backend, endpoints, base de datos, permisos, navegación, categorías, tarjetas, publicidad intercalada ni flujos comerciales.

### 16.5. Comprobaciones

- ESLint de los dos componentes modificados: correcto.
- `vue-tsc --noEmit`: correcto.
- Vitest: 7 archivos y 9 pruebas aprobadas.
- Compilación Quasar SPA: correcta.
- El marco se verificó sin alturas fijas ni desplazamiento horizontal. Su altura se calcula desde el ancho disponible mediante las proporciones responsivas vigentes.
- La captura local aislada utilizó el respaldo institucional porque el build servido sin Nginx no dispone del proxy `/api/v1`; por ello valida la geometría del carrusel, no la carga de anuncios reales.
