/*
 * Smart Groceries SV — Motor de planificación
 * Calcula la canasta según personas, días y dieta, y la ajusta para que el
 * total NUNCA supere el presupuesto. Todo se calcula en centavos (enteros)
 * para evitar errores de redondeo.
 */
(function (global) {
  "use strict";

  var D = global.SG_DATA;

  function cents(usd) { return Math.round(usd * 100); }

  function dietMultiplier(diet, key) {
    var d = D.DIETS[diet] || D.DIETS.balanceada;
    var ing = D.INGREDIENTS[key];
    if (d.item && Object.prototype.hasOwnProperty.call(d.item, key)) return d.item[key];
    if (d.group && Object.prototype.hasOwnProperty.call(d.group, ing.group)) return d.group[ing.group];
    return 1;
  }

  /** Cantidad recomendada (unidad base) de cada ingrediente para el periodo. */
  function requirements(people, days, diet) {
    var req = {};
    Object.keys(D.INGREDIENTS).forEach(function (key) {
      var amount = D.INGREDIENTS[key].perDay * dietMultiplier(diet, key) * people * days;
      if (amount > 0) req[key] = amount;
    });
    return req;
  }

  /**
   * Opción más barata para cubrir `need` con los empaques disponibles.
   * Prueba combinaciones de hasta dos presentaciones (p. ej. 1 bolsa grande +
   * 1 pequeña) y devuelve { items: [{product, qty}], cost (centavos), amount }.
   */
  function cheapestCover(products, need) {
    var best = null;
    function consider(lines) {
      var cost = 0, amount = 0;
      lines.forEach(function (l) { cost += cents(l.product.price) * l.qty; amount += l.product.amount * l.qty; });
      if (amount < need * (1 - 1e-8)) return; // tolerancia de punto flotante
      if (!best || cost < best.cost || (cost === best.cost && amount > best.amount)) {
        best = { items: lines.filter(function (l) { return l.qty > 0; }), cost: cost, amount: amount };
      }
    }
    products.forEach(function (a, i) {
      consider([{ product: a, qty: Math.max(1, Math.ceil(need / a.amount - 1e-9)) }]);
      products.forEach(function (b, j) {
        if (j <= i) return;
        var maxA = Math.ceil(need / a.amount);
        for (var qa = 1; qa <= maxA; qa++) {
          var rest = need - qa * a.amount;
          if (rest <= 0) break;
          consider([{ product: a, qty: qa }, { product: b, qty: Math.ceil(rest / b.amount - 1e-9) }]);
        }
      });
    });
    return best;
  }

  function productsByKey(store) {
    var map = {};
    (D.PRODUCTS[store] || []).forEach(function (p) { (map[p.key] = map[p.key] || []).push(p); });
    return map;
  }

  function costAt(keys, req, byKey, scale) {
    var total = 0, sel = {};
    keys.forEach(function (k) {
      var c = cheapestCover(byKey[k], req[k] * scale);
      sel[k] = c; total += c.cost;
    });
    return { total: total, sel: sel };
  }

  /**
   * Construye la lista de compras.
   * @param {object} o { store, budget (USD), people, days, diet }
   */
  function buildPlan(o) {
    var budget = cents(o.budget);
    var byKey = productsByKey(o.store);
    var req = requirements(o.people, o.days, o.diet);

    var available = Object.keys(req).filter(function (k) { return byKey[k] && byKey[k].length; });
    var missing = Object.keys(req).filter(function (k) { return !byKey[k] || !byKey[k].length; });

    // Orden de importancia: prioridad nutricional y luego cantidad recomendada relativa.
    available.sort(function (a, b) {
      return D.INGREDIENTS[a].prio - D.INGREDIENTS[b].prio || req[b] - req[a];
    });

    var MIN_SCALE = 1e-6;
    var active = available.slice();
    var dropped = [];

    // 1) Si ni siquiera alcanza para un empaque de cada cosa, se quitan
    //    primero los complementos (prioridad 3), luego los de prioridad 2.
    while (active.length && costAt(active, req, byKey, MIN_SCALE).total > budget) {
      var worst = null;
      active.forEach(function (k) {
        var c = cheapestCover(byKey[k], req[k] * MIN_SCALE).cost;
        var p = D.INGREDIENTS[k].prio;
        if (!worst || p > worst.p || (p === worst.p && c > worst.c)) worst = { k: k, p: p, c: c };
      });
      active.splice(active.indexOf(worst.k), 1);
      dropped.push(worst.k);
    }

    var selection = {};
    if (active.length) {
      // 2) Búsqueda binaria de la mayor proporción de la canasta que cabe.
      //    El costo es monótono no decreciente respecto a la proporción.
      var lo = MIN_SCALE, hi = 1;
      if (costAt(active, req, byKey, 1).total <= budget) lo = 1;
      else {
        for (var it = 0; it < 40; it++) {
          var mid = (lo + hi) / 2;
          if (costAt(active, req, byKey, mid).total <= budget) lo = mid; else hi = mid;
        }
      }
      selection = costAt(active, req, byKey, lo).sel;
    }

    // Convertir a líneas editables { key -> { product -> qty } }
    var lines = {};
    Object.keys(selection).forEach(function (k) {
      lines[k] = selection[k].items.map(function (l) { return { product: l.product, qty: l.qty }; });
    });

    function total() {
      var t = 0;
      Object.keys(lines).forEach(function (k) { lines[k].forEach(function (l) { t += cents(l.product.price) * l.qty; }); });
      return t;
    }
    function bought(k) {
      return (lines[k] || []).reduce(function (s, l) { return s + l.product.amount * l.qty; }, 0);
    }

    // 3) Con lo que sobre: recuperar ingredientes quitados (1 empaque) y
    //    completar lo que quedó por debajo de lo recomendado.
    var changed = true;
    while (changed) {
      changed = false;
      var order = dropped.slice().sort(function (a, b) { return D.INGREDIENTS[a].prio - D.INGREDIENTS[b].prio; });
      for (var i = 0; i < order.length; i++) {
        var k = order[i];
        var cheapest = byKey[k].slice().sort(function (a, b) { return a.price - b.price; })[0];
        if (total() + cents(cheapest.price) <= budget) {
          lines[k] = [{ product: cheapest, qty: 1 }];
          dropped.splice(dropped.indexOf(k), 1);
          changed = true;
          break;
        }
      }
      if (changed) continue;
      var under = Object.keys(lines).filter(function (k) { return bought(k) < req[k]; })
        .sort(function (a, b) { return D.INGREDIENTS[a].prio - D.INGREDIENTS[b].prio || bought(a) / req[a] - bought(b) / req[b]; });
      for (var j = 0; j < under.length; j++) {
        var key = under[j];
        var smallest = byKey[key].slice().sort(function (a, b) { return a.price - b.price; })[0];
        if (total() + cents(smallest.price) <= budget) {
          var line = lines[key].filter(function (l) { return l.product === smallest; })[0];
          if (line) line.qty += 1; else lines[key].push({ product: smallest, qty: 1 });
          changed = true;
          break;
        }
      }
    }

    // Resultado final
    var items = [];
    var keys = Object.keys(lines).sort(function (a, b) {
      return D.INGREDIENTS[a].prio - D.INGREDIENTS[b].prio || D.INGREDIENTS[a].label.localeCompare(D.INGREDIENTS[b].label, "es");
    });
    keys.forEach(function (k) {
      lines[k].forEach(function (l) {
        if (l.qty > 0) items.push({
          key: k, product: l.product, qty: l.qty,
          subtotal: cents(l.product.price) * l.qty
        });
      });
    });

    var totalCents = total();
    if (totalCents > budget) {
      // Salvaguarda: esto no debería ocurrir nunca.
      throw new Error("El total excede el presupuesto");
    }

    var coverage = {};
    var covSum = 0, covN = 0;
    Object.keys(req).forEach(function (k) {
      var c = Math.min(1, bought(k) / req[k]);
      coverage[k] = c;
      if (byKey[k]) { covSum += c; covN++; }
    });

    return {
      store: o.store, people: o.people, days: o.days, diet: o.diet,
      budgetCents: budget,
      items: items,
      totalCents: totalCents,
      remainingCents: budget - totalCents,
      requirements: req,
      coverage: coverage,
      coveragePct: covN ? Math.round((covSum / covN) * 100) : 0,
      dropped: dropped,
      missing: missing,
      purchasedKeys: keys.filter(function (k) { return bought(k) > 0; })
    };
  }

  function fullCost(o) {
    var byKey = productsByKey(o.store);
    var req = requirements(o.people, o.days, o.diet);
    var keys = Object.keys(req).filter(function (k) { return byKey[k]; });
    return costAt(keys, req, byKey, 1).total;
  }

  global.SG_PLANNER = { buildPlan: buildPlan, requirements: requirements, fullCost: fullCost, cents: cents };
})(typeof window !== "undefined" ? window : globalThis);
