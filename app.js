/* خطة الإنتاج الأسبوعية لمخبز صغير */

var RESOURCES = [
  { key: 'flour',  name: 'دقيق',        unit: 'كجم',  def: 240, cost: 24,  costUnit: 'سعر الكيلو', sub: 'متاح في المخزن' },
  { key: 'sugar',  name: 'سكر',         unit: 'كجم',  def: 90,  cost: 36,  costUnit: 'سعر الكيلو', sub: 'متاح في المخزن' },
  { key: 'butter', name: 'زبدة',        unit: 'كجم',  def: 100, cost: 260, costUnit: 'سعر الكيلو', sub: 'متاح في المخزن' },
  { key: 'eggs',   name: 'بيض',         unit: 'بيضة', def: 600, cost: 4.5, costUnit: 'سعر البيضة', sub: 'متاح في المخزن' },
  { key: 'oven',   name: 'ساعات الفرن', unit: 'ساعة', def: 65,  cost: 45,  costUnit: 'سعر الساعة', sub: 'متاحة الأسبوع ده' }
];

var PRODUCTS = [
  { key: 'bread', name: 'عيش فينو', per: 'الدفعة = 100 رغيف', pieces: 100, piece: 'رغيف',
    price: 430, use: { flour: 8, sugar: 0.3, butter: 0.4, eggs: 0, oven: 1.5 } },
  { key: 'croissant', name: 'كرواسون', per: 'الدفعة = 60 قطعة', pieces: 60, piece: 'قطعة',
    price: 1200, use: { flour: 5, sugar: 1, butter: 2.5, eggs: 6, oven: 1.2 } },
  { key: 'cake', name: 'كيك', per: 'الدفعة = 20 قطعة', pieces: 20, piece: 'قطعة',
    price: 900, use: { flour: 3, sugar: 2.5, butter: 1.5, eggs: 12, oven: 1 } }
];

/* ---------- dual simplex ----------
   max c.x  s.t.  A x <= b, x >= 0
   solved through its dual:  min b.y  s.t.  A'y >= c, y >= 0
   The dual starts with a basis that is optimal and infeasible (rhs = -c),
   which is exactly where dual simplex begins. */
function solveLP(A, b, c, eps) {
  eps = eps || 1e-9;
  var m = b.length, n = c.length, cols = m + n;
  var rows = [], i, j, k;

  for (j = 0; j < n; j++) {
    var row = new Array(cols + 1).fill(0);
    for (i = 0; i < m; i++) row[i] = -A[i][j];
    row[m + j] = 1;
    row[cols] = -c[j];
    rows.push(row);
  }
  var obj = new Array(cols + 1).fill(0);
  for (i = 0; i < m; i++) obj[i] = b[i];

  var basis = [];
  for (j = 0; j < n; j++) basis.push(m + j);

  var guard = 0;
  while (true) {
    if (++guard > 20000) throw new Error('iteration limit');

    var r = -1, most = -eps;
    for (k = 0; k < n; k++) if (rows[k][cols] < most) { most = rows[k][cols]; r = k; }
    if (r === -1) break;

    var e = -1, bestRatio = Infinity;
    for (var col = 0; col < cols; col++) {
      if (rows[r][col] < -eps) {
        var ratio = Math.abs(obj[col] / rows[r][col]);
        if (ratio < bestRatio - 1e-12) { bestRatio = ratio; e = col; }
      }
    }
    if (e === -1) throw new Error('no entering column');

    var piv = rows[r][e], cc;
    for (cc = 0; cc <= cols; cc++) rows[r][cc] /= piv;
    for (var rr = 0; rr < n; rr++) {
      if (rr !== r && Math.abs(rows[rr][e]) > 1e-12) {
        var f = rows[rr][e];
        for (cc = 0; cc <= cols; cc++) rows[rr][cc] -= f * rows[r][cc];
      }
    }
    if (Math.abs(obj[e]) > 1e-12) {
      var g = obj[e];
      for (cc = 0; cc <= cols; cc++) obj[cc] -= g * rows[r][cc];
    }
    basis[r] = e;
  }

  var y = new Array(m).fill(0), x = new Array(n).fill(0);
  for (k = 0; k < n; k++) if (basis[k] < m) y[basis[k]] = rows[k][cols];
  for (i = 0; i < n; i++) x[i] = Math.abs(obj[m + i]) < 1e-9 ? 0 : obj[m + i];

  var Z = 0;
  for (i = 0; i < n; i++) Z += c[i] * x[i];
  return { x: x, y: y, Z: Z };
}

/* ---------- formatting ---------- */
var nf1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
var nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
function fmt1(v) { return nf1.format(Math.round(v * 10) / 10); }
function fmt0(v) { return nf0.format(Math.round(v)); }
function money(v) { return fmt0(v) + ' ج.م'; }

/* ---------- state ---------- */
var state = { res: {}, cost: {}, price: {} };

function resetState() {
  RESOURCES.forEach(function (r) { state.res[r.key] = r.def; state.cost[r.key] = r.cost; });
  PRODUCTS.forEach(function (p) { state.price[p.key] = p.price; });
}

function readInputs() {
  RESOURCES.forEach(function (r) {
    var a = parseFloat(document.getElementById('res-' + r.key).value);
    var b = parseFloat(document.getElementById('cost-' + r.key).value);
    state.res[r.key] = isNaN(a) || a < 0 ? 0 : a;
    state.cost[r.key] = isNaN(b) || b < 0 ? 0 : b;
  });
  PRODUCTS.forEach(function (p) {
    var v = parseFloat(document.getElementById('price-' + p.key).value);
    state.price[p.key] = isNaN(v) || v < 0 ? 0 : v;
  });
}

/* ---------- build form ---------- */
function buildForm() {
  var resBox = document.getElementById('resources');
  resBox.innerHTML = RESOURCES.map(function (r) {
    return '<div class="field">' +
      '<label>' + r.name + '</label>' +
      '<div class="pair">' +
        '<div class="mini"><span class="mini-label">المتاح</span>' +
          '<div class="control"><input id="res-' + r.key + '" type="number" min="0" step="any" value="' + state.res[r.key] + '" inputmode="decimal">' +
          '<span class="unit">' + r.unit + '</span></div></div>' +
        '<div class="mini"><span class="mini-label">' + r.costUnit + '</span>' +
          '<div class="control"><input id="cost-' + r.key + '" type="number" min="0" step="any" value="' + state.cost[r.key] + '" inputmode="decimal">' +
          '<span class="unit">ج.م</span></div></div>' +
      '</div>' +
      '<span class="sub">' + r.sub + '</span>' +
    '</div>';
  }).join('');

  var prodBox = document.getElementById('products');
  prodBox.innerHTML = PRODUCTS.map(function (p) {
    return '<div class="field">' +
      '<label for="price-' + p.key + '">سعر دفعة ' + p.name + '</label>' +
      '<div class="control">' +
        '<input id="price-' + p.key + '" type="number" min="0" step="any" value="' + state.price[p.key] + '" inputmode="decimal">' +
        '<span class="unit">ج.م</span>' +
      '</div>' +
      '<span class="sub">' + p.per + '</span>' +
    '</div>';
  }).join('');

  var head = '<thead><tr><th>المورد</th>' + PRODUCTS.map(function (p) {
    return '<th class="n">' + p.name + '<br><span class="sub">' + p.per + '</span></th>';
  }).join('') + '</tr></thead>';

  var body = '<tbody>' + RESOURCES.map(function (r) {
    return '<tr><td>' + r.name + ' <span class="sub">(' + r.unit + ')</span></td>' +
      PRODUCTS.map(function (p) { return '<td class="n">' + fmt1(p.use[r.key]) + '</td>'; }).join('') +
      '</tr>';
  }).join('') + '</tbody>';

  document.getElementById('recipeTable').innerHTML = head + body;

  document.querySelectorAll('#resources input, #products input').forEach(function (el) {
    el.addEventListener('input', function () { scheduleCalc(); });
  });
}

/* ---------- model ---------- */
function unitProfit(p) {
  var c = state.price[p.key];
  RESOURCES.forEach(function (r) { c -= state.cost[r.key] * p.use[r.key]; });
  return c;
}

function batchCost(p) {
  var c = 0;
  RESOURCES.forEach(function (r) { c += state.cost[r.key] * p.use[r.key]; });
  return c;
}

function buildModel() {
  var active = [];
  PRODUCTS.forEach(function (p, j) { if (unitProfit(p) > 1e-9) active.push(j); });

  var A = RESOURCES.map(function (r) {
    return active.map(function (j) { return PRODUCTS[j].use[r.key]; });
  });
  var b = RESOURCES.map(function (r) { return state.res[r.key]; });
  var c = active.map(function (j) { return unitProfit(PRODUCTS[j]); });
  return { A: A, b: b, c: c, active: active };
}

/* ---------- calculation ---------- */
var timer = null;
function scheduleCalc() {
  clearTimeout(timer);
  timer = setTimeout(calc, 250);
}

function calc(scroll) {
  readInputs();
  var out = document.getElementById('output');
  var m = buildModel();

  if (m.active.length === 0) {
    out.hidden = false;
    out.innerHTML = '<div class="error">مفيش منتج بيطلع ربح بالأسعار دي: تكلفة المكونات أكبر من سعر البيع في كل المنتجات. راجع أسعار البيع أو أسعار المكونات.</div>';
    return;
  }

  var sol;
  try {
    sol = solveLP(m.A, m.b, m.c);
  } catch (err) {
    out.hidden = false;
    out.innerHTML = '<div class="error">الأرقام دي مش بتطلع خطة ممكنة. راجع الكميات والأسعار.</div>';
    return;
  }

  out.hidden = false;
  render(sol, m);
  if (scroll) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- output ---------- */
function render(sol, m) {
  var out = document.getElementById('output');
  var x = PRODUCTS.map(function () { return 0; });
  var y = sol.y.slice();
  m.active.forEach(function (j, k) { x[j] = sol.x[k]; });

  var revenue = 0, material = 0, batches = 0, Z = sol.Z;
  PRODUCTS.forEach(function (p, j) {
    revenue += state.price[p.key] * x[j];
    material += batchCost(p) * x[j];
    batches += x[j];
  });

  var kpis =
    '<div class="kpis">' +
      '<div class="kpi main"><p class="label">الربح المتوقع في الأسبوع</p>' +
        '<p class="value">' + money(Z) + '</p></div>' +
      '<div class="kpi"><p class="label">إجمالي الإيراد</p>' +
        '<p class="value">' + money(revenue) + '</p></div>' +
      '<div class="kpi"><p class="label">تكلفة المكونات</p>' +
        '<p class="value">' + money(material) + '</p></div>' +
      '<div class="kpi"><p class="label">إجمالي الدفعات</p>' +
        '<p class="value">' + fmt1(batches) + ' <small>دفعة</small></p></div>' +
    '</div>';

  var rows = PRODUCTS.map(function (p, j) {
    var q = x[j] * p.pieces;
    var dim = x[j] < 0.05 ? ' style="opacity:.45"' : '';
    return '<tr' + dim + '><td class="pname">' + p.name + '<br><span class="sub">' + p.per + '</span></td>' +
      '<td class="n" data-label="عدد الدفعات">' + fmt1(x[j]) + '</td>' +
      '<td class="n" data-label="الكمية">' + fmt0(q) + ' ' + p.piece + '</td>' +
      '<td class="n" data-label="الإيراد">' + money(state.price[p.key] * x[j]) + '</td>' +
      '<td class="n" data-label="الربح">' + money(unitProfit(p) * x[j]) + '</td></tr>';
  }).join('');

  var planTable =
    '<div class="card"><div class="card-head"><h2>الخطة الأسبوعية</h2>' +
    '<p class="hint">عدد الدفعات اللي تعملها من كل منتج، والكمية والربح اللي هتطلع منهم.</p></div>' +
    '<div class="table-scroll"><table class="plan-table"><thead><tr>' +
      '<th>المنتج</th><th class="n">عدد الدفعات</th><th class="n">الكمية</th>' +
      '<th class="n">الإيراد</th><th class="n">الربح</th>' +
    '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';

  /* bottleneck */
  var bi = 0;
  for (var i = 1; i < y.length; i++) if (y[i] > y[bi]) bi = i;
  var top = RESOURCES[bi];
  var bottle;
  if (y[bi] < 0.5) {
    bottle = '<div class="bottleneck"><h3>مفيش مورد ماسك الخطة</h3>' +
      '<p>كل الموارد اللي عندك فيها فايض، فأي زيادة في أي مورد مش هتزود الربح. الطلب هو اللي بيحدد الخطة هنا.</p></div>';
  } else {
    bottle = '<div class="bottleneck"><h3>المورد اللي ماسك الخطة: ' + top.name + '</h3>' +
      '<p>كل ' + top.unit + ' زيادة من ' + top.name + ' الأسبوع ده بتزود الربح بحوالي ' +
      '<span class="big">' + fmt1(y[bi]) + ' ج.م</span>، طول ما باقي الأرقام زي ما هي.</p>' +
      '<div class="chips">' + RESOURCES.map(function (r, k) {
        if (y[k] < 0.01) return '';
        return '<span class="chip">' + r.name + ': <b>+' + fmt1(y[k]) + '</b> ج.م لكل ' + r.unit + '</span>';
      }).join('') + '</div></div>';
  }

  /* resource usage */
  var bars = RESOURCES.map(function (r, i2) {
    var used = 0;
    PRODUCTS.forEach(function (p, j) { used += p.use[r.key] * x[j]; });
    var avail = state.res[r.key];
    var pct = avail > 0 ? Math.min(100, used / avail * 100) : (used > 0 ? 100 : 0);
    var cls = 'fill', tag = '';
    if (pct >= 99.5) { cls += ' full'; tag = '<span class="tag red">مستنفد</span>'; }
    else if (pct >= 85) { cls += ''; tag = '<span class="tag">قرب يخلص</span>'; }
    else { cls += ' loose'; tag = '<span class="tag green">فيه فايض</span>'; }
    return '<div class="bar-row"><span class="name">' + r.name + tag + '</span>' +
      '<span class="track"><span class="' + cls + '" style="width:' + pct.toFixed(1) + '%"></span></span>' +
      '<span class="stat">' + fmt1(used) + ' من ' + fmt1(avail) + ' ' + r.unit + '</span></div>';
  }).join('');

  var barsCard = '<div class="card"><div class="card-head"><h2>الموارد بعد الخطة</h2>' +
    '<p class="hint">كل مورد استخدمت منه قد إيه من اللي متاح.</p></div>' +
    '<div class="bars">' + bars + '</div></div>';

  out.innerHTML = kpis + planTable + bottle + barsCard + takeaway(x, y, bi);
}

function takeaway(x, y, bi) {
  var bits = [];
  var skipped = PRODUCTS.filter(function (p, j) { return x[j] < 0.05; });
  if (skipped.length) {
    bits.push('على الأرقام دي، ' + skipped.map(function (p) { return p.name; }).join(' و') +
      ' مش مستاهل تتعمل الأسبوع ده: تكلفة مكوناتها بتاكل سعرها أو الموارد اللي بتاخدها بتجيب ربح أكتر في منتج تاني.');
  }
  var frac = PRODUCTS.some(function (p, j) { return x[j] > 0.05 && Math.abs(x[j] - Math.round(x[j])) > 0.05; });
  if (frac) {
    bits.push('الدفعات طلعت بأرقام مش صحيحة، وده طبيعي: الدفعة الواحدة عدد ثابت من الأرغفة أو القطع، فالكسر معناه عدد أقل من دفعة كاملة.');
  }
  if (y[bi] >= 0.5) {
    bits.push('لو عايز تزود الربح من غير ما تلمس الأسعار، وفّر ' + RESOURCES[bi].name + ' أكتر من أي مورد تاني.');
  }
  return '<p class="takeaway">' + bits.join(' ') + '</p>';
}

/* ---------- model text ---------- */
function renderModel() {
  var m = buildModel();
  var names = m.active.map(function (j) { return PRODUCTS[j]; });

  var vars = names.map(function (p, k) {
    return '<li><span dir="ltr">x' + (k + 1) + '</span> = عدد دفعات ' + p.name + ' (' + p.per + ')</li>';
  }).join('');

  var obj = 'max Z = ' + names.map(function (p, k) {
    return fmt1(unitProfit(p)) + ' x' + (k + 1);
  }).join(' + ');

  var cons = RESOURCES.map(function (r, i) {
    return names.map(function (p, k) { return fmt1(p.use[r.key]) + ' x' + (k + 1); }).join(' + ') +
      ' ≤ ' + fmt1(m.b[i]);
  }).join('\n') + '\nx1 … x' + names.length + ' ≥ 0';

  var dualObj = 'min W = ' + RESOURCES.map(function (r, i) {
    return fmt1(m.b[i]) + ' y' + (i + 1);
  }).join(' + ');

  var dualCons = names.map(function (p, k) {
    return RESOURCES.map(function (r, i) { return fmt1(p.use[r.key]) + ' y' + (i + 1); }).join(' + ') +
      ' ≥ ' + fmt1(unitProfit(p));
  }).join('\n') + '\ny1 … y5 ≥ 0';

  var skipped = PRODUCTS.filter(function (p) { return unitProfit(p) <= 1e-9; });

  document.getElementById('modelBody').innerHTML =
    '<h3>المتغيرات</h3><ul>' + vars + '</ul>' +
    '<h3>دالة الهدف</h3><pre class="math">' + obj + '</pre>' +
    '<p>معامل كل متغير في دالة الهدف هو ربح الدفعة: سعر بيعها ناقص تكلفة مكوناتها ' +
    '(مثال: ' + names.map(function (p) {
      return p.name + ' = ' + fmt1(state.price[p.key]) + ' − ' + fmt1(batchCost(p)) + ' = ' + fmt1(unitProfit(p));
    }).join('، ') + ').</p>' +
    (skipped.length ? '<p>المنتجات اللي ربح دفنتها صفر أو سالب (' +
      skipped.map(function (p) { return p.name; }).join('، ') +
      ') مش داخلة الموديل أصلاً، لأنها مش هتتحط في الخطة بأي حال.</p>' : '') +
    '<h3>القيود</h3><pre class="math">' + cons + '</pre>' +
    '<p>القيود بالترتيب: ' + RESOURCES.map(function (r) { return r.name; }).join('، ') + '.</p>' +
    '<h3>ازدواج المسألة</h3><pre class="math">' + dualObj + '\n\ns.t.\n' + dualCons + '</pre>' +
    '<p>y1 … y5 هي قيمة الوحدة الزيادة من كل مورد، وهدف الازدواج هو تصغير قيمة الموارد اللي بنستهلكها.</p>' +
    '<h3>الطريقة: السمبلكس المزدوج</h3>' +
    '<p>المسألة برمجة خطية: دالة هدف بنكبّرها وقيود موارد بنمشي جواها. الحل بالسمبلكس المزدوج: ' +
    'بنحوّل المسألة لازدواجها — تصغير بقيود «أكبر من أو يساوي» — وده الشكل اللي بيبدأ فيه الجدول ' +
    'أمثل وغير ممكن في نفس الوقت، فمفيش داعي لحل ابتدائي أو Big-M.</p>' +
    '<p>الخطوة بتختار أكبر طرف يمين سالب يخرج من الحل، وبتدخّل المتغير اللي بيصلّحه بأقل نسبة، ' +
    'ولما الأطراف اليمنى كلها تبقى موجبة بيبقى الحل أمثل وممكن، وهو نفسه الحل الأمثل للمسألة الأصلية ' +
    'بنفس قيمة Z. والقيم اللي بتطلع في صف الهدف تحت متغيرات الفايض هي القيم المزدوجة: قيمة الوحدة ' +
    'الزيادة من كل مورد.</p>' +
    '<p>نفس الحل بيطلع بالسمبلكس العادي أو Big-M؛ الفرق في عدد الخطوات بس. والدفعات مش مقيّدة بأعداد ' +
    'صحيحة لأن الدفعة بتتقسم على عدد القطع، ولو احتجنا أعداد صحيحة تمامًا بنستخدم Branch and Bound.</p>';
}

/* ---------- start ---------- */
document.addEventListener('DOMContentLoaded', function () {
  resetState();
  buildForm();
  renderModel();
  calc(false);

  document.getElementById('calc').addEventListener('click', function () {
    renderModel();
    calc(true);
  });
  document.getElementById('reset').addEventListener('click', function () {
    resetState();
    buildForm();
    renderModel();
    calc(false);
  });
});
