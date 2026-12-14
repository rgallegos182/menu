# Smart Groceries SV — Canasta Básica

Webapp que arma una lista de compras de canasta básica para El Salvador según:

1. **Presupuesto** (control deslizante, de $5 a $1,500)
2. **Periodo**: semanal (7 días), quincenal (15) o mensual (30)
3. **Personas**: de 1 a 10
4. **Supermercado**: Super Selectos, La Despensa de Don Juan, Walmart o Maxi Despensa (todos con tienda en línea)
5. **Tipo de dieta**: balanceada, alta en carbohidratos, alta en proteína, vegetariana o vegana

Resultado:

- **Lista de compras** con precios reales de la tienda elegida, un enlace a cada producto y la seguridad de que **el total nunca pasa del presupuesto** (también al usar los botones + / −).
- **Agregar todo al carrito**: un asistente que abre cada producto en la tienda, uno por uno o todos en pestañas, más un enlace directo al carrito.
- **Imprimir lista** (con casillas y menú), **copiar** o **compartir por WhatsApp**.
- **Descargar PDF**: lista de compras con casillas y enlaces, menú diario en cuadro (desayuno, almuerzo y cena), porciones diarias recomendadas por persona y recomendaciones nutricionales.
- Pestaña **Platos y menú**: platos que se pueden preparar con lo comprado y un cuadro con el menú de desayuno, almuerzo y cena para cada día del periodo.
- **Precios actualizados hasta** una fecha visible en la lista, el PDF y la impresión.
- **Instalable como app** (PWA): ventana para instalarla en Android, Chrome y Edge, e instrucciones para iPhone (Safari → Compartir → Agregar a pantalla de inicio). Funciona sin conexión una vez instalada.

## Cómo usarla

Es un sitio estático; no necesita instalación. Abre `index.html` en el navegador o sírvelo con cualquier servidor:

```bash
cd canasta-basica && python3 -m http.server 8080
```

y entra a http://localhost:8080.

## Publicar en Netlify

**Opción 1: conectar el repositorio (se actualiza sola con cada cambio)**

1. En https://app.netlify.com elige **Add new site → Import an existing project → GitHub**.
2. Selecciona el repositorio `rgallegos182/menu` y la rama que quieras publicar.
3. No cambies nada más: el archivo `netlify.toml` de la raíz ya indica la carpeta `canasta-basica` y que no hay que compilar.
4. Toca **Deploy**. Netlify te da un enlace `https://….netlify.app`.

**Opción 2: arrastrar la carpeta**

1. Entra a https://app.netlify.com/drop.
2. Arrastra la carpeta `canasta-basica` completa (no solo `index.html`).

En ambos casos el archivo `_headers` hace que las apps instaladas reciban las actualizaciones.

## Estructura

| Archivo | Contenido |
|---|---|
| `index.html` | Pantallas y ventanas |
| `css/styles.css` | Estilos (incluye versión para imprimir) |
| `js/data.js` | **Catálogo de precios** por supermercado, ingredientes y dietas |
| `js/planner.js` | Cálculo de cantidades y ajuste al presupuesto (en centavos) |
| `js/recipes.js` | Recetas y generador del menú |
| `js/app.js` | Interfaz |
| `js/pwa.js` | Ventana de instalación y modo sin conexión |
| `sw.js`, `manifest.webmanifest`, `icons/` | Archivos de la app instalable |
| `js/icons.js` | Íconos de [Lucide](https://lucide.dev) (licencia ISC) |
| `js/vendor/` | [jsPDF](https://github.com/parallax/jsPDF) 4.2.1 y jsPDF-AutoTable 5.0.9 (licencia MIT) para crear el PDF |

## Precios

Los precios están en `js/data.js`: se recopilaron de las tiendas en línea de cada supermercado y se revisaron el 14 de diciembre de 2026, y cada producto lleva el enlace a su ficha o a su categoría. Si un producto aparecía con varios precios, se usó el más alto. Para actualizarlos, edita `price` (y `url` si cambia) en ese archivo, cambia `DATA_DATE` y `DATA_DATE_ISO` a la fecha de la revisión, y sube el número de `CACHE` en `sw.js` para que las apps instaladas reciban los cambios.

## Créditos

- Íconos: Lucide (ISC).
- Fotos de los platos: imagen principal del artículo de Wikipedia correspondiente (Wikimedia Commons, licencias libres), cargada en el navegador desde la API pública de Wikipedia.
- Logos de supermercados: el ícono de cada sitio, cargado con el servicio de íconos de Google. Si no carga, se muestran las iniciales de la tienda. Las marcas pertenecen a sus dueños.
