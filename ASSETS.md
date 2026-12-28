# Mi aldea

Los ayuntamientos, retratos, iconos y escenarios de `public/village/` son recursos de Clash of Clans de Supercell, distribuidos por [ClashKing Assets](https://github.com/ClashKingInc/ClashKingAssets/tree/996a639ec887560bead815f76bc3942d1c931930/assets). Se incluyen copias locales para evitar consultas al abrir el perfil.

- Los ayuntamientos 1 a 19 provienen de `buildings/home-village/town_hall/level_*.webp`.
- Los retratos provienen de `heroes/*/portrait.webp` y los escenarios de `sceneries/*/thumbnail.webp`.
- Los indicadores de nivel, trofeos y estrellas provienen de `bot/icons`. El podio proviene de `icons/Icon_HV_Podium.png`.

Los 34 archivos coinciden byte por byte con los de la revisión enlazada. [ClashKing pide crédito y declara GPLv3 para su repositorio](https://github.com/ClashKingInc/ClashKingAssets/blob/996a639ec887560bead815f76bc3942d1c931930/README.md). Se incluye una [copia de esa licencia](public/ClashKing-LICENSE.txt). Supercell conserva sus derechos sobre el contenido del juego.

## Mi colección

La mayoría de las imágenes en `public/collection/` son copias locales de `decorations/` y `obstacles/` de la misma revisión de ClashKing Assets. El script `node scripts/collection.mjs` genera el catálogo y descarga los WebP. Usa `static_data/decorations.json`, `static_data/obstacles.json` y `translations/ES.json`. Para los obstáculos comunes se consultaron los identificadores de [obstacles.csv](https://github.com/azurlul/assets/blob/7270bc4ad7a70b4798cf95f16088ce36a0406eb2/obstacles/game/obstacles.csv).

Las imágenes estáticas y los nombres en inglés de [Shield Banner](https://clashtools.link/decotracker/sprites/18000241.webp?v=ed0a2bfa), [Super Dragon Skull](https://clashtools.link/decotracker/sprites/18000251.webp?v=6eb6c3e5) y [2026 Clashmas Tree](https://clashtools.link/decotracker/sprites/8000140.webp?v=65313369) provienen del [catálogo de Clash Deco Tracker](https://clashtools.link/decotracker/api/items). Se sirven localmente con traducciones propias al español.

La imagen de [Strange Stone](https://clashtools.link/decotracker/sprites/8000015.webp?v=75cecd0a) corresponde al ID `8000015` de Clash Deco Tracker (Large Stone). Se muestra como Piedra extraña en español, separada del resto de las piedras de la aldea principal.

Los 33 diseños de árboles, piedras y troncos de la aldea principal y de piedras, raíces, raíces pequeñas y estanques grandes de la Base del constructor usan imágenes de [Clash Deco Tracker](https://clashtools.link/decotracker/). Los nombres descriptivos en inglés y español se eligieron para distinguir los diseños. El generador registra el ID y la versión de cada imagen.

Se agrupan los identificadores que comparten imagen dentro de la misma aldea y tipo. Las piedras `8000024` y `8000025` comparten diseño con `8000011` y `8000012`, respectivamente. Para conservar las cantidades importadas, los ID sin imagen propia confirmada (`8000016` a `8000020`, `8000043` y `8000054`) siguen sumando en la ficha Piedra de su aldea.

Los temas son una clasificación editorial. El filtro de tienda y pases incluye la marca `pass_reward` del catálogo y puede coincidir con los eventos. No indica disponibilidad actual.

### Años del filtro

El generador cruza cada ID con el [catálogo de Clash Deco Tracker](https://clashtools.link/decotracker/api/items) según el tipo y la aldea. Para las variantes de un mismo diseño se muestra el primer año disponible en esa aldea. Los años en las claves internas del juego pueden preceder al lanzamiento. Por ejemplo, Fuegos artificiales es de 2018 y el Farol brillante de la aldea principal es de 2020 ([obstáculos de Año Nuevo lunar](https://www.clashmetic.com/obstacles)). El Farol brillante de la Base del constructor se conserva en 2019.

Para los obstáculos comunes se toma la generación de la aldea en la que aparecieron. En la aldea principal se usa 2012 y para la [caja de gemas](https://clashfordummies.com/2015/02/10/clash-of-clans-complete-update-history/) se usa 2014. En la Base del constructor se distingue el [lanzamiento en 2017](https://supercell.com/en/games/clashofclans/blog/news/actual-welcome-to-the-builder-base/) de la [segunda fase en 2023](https://supercell.com/en/games/clashofclans/blog/news/builder-base-2-0-layouts-troop-levels-and-bob/). Se pueden consultar las listas de obstáculos de las versiones [9.24](https://github.com/Enjoyop/coc-assets/blob/0d0520468fed4fd8f2fc96ebef9c532fad14eb89/v9.24.16/logic/obstacles.csv) y [15.352](https://github.com/Enjoyop/coc-assets/blob/0d0520468fed4fd8f2fc96ebef9c532fad14eb89/v15.352.7/logic/obstacles.csv).

Colección de manga se agrupa por el [evento de junio de 2026](https://supercell.com/en/games/clashofclans/blog/news/anime-fury-returns-season-2-hits-different/). La etiqueta de evento se reemplaza cuando se conoce el año de lanzamiento de la pieza.

### Novedades automáticas

Las 291 fichas de base se incluyen en la compilación. Al abrir Mi colección se agregan las novedades de `/api/auth/village/catalog`. Las imágenes nuevas se sirven desde MySQL mediante `/api/collection/images/<id>.webp`. La API consulta [ClashKing Assets](https://github.com/ClashKingInc/ClashKingAssets/tree/main/assets) y el [catálogo de Clash Deco Tracker](https://clashtools.link/decotracker/api/items) sin enviar información de aldeas. Los nombres se muestran en inglés cuando falta una traducción.

La sincronización diaria guarda los datos complementarios de la base en `collection_base_metadata`. Estas fichas se combinan por ID y aldea, sin contarlas como novedades, sustituir imágenes ni sobrescribir fechas revisadas. No se requiere ejecutar el generador ni volver a compilar el sitio. Si en el futuro se sustituye el catálogo de base, mantener alineada la lista de IDs de `backend/src/collection-base-ids.json` con los campos `ids` de `frontend/src/collection-catalog.json`.

## Guía de vinculación

Las seis capturas de Mi perfil, Ajustes y Código API en español e inglés (`public/guide/`) fueron aportadas por el titular del proyecto. Se ve el tag público del jugador y el código API está oculto. Los subrayados, flechas y recuadros se superponen desde `src/VillageLink.jsx` y `src/village-link.css`, sin editar los archivos originales.

## Fondos de Supercell

- Explorador y Mi clan usan las imágenes de [Clash of Clans](https://supercell.com/en/games/clashofclans/) para [redes sociales](https://supercell.com/images/4c0ab0c1fb2958e72103f81632fee096/og_clashofclans.f3149338.webp) y [portada](https://supercell.com/images/ae58a39e76410b4ae9c2bea65d4a584d/hero_bg_clashofclans_.fae7c799.webp).
- Mi aldea usa la [miniatura](https://clashofclans.inbox.supercell.com/lqe2co20rkhw/7B1j0lsW06pvEd0ecMzqRf/56585228226d00e003af39ce2abb2701/900x506_-_TH17_Minion_Prince.png?fm=webp&q=85) de la [actualización del ayuntamiento 17](https://supercell.com/en/games/clashofclans/blog/game-updates/the-town-hall-17-update-is-here-2/).

Dark of Clans es un sitio no oficial y no cuenta con el respaldo de Supercell. El uso de sus recursos está sujeto a la [política de contenido para fans](https://supercell.com/en/fan-content-policy/es/).
