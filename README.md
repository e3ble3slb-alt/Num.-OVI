# Mis Puntos GPS — prototipo inicial

Este es un primer prototipo web instalable (PWA) para probar el mapa y guardar puntos GPS.

## Incluye
- Mapa basado en OpenStreetMap.
- Solicitud de ubicación GPS del dispositivo.
- Guardado local de puntos con nombre y etiqueta (A, B, C...).
- Marcadores visibles en el mapa.
- Distancia aproximada en línea recta desde la ubicación actual.
- Enlace a navegación peatonal de OpenStreetMap.

## Limitaciones importantes de esta versión
- Los puntos se guardan solamente en el navegador/dispositivo actual.
- El botón Compartir exporta los datos; todavía no crea colaboración multiusuario sincronizada.
- La navegación abre OpenStreetMap; el tiempo y ruta dependen de ese servicio.
- Para compartir con invitaciones y enlaces privados necesitaremos conectar una base de datos y autenticación (por ejemplo Firebase) en una siguiente etapa.
- Para usar GPS, publicar y añadir a pantalla de inicio, la app debe servirse por HTTPS.
- Los mapas de OpenStreetMap tienen política de uso; para un lanzamiento público habrá que elegir un proveedor de mapas/tiles adecuado y respetar sus límites.

## Cómo probar
1. Sube estos archivos a un proyecto de hosting web estático con HTTPS.
2. Abre la URL desde Safari o Chrome.
3. Permite el acceso a la ubicación.
4. Pulsa el botón de ubicación (◎), luego ＋ para guardar un punto.
5. En iPhone, usa Compartir > Añadir a pantalla de inicio.

Este proyecto es una base de desarrollo, no una aplicación publicada ni un sistema de ubicación compartida en tiempo real.
