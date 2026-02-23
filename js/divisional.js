// ===== Divisional Chart Calculations =====
// Takes output from VedicCalc.computeChart() and produces chart data for rendering

var VedicDivisional = (function () {
  'use strict';

  // Helper: normalize angle to [0, 360)
  function norm360(deg) {
    return ((deg % 360) + 360) % 360;
  }

  // Helper: build empty sign-to-planets map
  function emptySignMap() {
    var map = {};
    for (var i = 0; i < 12; i++) map[i] = [];
    return map;
  }

  // ===== D1 - Rasi / Lagna Kundali =====
  // Planets go into their sidereal sign. Ascendant sign = 1st house.
  function calcD1(chartResult) {
    var signPlanets = emptySignMap();
    chartResult.planets.forEach(function (p) {
      signPlanets[p.signIndex].push(p.id);
    });
    return {
      name: 'Lagna (D1)',
      firstHouseSign: chartResult.ascendant.signIndex,
      signPlanets: signPlanets,
    };
  }

  // ===== Chandra Kundali =====
  // Same planet placements as D1, but Moon's sign = 1st house
  function calcChandra(chartResult) {
    var signPlanets = emptySignMap();
    chartResult.planets.forEach(function (p) {
      signPlanets[p.signIndex].push(p.id);
    });
    var moon = chartResult.planets.find(function (p) { return p.id === 'Mo'; });
    return {
      name: 'Chandra',
      firstHouseSign: moon.signIndex,
      signPlanets: signPlanets,
    };
  }

  // ===== D9 - Navamsa =====
  // Each sign divided into 9 parts of 3°20' (3.3333°)
  // Starting sign depends on the element of the rasi:
  //   Fire  (signIndex % 4 === 0): starts from Aries (0)
  //   Earth (signIndex % 4 === 1): starts from Capricorn (9)
  //   Air   (signIndex % 4 === 2): starts from Libra (6)
  //   Water (signIndex % 4 === 3): starts from Cancer (3)
  var NAVAMSA_START = [0, 9, 6, 3]; // indexed by element

  function navamsaSign(siderealLng) {
    var rasi = Math.floor(siderealLng / 30);
    if (rasi >= 12) rasi = 11;
    var degInSign = siderealLng - (rasi * 30);
    var pada = Math.floor(degInSign / (30 / 9)); // 0-8
    if (pada > 8) pada = 8;
    var element = rasi % 4;
    var startSign = NAVAMSA_START[element];
    return (startSign + pada) % 12;
  }

  function calcD9(chartResult) {
    var signPlanets = emptySignMap();
    chartResult.planets.forEach(function (p) {
      var ns = navamsaSign(p.siderealLng);
      signPlanets[ns].push(p.id);
    });
    var ascNavamsa = navamsaSign(chartResult.ascendant.siderealLng);
    return {
      name: 'Navamsa (D9)',
      firstHouseSign: ascNavamsa,
      signPlanets: signPlanets,
    };
  }

  // ===== D10 - Dasamsa =====
  // Each sign divided into 10 parts of 3° each.
  // Odd signs (1-based: 1,3,5,7,9,11 = 0-based: 0,2,4,6,8,10): start from the sign itself
  // Even signs (1-based: 2,4,6,8,10,12 = 0-based: 1,3,5,7,9,11): start from the 9th sign (0-based: +8)
  function dasamsaSign(siderealLng) {
    var rasi = Math.floor(siderealLng / 30);
    if (rasi >= 12) rasi = 11;
    var degInSign = siderealLng - (rasi * 30);
    var pada = Math.floor(degInSign / 3); // 0-9
    if (pada > 9) pada = 9;
    var isOddSign = (rasi % 2 === 0); // 0-based even = 1-based odd
    var startSign = isOddSign ? rasi : ((rasi + 8) % 12);
    return (startSign + pada) % 12;
  }

  function calcD10(chartResult) {
    var signPlanets = emptySignMap();
    chartResult.planets.forEach(function (p) {
      var ds = dasamsaSign(p.siderealLng);
      signPlanets[ds].push(p.id);
    });
    var ascDasamsa = dasamsaSign(chartResult.ascendant.siderealLng);
    return {
      name: 'Dasamsa (D10)',
      firstHouseSign: ascDasamsa,
      signPlanets: signPlanets,
    };
  }

  // Public API
  return {
    calcD1: calcD1,
    calcChandra: calcChandra,
    calcD9: calcD9,
    calcD10: calcD10,
  };
})();
