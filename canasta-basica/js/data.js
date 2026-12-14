/*
 * Smart Groceries SV — Catálogo de precios
 * ----------------------------------------
 * Precios en USD recopilados de las tiendas en línea de cada supermercado
 * (fichas de producto y páginas de categoría indexadas), revisados el
 * 14 de diciembre de 2026. Cuando una misma presentación aparecía con varios
 * precios, se usa el MÁS ALTO encontrado, para que la lista nunca quede por
 * encima del presupuesto si una promoción ya terminó.
 *
 * Cada producto:
 *   key    -> ingrediente de la canasta (ver INGREDIENTS)
 *   name   -> nombre como aparece en la tienda
 *   amount -> cantidad que trae el empaque, en la unidad base del ingrediente
 *   price  -> precio en USD del empaque
 *   url    -> ficha del producto; si no se encontró ficha, la categoría o la búsqueda de la tienda
 */
(function (global) {
  "use strict";

  // Fecha de la última revisión de precios (actualízala cada vez que cambies precios).
  var DATA_DATE = "14 de diciembre de 2026";
  var DATA_DATE_ISO = "2026-12-14";

  // Unidades base: g (gramos), ml (mililitros), u (unidades)
  // perDay: cantidad diaria sugerida por persona para una dieta balanceada.
  // group: grupo nutricional (se usa para ajustar según la dieta)
  // prio: 1 = esencial, 2 = importante, 3 = complemento (se recorta primero)
  var INGREDIENTS = {
    maseca:  { label: "Harina de maíz (tortillas)", unit: "g",  perDay: 100, group: "carb",    prio: 1, icon: "wheat" },
    arroz:   { label: "Arroz",                      unit: "g",  perDay: 60,  group: "carb",    prio: 1, icon: "wheat" },
    frijol:  { label: "Frijol",                     unit: "g",  perDay: 60,  group: "legume",  prio: 1, icon: "leaf" },
    huevo:   { label: "Huevos",                     unit: "u",  perDay: 1,   group: "egg",     prio: 1, icon: "egg" },
    aceite:  { label: "Aceite",                     unit: "ml", perDay: 20,  group: "fat",     prio: 1, icon: "droplet" },
    pollo:   { label: "Pollo",                      unit: "g",  perDay: 70,  group: "meat",    prio: 2, icon: "drumstick" },
    leche:   { label: "Leche",                      unit: "ml", perDay: 200, group: "dairy",   prio: 2, icon: "milk" },
    tomate:  { label: "Tomate",                     unit: "g",  perDay: 60,  group: "veg",     prio: 2, icon: "carrot" },
    cebolla: { label: "Cebolla",                    unit: "g",  perDay: 25,  group: "veg",     prio: 2, icon: "carrot" },
    azucar:  { label: "Azúcar",                     unit: "g",  perDay: 30,  group: "sugar",   prio: 2, icon: "candy" },
    pasta:   { label: "Pasta / espagueti",          unit: "g",  perDay: 25,  group: "carb",    prio: 2, icon: "wheat" },
    avena:   { label: "Avena",                      unit: "g",  perDay: 20,  group: "carb",    prio: 2, icon: "wheat" },
    lentejas:{ label: "Lentejas",                   unit: "g",  perDay: 25,   group: "legume",  prio: 2, icon: "leaf" },
    soya:    { label: "Soya texturizada",           unit: "g",  perDay: 15,   group: "legume",  prio: 2, icon: "leaf" },
    papa:    { label: "Papa",                       unit: "g",  perDay: 50,  group: "veg",     prio: 3, icon: "carrot" },
    platano: { label: "Plátano",                    unit: "g",  perDay: 60,  group: "fruit",   prio: 3, icon: "banana" },
    guineo:  { label: "Guineo / banano",            unit: "g",  perDay: 100, group: "fruit",   prio: 3, icon: "banana" },
    carne:   { label: "Carne molida de res",        unit: "g",  perDay: 30,  group: "meat",    prio: 3, icon: "beef" },
    atun:    { label: "Atún",                       unit: "g",  perDay: 10,  group: "fish",    prio: 3, icon: "fish" },
    pan:     { label: "Pan francés",                unit: "u",  perDay: 1,   group: "carb",    prio: 3, icon: "croissant" }
  };

  // Dietas: multiplicadores por grupo; "item" reemplaza el multiplicador de grupo
  // para ese ingrediente. Un multiplicador 0 excluye el ingrediente.
  var DIETS = {
    balanceada: {
      label: "Balanceada", icon: "scale",
      desc: "Un poco de todo: granos, proteína, verduras y frutas.",
      group: {}, item: { lentejas: 0.4, soya: 0 }
    },
    carbohidratos: {
      label: "Alta en carbohidratos", icon: "wheat",
      desc: "Más energía: tortillas, arroz, pasta, avena y pan.",
      group: { carb: 1.45, meat: 0.8, fish: 0.8, fruit: 1.1 }, item: { lentejas: 0, soya: 0 }
    },
    proteina: {
      label: "Alta en proteína", icon: "drumstick",
      desc: "Más pollo, huevo, carne, atún, leche y frijol.",
      group: { meat: 1.7, fish: 1.8, egg: 1.6, dairy: 1.3, legume: 1.2, carb: 0.7, sugar: 0.5 }, item: { lentejas: 0.6, soya: 0 }
    },
    vegetariana: {
      label: "Vegetariana", icon: "salad",
      desc: "Sin carnes ni pescado; con huevo y lácteos.",
      group: { meat: 0, fish: 0, egg: 1.5, legume: 1.4, veg: 1.3, fruit: 1.2 }, item: { lentejas: 1, soya: 1 }
    },
    vegana: {
      label: "Vegana", icon: "leaf",
      desc: "100 % vegetal: frijol, lentejas, soya, granos, verduras y frutas.",
      group: { meat: 0, fish: 0, egg: 0, dairy: 0, legume: 1.8, veg: 1.4, fruit: 1.3 }, item: { lentejas: 1.3, soya: 1.5 }
    }
  };

  var STORES = {
    selectos: {
      name: "Super Selectos", domain: "www.superselectos.com", home: "https://www.superselectos.com/",
      color: "#d7262d", initials: "SS",
      search: function (q) { return "https://www.superselectos.com/products?keyword=" + encodeURIComponent(q); }
    },
    despensa: {
      name: "La Despensa de Don Juan", domain: "www.ladespensadedonjuan.com.sv", home: "https://www.ladespensadedonjuan.com.sv/",
      color: "#e2231a", initials: "DJ",
      search: function (q) { return "https://www.ladespensadedonjuan.com.sv/" + encodeURIComponent(q) + "?_q=" + encodeURIComponent(q) + "&map=ft"; }
    },
    walmart: {
      name: "Walmart", domain: "www.walmart.com.sv", home: "https://www.walmart.com.sv/",
      color: "#0071dc", initials: "W",
      search: function (q) { return "https://www.walmart.com.sv/" + encodeURIComponent(q) + "?_q=" + encodeURIComponent(q) + "&map=ft"; }
    },
    maxi: {
      name: "Maxi Despensa", domain: "www.maxidespensa.com.sv", home: "https://www.maxidespensa.com.sv/",
      color: "#f6a800", initials: "MD",
      search: function (q) { return "https://www.maxidespensa.com.sv/" + encodeURIComponent(q) + "?_q=" + encodeURIComponent(q) + "&map=ft"; }
    }
  };

  var SS = "https://www.superselectos.com";
  var WM = "https://www.walmart.com.sv";
  var DJ = "https://www.ladespensadedonjuan.com.sv";
  var MX = "https://www.maxidespensa.com.sv";
  var LB = 454; // gramos por libra

  var PRODUCTS = {
    selectos: [
      { key: "arroz",   name: "Arroz Blanco San Francisco 454 g", amount: 454, price: 0.75, url: SS + "/products?keyword=ARROZ+SAN+FRANCISCO&productId=78980" },
      { key: "arroz",   name: "Arroz Blanco San Pedro 454 g", amount: 454, price: 0.78, url: SS + "/products?category=03376&productId=80439" },
      { key: "frijol",  name: "Frijol Rojo Seda Don Frijol 454 g", amount: 454, price: 1.50, url: SS + "/products?category=03377&productId=75999" },
      { key: "frijol",  name: "Frijol Rojo Seda Don Frijol 1 816 g", amount: 1816, price: 4.95, url: SS + "/products?keyword=frijoles+naturas&productId=5513" },
      { key: "maseca",  name: "Harina de Maíz Maseca 820 g", amount: 820, price: 1.87, url: SS + "/?productId=110951" },
      { key: "maseca",  name: "Harina de Maíz Maseca 2 050 g", amount: 2050, price: 4.00, url: SS + "/products?keyword=maseca&productId=110952" },
      { key: "pasta",   name: "4 Pack Espagueti Dany 800 g", amount: 800, price: 2.20, url: SS + "/products?category=03480&productId=99983" },
      { key: "avena",   name: "Avena Molida 3 Minutos 350 g", amount: 350, price: 1.30, url: SS + "/products?category=0313134&productId=12768" },
      { key: "avena",   name: "Avena Granvita Integral 400 g", amount: 400, price: 1.45, url: SS + "/products?category=0313134&productId=111769" },
      { key: "pan",     name: "Pan Francés Bakery (unidad)", amount: 1, price: 0.15, url: "https://superselectos.com/products?productId=7587&productgroupid=bakery" },
      { key: "huevo",   name: "Huevos Cuscatlecos Mediano 30 unidades", amount: 30, price: 5.25, url: SS + "/products?category=01531&productId=115583" },
      { key: "pollo",   name: "Pechuga de Pollo Sello de Oro (libra)", amount: LB, price: 2.10, url: SS + "/products?category=0112&productId=5880" },
      { key: "carne",   name: "Carne Molida Especial (libra)", amount: LB, price: 3.75, url: SS + "/products?category=0111&productId=5043" },
      { key: "atun",    name: "2 Pack Atún Pacífico 140 g", amount: 280, price: 2.20, url: SS + "/products?keyword=atun+pacifico" },
      { key: "leche",   name: "Leche Líquida Australian Entera 1 L", amount: 1000, price: 1.81, url: SS + "/products?category=037102&productId=110293" },
      { key: "aceite",  name: "Aceite Orisol Vegetal 700 mL (bolsa)", amount: 700, price: 2.55, url: SS + "/products?keyword=aceite+orisol" },
      { key: "aceite",  name: "Aceite Orisol Vegetal 1 725 mL", amount: 1725, price: 6.45, url: SS + "/products?category=03164&productId=3311" },
      { key: "azucar",  name: "Azúcar Blanca Del Cañal 0.5 kg", amount: 500, price: 0.55, url: SS + "/products?keyword=azucar&productId=9798" },
      { key: "azucar",  name: "Azúcar Blanca Del Cañal 2.5 kg", amount: 2500, price: 2.60, url: SS + "/products?category=03587&productId=9800" },
      { key: "tomate",  name: "Tomate de Cocina (libra)", amount: LB, price: 0.95, url: SS + "/products?category=012700028&productId=4787" },
      { key: "cebolla", name: "Cebolla Blanca (libra)", amount: LB, price: 1.90, url: SS + "/products?keyword=cebolla+blanca" },
      { key: "papa",    name: "Papa Russet Importada (libra)", amount: LB, price: 1.15, url: SS + "/products?category=012700046&productId=4793" },
      { key: "guineo",  name: "Banano (libra)", amount: LB, price: 0.35, url: SS + "/Tienda/Catalogo/guineos?categoria=282" },
      { key: "platano", name: "Plátanos (libra)", amount: LB, price: 0.60, url: SS + "/products-landing/CUSCA2207?productId=10817" },
      { key: "lentejas",name: "Lenteja Sasson 400 g", amount: 400, price: 2.30, url: SS + "/products?category=03379&productId=102260" }
    ],

    walmart: [
      { key: "arroz",   name: "Arroz Mr Rice Blanco 454 g", amount: 454, price: 0.70, url: WM + "/abarrotes/arroz-frijol-y-semillas/arroz" },
      { key: "arroz",   name: "Arroz Mr Rice Blanco 1 816 g", amount: 1816, price: 2.80, url: WM + "/arroz-mr-rice-blanco-1816-g-6/p" },
      { key: "frijol",  name: "Frijol As de Oro Rojo 908 g", amount: 908, price: 2.80, url: WM + "/abarrotes/arroz-frijol-y-semillas/frijol" },
      { key: "frijol",  name: "Frijol As de Oro Rojo 1.81 kg", amount: 1810, price: 5.55, url: WM + "/abarrotes/arroz-frijol-y-semillas/frijol" },
      { key: "maseca",  name: "Harina Maseca Extra Suave 820 g", amount: 820, price: 1.70, url: WM + "/harina-maseca-extra-suave-y-libre-de-gluten-820-g-s613/p" },
      { key: "maseca",  name: "Harina de Maíz Maseca 2 050 g", amount: 2050, price: 3.90, url: WM + "/harina-de-maiz-maseca-2041-g/p" },
      { key: "pasta",   name: "Pasta Larga Fama Espagueti 4 Pack 800 g", amount: 800, price: 1.75, url: WM + "/abarrotes" },
      { key: "avena",   name: "Avena Quaker Integral Hojuelas 300 g", amount: 300, price: 1.27, url: WM + "/avena-quaker-integral-hojuelas-300-g-2-6-7-3-8-2/p" },
      { key: "avena",   name: "Avena Quaker Nutremas 900 g", amount: 900, price: 3.45, url: WM + "/abarrotes/cereales-y-barras/avena-y-granola" },
      { key: "huevo",   name: "Huevo Mediano Marrón Frescos 30 U", amount: 30, price: 5.65, url: WM + "/lacteos/huevo" },
      { key: "pollo",   name: "Pechuga de Pollo Indio sin ala (libra)", amount: LB, price: 2.10, url: WM + "/carnes-embutidos-y-mariscos/pollo-y-pavo/pechuga" },
      { key: "carne",   name: "Carne Molida Don Cristóbal Especial (libra)", amount: LB, price: 3.70, url: WM + "/carne-molida-don-cristobal-especial-lb/p" },
      { key: "atun",    name: "Atún Calvo en Agua 3 Pack 426 g", amount: 426, price: 4.40, url: WM + "/abarrotes" },
      { key: "leche",   name: "Leche Entera Sabemas 1 L", amount: 1000, price: 1.54, url: WM + "/lacteos/leche/leche-entera" },
      { key: "aceite",  name: "Aceite Orisol Clásico Econopack 750 ml", amount: 750, price: 2.35, url: WM + "/aceite-orisol-clasico-econopack-750ml/p" },
      { key: "azucar",  name: "Azúcar Del Cañal Blanca Bolsa 2 500 g", amount: 2500, price: 2.50, url: WM + "/azucar?_q=azucar&map=ft" },
      { key: "tomate",  name: "Tomate de Cocina (libra)", amount: LB, price: 0.87, url: WM + "/frutas-y-verduras/verduras/tomate-rojo" },
      { key: "cebolla", name: "Cebolla Blanca Red 2 Libras", amount: 2 * LB, price: 2.50, url: WM + "/frutas-y-verduras/verduras" },
      { key: "papa",    name: "Papa Súper en Red 3 Libras", amount: 3 * LB, price: 3.25, url: WM + "/frutas-y-verduras/verduras" }
    ],

    despensa: [
      { key: "arroz",   name: "Arroz San Benito Blanco 454 g", amount: 454, price: 0.80, url: DJ + "/abarrotes/arroz-frijol-y-semillas/arroz" },
      { key: "frijol",  name: "Frijol Omoa Rojo de Seda 908 g", amount: 908, price: 2.69, url: DJ + "/omoa" },
      { key: "frijol",  name: "Frijol Rojo San Francisco 1 816 g", amount: 1816, price: 5.00, url: DJ + "/san-francisco" },
      { key: "pasta",   name: "Spaghetti Ina 3 Pack 600 g", amount: 600, price: 1.55, url: DJ + "/abarrotes/pastas/spaghetti" },
      { key: "avena",   name: "Avena Quaker Integral Hojuelas 300 g", amount: 300, price: 1.26, url: DJ + "/abarrotes/cereales-y-barras/avena-y-granola" },
      { key: "avena",   name: "Avena Great Value Hojuelas 900 g", amount: 900, price: 2.40, url: DJ + "/abarrotes/cereales-y-barras/avena-y-granola" },
      { key: "huevo",   name: "Huevo Mediano Marrón Frescos 30 U", amount: 30, price: 5.70, url: DJ + "/huevo-mediano-marron-frescos-30-u-4/p" },
      { key: "pollo",   name: "Carne Molida de Pollo Pollo Indio (libra)", amount: LB, price: 2.45, url: DJ + "/carne-pollo-indio-molida-de-pollo-precio-indicado-por-libra-454-g/p" },
      { key: "carne",   name: "Carne Molida Super Especial (libra)", amount: LB, price: 4.05, url: DJ + "/carne-molida-super-especial-lb-as/p" },
      { key: "atun",    name: "Atún Suli Trozos en Agua 3 Pack 420 g", amount: 420, price: 3.45, url: DJ + "/atun?_q=atun&map=ft" },
      { key: "leche",   name: "Leche Descremada Australian UHT 1 L", amount: 1000, price: 1.70, url: DJ + "/leche-descremada-australian/p" },
      { key: "aceite",  name: "Aceite Orisol Clásico Bolsa 700 ml", amount: 700, price: 2.15, url: DJ + "/orisol?_q=orisol&map=ft" },
      { key: "azucar",  name: "Azúcar Del Cañal Blanca 500 g", amount: 500, price: 0.54, url: DJ + "/azucar-del-canal-blanca-500g/p" },
      { key: "azucar",  name: "Azúcar Del Cañal Blanca Bolsa 2 500 g", amount: 2500, price: 2.55, url: DJ + "/del-canal" },
      { key: "tomate",  name: "Tomate de Cocina (libra)", amount: LB, price: 0.87, url: DJ + "/frutas-y-verduras/verduras/tomate-rojo" },
      { key: "cebolla", name: "Cebolla Blanca (libra)", amount: LB, price: 1.40, url: DJ + "/frutas-y-verduras/verduras/cebollas" },
      { key: "papa",    name: "Papa Americana (libra)", amount: LB, price: 1.30, url: DJ + "/frutas-y-verduras" },
      { key: "soya",    name: "Soya Texturizada Sainsa 285 g", amount: 285, price: 1.78, url: DJ + "/abarrotes/productos-vegetales-y-veganos" }
    ],

    maxi: [
      { key: "arroz",   name: "Arroz Omoa 2 Pack 354 g", amount: 708, price: 0.95, url: MX + "/abarrotes/arroz-frijol-y-semillas" },
      { key: "arroz",   name: "Arroz San Francisco 1 816 g", amount: 1816, price: 2.35, url: MX + "/san-francisco" },
      { key: "frijol",  name: "Frijol Rojo San Benito 908 g", amount: 908, price: 2.75, url: MX + "/san-benito" },
      { key: "frijol",  name: "Frijol Rojo San Francisco 1 816 g", amount: 1816, price: 4.95, url: MX + "/san-francisco" },
      { key: "maseca",  name: "Harina Maseca Extra Suave 820 g", amount: 820, price: 1.70, url: MX + "/abarrotes/harinas-y-reposteria/harina-de-trigo-y-maiz" },
      { key: "huevo",   name: "Huevo Mediano Marrón Del Campo 30 U", amount: 30, price: 5.20, url: MX + "/del-campo" },
      { key: "pollo",   name: "Pechuga de Pollo Indio sin ala (libra)", amount: LB, price: 2.05, url: MX + "/carnes-embutidos-y-mariscos" },
      { key: "carne",   name: "Carne Molida Don Cristóbal Especial (libra)", amount: LB, price: 3.65, url: MX + "/carnes-embutidos-y-mariscos/res" },
      { key: "leche",   name: "Leche Entera Australian UHT 1 L", amount: 1000, price: 1.52, url: MX + "/lacteos/leche" },
      { key: "aceite",  name: "Aceite Orisol Clásico Econopack 750 ml", amount: 750, price: 2.30, url: MX + "/orisol" },
      { key: "aceite",  name: "Aceite Orisol Clásico 1 500 ml", amount: 1500, price: 4.85, url: MX + "/orisol" },
      { key: "azucar",  name: "Azúcar Del Cañal Blanca 500 g", amount: 500, price: 0.54, url: MX + "/azucar-del-canal-blanca-500g/p" },
      { key: "azucar",  name: "Azúcar Del Cañal Blanca 2 500 g", amount: 2500, price: 2.55, url: MX + "/del-canal" },
      { key: "tomate",  name: "Tomate de Cocina (libra)", amount: LB, price: 0.85, url: MX + "/tomate-de-cocina-por-libra-2-a-4-unidades-por-libra-aproximadamente-454-g/p" },
      { key: "cebolla", name: "Cebolla Blanca (libra)", amount: LB, price: 1.80, url: MX + "/frutas-y-verduras/verduras" },
      { key: "papa",    name: "Papa Soloma (libra)", amount: LB, price: 1.10, url: MX + "/frutas-y-verduras/verduras" }
    ]
  };

  global.SG_DATA = {
    DATA_DATE: DATA_DATE,
    DATA_DATE_ISO: DATA_DATE_ISO,
    INGREDIENTS: INGREDIENTS,
    DIETS: DIETS,
    STORES: STORES,
    PRODUCTS: PRODUCTS
  };
})(typeof window !== "undefined" ? window : globalThis);
