// ===== Vimshottari Dasha Calculator =====

var VedicDasha = (function () {
  'use strict';

  // 27 Nakshatras
  var NAKSHATRAS = [
    'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
    'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
    'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
    'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
    'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
  ];

  // Vimshottari sequence: lord name and total years
  var DASHA_LORDS = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
  var DASHA_YEARS = [7, 20, 6, 10, 7, 18, 16, 19, 17]; // sum = 120

  // Nakshatra index % 9 maps to DASHA_LORDS index
  // 0 Ashwini→Ketu, 1 Bharani→Venus, 2 Krittika→Sun, ...repeats every 9

  // ===== Synopsis texts =====
  var MAHA_SYNOPSIS = {
    Ketu:    'Ketu Mahadasha brings deep spiritual transformation, detachment from material pursuits, and sudden insights. This is a time for inner growth and letting go of past patterns.',
    Venus:   'Venus Mahadasha enhances relationships, creativity, and worldly comforts. Expect improved social life, artistic pursuits, and material prosperity during this period.',
    Sun:     'Sun Mahadasha brings authority, recognition, and leadership opportunities. Career and public image take center stage with increased confidence and vitality.',
    Moon:    'Moon Mahadasha heightens emotions, intuition, and nurturing instincts. Mental peace, family bonds, and creative imagination become prominent themes.',
    Mars:    'Mars Mahadasha brings energy, courage, and determination. This is a period of action, competition, and bold decisions — ideal for pursuing ambitious goals.',
    Rahu:    'Rahu Mahadasha brings worldly ambition, unconventional thinking, and rapid expansion. Expect unexpected opportunities but also some confusion and restlessness.',
    Jupiter: 'Jupiter Mahadasha brings wisdom, spiritual growth, and expansion in all areas. This is generally the most auspicious period for education, wealth, and family.',
    Saturn:  'Saturn Mahadasha teaches discipline, patience, and responsibility through challenges. Hard work during this period builds lasting foundations for the future.',
    Mercury: 'Mercury Mahadasha enhances intellect, communication, and business acumen. Analytical skills sharpen, making this ideal for education, trade, and networking.'
  };

  var ANTAR_MODIFIER = {
    Ketu:    'The sub-period of Ketu adds a spiritual undertone, encouraging introspection.',
    Venus:   'Venus sub-period brings comfort, artistic flair, and harmonious relationships.',
    Sun:     'Sun sub-period highlights authority, health matters, and government dealings.',
    Moon:    'Moon sub-period enhances emotional sensitivity and domestic harmony.',
    Mars:    'Mars sub-period adds drive and energy, but watch for impulsive decisions.',
    Rahu:    'Rahu sub-period may bring unexpected changes and unconventional experiences.',
    Jupiter: 'Jupiter sub-period brings optimism, wisdom, and beneficial opportunities.',
    Saturn:  'Saturn sub-period demands discipline and may test patience through delays.',
    Mercury: 'Mercury sub-period sharpens intellect and favors communication and learning.'
  };

  // ===== Core functions =====

  function getNakshatra(moonSiderealLng) {
    var span = 360 / 27; // 13.3333...°
    var lng = ((moonSiderealLng % 360) + 360) % 360;
    var idx = Math.floor(lng / span);
    if (idx >= 27) idx = 26;
    var degInNak = lng - (idx * span);
    var fractionElapsed = degInNak / span;
    return {
      index: idx,
      name: NAKSHATRAS[idx],
      fractionElapsed: fractionElapsed,
      dashaLordIndex: idx % 9
    };
  }

  function computeDashas(moonSiderealLng, birthDate) {
    var nak = getNakshatra(moonSiderealLng);
    var startIdx = nak.dashaLordIndex;

    // Balance of first dasha = remaining portion × total years
    var fractionRemaining = 1 - nak.fractionElapsed;
    var balanceYears = fractionRemaining * DASHA_YEARS[startIdx];

    var dashas = [];
    var curMs = birthDate.getTime();
    var yearMs = 365.25 * 24 * 3600 * 1000;

    for (var i = 0; i < 9; i++) {
      var lordIdx = (startIdx + i) % 9;
      var years = (i === 0) ? balanceYears : DASHA_YEARS[lordIdx];
      var startDate = new Date(curMs);
      curMs += years * yearMs;
      var endDate = new Date(curMs);

      dashas.push({
        lord: DASHA_LORDS[lordIdx],
        lordIndex: lordIdx,
        years: years,
        startDate: startDate,
        endDate: endDate
      });
    }

    return { nakshatra: nak, dashas: dashas };
  }

  function findCurrentPeriod(periods, refDate) {
    var refMs = refDate.getTime();
    for (var i = 0; i < periods.length; i++) {
      if (refMs >= periods[i].startDate.getTime() && refMs < periods[i].endDate.getTime()) {
        return periods[i];
      }
    }
    // If birth is in the future or past all periods, return last
    return periods[periods.length - 1];
  }

  function computeAntardashas(mahadasha) {
    var lordIdx = mahadasha.lordIndex;
    var totalYears = mahadasha.years;
    var antardashas = [];
    var curMs = mahadasha.startDate.getTime();
    var yearMs = 365.25 * 24 * 3600 * 1000;

    // Antardasha starts from the Mahadasha lord, then Vimshottari order
    for (var i = 0; i < 9; i++) {
      var adIdx = (lordIdx + i) % 9;
      var adYears = (totalYears * DASHA_YEARS[adIdx]) / 120;
      var startDate = new Date(curMs);
      curMs += adYears * yearMs;
      var endDate = new Date(curMs);

      antardashas.push({
        lord: DASHA_LORDS[adIdx],
        lordIndex: adIdx,
        years: adYears,
        startDate: startDate,
        endDate: endDate
      });
    }

    return antardashas;
  }

  function getSynopsis(mahaLord, antarLord) {
    var main = MAHA_SYNOPSIS[mahaLord] || '';
    var sub = ANTAR_MODIFIER[antarLord] || '';
    return main + ' ' + sub;
  }

  // ===== Public API =====
  return {
    getNakshatra: getNakshatra,
    computeDashas: computeDashas,
    findCurrentPeriod: findCurrentPeriod,
    computeAntardashas: computeAntardashas,
    getSynopsis: getSynopsis,
    NAKSHATRAS: NAKSHATRAS
  };

})();
