// ===== App Orchestration =====
// Custom pickers, city search, lucky info, dasha, chart generation

(function () {
  'use strict';

  // ==============================
  // Data Tables
  // ==============================

  // Country code -> UTC offset (hours)
  var COUNTRY_TZ = {
    IN: 5.5, US: -5, GB: 0, AU: 10, CA: -5, DE: 1, FR: 1, JP: 9, CN: 8,
    BR: -3, RU: 3, ZA: 2, NZ: 12, AE: 4, SG: 8, MY: 8, PK: 5, BD: 6,
    LK: 5.5, NP: 5.75, ID: 7, TH: 7, VN: 7, PH: 8, KR: 9, MX: -6,
    AR: -3, CL: -4, CO: -5, PE: -5, EG: 2, NG: 1, KE: 3, ET: 3, GH: 0,
    IT: 1, ES: 1, PT: 0, NL: 1, BE: 1, SE: 1, NO: 1, DK: 1, FI: 2,
    PL: 1, TR: 3, SA: 3, IL: 2, IE: 0, AT: 1, CH: 1, CZ: 1, HU: 1,
    RO: 2, UA: 2, GR: 2, MM: 6.5, AF: 4.5, IR: 3.5, IQ: 3,
  };

  // Sign -> Ruling Planet
  // 0=Aries..11=Pisces
  var SIGN_LORDS = [
    'Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury',
    'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'
  ];

  // Planet -> Primary Vedic number (used as one seed for lucky number generation)
  var PLANET_NUM = {
    Sun: 1, Moon: 2, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 6, Saturn: 8
  };

  // Planet -> Lucky Colors (Vedic associations)
  var PLANET_COLORS = {
    Sun:     [{ name: 'Ruby Red',   hex: '#c0392b' }, { name: 'Gold',      hex: '#d4a017' }, { name: 'Orange',    hex: '#e67e22' }],
    Moon:    [{ name: 'White',      hex: '#ecf0f1' }, { name: 'Silver',    hex: '#bdc3c7' }, { name: 'Cream',     hex: '#fdf5e6' }],
    Mars:    [{ name: 'Red',        hex: '#e74c3c' }, { name: 'Scarlet',   hex: '#cf2f2f' }, { name: 'Coral',     hex: '#e8715a' }],
    Mercury: [{ name: 'Green',      hex: '#27ae60' }, { name: 'Emerald',   hex: '#2ecc71' }, { name: 'Parrot',    hex: '#58d68d' }],
    Jupiter: [{ name: 'Yellow',     hex: '#f1c40f' }, { name: 'Turmeric',  hex: '#d4a017' }, { name: 'Saffron',   hex: '#f39c12' }],
    Venus:   [{ name: 'White',      hex: '#ecf0f1' }, { name: 'Pink',      hex: '#e8a0bf' }, { name: 'Sky Blue',  hex: '#85c1e9' }],
    Saturn:  [{ name: 'Black',      hex: '#2c3e50' }, { name: 'Navy',      hex: '#1a2542' }, { name: 'Violet',    hex: '#7d3c98' }],
  };

  var MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // ==============================
  // DOM References
  // ==============================

  var dobDay   = document.getElementById('dob-day');
  var dobMonth = document.getElementById('dob-month');
  var dobYear  = document.getElementById('dob-year');
  var tobHour  = document.getElementById('tob-hour');
  var tobMin   = document.getElementById('tob-min');
  var tobAmpm  = document.getElementById('tob-ampm');
  var cityInput = document.getElementById('city');
  var dropdown  = document.getElementById('city-dropdown');
  var tzSelect  = document.getElementById('tz-offset');
  var latInput  = document.getElementById('lat');
  var lngInput  = document.getElementById('lng');
  var generateBtn    = document.getElementById('generate-btn');
  var resultsSection = document.getElementById('results-section');

  // ==============================
  // Populate Custom Pickers
  // ==============================

  function populateDatePickers() {
    // Days 1-31
    for (var d = 1; d <= 31; d++) {
      var opt = document.createElement('option');
      opt.value = d;
      opt.textContent = d;
      dobDay.appendChild(opt);
    }

    // Months
    for (var m = 0; m < 12; m++) {
      var opt2 = document.createElement('option');
      opt2.value = m + 1;
      opt2.textContent = MONTHS[m];
      dobMonth.appendChild(opt2);
    }

    // Years (1920 - current year)
    var currentYear = new Date().getFullYear();
    for (var y = currentYear; y >= 1920; y--) {
      var opt3 = document.createElement('option');
      opt3.value = y;
      opt3.textContent = y;
      dobYear.appendChild(opt3);
    }
  }

  function populateTimePickers() {
    // Hours 1-12
    for (var h = 1; h <= 12; h++) {
      var opt = document.createElement('option');
      opt.value = h;
      opt.textContent = h;
      tobHour.appendChild(opt);
    }

    // Minutes 00-59
    for (var m = 0; m < 60; m++) {
      var opt2 = document.createElement('option');
      opt2.value = m;
      opt2.textContent = m < 10 ? '0' + m : '' + m;
      tobMin.appendChild(opt2);
    }
  }

  function populateTimezones() {
    for (var offset = -12; offset <= 14; offset += 0.5) {
      var opt = document.createElement('option');
      opt.value = offset;
      var sign = offset >= 0 ? '+' : '-';
      var abs = Math.abs(offset);
      var hrs = Math.floor(abs);
      var mins = (abs % 1) * 60;
      opt.textContent = 'UTC ' + sign + pad(hrs) + ':' + pad(mins);
      tzSelect.appendChild(opt);
    }
    // Default to browser timezone
    var browserOffset = -(new Date().getTimezoneOffset()) / 60;
    setBestTimezone(browserOffset);
  }

  function pad(n) {
    var r = Math.round(n);
    return r < 10 ? '0' + r : '' + r;
  }

  function setBestTimezone(target) {
    var options = tzSelect.options;
    var bestIdx = 0;
    var bestDiff = Infinity;
    for (var i = 0; i < options.length; i++) {
      var diff = Math.abs(parseFloat(options[i].value) - target);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    tzSelect.selectedIndex = bestIdx;
  }

  // ==============================
  // City Search (Nominatim)
  // ==============================

  var NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

  function debounce(fn, ms) {
    var timer;
    return function () {
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(null, args); }, ms);
    };
  }

  function searchCity(query) {
    if (query.length < 3) return Promise.resolve([]);
    var params = 'q=' + encodeURIComponent(query) + '&format=json&limit=5&addressdetails=1';
    return fetch(NOMINATIM_URL + '?' + params, {
      headers: { 'Accept-Language': 'en' }
    })
      .then(function (res) { return res.ok ? res.json() : []; })
      .catch(function () { return []; });
  }

  var handleCityInput = debounce(function () {
    var query = cityInput.value.trim();
    if (query.length < 3) {
      dropdown.classList.remove('active');
      dropdown.innerHTML = '';
      return;
    }
    searchCity(query).then(renderDropdown);
  }, 400);

  function renderDropdown(results) {
    dropdown.innerHTML = '';
    if (results.length === 0) {
      dropdown.classList.remove('active');
      return;
    }
    results.forEach(function (r) {
      var item = document.createElement('div');
      item.className = 'city-dropdown-item';
      item.textContent = r.display_name;
      item.addEventListener('click', function () { selectCity(r); });
      dropdown.appendChild(item);
    });
    dropdown.classList.add('active');
  }

  function selectCity(result) {
    var parts = result.display_name.split(',');
    cityInput.value = parts.slice(0, 3).join(',').trim();
    latInput.value = result.lat;
    lngInput.value = result.lon;
    dropdown.classList.remove('active');

    var cc = result.address && result.address.country_code
      ? result.address.country_code.toUpperCase()
      : '';
    if (cc && COUNTRY_TZ[cc] !== undefined) {
      setBestTimezone(COUNTRY_TZ[cc]);
    }
  }

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.city-search-wrapper')) {
      dropdown.classList.remove('active');
    }
  });

  // ==============================
  // Lucky Colors & Numbers
  // ==============================

  // Planet -> Vedic lucky numbers (each planet rules specific numbers)
  var PLANET_LUCKY = {
    Sun: [1],    Moon: [2],   Mars: [9],
    Mercury: [5], Jupiter: [3], Venus: [6],
    Saturn: [8], Rahu: [4],   Ketu: [7]
  };

  // Friendly planet groups — planets whose numbers are also lucky for you
  var FRIENDLY_PLANETS = {
    Sun:     ['Mars', 'Jupiter', 'Moon'],
    Moon:    ['Sun', 'Mercury', 'Jupiter'],
    Mars:    ['Sun', 'Jupiter', 'Moon'],
    Mercury: ['Venus', 'Sun', 'Saturn'],
    Jupiter: ['Sun', 'Moon', 'Mars'],
    Venus:   ['Mercury', 'Saturn', 'Ketu'],
    Saturn:  ['Mercury', 'Venus', 'Rahu'],
    Rahu:    ['Saturn', 'Mercury', 'Venus'],
    Ketu:    ['Mars', 'Jupiter', 'Moon']
  };

  // Generate 2 lucky numbers from the chart's planetary rulers
  // Avoids the raw birth day number itself
  function getLuckyNumbers(ascSignIndex, moonSignIndex, day) {
    var ascLord = SIGN_LORDS[ascSignIndex];
    var moonLord = SIGN_LORDS[moonSignIndex];

    // Primary: Ascendant lord's number
    var num1 = PLANET_LUCKY[ascLord] ? PLANET_LUCKY[ascLord][0] : 1;

    // Secondary: Moon sign lord's number
    var num2 = PLANET_LUCKY[moonLord] ? PLANET_LUCKY[moonLord][0] : 2;

    // If both are the same, pick from a friendly planet of the ascendant lord
    if (num2 === num1) {
      var friends = FRIENDLY_PLANETS[ascLord] || [];
      for (var i = 0; i < friends.length; i++) {
        var friendNum = PLANET_LUCKY[friends[i]] ? PLANET_LUCKY[friends[i]][0] : 0;
        if (friendNum !== num1) { num2 = friendNum; break; }
      }
    }

    // Ensure neither lucky number equals the raw birth day (1-31)
    // If it does, replace with a friendly planet's number
    var birthDay = day;
    function avoidBirthDay(num, lord) {
      if (num === birthDay) {
        var friends = FRIENDLY_PLANETS[lord] || [];
        for (var i = 0; i < friends.length; i++) {
          var alt = PLANET_LUCKY[friends[i]] ? PLANET_LUCKY[friends[i]][0] : 0;
          if (alt !== birthDay && alt !== num1 && alt !== num2) return alt;
        }
      }
      return num;
    }

    num1 = avoidBirthDay(num1, ascLord);
    num2 = avoidBirthDay(num2, moonLord);

    return [num1, num2];
  }

  function getLuckyInfo(ascSignIndex, moonSignIndex, day) {
    var ascLord = SIGN_LORDS[ascSignIndex];
    var moonLord = SIGN_LORDS[moonSignIndex];
    var numbers = getLuckyNumbers(ascSignIndex, moonSignIndex, day);

    // Colors: pick best from ascendant lord (primary) + moon lord (secondary)
    var ascColors = PLANET_COLORS[ascLord] || [];
    var moonColors = PLANET_COLORS[moonLord] || [];

    var colors = [];
    var usedNames = {};

    // First color from ascendant lord
    if (ascColors[0]) { colors.push(ascColors[0]); usedNames[ascColors[0].name] = true; }

    // Second color from moon lord (skip if same name as first)
    for (var i = 0; i < moonColors.length; i++) {
      if (!usedNames[moonColors[i].name]) {
        colors.push(moonColors[i]);
        usedNames[moonColors[i].name] = true;
        break;
      }
    }

    // Third color: pick another from ascendant lord that hasn't been used
    for (var j = 1; j < ascColors.length; j++) {
      if (!usedNames[ascColors[j].name]) {
        colors.push(ascColors[j]);
        break;
      }
    }

    return { numbers: numbers, colors: colors };
  }

  function renderLuckyInfo(ascSignIndex, moonSignIndex, day) {
    var info = getLuckyInfo(ascSignIndex, moonSignIndex, day);

    // Numbers
    var numContainer = document.getElementById('lucky-numbers');
    numContainer.innerHTML = '';
    info.numbers.forEach(function (n) {
      var span = document.createElement('span');
      span.className = 'lucky-num';
      span.textContent = n;
      numContainer.appendChild(span);
    });

    // Colors
    var colorContainer = document.getElementById('lucky-colors');
    colorContainer.innerHTML = '';
    info.colors.forEach(function (c) {
      var swatch = document.createElement('div');
      swatch.className = 'lucky-color-swatch';
      swatch.innerHTML =
        '<div class="color-circle" style="background:' + c.hex + '"></div>' +
        '<span class="color-name">' + c.name + '</span>';
      colorContainer.appendChild(swatch);
    });
  }

  // ==============================
  // Dasha Rendering
  // ==============================

  function formatDashaDate(d) {
    var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return months[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
  }

  function renderDashaCard(dashaResult, currentMaha, currentAntar) {
    // Nakshatra info
    var nakEl = document.getElementById('dasha-nakshatra');
    nakEl.innerHTML = 'Moon Nakshatra: <strong>' + dashaResult.nakshatra.name + '</strong>';

    // Mahadasha
    document.getElementById('dasha-maha').textContent = currentMaha.lord;
    document.getElementById('dasha-maha-dates').innerHTML =
      formatDashaDate(currentMaha.startDate) + '<br>to ' + formatDashaDate(currentMaha.endDate);

    // Antardasha
    document.getElementById('dasha-antar').textContent = currentAntar.lord;
    document.getElementById('dasha-antar-dates').innerHTML =
      formatDashaDate(currentAntar.startDate) + '<br>to ' + formatDashaDate(currentAntar.endDate);

    // Synopsis
    document.getElementById('dasha-synopsis').textContent =
      VedicDasha.getSynopsis(currentMaha.lord, currentAntar.lord);
  }

  // ==============================
  // Generate Charts
  // ==============================

  function generateCharts() {
    // Read custom picker values
    var day   = parseInt(dobDay.value, 10);
    var month = parseInt(dobMonth.value, 10);
    var year  = parseInt(dobYear.value, 10);
    var hour  = parseInt(tobHour.value, 10);
    var minute = parseInt(tobMin.value, 10);
    var ampm  = tobAmpm.value;
    var lat   = parseFloat(latInput.value);
    var lng   = parseFloat(lngInput.value);
    var tzOffset = parseFloat(tzSelect.value);

    // Validate
    if (!day || !month || !year) { alert('Please select your complete date of birth.'); return; }
    if (isNaN(hour) || isNaN(minute)) { alert('Please select your time of birth.'); return; }
    if (isNaN(lat) || isNaN(lng)) { alert('Please search and select a city.'); return; }

    // Convert 12h to 24h
    var hour24 = hour;
    if (ampm === 'AM' && hour === 12) hour24 = 0;
    else if (ampm === 'PM' && hour !== 12) hour24 = hour + 12;

    // Build UTC date
    var localMs = Date.UTC(year, month - 1, day, hour24, minute, 0);
    var utcMs = localMs - (tzOffset * 3600000);
    var utcDate = new Date(utcMs);

    // Compute planetary positions
    var chartResult = VedicCalc.computeChart(utcDate, lat, lng);

    // Debug
    console.log('=== Vedic Chart Debug ===');
    console.log('UTC:', utcDate.toISOString());
    console.log('JD:', chartResult.jd.toFixed(4));
    console.log('Ayanamsa:', chartResult.ayanamsa.toFixed(4) + '°');
    console.log('Ascendant:', chartResult.ascendant.signName,
      chartResult.ascendant.degInSign.toFixed(2) + '°');
    chartResult.planets.forEach(function (p) {
      console.log(p.id + ': ' + p.signName + ' ' + p.degInSign.toFixed(2) + '°');
    });

    // Compute divisional charts
    var d1 = VedicDivisional.calcD1(chartResult);
    var d9 = VedicDivisional.calcD9(chartResult);
    var chandra = VedicDivisional.calcChandra(chartResult);
    var d10 = VedicDivisional.calcD10(chartResult);

    // Find Moon's sidereal longitude and sign index
    var moonSidLng = 0;
    var moonSignIndex = chartResult.ascendant.signIndex; // fallback
    chartResult.planets.forEach(function (p) {
      if (p.id === 'Mo') {
        moonSignIndex = p.signIndex;
        moonSidLng = p.siderealLng;
      }
    });

    // Render lucky info (2 numbers from planetary rulers + colors)
    renderLuckyInfo(chartResult.ascendant.signIndex, moonSignIndex, day);

    // Compute & render Vimshottari Dasha
    var localBirthDate = new Date(year, month - 1, day, hour24, minute, 0);
    var dashaResult = VedicDasha.computeDashas(moonSidLng, localBirthDate);
    var now = new Date();
    var currentMaha = VedicDasha.findCurrentPeriod(dashaResult.dashas, now);
    var antardashas = VedicDasha.computeAntardashas(currentMaha);
    var currentAntar = VedicDasha.findCurrentPeriod(antardashas, now);
    renderDashaCard(dashaResult, currentMaha, currentAntar);

    // Render charts
    VedicChart.render(d1, document.getElementById('chart-d1'));
    VedicChart.render(d9, document.getElementById('chart-d9'));
    VedicChart.render(chandra, document.getElementById('chart-chandra'));
    VedicChart.render(d10, document.getElementById('chart-d10'));

    // Show results
    resultsSection.classList.add('visible');

    // Smooth scroll to results
    setTimeout(function () {
      resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }

  // ==============================
  // Initialize
  // ==============================

  populateDatePickers();
  populateTimePickers();
  populateTimezones();
  cityInput.addEventListener('input', handleCityInput);
  generateBtn.addEventListener('click', generateCharts);

})();
