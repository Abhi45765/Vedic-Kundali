// ===== SVG Chart Renderer - South Indian Style =====

var VedicChart = (function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var CHART_SIZE = 320;
  var CELL = CHART_SIZE / 4; // 80

  var SIGN_ABBR = VedicCalc.SIGN_ABBR;

  // Planet full names for the legend
  var PLANET_LEGEND = [
    { id: 'Su', name: 'Sun' },
    { id: 'Mo', name: 'Moon' },
    { id: 'Ma', name: 'Mars' },
    { id: 'Me', name: 'Mercury' },
    { id: 'Ju', name: 'Jupiter' },
    { id: 'Ve', name: 'Venus' },
    { id: 'Sa', name: 'Saturn' },
    { id: 'Ra', name: 'Rahu' },
    { id: 'Ke', name: 'Ketu' },
  ];

  // South Indian fixed sign positions: signIndex -> {row, col}
  var SIGN_GRID = [
    { row: 0, col: 1 },  // 0 Aries
    { row: 0, col: 2 },  // 1 Taurus
    { row: 0, col: 3 },  // 2 Gemini
    { row: 1, col: 3 },  // 3 Cancer
    { row: 2, col: 3 },  // 4 Leo
    { row: 3, col: 3 },  // 5 Virgo
    { row: 3, col: 2 },  // 6 Libra
    { row: 3, col: 1 },  // 7 Scorpio
    { row: 3, col: 0 },  // 8 Sagittarius
    { row: 2, col: 0 },  // 9 Capricorn
    { row: 1, col: 0 },  // 10 Aquarius
    { row: 0, col: 0 },  // 11 Pisces
  ];

  // --- SVG element helpers ---
  function el(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    for (var key in attrs) {
      if (attrs.hasOwnProperty(key)) {
        node.setAttribute(key, attrs[key]);
      }
    }
    return node;
  }

  function addText(svg, x, y, text, cls) {
    var t = el('text', { x: x, y: y, 'class': cls });
    t.textContent = text;
    svg.appendChild(t);
    return t;
  }

  // ===== Main render function =====
  function render(chartData, containerEl) {
    var svg = el('svg', {
      viewBox: '0 0 ' + CHART_SIZE + ' ' + CHART_SIZE,
      'class': 'vedic-chart'
    });

    // Outer border
    var border = el('rect', {
      x: 0, y: 0, width: CHART_SIZE, height: CHART_SIZE,
      'class': 'chart-border'
    });
    svg.appendChild(border);

    // Draw each of the 12 sign cells
    for (var signIdx = 0; signIdx < 12; signIdx++) {
      var pos = SIGN_GRID[signIdx];
      var x = pos.col * CELL;
      var y = pos.row * CELL;

      // House number for this sign (1-12 based on ascendant)
      var houseNum = ((signIdx - chartData.firstHouseSign + 12) % 12) + 1;
      var isAscendant = (houseNum === 1);

      // Cell background: highlight 1st house
      if (isAscendant) {
        var highlight = el('rect', {
          x: x, y: y, width: CELL, height: CELL,
          'class': 'chart-cell-asc'
        });
        svg.appendChild(highlight);
      }

      // Cell border
      var cellRect = el('rect', {
        x: x, y: y, width: CELL, height: CELL,
        'class': 'chart-cell'
      });
      svg.appendChild(cellRect);

      // Sign name (top-left, small)
      addText(svg, x + 3, y + 10, SIGN_ABBR[signIdx], 'sign-label');

      // House number (top-right corner)
      addText(svg, x + CELL - 4, y + 10, 'H' + houseNum,
        isAscendant ? 'house-num house-num-asc' : 'house-num');

      // Place planets in this cell
      var planetsHere = chartData.signPlanets[signIdx] || [];
      if (planetsHere.length === 0) continue;

      // Calculate starting Y position (centered vertically in remaining space)
      var startY = y + 24;
      var availableH = CELL - 26;

      if (planetsHere.length <= 3) {
        // Single column, centered
        var spacing = Math.min(18, availableH / planetsHere.length);
        for (var i = 0; i < planetsHere.length; i++) {
          addText(svg, x + CELL / 2, startY + i * spacing,
            planetsHere[i], 'planet-text');
        }
      } else if (planetsHere.length <= 6) {
        // 2-column layout
        var spacing2 = Math.min(16, availableH / Math.ceil(planetsHere.length / 2));
        for (var j = 0; j < planetsHere.length; j++) {
          var c = j % 2;
          var r = Math.floor(j / 2);
          addText(svg, x + 20 + c * 40, startY + r * spacing2,
            planetsHere[j], 'planet-text planet-small');
        }
      } else {
        // 3-column for extreme cases
        var spacing3 = Math.min(14, availableH / Math.ceil(planetsHere.length / 3));
        for (var k = 0; k < planetsHere.length; k++) {
          var c3 = k % 3;
          var r3 = Math.floor(k / 3);
          addText(svg, x + 14 + c3 * 24, startY + r3 * spacing3,
            planetsHere[k], 'planet-text planet-tiny');
        }
      }
    }

    // Chart name in center area
    addText(svg, CHART_SIZE / 2, CHART_SIZE / 2 - 6, chartData.name, 'chart-title');

    // Render SVG
    containerEl.innerHTML = '';
    containerEl.appendChild(svg);

    // Add legend below chart
    renderLegend(chartData, containerEl);
  }

  // ===== Legend below chart =====
  function renderLegend(chartData, containerEl) {
    // Remove old legend if re-rendering
    var oldLegend = containerEl.querySelector('.chart-legend');
    if (oldLegend) oldLegend.remove();

    var legend = document.createElement('div');
    legend.className = 'chart-legend';

    // Find which planets are actually in this chart
    var usedPlanets = {};
    for (var sign = 0; sign < 12; sign++) {
      var planets = chartData.signPlanets[sign] || [];
      planets.forEach(function (pid) { usedPlanets[pid] = true; });
    }

    PLANET_LEGEND.forEach(function (p) {
      if (!usedPlanets[p.id]) return;
      var span = document.createElement('span');
      span.className = 'legend-item';
      span.innerHTML = '<strong>' + p.id + '</strong> ' + p.name;
      legend.appendChild(span);
    });

    containerEl.appendChild(legend);
  }

  return {
    render: render,
  };
})();
