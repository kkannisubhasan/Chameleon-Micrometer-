// Four complete, distinct levels for Pigment Shift – The Chromatic Jungle
// Virtual stage coordinate space: 1200 x 720

export const LEVELS = [
  {
    id: 1,
    name: 'The Jungle Introduction',
    subtitle: 'Calibrate your first micrometer bridge',
    difficulty: 'Easy',
    timeLimit: 120,
    ambientDangerRate: 0.85, // % per second
    moveDangerMultiplier: 2.2,
    safeShiftsLimit: null,
    tutorial: [
      '1. Drag Dial 1 (or press A / D) to tilt the emerald bridge down toward the glowing Cyan Port.',
      '2. Avoid tilting up into the top Cyan (+) rail — identical nodes short-circuit!',
      '3. Press SPACE (or click Release Marbles) to roll the marble home.'
    ],
    dials: [
      {
        id: 'd1',
        label: 'DIAL 1',
        x: 235,
        y: 545,
        radius: 56,
        minVal: -1,
        maxVal: 1,
        initialVal: -0.58,
        accentColor: '#00f5d4',
        guideZones: [{ min: 0.14, max: 0.36, label: 'CALIBRATED' }]
      }
    ],
    bridges: [
      {
        id: 'b1',
        dialId: 'd1',
        type: 'rotate',
        x: 485,
        y: 282,
        length: 270,
        halfThick: 9,
        baseAngle: 0.05,
        angleRange: 0.85,
        ratio: 1,
        color: '#00f5d4',
        nodes: [{ pos: 0.92, charge: 'cyan', touchRadius: 34 }]
      }
    ],
    rails: [
      {
        id: 'r1_top',
        x1: 585,
        y1: 185,
        x2: 755,
        y2: 185,
        color: '#38bdf8',
        label: 'UPPER RAIL (+)',
        nodes: [{ x: 625, y: 185, charge: 'cyan' }]
      },
      {
        id: 'r1_low',
        x1: 585,
        y1: 348,
        x2: 765,
        y2: 348,
        color: '#ffb703',
        label: 'SOLAR RAIL (▲)',
        nodes: [{ x: 725, y: 348, charge: 'amber' }]
      }
    ],
    platforms: [
      // Starter ramp
      { x1: 95, y1: 165, x2: 345, y2: 240, halfThick: 10 },
      // Left wall stop
      { x1: 95, y1: 100, x2: 95, y2: 170, halfThick: 10 },
      // Destination platform
      { x1: 620, y1: 315, x2: 915, y2: 344, halfThick: 10 },
      // Right backstop
      { x1: 922, y1: 255, x2: 922, y2: 350, halfThick: 10 }
    ],
    obstacles: [],
    marbles: [
      { id: 'm1', x: 145, y: 140, vx: 30, vy: 0, charge: 'cyan', targetGoalId: 'g1' }
    ],
    goals: [
      { id: 'g1', x: 882, y: 312, r: 28, charge: 'cyan', label: 'CYAN PORT' }
    ],
    predators: [
      { id: 'p1', x: 520, y: 95, scale: 0.9, mode: 'ambient' },
      { id: 'p2', x: 965, y: 145, scale: 1.0, mode: 'ambient' }
    ]
  },

  {
    id: 2,
    name: 'The Dual-Target Challenge',
    subtitle: 'Split lanes, shifting bridges & dual destinations',
    difficulty: 'Medium',
    timeLimit: 105,
    ambientDangerRate: 1.25,
    moveDangerMultiplier: 3.4,
    safeShiftsLimit: null,
    tutorial: [
      '1. One micrometer drives BOTH split-lane bridges in opposite directions!',
      '2. Align +18° first to route Cyan (+) to the upper port, then swiftly rotate to -20° to catch Amber (▲) on the lower bridge.',
      '3. Watch out: over-rotating shorts the Amber conflict rail!'
    ],
    dials: [
      {
        id: 'd1',
        label: 'DUAL DIAL',
        x: 205,
        y: 595,
        radius: 56,
        minVal: -1,
        maxVal: 1,
        initialVal: 0.0,
        accentColor: '#ffb703',
        guideZones: [
          { min: 0.30, max: 0.50, label: 'UPPER' },
          { min: -0.55, max: -0.35, label: 'LOWER' }
        ]
      }
    ],
    bridges: [
      {
        id: 'b2_up',
        dialId: 'd1',
        type: 'rotate',
        x: 470,
        y: 252,
        length: 275,
        halfThick: 9,
        baseAngle: 0.05,
        angleRange: 0.55,
        ratio: 1,
        oscAmp: 0.04,
        oscFreq: 1.5,
        color: '#00f5d4',
        nodes: [{ pos: 0.92, charge: 'cyan', touchRadius: 32 }]
      },
      {
        id: 'b2_low',
        dialId: 'd1',
        type: 'rotate',
        x: 485,
        y: 495,
        length: 270,
        halfThick: 9,
        baseAngle: 0.02,
        angleRange: 0.55,
        ratio: -1,
        oscAmp: 0.035,
        oscFreq: 1.7,
        oscPhase: 1.2,
        color: '#ffb703',
        nodes: [{ pos: 0.92, charge: 'amber', touchRadius: 32 }]
      }
    ],
    rails: [
      {
        id: 'r2_top_bad',
        x1: 545,
        y1: 175,
        x2: 720,
        y2: 175,
        color: '#38bdf8',
        label: 'VOLT RAIL (+)',
        nodes: [{ x: 595, y: 175, charge: 'cyan' }]
      },
      {
        id: 'r2_up_good',
        x1: 575,
        y1: 298,
        x2: 745,
        y2: 298,
        color: '#ffb703',
        label: 'UPPER JUNCTION',
        nodes: [{ x: 705, y: 298, charge: 'amber' }]
      },
      {
        id: 'r2_mid_bad',
        x1: 565,
        y1: 432,
        x2: 735,
        y2: 432,
        color: '#ffb703',
        label: 'SOLAR RAIL (▲)',
        nodes: [{ x: 615, y: 432, charge: 'amber' }]
      },
      {
        id: 'r2_low_good',
        x1: 585,
        y1: 556,
        x2: 750,
        y2: 556,
        color: '#ff3d9a',
        label: 'PLASMA RAIL (◆)',
        nodes: [{ x: 715, y: 556, charge: 'magenta' }]
      }
    ],
    platforms: [
      // Upper Cyan ramp
      { x1: 75, y1: 140, x2: 325, y2: 210, halfThick: 9 },
      { x1: 75, y1: 90, x2: 75, y2: 145, halfThick: 9 },
      // Upper Cyan catcher
      { x1: 602, y1: 292, x2: 955, y2: 330, halfThick: 9 },
      { x1: 965, y1: 255, x2: 965, y2: 338, halfThick: 9 },

      // Lower Amber S-curve ramp (natural ~3s stagger)
      { x1: 75, y1: 275, x2: 305, y2: 332, halfThick: 9 },
      { x1: 325, y1: 368, x2: 110, y2: 410, halfThick: 9 },
      { x1: 88, y1: 350, x2: 88, y2: 455, halfThick: 9 },
      { x1: 95, y1: 445, x2: 345, y2: 472, halfThick: 9 },

      // Lower Amber catcher
      { x1: 612, y1: 534, x2: 955, y2: 572, halfThick: 9 },
      { x1: 965, y1: 495, x2: 965, y2: 580, halfThick: 9 }
    ],
    obstacles: [],
    marbles: [
      { id: 'm1', x: 115, y: 118, vx: 35, vy: 0, charge: 'cyan', targetGoalId: 'g2_cyan' },
      { id: 'm2', x: 115, y: 252, vx: 22, vy: 0, charge: 'amber', targetGoalId: 'g2_amber' }
    ],
    goals: [
      { id: 'g2_cyan', x: 925, y: 298, r: 27, charge: 'cyan', label: 'CYAN' },
      { id: 'g2_amber', x: 925, y: 542, r: 27, charge: 'amber', label: 'AMBER' }
    ],
    predators: [
      { id: 'p2_1', x: 515, y: 85, scale: 0.95, mode: 'cyclic', cyclePeriod: 8.0, activeRatio: 0.35, phaseOffset: 1.0 },
      { id: 'p2_2', x: 1055, y: 420, scale: 1.05, mode: 'ambient' }
    ]
  },

  {
    id: 3,
    name: 'The Camouflage Trap',
    subtitle: 'Dual micrometers, moving vine pods & watching eyes',
    difficulty: 'Medium-Hard',
    timeLimit: 110,
    ambientDangerRate: 1.45,
    moveDangerMultiplier: 4.5,
    safeShiftsLimit: 10,
    tutorial: [
      '1. Switch between Dial A & Dial B using Arrow Left/Right, Tab, or clicking a dial.',
      '2. Time your shifts when cyclic Predator Eyes are DORMANT — you only have 10 Safe Shifts!',
      '3. Dodge moving camouflage vine pods across the central network.'
    ],
    dials: [
      {
        id: 'dA',
        label: 'DIAL A',
        x: 225,
        y: 605,
        radius: 52,
        minVal: -1,
        maxVal: 1,
        initialVal: -0.65,
        accentColor: '#00f5d4',
        guideZones: [
          { min: 0.25, max: 0.45, label: 'TOP' },
          { min: -0.22, max: 0.02, label: 'MID' }
        ]
      },
      {
        id: 'dB',
        label: 'DIAL B',
        x: 785,
        y: 605,
        radius: 52,
        minVal: -1,
        maxVal: 1,
        initialVal: 0.0,
        accentColor: '#ff3d9a',
        guideZones: [
          { min: 0.34, max: 0.54, label: 'CYAN' },
          { min: -0.54, max: -0.34, label: 'MAG' }
        ]
      }
    ],
    bridges: [
      {
        id: 'b3_1',
        dialId: 'dA',
        type: 'rotate',
        x: 375,
        y: 229,
        length: 230,
        halfThick: 9,
        baseAngle: 0.06,
        angleRange: 0.56,
        ratio: 1,
        color: '#00f5d4',
        nodes: [{ pos: 0.92, charge: 'cyan', touchRadius: 30 }]
      },
      {
        id: 'b3_2',
        dialId: 'dA',
        type: 'slide',
        x: 375,
        y: 454,
        length: 225,
        halfThick: 9,
        baseAngle: 0.09,
        slideX: 0,
        slideY: 65,
        ratio: 1,
        color: '#ff3d9a',
        nodes: [{ pos: 0.92, charge: 'magenta', touchRadius: 30 }]
      },
      {
        id: 'b3_3',
        dialId: 'dB',
        type: 'rotate',
        x: 790,
        y: 330,
        length: 240,
        halfThick: 9,
        baseAngle: 0.05,
        angleRange: 0.52,
        ratio: 1,
        color: '#00f5d4',
        nodes: [{ pos: 0.92, charge: 'cyan', touchRadius: 30 }]
      },
      {
        id: 'b3_4',
        dialId: 'dB',
        type: 'rotate',
        x: 790,
        y: 514,
        length: 240,
        halfThick: 9,
        baseAngle: 0.04,
        angleRange: 0.52,
        ratio: -1,
        color: '#ff3d9a',
        nodes: [{ pos: 0.92, charge: 'magenta', touchRadius: 30 }]
      }
    ],
    rails: [
      {
        id: 'r3_top_bad',
        x1: 435,
        y1: 172,
        x2: 605,
        y2: 172,
        color: '#38bdf8',
        label: 'UPPER VOLT (+)',
        nodes: [{ x: 485, y: 172, charge: 'cyan' }]
      },
      {
        id: 'r3_center_shared',
        x1: 810,
        y1: 432,
        x2: 965,
        y2: 432,
        color: '#ff3d9a',
        label: 'SHARED PLASMA (◆)',
        nodes: [{ x: 915, y: 432, charge: 'magenta' }]
      },
      {
        id: 'r3_low_good',
        x1: 810,
        y1: 584,
        x2: 965,
        y2: 584,
        color: '#ffb703',
        label: 'SOLAR ANCHOR (▲)',
        nodes: [{ x: 920, y: 584, charge: 'amber' }]
      }
    ],
    platforms: [
      // Left Tier 1 (Cyan)
      { x1: 65, y1: 145, x2: 260, y2: 196, halfThick: 9 },
      { x1: 65, y1: 95, x2: 65, y2: 150, halfThick: 9 },
      // Mid-Upper Platform
      { x1: 488, y1: 260, x2: 672, y2: 292, halfThick: 9 },
      // Right-Upper Catcher
      { x1: 910, y1: 365, x2: 1095, y2: 392, halfThick: 9 },
      { x1: 1105, y1: 315, x2: 1105, y2: 400, halfThick: 9 },

      // Left Tier 2 (Magenta)
      { x1: 65, y1: 388, x2: 260, y2: 434, halfThick: 9 },
      { x1: 65, y1: 335, x2: 65, y2: 395, halfThick: 9 },
      // Mid-Lower Platform
      { x1: 488, y1: 460, x2: 672, y2: 478, halfThick: 9 },
      // Right-Lower Catcher
      { x1: 910, y1: 548, x2: 1095, y2: 574, halfThick: 9 },
      { x1: 1105, y1: 495, x2: 1105, y2: 582, halfThick: 9 }
    ],
    obstacles: [
      {
        id: 'obs3_1',
        x: 585,
        y: 202,
        r: 16,
        axis: 'y',
        amp: 36,
        freq: 2.1,
        phase: 0
      },
      {
        id: 'obs3_2',
        x: 985,
        y: 488,
        r: 16,
        axis: 'y',
        amp: 36,
        freq: 2.3,
        phase: 1.5
      }
    ],
    marbles: [
      { id: 'm3_1', x: 105, y: 120, vx: 38, vy: 0, charge: 'cyan', targetGoalId: 'g3_cyan' },
      { id: 'm3_2', x: 105, y: 362, vx: 34, vy: 0, charge: 'magenta', targetGoalId: 'g3_mag' }
    ],
    goals: [
      { id: 'g3_cyan', x: 1068, y: 362, r: 26, charge: 'cyan', label: 'CYAN' },
      { id: 'g3_mag', x: 1068, y: 544, r: 26, charge: 'magenta', label: 'PLASMA' }
    ],
    predators: [
      {
        id: 'p3_1',
        x: 495,
        y: 82,
        scale: 1.05,
        mode: 'cyclic',
        cyclePeriod: 6.4,
        activeRatio: 0.38,
        phaseOffset: 0.4,
        hasGazeCone: true,
        gazeAngle: 1.55,
        gazeSweep: 0.32,
        gazeFov: 0.28,
        gazeRange: 250
      },
      {
        id: 'p3_2',
        x: 1020,
        y: 155,
        scale: 1.0,
        mode: 'cyclic',
        cyclePeriod: 7.0,
        activeRatio: 0.36,
        phaseOffset: 3.1,
        hasGazeCone: true,
        gazeAngle: 1.85,
        gazeSweep: 0.28,
        gazeFov: 0.26,
        gazeRange: 240
      }
    ]
  },

  {
    id: 4,
    name: 'The Chromatic Jungle Master',
    subtitle: 'Three micrometers, six bridges & four pigment charges',
    difficulty: 'Hard',
    timeLimit: 125,
    ambientDangerRate: 1.65,
    moveDangerMultiplier: 5.2,
    safeShiftsLimit: 14,
    tutorial: [
      '1. Master all 3 micrometers (DIAL A, B, C) to guide Cyan (+), Amber (▲), and Violet (★) to their final ports.',
      '2. Shared Center Rail carries Plasma (◆) — never force identical charges onto the same rail across dials.',
      '3. Beware the sweeping Predator Gaze Cones and fast vine pods!'
    ],
    dials: [
      {
        id: 'dA',
        label: 'DIAL A',
        x: 175,
        y: 625,
        radius: 48,
        minVal: -1,
        maxVal: 1,
        initialVal: -0.65,
        accentColor: '#00f5d4',
        guideZones: [
          { min: 0.32, max: 0.50, label: 'T1' },
          { min: -0.50, max: -0.32, label: 'T3' }
        ]
      },
      {
        id: 'dB',
        label: 'DIAL B',
        x: 565,
        y: 625,
        radius: 48,
        minVal: -1,
        maxVal: 1,
        initialVal: 0.0,
        accentColor: '#ffb703',
        guideZones: [
          { min: 0.30, max: 0.48, label: 'MID' },
          { min: -0.48, max: -0.30, label: 'TOP' }
        ]
      },
      {
        id: 'dC',
        label: 'DIAL C',
        x: 945,
        y: 625,
        radius: 48,
        minVal: -1,
        maxVal: 1,
        initialVal: -0.05,
        accentColor: '#a855f7',
        guideZones: [
          { min: 0.30, max: 0.48, label: 'AMB' },
          { min: -0.52, max: -0.34, label: 'VIO' }
        ]
      }
    ],
    bridges: [
      // Dial A pair
      {
        id: 'b4_1',
        dialId: 'dA',
        type: 'rotate',
        x: 325,
        y: 174,
        length: 215,
        halfThick: 8,
        baseAngle: 0.05,
        angleRange: 0.52,
        ratio: 1,
        color: '#00f5d4',
        nodes: [{ pos: 0.92, charge: 'cyan', touchRadius: 28 }]
      },
      {
        id: 'b4_2',
        dialId: 'dA',
        type: 'rotate',
        x: 325,
        y: 494,
        length: 215,
        halfThick: 8,
        baseAngle: 0.04,
        angleRange: 0.52,
        ratio: -1,
        color: '#a855f7',
        nodes: [{ pos: 0.92, charge: 'violet', touchRadius: 28 }]
      },
      // Dial B pair
      {
        id: 'b4_3',
        dialId: 'dB',
        type: 'rotate',
        x: 325,
        y: 334,
        length: 215,
        halfThick: 8,
        baseAngle: 0.05,
        angleRange: 0.52,
        ratio: 1,
        color: '#ffb703',
        nodes: [{ pos: 0.92, charge: 'amber', touchRadius: 28 }]
      },
      {
        id: 'b4_4',
        dialId: 'dB',
        type: 'rotate',
        x: 730,
        y: 256,
        length: 220,
        halfThick: 8,
        baseAngle: 0.05,
        angleRange: 0.52,
        ratio: -1,
        oscAmp: 0.03,
        oscFreq: 1.6,
        color: '#00f5d4',
        nodes: [{ pos: 0.92, charge: 'cyan', touchRadius: 30 }]
      },
      // Dial C pair
      {
        id: 'b4_5',
        dialId: 'dC',
        type: 'rotate',
        x: 730,
        y: 416,
        length: 220,
        halfThick: 8,
        baseAngle: 0.05,
        angleRange: 0.52,
        ratio: 1,
        oscAmp: 0.03,
        oscFreq: 1.8,
        oscPhase: 1.1,
        color: '#ffb703',
        nodes: [{ pos: 0.92, charge: 'amber', touchRadius: 30 }]
      },
      {
        id: 'b4_6',
        dialId: 'dC',
        type: 'rotate',
        x: 730,
        y: 570,
        length: 220,
        halfThick: 8,
        baseAngle: 0.02,
        angleRange: 0.48,
        ratio: -1,
        color: '#a855f7',
        nodes: [{ pos: 0.92, charge: 'violet', touchRadius: 30 }]
      }
    ],
    rails: [
      {
        id: 'r4_top_bad',
        x1: 375,
        y1: 122,
        x2: 525,
        y2: 122,
        color: '#38bdf8',
        label: 'CANOPY VOLT (+)',
        nodes: [{ x: 420, y: 122, charge: 'cyan' }]
      },
      {
        id: 'r4_center_conflict',
        x1: 745,
        y1: 350,
        x2: 905,
        y2: 350,
        color: '#ff3d9a',
        label: 'NEXUS SOLAR (▲)',
        nodes: [{ x: 840, y: 350, charge: 'amber' }]
      },
      {
        id: 'r4_low_conflict',
        x1: 745,
        y1: 492,
        x2: 905,
        y2: 492,
        color: '#a855f7',
        label: 'VOID RAIL (★)',
        nodes: [{ x: 840, y: 492, charge: 'violet' }]
      }
    ],
    platforms: [
      // Tier 1 (Cyan)
      { x1: 55, y1: 105, x2: 215, y2: 142, halfThick: 8 },
      { x1: 55, y1: 60, x2: 55, y2: 112, halfThick: 8 },
      { x1: 435, y1: 204, x2: 618, y2: 224, halfThick: 8 },
      { x1: 842, y1: 286, x2: 1085, y2: 312, halfThick: 8 },
      { x1: 1095, y1: 238, x2: 1095, y2: 318, halfThick: 8 },

      // Tier 2 (Amber)
      { x1: 55, y1: 265, x2: 215, y2: 302, halfThick: 8 },
      { x1: 55, y1: 220, x2: 55, y2: 272, halfThick: 8 },
      { x1: 435, y1: 364, x2: 618, y2: 384, halfThick: 8 },
      { x1: 842, y1: 446, x2: 1085, y2: 472, halfThick: 8 },
      { x1: 1095, y1: 398, x2: 1095, y2: 478, halfThick: 8 },

      // Tier 3 (Violet)
      { x1: 55, y1: 425, x2: 215, y2: 462, halfThick: 8 },
      { x1: 55, y1: 380, x2: 55, y2: 432, halfThick: 8 },
      { x1: 435, y1: 524, x2: 618, y2: 542, halfThick: 8 },
      { x1: 842, y1: 596, x2: 1085, y2: 616, halfThick: 8 },
      { x1: 1095, y1: 548, x2: 1095, y2: 624, halfThick: 8 }
    ],
    obstacles: [
      { id: 'obs4_1', x: 525, y: 146, r: 15, axis: 'y', amp: 32, freq: 2.3, phase: 0 },
      { id: 'obs4_2', x: 525, y: 306, r: 15, axis: 'y', amp: 32, freq: 2.5, phase: 2.0 },
      { id: 'obs4_3', x: 965, y: 392, r: 16, axis: 'y', amp: 34, freq: 2.4, phase: 0.9 }
    ],
    marbles: [
      { id: 'm4_1', x: 88, y: 84, vx: 38, vy: 0, charge: 'cyan', targetGoalId: 'g4_cyan' },
      { id: 'm4_2', x: 88, y: 244, vx: 32, vy: 0, charge: 'amber', targetGoalId: 'g4_amber' },
      { id: 'm4_3', x: 88, y: 404, vx: 28, vy: 0, charge: 'violet', targetGoalId: 'g4_violet' }
    ],
    goals: [
      { id: 'g4_cyan', x: 1058, y: 284, r: 24, charge: 'cyan', label: 'CYAN' },
      { id: 'g4_amber', x: 1058, y: 444, r: 24, charge: 'amber', label: 'AMBER' },
      { id: 'g4_violet', x: 1058, y: 588, r: 24, charge: 'violet', label: 'VOID' }
    ],
    predators: [
      {
        id: 'p4_1',
        x: 410,
        y: 62,
        scale: 1.0,
        mode: 'cyclic',
        cyclePeriod: 5.5,
        activeRatio: 0.42,
        phaseOffset: 0.2,
        hasGazeCone: true,
        gazeAngle: 1.55,
        gazeSweep: 0.36,
        gazeFov: 0.26,
        gazeRange: 235
      },
      {
        id: 'p4_2',
        x: 780,
        y: 92,
        scale: 1.05,
        mode: 'cyclic',
        cyclePeriod: 6.2,
        activeRatio: 0.40,
        phaseOffset: 2.4,
        hasGazeCone: true,
        gazeAngle: 1.6,
        gazeSweep: 0.35,
        gazeFov: 0.26,
        gazeRange: 250
      },
      {
        id: 'p4_3',
        x: 1125,
        y: 120,
        scale: 0.95,
        mode: 'ambient'
      }
    ]
  }
];
