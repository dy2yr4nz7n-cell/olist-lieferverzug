(function () {
  'use strict';

  var D = window.DATA;
  var NS = 'http://www.w3.org/2000/svg';
  var tooltip = document.getElementById('tooltip');

  var fmtInt = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
  var fmt1 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  var fmt2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var MONATE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  var MONATE_LANG = [
    'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
    'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
  ];

  var BUCKET_LABEL = {
    '1_puenktlich_oder_frueher': 'pünktlich oder früher',
    '2_1_bis_3_tage': '1 bis 3 Tage',
    '3_4_bis_7_tage': '4 bis 7 Tage',
    '4_8_bis_14_tage': '8 bis 14 Tage',
    '5_mehr_als_14_tage': 'über 14 Tage'
  };

  function prozent(wert, stellen) {
    var f = stellen === 1 ? fmt1 : fmt2;
    return f.format(wert) + '\u00A0%';
  }

  function tage(wert) {
    return fmt1.format(wert) + '\u00A0Tage';
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        el.setAttribute(key, attrs[key]);
      });
    }
    return el;
  }

  function textEl(text, attrs, className) {
    var el = svgEl('text', attrs);
    if (className) el.setAttribute('class', className);
    el.textContent = text;
    return el;
  }

  function monatLabel(iso) {
    var teile = iso.split('-');
    var jahr = teile[0].slice(2);
    return MONATE[Number(teile[1]) - 1] + ' ' + jahr;
  }

  function monatLang(iso) {
    var teile = iso.split('-');
    return MONATE_LANG[Number(teile[1]) - 1] + ' ' + teile[0];
  }

  /* ---------- Kennzahlen ---------- */

  function kpiCard(label, value, unit, sub) {
    var card = document.createElement('div');
    card.className = 'kpi';

    var l = document.createElement('p');
    l.className = 'kpi-label';
    l.textContent = label;

    var v = document.createElement('p');
    v.className = 'kpi-value';
    v.textContent = value;
    if (unit) {
      var u = document.createElement('span');
      u.className = 'unit';
      u.textContent = unit;
      v.appendChild(u);
    }

    var s = document.createElement('p');
    s.className = 'kpi-sub';
    s.textContent = sub;

    card.appendChild(l);
    card.appendChild(v);
    card.appendChild(s);
    return card;
  }

  function renderKpis() {
    var host = document.getElementById('kpis');
    var k = D.kpi;
    var puenktlich = D.bewertung[0];
    var mittel = D.bewertung.filter(function (b) {
      return b.bucket === '3_4_bis_7_tage';
    })[0];

    host.appendChild(kpiCard('Gelieferte Bestellungen', fmtInt.format(k.bestellungen), '', 'Status delivered, mit Zustelldatum'));
    host.appendChild(kpiCard('Verspätet', prozent(k.pct_verspaetet), '', fmtInt.format(k.bestellungen_verspaetet) + ' Bestellungen'));
    host.appendChild(kpiCard('Lieferzeit, Median', fmt1.format(k.lieferzeit_median), 'Tage', 'Mittel ' + tage(k.lieferzeit_mittel)));
    host.appendChild(kpiCard('Verzug, p95', fmt1.format(k.verzug_p95), 'Tage', 'nur verspätete, Mittel ' + tage(k.verzug_mittel)));
    host.appendChild(
      kpiCard(
        'Note bei 4 bis 7 Tagen Verzug',
        fmt2.format(mittel.score),
        '',
        'pünktlich ' + fmt2.format(puenktlich.score)
      )
    );
  }

  /* ---------- Liniendiagramm Monate ---------- */

  function renderMonate() {
    var host = document.getElementById('chart-monate');
    host.textContent = '';
    var w = host.clientWidth || 640;
    var h = Math.round(Math.min(300, Math.max(220, w * 0.34)));
    var m = { top: 16, right: 16, bottom: 28, left: 44 };
    var plotW = w - m.left - m.right;
    var plotH = h - m.top - m.bottom;
    var daten = D.monate;
    var n = daten.length;

    var maxWert = 0;
    daten.forEach(function (d) {
      maxWert = Math.max(maxWert, d.pct_verspaetet, d.pct_warenwert);
    });
    var yMax = Math.ceil((maxWert * 1.12) / 5) * 5;

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + w + ' ' + h,
      width: w,
      height: h,
      role: 'img',
      'aria-label':
        'Liniendiagramm: Anteil verspäteter Bestellungen und verspäteten Warenwerts von ' +
        monatLang(daten[0].monat) + ' bis ' + monatLang(daten[n - 1].monat) + '.'
    });

    function x(i) {
      return m.left + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    }
    function y(v) {
      return m.top + plotH - (v / yMax) * plotH;
    }

    for (var t = 0; t <= yMax; t += 5) {
      svg.appendChild(
        svgEl('line', {
          x1: m.left, x2: w - m.right, y1: y(t), y2: y(t),
          stroke: '#ddd7c8', 'stroke-width': 1
        })
      );
      svg.appendChild(
        textEl(fmtInt.format(t), { x: m.left - 8, y: y(t) + 4, 'text-anchor': 'end' }, 'axis-label')
      );
    }

    var stepLabel = Math.ceil(n / Math.max(2, Math.floor(plotW / 54)));
    var letzter = n - 1;
    daten.forEach(function (d, i) {
      if (i !== letzter && i % stepLabel !== 0) return;
      // Label direkt vor dem letzten auslassen, damit das letzte immer Platz hat
      if (i !== letzter && x(letzter) - x(i) < 46) return;
      svg.appendChild(
        textEl(monatLabel(d.monat), { x: x(i), y: h - 8, 'text-anchor': 'middle' }, 'axis-label')
      );
    });

    function pfad(key) {
      return daten
        .map(function (d, i) {
          return (i === 0 ? 'M' : 'L') + x(i).toFixed(1) + ' ' + y(d[key]).toFixed(1);
        })
        .join(' ');
    }

    svg.appendChild(
      svgEl('path', {
        d: pfad('pct_warenwert'), fill: 'none', stroke: '#1f577f',
        'stroke-width': 2, 'stroke-dasharray': '5 4', 'stroke-linecap': 'round'
      })
    );
    svg.appendChild(
      svgEl('path', {
        d: pfad('pct_verspaetet'), fill: 'none', stroke: '#a83e1a',
        'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
      })
    );

    var hoverLine = svgEl('line', {
      y1: m.top, y2: m.top + plotH, stroke: '#191b18', 'stroke-width': 1,
      'stroke-dasharray': '2 3', opacity: 0
    });
    var dotA = svgEl('circle', { r: 4, fill: '#a83e1a', stroke: '#fbfaf5', 'stroke-width': 2, opacity: 0 });
    var dotB = svgEl('circle', { r: 4, fill: '#1f577f', stroke: '#fbfaf5', 'stroke-width': 2, opacity: 0 });
    svg.appendChild(hoverLine);
    svg.appendChild(dotA);
    svg.appendChild(dotB);

    var overlay = svgEl('rect', {
      x: m.left, y: m.top, width: plotW, height: plotH, fill: 'transparent'
    });
    svg.appendChild(overlay);

    overlay.addEventListener('mousemove', function (ev) {
      var box = svg.getBoundingClientRect();
      var relX = ((ev.clientX - box.left) / box.width) * w;
      var idx = Math.round(((relX - m.left) / plotW) * (n - 1));
      idx = Math.max(0, Math.min(n - 1, idx));
      var d = daten[idx];

      hoverLine.setAttribute('x1', x(idx));
      hoverLine.setAttribute('x2', x(idx));
      hoverLine.setAttribute('opacity', 1);
      dotA.setAttribute('cx', x(idx));
      dotA.setAttribute('cy', y(d.pct_verspaetet));
      dotA.setAttribute('opacity', 1);
      dotB.setAttribute('cx', x(idx));
      dotB.setAttribute('cy', y(d.pct_warenwert));
      dotB.setAttribute('opacity', 1);

      var html =
        '<strong>' + monatLang(d.monat) + '</strong>' +
        '<div class="tip-row"><span class="tip-key">Bestellungen</span><span>' + fmtInt.format(d.bestellungen) + '</span></div>' +
        '<div class="tip-row"><span class="tip-key">verspätet</span><span>' + prozent(d.pct_verspaetet, 1) + '</span></div>' +
        '<div class="tip-row"><span class="tip-key">Warenwert verspätet</span><span>' + prozent(d.pct_warenwert, 1) + '</span></div>';
      zeigeTooltip(html, ev.clientX, ev.clientY);
    });

    overlay.addEventListener('mouseleave', function () {
      hoverLine.setAttribute('opacity', 0);
      dotA.setAttribute('opacity', 0);
      dotB.setAttribute('opacity', 0);
      versteckeTooltip();
    });

    host.appendChild(svg);
  }

  /* ---------- Waagerechte Balken ---------- */

  function renderBalken(host, opts) {
    host.textContent = '';
    var items = opts.items;
    var w = host.clientWidth || 640;
    var labelW = Math.min(opts.labelWidth, Math.max(76, w * 0.34));
    var valueW = 64;
    var rowH = 28;
    var top = opts.ref !== undefined ? 24 : 8;
    var h = top + items.length * rowH + 6;
    var barX = labelW;
    var barW = Math.max(40, w - labelW - valueW);
    var maxWert = 0;
    items.forEach(function (it) {
      maxWert = Math.max(maxWert, it[opts.value]);
    });
    if (opts.ref !== undefined) maxWert = Math.max(maxWert, opts.ref);
    var scaleMax = Math.ceil((maxWert * 1.05) / 2) * 2;

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + w + ' ' + h,
      width: w,
      height: h,
      role: 'img',
      'aria-label': opts.ariaLabel
    });

    if (opts.ref !== undefined) {
      var refX = barX + (opts.ref / scaleMax) * barW;
      svg.appendChild(
        svgEl('line', {
          x1: refX, x2: refX, y1: top - 6, y2: h - 4,
          stroke: '#191b18', 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0.55
        })
      );
      svg.appendChild(
        textEl(opts.refLabel || prozent(opts.ref, 1), {
          x: refX + 5, y: top - 9, 'text-anchor': refX > w - 100 ? 'end' : 'start'
        }, 'ref-label')
      );
    }

    var maxChars = Math.max(6, Math.floor((labelW - 8) / 6.9));

    items.forEach(function (it, i) {
      var yTop = top + i * rowH;
      var mitte = yTop + rowH / 2;
      var label = String(it[opts.label]);
      var kurz = label.length > maxChars ? label.slice(0, maxChars - 1) + '…' : label;
      var wert = it[opts.value];
      var breite = Math.max(1.5, (wert / scaleMax) * barW);

      var g = svgEl('g');

      var titel = svgEl('title');
      titel.textContent = opts.titleFn ? opts.titleFn(it) : label + ': ' + prozent(wert, 1);
      g.appendChild(titel);

      g.appendChild(
        textEl(kurz, { x: labelW - 8, y: mitte + 4, 'text-anchor': 'end' }, 'bar-label-svg')
      );
      g.appendChild(
        svgEl('rect', { x: barX, y: mitte - 7, width: breite, height: 14, rx: 3, fill: opts.farbe })
      );
      g.appendChild(
        textEl(prozent(wert, 1), { x: w - 2, y: mitte + 4, 'text-anchor': 'end' }, 'bar-value-svg')
      );

      if (opts.nKey) {
        g.appendChild(
          textEl(fmtInt.format(it[opts.nKey]) + ' Best.', {
            x: barX + 6, y: mitte + 4, 'text-anchor': 'start'
          }, 'axis-label')
        );
      }

      svg.appendChild(g);
    });

    host.appendChild(svg);
  }

  var staatenModus = 8;

  function renderStaaten() {
    var sortiert = D.staaten.slice().sort(function (a, b) {
      return b.pct - a.pct;
    });
    var auswahl = staatenModus === 'alle' ? sortiert : sortiert.slice(0, staatenModus);
    renderBalken(document.getElementById('chart-staaten'), {
      items: auswahl,
      label: 'state',
      value: 'pct',
      farbe: '#a83e1a',
      labelWidth: 40,
      ref: D.kpi.pct_verspaetet,
      refLabel: 'Schnitt ' + prozent(D.kpi.pct_verspaetet),
      ariaLabel: 'Balkendiagramm der Verspätungsquote je Bundesstaat, absteigend sortiert.',
      titleFn: function (it) {
        return (
          it.state + ': ' + prozent(it.pct) + ', ' + fmtInt.format(it.n) + ' Bestellungen, ' +
          'Lieferzeit ' + tage(it.lieferzeit) + ', p95 Verzug ' + tage(it.p95)
        );
      }
    });

    document.getElementById('note-staaten').textContent =
      staatenModus === 'alle'
        ? 'Alle ' + D.staaten.length + ' Bundesstaaten mit mindestens 100 Bestellungen. Linie = Gesamtschnitt ' + prozent(D.kpi.pct_verspaetet) + '.'
        : 'Top 8 von ' + D.staaten.length + ' Bundesstaaten. Linie = Gesamtschnitt ' + prozent(D.kpi.pct_verspaetet) + '.';
  }

  function renderKategorien() {
    var sortiert = D.kategorien.slice().sort(function (a, b) {
      return b.pct - a.pct;
    });
    var auswahl = sortiert.slice(0, 12);
    renderBalken(document.getElementById('chart-kategorien'), {
      items: auswahl,
      label: 'name',
      value: 'pct',
      farbe: '#a83e1a',
      labelWidth: 168,
      ariaLabel: 'Balkendiagramm der Verspätungsquote je Produktkategorie, höchste zwölf.',
      titleFn: function (it) {
        return (
          it.name + ': ' + prozent(it.pct) + ', ' + fmtInt.format(it.n) + ' Bestellungen, ' +
          'mittlerer Verzug ' + tage(it.verzug)
        );
      }
    });
    document.getElementById('note-kategorien').textContent =
      'Höchste 12 von ' + D.kategorien.length + ' Kategorien mit mindestens 100 Bestellungen. Alle Werte in results/03_verzug_nach_kategorie.csv.';
  }

  function renderBewertung() {
    var host = document.getElementById('list-bewertung');
    host.textContent = '';
    D.bewertung.forEach(function (b) {
      var zeile = document.createElement('div');
      zeile.className = 'bar-row';

      var label = document.createElement('span');
      label.className = 'bar-label';
      label.textContent = BUCKET_LABEL[b.bucket] || b.bucket;

      var track = document.createElement('div');
      track.className = 'bar-track';
      var fill = document.createElement('div');
      fill.className = 'bar-fill';
      fill.style.width = Math.max(1.5, b.pct_schlecht) + '%';
      track.appendChild(fill);

      var werte = document.createElement('span');
      werte.className = 'bar-values';
      var pctSpan = document.createElement('span');
      pctSpan.textContent = prozent(b.pct_schlecht, 1);
      var meta = document.createElement('span');
      meta.className = 'bar-meta';
      meta.textContent = 'Note ' + fmt2.format(b.score);
      werte.appendChild(pctSpan);
      werte.appendChild(meta);

      zeile.setAttribute('aria-label', label.textContent + ': ' + prozent(b.pct_schlecht, 1) + ' schlechte Noten, mittlere Note ' + fmt2.format(b.score) + ', ' + fmtInt.format(b.n) + ' Bestellungen');
      zeile.appendChild(label);
      zeile.appendChild(track);
      zeile.appendChild(werte);
      host.appendChild(zeile);
    });
  }

  /* ---------- Tabellen ---------- */

  var sortierung = { key: 'pct', dir: 'desc' };
  var SPALTEN = [
    { key: 'id', label: 'Verkäufer' },
    { key: 'state', label: 'Staat' },
    { key: 'n', label: 'Bestellungen', num: true },
    { key: 'pct', label: 'Verspätet', num: true },
    { key: 'verzug', label: 'Verzugstage', num: true }
  ];

  function renderVerkaeufer() {
    var host = document.getElementById('table-verkaeufer');
    host.textContent = '';

    var rows = D.verkaeufer.slice().sort(function (a, b) {
      var ka = a[sortierung.key];
      var kb = b[sortierung.key];
      var vgl = typeof ka === 'string' ? ka.localeCompare(kb, 'de') : ka - kb;
      if (sortierung.dir === 'desc') vgl = -vgl;
      if (vgl !== 0) return vgl;
      return b.n - a.n;
    });

    var table = document.createElement('table');
    var thead = document.createElement('thead');
    var trh = document.createElement('tr');

    SPALTEN.forEach(function (sp) {
      var th = document.createElement('th');
      if (sp.num) th.className = 'num';
      th.setAttribute('scope', 'col');
      if (sp.key === sortierung.key) {
        th.setAttribute('aria-sort', sortierung.dir === 'asc' ? 'ascending' : 'descending');
      }
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = sp.label;
      btn.addEventListener('click', function () {
        if (sortierung.key === sp.key) {
          sortierung.dir = sortierung.dir === 'asc' ? 'desc' : 'asc';
        } else {
          sortierung.key = sp.key;
          sortierung.dir = sp.num ? 'desc' : 'asc';
        }
        renderVerkaeufer();
      });
      th.appendChild(btn);
      trh.appendChild(th);
    });
    thead.appendChild(trh);
    table.appendChild(thead);

    var tbody = document.createElement('tbody');
    rows.forEach(function (r) {
      var tr = document.createElement('tr');

      var tdId = document.createElement('td');
      tdId.className = 'mono';
      tdId.textContent = r.id.slice(0, 10) + '…';
      tdId.title = r.id;

      var tdState = document.createElement('td');
      var spanState = document.createElement('span');
      spanState.className = 'state';
      spanState.textContent = r.state || '—';
      tdState.appendChild(spanState);

      var tdN = document.createElement('td');
      tdN.className = 'num';
      tdN.textContent = fmtInt.format(r.n);

      var tdPct = document.createElement('td');
      tdPct.className = 'num';
      tdPct.textContent = prozent(r.pct, 1);

      var tdVerzug = document.createElement('td');
      tdVerzug.className = 'num';
      tdVerzug.textContent = fmt1.format(r.verzug);

      tr.appendChild(tdId);
      tr.appendChild(tdState);
      tr.appendChild(tdN);
      tr.appendChild(tdPct);
      tr.appendChild(tdVerzug);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    host.appendChild(table);
  }

  function renderChecks() {
    var host = document.getElementById('table-checks');
    host.textContent = '';
    var table = document.createElement('table');
    var thead = document.createElement('thead');
    var trh = document.createElement('tr');
    ['Prüfung', 'Kennzahl', 'Wert'].forEach(function (titel, i) {
      var th = document.createElement('th');
      th.scope = 'col';
      if (i === 2) th.className = 'num';
      th.textContent = titel;
      trh.appendChild(th);
    });
    thead.appendChild(trh);
    table.appendChild(thead);

    var tbody = document.createElement('tbody');
    D.checks.forEach(function (c) {
      var tr = document.createElement('tr');
      var a = document.createElement('td');
      a.className = 'mono';
      a.textContent = c.pruefung;
      var b = document.createElement('td');
      b.textContent = c.kennzahl;
      var d = document.createElement('td');
      d.className = 'num';
      d.textContent = c.wert;
      tr.appendChild(a);
      tr.appendChild(b);
      tr.appendChild(d);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    host.appendChild(table);
  }

  /* ---------- Tooltip ---------- */

  function zeigeTooltip(html, clientX, clientY) {
    tooltip.innerHTML = html;
    tooltip.hidden = false;
    var box = tooltip.getBoundingClientRect();
    var x = clientX + 14;
    var y = clientY - box.height - 12;
    if (x + box.width + 8 > window.innerWidth) x = clientX - box.width - 14;
    if (y < 8) y = clientY + 16;
    tooltip.style.left = x + 'px';
    tooltip.style.top = y + 'px';
  }

  function versteckeTooltip() {
    tooltip.hidden = true;
  }

  /* ---------- Umschalter ---------- */

  function bindeUmschalter() {
    var bt = document.getElementById('btn-staaten-top');
    var ba = document.getElementById('btn-staaten-alle');
    bt.addEventListener('click', function () {
      staatenModus = 8;
      bt.setAttribute('aria-pressed', 'true');
      ba.setAttribute('aria-pressed', 'false');
      document.body.classList.remove('staaten-alle');
      renderMonate();
      renderStaaten();
    });
    ba.addEventListener('click', function () {
      staatenModus = 'alle';
      bt.setAttribute('aria-pressed', 'false');
      ba.setAttribute('aria-pressed', 'true');
      document.body.classList.add('staaten-alle');
      renderMonate();
      renderStaaten();
    });
  }

  /* ---------- Start ---------- */

  renderKpis();
  renderMonate();
  renderStaaten();
  renderKategorien();
  renderBewertung();
  renderVerkaeufer();
  renderChecks();
  bindeUmschalter();

  var timer = null;
  window.addEventListener('resize', function () {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () {
      renderMonate();
      renderStaaten();
      renderKategorien();
    }, 150);
  });
})();
