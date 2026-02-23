// ===== Vedic Astrology Calculation Engine =====
// Uses the global 'Astronomy' object from astronomy-engine CDN

var VedicCalc = (function () {
  'use strict';

  var SIGN_NAMES = [
    'Aries', 'Taurus', 'Gemini', 'Cancer',
    'Leo', 'Virgo', 'Libra', 'Scorpio',
    'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'
  ];

  var SIGN_ABBR = [
    'Ari', 'Tau', 'Gem', 'Can', 'Leo', 'Vir',
    'Lib', 'Sco', 'Sag', 'Cap', 'Aqu', 'Pis'
  ];

  // Planets we compute via astronomy-engine
  var PLANET_BODIES = [
    { id: 'Su', name: 'Sun',     body: 'Sun' },
    { id: 'Mo', name: 'Moon',    body: 'Moon' },
    { id: 'Ma', name: 'Mars',    body: 'Mars' },
    { id: 'Me', name: 'Mercury', body: 'Mercury' },
    { id: 'Ju', name: 'Jupiter', body: 'Jupiter' },
    { id: 'Ve', name: 'Venus',   body: 'Venus' },
    { id: 'Sa', name: 'Saturn',  body: 'Saturn' },
  ];

  // --- Helper: normalize angle to [0, 360) ---
  function norm360(deg) {
    return ((deg % 360) + 360) % 360;
  }

  // --- Convert JS Date to Julian Date (UTC) ---
  function dateToJD(date) {
    var astroTime = Astronomy.MakeTime(date);
    return astroTime.ut + 2451545.0;
  }

  // --- Lahiri Ayanamsa ---
  // At J2000.0 (Jan 1 2000 12:00 TT): 23.853 degrees
  // Precession rate: ~50.29 arcseconds per year
  function lahiriAyanamsa(jd) {
    var yearsFrom2000 = (jd - 2451545.0) / 365.25;
    return 23.853 + (yearsFrom2000 * 50.29) / 3600.0;
  }

  // --- Convert tropical to sidereal longitude ---
  function tropicalToSidereal(tropLng, jd) {
    var ayanamsa = lahiriAyanamsa(jd);
    return norm360(tropLng - ayanamsa);
  }

  // --- Get tropical ecliptic longitude for a planet ---
  function getTropicalLongitude(bodyName, date) {
    if (bodyName === 'Sun') {
      // SunPosition returns apparent geocentric ecliptic coords
      var sunPos = Astronomy.SunPosition(date);
      return sunPos.elon;
    }
    // For other planets: geocentric equatorial vector -> ecliptic coords
    var geoVec = Astronomy.GeoVector(bodyName, date, true);
    var ecl = Astronomy.Ecliptic(geoVec);
    return ecl.elon;
  }

  // --- Mean longitude of Moon's ascending node (Rahu) ---
  // This gives TROPICAL longitude. Must convert to sidereal.
  function calcRahuTropical(jd) {
    var T = (jd - 2451545.0) / 36525.0;
    var omega = 125.04452
      - 1934.136261 * T
      + 0.0020708 * T * T
      + (T * T * T) / 450000.0;
    return norm360(omega);
  }

  // --- Obliquity of the ecliptic ---
  function obliquity(jd) {
    var T = (jd - 2451545.0) / 36525.0;
    return 23.4392911 - 0.0130042 * T - 1.64e-7 * T * T + 5.04e-7 * T * T * T;
  }

  // --- Ascendant (Lagna) calculation ---
  // Returns TROPICAL ascendant longitude in degrees
  function calcAscendantTropical(date, lat, lng) {
    // Greenwich Apparent Sidereal Time in hours
    var gast = Astronomy.SiderealTime(date);
    // Local Sidereal Time in degrees
    var lst = (gast * 15.0) + lng;
    var ramcRad = lst * Math.PI / 180.0;

    var jd = dateToJD(date);
    var eps = obliquity(jd);
    var epsRad = eps * Math.PI / 180.0;
    var latRad = lat * Math.PI / 180.0;

    var y = Math.cos(ramcRad);
    var x = -(Math.sin(ramcRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad));
    var asc = Math.atan2(y, x) * 180.0 / Math.PI;

    return norm360(asc);
  }

  // --- Build sign info from sidereal longitude ---
  function signInfo(siderealLng) {
    var idx = Math.floor(siderealLng / 30);
    if (idx >= 12) idx = 11;
    if (idx < 0) idx = 0;
    return {
      signIndex: idx,
      degInSign: siderealLng - (idx * 30),
      signName: SIGN_NAMES[idx],
      signAbbr: SIGN_ABBR[idx],
    };
  }

  // ===== Main computation function =====
  // utcDate: JS Date object in UTC
  // lat: latitude (north positive)
  // lng: longitude (east positive)
  function computeChart(utcDate, lat, lng) {
    var astroTime = Astronomy.MakeTime(utcDate);
    var jd = dateToJD(utcDate);
    var ayanamsa = lahiriAyanamsa(jd);

    // Compute 7 planets
    var planets = PLANET_BODIES.map(function (p) {
      var tropLng = getTropicalLongitude(p.body, astroTime);
      var sidLng = tropicalToSidereal(tropLng, jd);
      var info = signInfo(sidLng);
      return {
        id: p.id,
        name: p.name,
        siderealLng: sidLng,
        signIndex: info.signIndex,
        degInSign: info.degInSign,
        signName: info.signName,
      };
    });

    // Rahu & Ketu
    var tropRahu = calcRahuTropical(jd);
    var sidRahu = tropicalToSidereal(tropRahu, jd);
    var sidKetu = norm360(sidRahu + 180);

    var rahuInfo = signInfo(sidRahu);
    planets.push({
      id: 'Ra', name: 'Rahu',
      siderealLng: sidRahu,
      signIndex: rahuInfo.signIndex,
      degInSign: rahuInfo.degInSign,
      signName: rahuInfo.signName,
    });

    var ketuInfo = signInfo(sidKetu);
    planets.push({
      id: 'Ke', name: 'Ketu',
      siderealLng: sidKetu,
      signIndex: ketuInfo.signIndex,
      degInSign: ketuInfo.degInSign,
      signName: ketuInfo.signName,
    });

    // Ascendant
    var tropAsc = calcAscendantTropical(astroTime, lat, lng);
    var sidAsc = tropicalToSidereal(tropAsc, jd);
    var ascInfo = signInfo(sidAsc);

    var ascendant = {
      siderealLng: sidAsc,
      signIndex: ascInfo.signIndex,
      degInSign: ascInfo.degInSign,
      signName: ascInfo.signName,
    };

    return {
      planets: planets,
      ascendant: ascendant,
      ayanamsa: ayanamsa,
      jd: jd,
    };
  }

  // Public API
  return {
    computeChart: computeChart,
    SIGN_NAMES: SIGN_NAMES,
    SIGN_ABBR: SIGN_ABBR,
  };
})();
