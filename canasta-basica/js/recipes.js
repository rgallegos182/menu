/*
 * Smart Groceries SV — Recetas y menú
 * Las imágenes se obtienen de Wikipedia / Wikimedia Commons (contenido con
 * licencias libres: dominio público o Creative Commons), usando la imagen
 * principal del artículo indicado en `wiki`.
 */
(function (global) {
  "use strict";

  // needs: ingredientes indispensables (deben estar en la lista)
  // diets: dietas en las que aplica
  var ALL = ["balanceada", "carbohidratos", "proteina", "vegetariana", "vegana"];
  var NOMEAT = ["balanceada", "carbohidratos", "proteina", "vegetariana"];
  var MEAT = ["balanceada", "carbohidratos", "proteina"];

  var RECIPES = [
    // ---------- Desayunos ----------
    { id: "huevos-picados", meal: "desayuno", name: "Huevos picados con tomate y cebolla, frijoles y tortillas",
      needs: ["huevo", "frijol", "maseca"], extra: ["tomate", "cebolla", "aceite"], diets: NOMEAT, wiki: "Scrambled_eggs",
      steps: "Sofríe tomate y cebolla picados en poco aceite, agrega los huevos batidos y revuelve. Sirve con frijoles y tortillas recién hechas." },
    { id: "desayuno-tipico", meal: "desayuno", name: "Desayuno típico: huevo, frijoles y plátano frito",
      needs: ["huevo", "frijol", "platano"], extra: ["aceite"], diets: NOMEAT, wiki: "Fried_plantain",
      steps: "Fríe el plátano maduro en rodajas, prepara el huevo a tu gusto y acompaña con frijoles." },
    { id: "huevo-pan", meal: "desayuno", name: "Pan francés con huevo y frijoles",
      needs: ["huevo", "pan", "frijol"], extra: ["aceite"], diets: NOMEAT, wiki: "Fried_egg",
      steps: "Abre el pan, úntale frijoles y rellénalo con huevo estrellado o picado." },
    { id: "avena-leche", meal: "desayuno", name: "Atol de avena con leche y canela",
      needs: ["avena", "leche"], extra: ["azucar", "guineo"], diets: NOMEAT, wiki: "Porridge",
      steps: "Cocina la avena en leche a fuego medio por 5 minutos, endulza al gusto y agrega guineo en rodajas." },
    { id: "avena-agua", meal: "desayuno", name: "Avena con guineo",
      needs: ["avena", "guineo"], extra: ["azucar"], diets: ALL, wiki: "Oatmeal",
      steps: "Cocina la avena en agua con una pizca de canela, endulza y sirve con guineo en rodajas." },
    { id: "frijol-tortilla", meal: "desayuno", name: "Frijoles volteados con tortillas y tomate",
      needs: ["frijol", "maseca"], extra: ["tomate", "cebolla", "aceite"], diets: ALL, wiki: "Refried_beans",
      steps: "Licúa los frijoles cocidos y vuélvelos a freír con cebolla hasta espesar. Sirve con tortillas y tomate picado." },
    { id: "pan-frijol", meal: "desayuno", name: "Pan con frijoles y guineo",
      needs: ["pan", "frijol"], extra: ["guineo"], diets: ALL, wiki: "Refried_beans",
      steps: "Unta frijoles volteados en pan francés tostado y acompaña con un guineo." },

    // ---------- Almuerzos ----------
    { id: "pollo-guisado", meal: "almuerzo", name: "Pollo guisado con arroz y papas",
      needs: ["pollo", "arroz"], extra: ["tomate", "cebolla", "papa", "aceite"], diets: MEAT, wiki: "Arroz_con_pollo",
      steps: "Dora el pollo, agrega una salsa de tomate y cebolla licuados y las papas en cubos; cocina 25 minutos. Sirve con arroz." },
    { id: "picadillo", meal: "almuerzo", name: "Picadillo de carne con papa y arroz",
      needs: ["carne", "arroz"], extra: ["papa", "tomate", "cebolla", "aceite"], diets: MEAT, wiki: "Picadillo",
      steps: "Sofríe la carne molida con cebolla y tomate, agrega papa en cubitos y un poco de agua; cocina hasta que la papa esté suave." },
    { id: "espagueti-carne", meal: "almuerzo", name: "Espagueti en salsa de tomate con carne",
      needs: ["pasta", "carne", "tomate"], extra: ["cebolla", "aceite"], diets: MEAT, wiki: "Bolognese_sauce",
      steps: "Cocina la pasta. Aparte, sofríe la carne con cebolla y agrega tomate licuado; cocina 15 minutos y mezcla con la pasta." },
    { id: "espagueti-tomate", meal: "almuerzo", name: "Espagueti con salsa de tomate natural",
      needs: ["pasta", "tomate"], extra: ["cebolla", "aceite"], diets: ALL, wiki: "Spaghetti",
      steps: "Licúa tomate con cebolla, cocínalo en un poco de aceite 10 minutos y mezcla con la pasta cocida." },
    { id: "casamiento", meal: "almuerzo", name: "Casamiento (arroz con frijoles) con plátano",
      needs: ["arroz", "frijol"], extra: ["cebolla", "platano", "aceite"], diets: ALL, wiki: "Gallo_pinto",
      steps: "Sofríe cebolla, agrega arroz cocido y frijoles con un poco de su caldo; mezcla hasta que se integren. Acompaña con plátano." },
    { id: "lentejas", meal: "almuerzo", name: "Lentejas guisadas con arroz",
      needs: ["lentejas", "arroz"], extra: ["tomate", "cebolla", "papa"], diets: ALL, wiki: "Lentil_soup",
      steps: "Cocina las lentejas 25 minutos con tomate, cebolla y papa en cubos. Sirve con arroz blanco." },
    { id: "soya-guisada", meal: "almuerzo", name: "Soya guisada con papas y arroz",
      needs: ["soya", "arroz"], extra: ["papa", "tomate", "cebolla", "aceite"], diets: ALL, wiki: "Textured_vegetable_protein",
      steps: "Hidrata la soya 10 minutos en agua caliente, escúrrela y guísala con tomate, cebolla y papa. Sirve con arroz." },
    { id: "sopa-frijoles", meal: "almuerzo", name: "Sopa de frijoles con huevo y tortillas",
      needs: ["frijol", "huevo", "maseca"], extra: ["cebolla"], diets: NOMEAT, wiki: "Bean_soup",
      steps: "Hierve los frijoles con su caldo y cebolla; al final agrega huevos para que se cuezan en la sopa. Sirve con tortillas." },
    { id: "arroz-atun", meal: "almuerzo", name: "Arroz frito con atún y verduras",
      needs: ["arroz", "atun"], extra: ["cebolla", "tomate", "aceite"], diets: MEAT, wiki: "Fried_rice",
      steps: "Saltea cebolla y tomate, agrega arroz cocido y el atún escurrido; mezcla a fuego alto 3 minutos." },
    { id: "pollo-papas", meal: "almuerzo", name: "Pollo en salsa con papas y tortillas",
      needs: ["pollo", "maseca"], extra: ["papa", "tomate", "cebolla", "aceite"], diets: MEAT, wiki: "Chicken_stew",
      steps: "Cocina el pollo en salsa de tomate y cebolla con papas en trozos. Acompaña con tortillas." },

    // ---------- Cenas ----------
    { id: "pupusas", meal: "cena", name: "Pupusas de frijol",
      needs: ["maseca", "frijol"], extra: ["aceite", "tomate"], diets: ALL, wiki: "Pupusa",
      steps: "Prepara masa con harina de maíz y agua, rellena con frijoles molidos, cierra y aplana. Cocina en comal 3–4 min por lado." },
    { id: "sopa-pollo", meal: "cena", name: "Sopa de pollo con verduras",
      needs: ["pollo"], extra: ["papa", "cebolla", "tomate", "arroz"], diets: MEAT, wiki: "Chicken_soup",
      steps: "Hierve el pollo con cebolla y tomate 20 minutos, agrega papa en trozos y cocina 15 minutos más." },
    { id: "huevo-tortilla", meal: "cena", name: "Tortillas con huevo y frijoles",
      needs: ["huevo", "maseca", "frijol"], extra: ["aceite"], diets: NOMEAT, wiki: "Tortilla",
      steps: "Haz tortillas frescas y sírvelas con huevo estrellado y frijoles volteados." },
    { id: "atun-tortilla", meal: "cena", name: "Salpicón de atún con tortillas",
      needs: ["atun", "maseca"], extra: ["tomate", "cebolla"], diets: MEAT, wiki: "Tuna_salad",
      steps: "Mezcla el atún con tomate y cebolla picados finamente y limón si tienes. Sirve sobre tortillas tostadas." },
    { id: "papas-guisadas", meal: "cena", name: "Papas guisadas en salsa de tomate con arroz",
      needs: ["papa", "arroz"], extra: ["tomate", "cebolla", "aceite"], diets: ALL, wiki: "Mashed_potato",
      steps: "Cocina papas en cubos en una salsa de tomate y cebolla hasta que estén suaves. Sirve con arroz." },
    { id: "platano-frijol", meal: "cena", name: "Plátano cocido con frijoles",
      needs: ["platano", "frijol"], extra: [], diets: ALL, wiki: "Cooking_banana",
      steps: "Cocina el plátano maduro en agua 15 minutos y sírvelo con frijoles volteados." },
    { id: "pan-frijol-cena", meal: "cena", name: "Pan con frijoles y café con leche",
      needs: ["pan", "frijol"], extra: ["leche", "azucar"], diets: NOMEAT, wiki: "Baguette",
      steps: "Sirve pan francés con frijoles y acompaña con café con leche." },
    { id: "arroz-frijol", meal: "cena", name: "Arroz con frijoles de la olla",
      needs: ["arroz", "frijol"], extra: ["cebolla"], diets: ALL, wiki: "Rice_and_beans",
      steps: "Sirve arroz blanco con frijoles enteros en su caldo y cebolla picada." }
  ];

  var MEALS = [
    { id: "desayuno", label: "Desayuno", icon: "sun" },
    { id: "almuerzo", label: "Almuerzo", icon: "utensils-crossed" },
    { id: "cena", label: "Cena", icon: "moon" }
  ];

  function available(recipe, diet, keys) {
    if (recipe.diets.indexOf(diet) === -1) return false;
    return recipe.needs.every(function (k) { return keys.indexOf(k) !== -1; });
  }

  /** Recetas posibles con lo comprado y la dieta elegida. */
  function possibleRecipes(diet, keys) {
    return RECIPES.filter(function (r) { return available(r, diet, keys); });
  }

  /** Genera un menú rotativo para `days` días, sin repetir el mismo plato dos días seguidos. */
  function mealPlan(diet, keys, days) {
    var plan = [];
    var byMeal = {};
    MEALS.forEach(function (m) {
      byMeal[m.id] = RECIPES.filter(function (r) { return r.meal === m.id && available(r, diet, keys); });
    });
    // Si una comida no tiene receta propia, usa las de otras comidas.
    var any = possibleRecipes(diet, keys);
    for (var d = 0; d < days; d++) {
      var day = { day: d + 1, meals: [] };
      MEALS.forEach(function (m, mi) {
        var list = byMeal[m.id].length ? byMeal[m.id] : any;
        var r = list.length ? list[(d + mi * 2) % list.length] : null;
        day.meals.push({ meal: m, recipe: r });
      });
      plan.push(day);
    }
    return plan;
  }

  global.SG_RECIPES = { RECIPES: RECIPES, MEALS: MEALS, possibleRecipes: possibleRecipes, mealPlan: mealPlan };
})(typeof window !== "undefined" ? window : globalThis);
