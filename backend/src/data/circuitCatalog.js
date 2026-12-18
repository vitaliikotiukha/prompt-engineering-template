// Circuit-specific sector telemetry & DRS metadata for all F1 calendar venues

export const CIRCUIT_METADATA = {
  albert_park: {
    aliases: ['albert park', 'melbourne'],
    sectors: {
      sector1: {
        lengthKm: 1.79,
        avgSpeedKmh: 236.5,
        keyTurns: 'T1-T2 Chicane, T3 Braking, T4-T5',
      },
      sector2: {
        lengthKm: 1.85,
        avgSpeedKmh: 254.2,
        keyTurns: 'T6-T7 lakeside sweep, T8-T10 High-Speed Esses',
      },
      sector3: {
        lengthKm: 1.64,
        avgSpeedKmh: 212.8,
        keyTurns: 'T11-T12 90° Complex, T13-T14 Final Corners',
      },
    },
    drsZonesCount: 4,
    drsDetails: 'Main Straight, Lakeside Drive (T2-T3), Back Section (T8-T9 & T10-T11)',
  },
  bahrain: {
    aliases: ['bahrain', 'sakhir'],
    sectors: {
      sector1: {
        lengthKm: 1.84,
        avgSpeedKmh: 219.4,
        keyTurns: 'T1 Hairpin, T2-T3 Acceleration, T4 Uphill Right',
      },
      sector2: {
        lengthKm: 1.89,
        avgSpeedKmh: 204.6,
        keyTurns: 'T5-T7 Esses, T8 Hairpin, T9-T10 Lock-up Zone',
      },
      sector3: {
        lengthKm: 1.68,
        avgSpeedKmh: 238.1,
        keyTurns: 'T11 Long Left, T12-T13 Fast Sweep, T14-T15 Final',
      },
    },
    drsZonesCount: 3,
    drsDetails: 'Main Straight (T15-T1), T3-T4 Straight, Back Straight (T10-T11)',
  },
  jeddah: {
    aliases: ['jeddah', 'corniche'],
    sectors: {
      sector1: {
        lengthKm: 2.1,
        avgSpeedKmh: 242.8,
        keyTurns: 'T1-T2 Chicane, T4-T12 High-Speed Street Snake',
      },
      sector2: {
        lengthKm: 2.16,
        avgSpeedKmh: 258.5,
        keyTurns: 'T13 Banked Hairpin, T16-T22 Flat-Out Sweeps',
      },
      sector3: {
        lengthKm: 1.91,
        avgSpeedKmh: 266.1,
        keyTurns: 'T22-T24 Chicane, T27 Final Hairpin onto Corniche',
      },
    },
    drsZonesCount: 3,
    drsDetails: 'Main Straight, T20-T22 Coastal Run, T25-T27 Back Straight',
  },
  suzuka: {
    aliases: ['suzuka'],
    sectors: {
      sector1: {
        lengthKm: 1.97,
        avgSpeedKmh: 231,
        keyTurns: 'T1-T2 First Curve, T3-T7 S-Curves, Dunlop (T7)',
      },
      sector2: {
        lengthKm: 2.03,
        avgSpeedKmh: 224.5,
        keyTurns: 'Degner 1-2 (T8-T9), Hairpin (T11), Spoon Curve (T13-T14)',
      },
      sector3: {
        lengthKm: 1.81,
        avgSpeedKmh: 259.3,
        keyTurns: 'Back Straight, 130R (T15), Casio Triangle Chicane (T16-T18)',
      },
    },
    drsZonesCount: 1,
    drsDetails: 'Main Straight (Detection before T16 Chicane, Activation 100m before Control Line)',
  },
  shanghai: {
    aliases: ['shanghai'],
    sectors: {
      sector1: {
        lengthKm: 1.85,
        avgSpeedKmh: 196.4,
        keyTurns: 'T1-T3 Snail Tightening Spiral, T4-T5',
      },
      sector2: {
        lengthKm: 1.91,
        avgSpeedKmh: 214.8,
        keyTurns: 'T6 Hairpin, T7-T8 High-G Sweepers, T9-T10 Complex',
      },
      sector3: {
        lengthKm: 1.69,
        avgSpeedKmh: 241.7,
        keyTurns: 'T11-T13 Banked Exit, 1.2km Straight, T14 Hairpin, T16',
      },
    },
    drsZonesCount: 2,
    drsDetails: '1.2km Back Straight (T13-T14) & Main Straight (T16-T1)',
  },
  miami: {
    aliases: ['miami'],
    sectors: {
      sector1: {
        lengthKm: 1.84,
        avgSpeedKmh: 228.4,
        keyTurns: 'T1 Braking, T4-T8 High-Speed Sweeping Esses',
      },
      sector2: {
        lengthKm: 1.89,
        avgSpeedKmh: 186.2,
        keyTurns: 'T11 Braking, T12-T16 Tight Overpass Chicane',
      },
      sector3: {
        lengthKm: 1.68,
        avgSpeedKmh: 246.9,
        keyTurns: 'Back Straight into T17 Hairpin, T18-T19 Apex',
      },
    },
    drsZonesCount: 3,
    drsDetails: 'T9-T11 Curved Straight, T16-T17 Back Straight, Main Straight (T19-T1)',
  },
  imola: {
    aliases: ['imola', 'enzo e dino ferrari'],
    sectors: {
      sector1: {
        lengthKm: 1.67,
        avgSpeedKmh: 239.2,
        keyTurns: 'Tamburello Chicane (T2-T4), Villeneuve Chicane (T5-T6)',
      },
      sector2: {
        lengthKm: 1.72,
        avgSpeedKmh: 205.7,
        keyTurns: 'Tosa Hairpin (T7), Piratella (T9), Acque Minerali (T11-T13)',
      },
      sector3: {
        lengthKm: 1.52,
        avgSpeedKmh: 234.8,
        keyTurns: 'Variante Alta (T14-T15), Rivazza 1-2 (T17-T18)',
      },
    },
    drsZonesCount: 1,
    drsDetails: 'Curved Main Straight (Variante Bassa Exit to Tamburello Chicane)',
  },
  monaco: {
    aliases: ['monaco', 'monte carlo', 'monte-carlo'],
    sectors: {
      sector1: {
        lengthKm: 1.13,
        avgSpeedKmh: 184.2,
        keyTurns: 'T1 Sainte Dévote, Beau Rivage, Massenet, Casino',
      },
      sector2: {
        lengthKm: 1.17,
        avgSpeedKmh: 138.6,
        keyTurns: 'Mirabeau, Fairmont Hairpin, Portier, Tunnel, Chicane',
      },
      sector3: {
        lengthKm: 1.04,
        avgSpeedKmh: 162.8,
        keyTurns: 'Tabac, Swimming Pool, La Rascasse, Antony Noghès',
      },
    },
    drsZonesCount: 1,
    drsDetails: 'Main Straight (Detection after T16, Activation 18m after T19)',
  },
  catalunya: {
    aliases: ['catalunya', 'barcelona'],
    sectors: {
      sector1: {
        lengthKm: 1.58,
        avgSpeedKmh: 234.6,
        keyTurns: 'T1-T2 Chicane, T3 Long High-G Right-Hander',
      },
      sector2: {
        lengthKm: 1.63,
        avgSpeedKmh: 215.3,
        keyTurns: 'T4 Repsol, T5 Seat, T7-T8 Climb, T9 Campsa Fast Right',
      },
      sector3: {
        lengthKm: 1.45,
        avgSpeedKmh: 229.8,
        keyTurns: 'T10 La Caixa, T12 Banked Right, T13-T14 Fast Final Sweeps',
      },
    },
    drsZonesCount: 2,
    drsDetails: 'Main Straight (T14-T1) & Back Straight (T9-T10)',
  },
  villeneuve: {
    aliases: ['villeneuve', 'montreal', 'montréal'],
    sectors: {
      sector1: {
        lengthKm: 1.48,
        avgSpeedKmh: 202.5,
        keyTurns: 'T1-T2 Senna Virage, T3-T4 Chicane, T5 Curved Run',
      },
      sector2: {
        lengthKm: 1.53,
        avgSpeedKmh: 218.9,
        keyTurns: 'T6-T7 Chicane, T8-T9 Pont de la Concorde Chicane',
      },
      sector3: {
        lengthKm: 1.35,
        avgSpeedKmh: 244.2,
        keyTurns: 'T10 Epingle Hairpin, Casino Straight, T13-T14 Wall of Champions',
      },
    },
    drsZonesCount: 3,
    drsDetails: 'T7-T8 Straight, Casino Straight (T10-T13), Main Straight (T14-T1)',
  },
  red_bull_ring: {
    aliases: ['red bull ring', 'spielberg'],
    sectors: {
      sector1: {
        lengthKm: 1.47,
        avgSpeedKmh: 252.4,
        keyTurns: 'T1 Niki Lauda Kurve, Steep Climb to T3 Remus Hairpin',
      },
      sector2: {
        lengthKm: 1.51,
        avgSpeedKmh: 226.1,
        keyTurns: 'T4 Rauch Downhill Braking, T6-T7 Double Left Sweepers',
      },
      sector3: {
        lengthKm: 1.34,
        avgSpeedKmh: 247.8,
        keyTurns: 'T8 Fast Right, T9 Rindt, T10 Red Bull Mobile Final Corner',
      },
    },
    drsZonesCount: 3,
    drsDetails: 'Main Straight (T10-T1), Uphill Run (T1-T3), T3-T4 Straight',
  },
  silverstone: {
    aliases: ['silverstone'],
    sectors: {
      sector1: {
        lengthKm: 2,
        avgSpeedKmh: 241.5,
        keyTurns: 'Abbey (T1), Farm (T2), Village & The Loop (T3-T4), Wellington',
      },
      sector2: {
        lengthKm: 2.06,
        avgSpeedKmh: 248.9,
        keyTurns: 'Brooklands & Luffield (T6-T7), Copse (T9), Maggotts-Becketts-Chapel',
      },
      sector3: {
        lengthKm: 1.83,
        avgSpeedKmh: 236.4,
        keyTurns: 'Hangar Straight, Stowe (T15), Vale & Club Chicane (T16-T18)',
      },
    },
    drsZonesCount: 2,
    drsDetails: 'Wellington Straight (T5-T6) & Hangar Straight (T14-T15)',
  },
  hungaroring: {
    aliases: ['hungaroring', 'budapest'],
    sectors: {
      sector1: {
        lengthKm: 1.49,
        avgSpeedKmh: 214.2,
        keyTurns: 'T1 Downhill Hairpin, T2 Long Left, T3-T4 Blind Crest',
      },
      sector2: {
        lengthKm: 1.53,
        avgSpeedKmh: 186.7,
        keyTurns: 'T5 Long Right, T6-T7 Chicane, T8-T11 Flowing Esses',
      },
      sector3: {
        lengthKm: 1.36,
        avgSpeedKmh: 192.5,
        keyTurns: 'T12 90° Right, T13 Tight Hairpin, T14 Long Final Sweep',
      },
    },
    drsZonesCount: 2,
    drsDetails: 'Main Straight (T14-T1) & Short Run T1-T2 (Shared Detection before T14)',
  },
  spa: {
    aliases: ['spa', 'francorchamps'],
    sectors: {
      sector1: {
        lengthKm: 2.38,
        avgSpeedKmh: 256.8,
        keyTurns: 'La Source (T1), Eau Rouge & Raidillon (T2-T4), Kemmel Straight',
      },
      sector2: {
        lengthKm: 2.45,
        avgSpeedKmh: 219.4,
        keyTurns: 'Les Combes (T5-T7), Bruxelles (T8), Pouhon Double-Left (T10-T11)',
      },
      sector3: {
        lengthKm: 2.17,
        avgSpeedKmh: 262.1,
        keyTurns: 'Stavelot (T15), Blanchimont (T17) Flat-Out, Bus Stop Chicane (T18-T19)',
      },
    },
    drsZonesCount: 2,
    drsDetails: 'Kemmel Straight (T4-T5) & Main Straight (T19-T1)',
  },
  zandvoort: {
    aliases: ['zandvoort'],
    sectors: {
      sector1: {
        lengthKm: 1.45,
        avgSpeedKmh: 211.3,
        keyTurns: 'T1 Tarzan Hairpin, T3 Hugenholtz Banked Bowl, T4-T6 Fast Run',
      },
      sector2: {
        lengthKm: 1.49,
        avgSpeedKmh: 223.8,
        keyTurns: 'T7 Scheivlak Crest, T8-T9 Masters, T10 Tight Right',
      },
      sector3: {
        lengthKm: 1.32,
        avgSpeedKmh: 234.5,
        keyTurns: 'T11-T12 Hans Ernst Chicane, T13 Kumho, T14 18° Banked Final',
      },
    },
    drsZonesCount: 2,
    drsDetails: 'Arie Luyendyk Banked T14 through Main Straight & T10-T11 Run',
  },
  monza: {
    aliases: ['monza'],
    sectors: {
      sector1: {
        lengthKm: 1.97,
        avgSpeedKmh: 264.5,
        keyTurns: 'Variante del Rettifilo (T1-T2), Curva Grande (T3)',
      },
      sector2: {
        lengthKm: 2.03,
        avgSpeedKmh: 249.2,
        keyTurns: 'Variante della Roggia (T4-T5), Lesmo 1 & Lesmo 2 (T6-T7)',
      },
      sector3: {
        lengthKm: 1.79,
        avgSpeedKmh: 274.8,
        keyTurns: 'Variante Ascari (T8-T10), Back Straight, Curva Parabolica / Alboreto (T11)',
      },
    },
    drsZonesCount: 2,
    drsDetails: 'Main Straight (T11-T1) & Serraglio Straight (T7-T8)',
  },
  madring: {
    aliases: ['madring', 'madrid', 'ifema'],
    sectors: {
      sector1: {
        lengthKm: 1.86,
        avgSpeedKmh: 222.4,
        keyTurns: 'T1 Braking Zone, IFEMA Exhibition Esses, Highway Entry',
      },
      sector2: {
        lengthKm: 1.92,
        avgSpeedKmh: 238.9,
        keyTurns: 'High-Speed Sweeps, La Monumental Banked Corner',
      },
      sector3: {
        lengthKm: 1.69,
        avgSpeedKmh: 214.6,
        keyTurns: 'Valdebebas Technical Section, Final Chicane onto Main Straight',
      },
    },
    drsZonesCount: 2,
    drsDetails: 'Main IFEMA Straight & Highway Underpass Straight',
  },
  baku: {
    aliases: ['baku'],
    sectors: {
      sector1: {
        lengthKm: 2.04,
        avgSpeedKmh: 228.6,
        keyTurns: 'T1-T4 90° Street Grid Corners with Two Long Straights',
      },
      sector2: {
        lengthKm: 2.1,
        avgSpeedKmh: 174.3,
        keyTurns: 'T5-T6 Chicane, T8-T12 Ultra-Narrow Old City Castle Section',
      },
      sector3: {
        lengthKm: 1.86,
        avgSpeedKmh: 268.4,
        keyTurns: 'T15 Downhill Braking, T16 Exit, T17-T20 Flat-Out Blast',
      },
    },
    drsZonesCount: 2,
    drsDetails: '2.2km Neftchilar Main Straight (T20-T1) & Parallel Straight (T2-T3)',
  },
  sepang: {
    aliases: ['sepang', 'kuala lumpur'],
    sectors: {
      sector1: {
        lengthKm: 1.88,
        avgSpeedKmh: 224.7,
        keyTurns: 'T1-T2 Tight Switchback, T3 Flat Sweep, T4 90° Right',
      },
      sector2: {
        lengthKm: 1.94,
        avgSpeedKmh: 218.5,
        keyTurns: 'T5-T6 Fast High-G S-Bend, T7-T8 Double Right, T9 Hairpin',
      },
      sector3: {
        lengthKm: 1.72,
        avgSpeedKmh: 236.2,
        keyTurns: 'T12-T14 Tightening Braking, Back Straight, T15 Final Hairpin',
      },
    },
    drsZonesCount: 2,
    drsDetails: 'Back Straight (T14-T15) & Main Pit Straight (T15-T1)',
  },
  marina_bay: {
    aliases: ['marina bay', 'singapore'],
    sectors: {
      sector1: {
        lengthKm: 1.68,
        avgSpeedKmh: 201.4,
        keyTurns: 'T1-T3 Sheares Complex, T5 Exit onto Raffles Boulevard',
      },
      sector2: {
        lengthKm: 1.72,
        avgSpeedKmh: 188.6,
        keyTurns: 'T7 Memorial, Padang, T10 Singapore Sling, Anderson Bridge (T13)',
      },
      sector3: {
        lengthKm: 1.53,
        avgSpeedKmh: 214.9,
        keyTurns: 'T14 Esplanade, Waterfront Straight, T16-T19 Final Sweeps',
      },
    },
    drsZonesCount: 4,
    drsDetails:
      'Pit Straight, Raffles Blvd (T5-T7), Esplanade Drive (T13-T14), Waterfront (T14-T16)',
  },
  americas: {
    aliases: ['americas', 'austin', 'cota'],
    sectors: {
      sector1: {
        lengthKm: 1.87,
        avgSpeedKmh: 229.8,
        keyTurns: 'T1 Steep Uphill Hairpin, T3-T9 High-Speed Maggotts-Style Esses',
      },
      sector2: {
        lengthKm: 1.93,
        avgSpeedKmh: 234.2,
        keyTurns: 'T11 Hairpin, 1km Back Straight into T12 Heavy Braking',
      },
      sector3: {
        lengthKm: 1.71,
        avgSpeedKmh: 191.5,
        keyTurns: 'T13-T15 Stadium Complex, T16-T18 Triple-Apex Right, T19-T20',
      },
    },
    drsZonesCount: 2,
    drsDetails: '1.0km Back Straight (T11-T12) & Main Straight (T20-T1)',
  },
  rodriguez: {
    aliases: ['rodriguez', 'rodríguez', 'mexico'],
    sectors: {
      sector1: {
        lengthKm: 1.46,
        avgSpeedKmh: 249.6,
        keyTurns: '1.2km Altitude Straight, T1-T3 Tight Chicane',
      },
      sector2: {
        lengthKm: 1.51,
        avgSpeedKmh: 216.4,
        keyTurns: 'T4-T6 Slow Complex, T7-T11 High-Speed Esses',
      },
      sector3: {
        lengthKm: 1.33,
        avgSpeedKmh: 178.9,
        keyTurns: 'Foro Sol Baseball Stadium (T12-T15), Peraltada Exit (T16-T17)',
      },
    },
    drsZonesCount: 3,
    drsDetails: '1.2km Main Straight (T17-T1), Back Run (T3-T4) & T11-T12 Detection',
  },
  interlagos: {
    aliases: ['interlagos', 'jose carlos pace', 'josé carlos pace', 'sao paulo'],
    sectors: {
      sector1: {
        lengthKm: 1.47,
        avgSpeedKmh: 236.1,
        keyTurns: 'Senna S (T1-T2), Curva do Sol (T3), Reta Oposta',
      },
      sector2: {
        lengthKm: 1.51,
        avgSpeedKmh: 192.4,
        keyTurns: 'Descida do Lago (T4), Ferradura (T6-T7), Pinheirinho, Bico de Pato',
      },
      sector3: {
        lengthKm: 1.33,
        avgSpeedKmh: 248.7,
        keyTurns: 'Mergulho (T11), Junção (T12), Subida dos Boxes Uphill Blast',
      },
    },
    drsZonesCount: 2,
    drsDetails: 'Reta Oposta (T3-T4) & Uphill Main Straight (T12-T1)',
  },
  vegas: {
    aliases: ['vegas', 'las vegas'],
    sectors: {
      sector1: {
        lengthKm: 2.11,
        avgSpeedKmh: 226.4,
        keyTurns: 'T1 Hairpin, T3-T4 Sweep onto Koval Lane Straight',
      },
      sector2: {
        lengthKm: 2.17,
        avgSpeedKmh: 204.8,
        keyTurns: 'T5 90° Right, T7-T9 Sphere Chicane, T12 onto The Strip',
      },
      sector3: {
        lengthKm: 1.92,
        avgSpeedKmh: 278.5,
        keyTurns: '1.9km Flat-Out Strip, T14-T16 Chicane, T17 Fast Final Left',
      },
    },
    drsZonesCount: 2,
    drsDetails: '1.9km Las Vegas Strip (T13-T14) & Main Pit Straight (T17-T1)',
  },
  losail: {
    aliases: ['losail', 'lusail', 'qatar'],
    sectors: {
      sector1: {
        lengthKm: 1.83,
        avgSpeedKmh: 232.4,
        keyTurns: 'T1 Braking Zone, T2-T3 Flowing Complex, T4-T5 90° Rights',
      },
      sector2: {
        lengthKm: 1.88,
        avgSpeedKmh: 218.7,
        keyTurns: 'T6 Tight Hairpin, T7-T10 Sweeping Medium-Speed Esses',
      },
      sector3: {
        lengthKm: 1.67,
        avgSpeedKmh: 248.1,
        keyTurns: 'T12-T14 High-G Triple Right, T15 Fast Left, T16 Exit',
      },
    },
    drsZonesCount: 1,
    drsDetails: '1.06km Main Straight (Detection before T16, Activation 305m after T16)',
  },
  yas_marina: {
    aliases: ['yas marina', 'abu dhabi'],
    sectors: {
      sector1: {
        lengthKm: 1.8,
        avgSpeedKmh: 228.3,
        keyTurns: 'T1 Medium Left, T2-T4 High-Speed Sweeps to T5 Hairpin',
      },
      sector2: {
        lengthKm: 1.85,
        avgSpeedKmh: 254.6,
        keyTurns: 'T5 Hairpin, 1.2km Straight, T6-T7 Chicane, Back Straight to T9',
      },
      sector3: {
        lengthKm: 1.63,
        avgSpeedKmh: 196.8,
        keyTurns: 'T9 Banked Marsa Corner, W Hotel Underpass (T12-T14), T16 Final',
      },
    },
    drsZonesCount: 2,
    drsDetails: '1.2km North Hairpin Straight (T5-T6) & West Straight (T8-T9)',
  },
};

/**
 * @param {string} [circuitId]
 * @param {string} [circuitName]
 */
export function getCircuitMetadata(circuitId, circuitName) {
  if (circuitId && Object.prototype.hasOwnProperty.call(CIRCUIT_METADATA, circuitId)) {
    return CIRCUIT_METADATA[/** @type {keyof typeof CIRCUIT_METADATA} */ (circuitId)];
  }
  const haystack = `${circuitId ?? ''} ${circuitName ?? ''}`.toLowerCase();
  for (const entry of Object.values(CIRCUIT_METADATA)) {
    if (entry.aliases.some((alias) => haystack.includes(alias))) {
      return entry;
    }
  }
  return CIRCUIT_METADATA.losail;
}
