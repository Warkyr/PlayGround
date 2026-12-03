// audio/tracks.js — note helpers and the chiptune song book
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const CHORDS = {
  maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6],
  maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], sus4: [0, 5, 7], aug: [0, 4, 8],
};
const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

const TRACKS = {
  title: {
    bpm: 64, prog: [['A', 'min'], ['F', 'maj'], ['C', 'maj'], ['G', 'maj']],
    arp: [0, 1, 2, 1, 0, 2, 3, 2], arpOct: 12, pad: true, bassOct: -12,
    lead: [0, null, 4, null, 7, null, 4, null, 0, null, 4, null, 2, null, 0, null],
    leadType: 'triangle', drums: false, gain: 0.9,
  },
  village: {
    bpm: 100, prog: [['C', 'maj'], ['G', 'maj'], ['A', 'min'], ['F', 'maj']],
    arp: [0, 1, 2, 3, 2, 1, 2, 1], arpOct: 12, pad: true,
    lead: [4, null, 7, 9, null, 7, 4, null, 2, null, 4, 7, null, 4, 2, null],
    leadType: 'square', drums: 'light', gain: 0.75,
  },
  field: {
    bpm: 116, prog: [['D', 'min'], ['B', 'maj'], ['F', 'maj'], ['C', 'maj']],
    arp: [0, 2, 1, 3, 2, 1, 3, 1], arpOct: 12, pad: true,
    lead: [0, 2, 4, null, 7, 4, 2, null, 0, 4, 7, 9, 7, 4, 2, null],
    leadType: 'square', drums: 'light', gain: 0.75,
  },
  home: {
    bpm: 76, prog: [['F', 'maj'], ['D', 'min'], ['B', 'maj'], ['C', 'maj']],
    arp: [0, 1, 2, 3, 2, 1, 2, 1], arpOct: 12, pad: true, arpType: 'sine',
    lead: [4, null, 7, null, 5, null, 4, null, 2, null, 4, null, 0, null, 2, null],
    leadType: 'triangle', drums: false, gain: 0.62,
  },
  smithy: {
    bpm: 104, prog: [['G', 'maj'], ['C', 'maj'], ['E', 'min'], ['D', 'maj']],
    arp: [0, 2, 1, 3, 2, 1, 3, 2], arpOct: 12, pad: true,
    lead: [7, null, 7, 4, null, 2, 4, null, 7, null, 9, 7, null, 4, 2, null],
    leadType: 'square', drums: 'light', gain: 0.68,
  },
  shop: {
    bpm: 112, prog: [['C', 'maj'], ['A', 'min'], ['F', 'maj'], ['G', 'maj']],
    arp: [0, 1, 2, 3, 3, 2, 1, 0], arpOct: 12, pad: true,
    lead: [4, 7, 9, null, 7, 4, 2, null, 4, 7, 12, null, 9, 7, 4, null],
    leadType: 'triangle', drums: 'light', gain: 0.6,
  },
  forest: {
    bpm: 90, prog: [['D', 'min'], ['F', 'maj'], ['B', 'maj'], ['A', 'min']],
    arp: [0, 2, 1, 3, 1, 2, 3, 2], arpOct: 24, pad: true, arpType: 'sine',
    lead: [0, null, 2, 4, null, 7, null, 4, 2, null, 0, null, -1, null, null, null],
    leadType: 'triangle', drums: false, gain: 0.66,
  },
  temple: {
    bpm: 72, prog: [['C', 'maj'], ['G', 'maj'], ['A', 'min'], ['F', 'maj']],
    arp: [0, 1, 2, 3, 2, 1, 0, 2], arpOct: 12, pad: true, arpType: 'sine',
    lead: [7, null, 9, null, 12, null, 9, 7, null, 4, null, 7, 9, null, 7, null],
    leadType: 'triangle', drums: false, gain: 0.72,
  },
  snow: {
    bpm: 84, prog: [['A', 'min'], ['E', 'min'], ['F', 'maj'], ['C', 'maj']],
    arp: [0, 1, 2, 1, 3, 2, 1, 2], arpOct: 24, pad: true, arpType: 'sine',
    lead: [7, null, null, 4, null, 2, null, null, 0, null, 2, null, 4, null, 7, null],
    leadType: 'triangle', drums: false, gain: 0.8,
  },
  shrine: {
    bpm: 68, prog: [['A', 'min'], ['F', 'maj'], ['D', 'min'], ['E', 'maj']],
    arp: [0, 2, 1, 2, 0, 2, 3, 2], arpOct: 12, pad: true, arpType: 'sine',
    lead: [0, null, 7, null, 4, null, 2, null, 0, null, 4, null, 7, null, 9, null],
    leadType: 'triangle', drums: false, gain: 0.7,
  },
  prison: {
    bpm: 58, prog: [['D', 'min'], ['B', 'maj'], ['G', 'min'], ['A', 'maj']],
    arp: [0, null, 1, null, 2, null, 1, null], arpOct: 12, pad: true, arpType: 'sine',
    lead: null, leadType: 'triangle', drums: false, gain: 0.85, sparse: true,
  },
  night: {
    bpm: 74, prog: [['D', 'min'], ['A', 'min'], ['B', 'maj'], ['A', 'maj']],
    arp: [0, 1, 2, 1, 3, 2, 1, 0], arpOct: 12, pad: true,
    lead: [0, null, 2, null, 3, null, 2, null, 0, null, -1, null, 0, null, null, null],
    leadType: 'triangle', drums: false, gain: 0.7,
  },
  castle: {
    bpm: 92, prog: [['G', 'min'], ['E', 'maj'], ['C', 'min'], ['D', 'maj']],
    arp: [0, 1, 2, 1, 0, 2, 3, 2], arpOct: 12, pad: true,
    lead: [0, null, 3, null, 7, null, 3, null, 0, null, 6, null, 7, null, 3, null],
    leadType: 'square', drums: 'heavy', gain: 0.72,
  },
  battle: {
    bpm: 150, prog: [['E', 'min'], ['C', 'maj'], ['G', 'maj'], ['D', 'maj']],
    arp: [0, 1, 2, 3, 2, 1, 0, 2], arpOct: 12, pad: false,
    lead: [0, 2, 4, 7, 4, 2, 4, null, 0, 2, 4, 7, 9, 7, 4, null],
    leadType: 'square', drums: 'full', gain: 0.72, bassDrive: true,
  },
  boss: {
    bpm: 138, prog: [['C', 'min'], ['A', 'maj'], ['F', 'min'], ['G', 'maj']],
    arp: [0, 2, 1, 2, 0, 3, 2, 1], arpOct: 12, pad: false,
    lead: [0, 0, 6, 7, 6, 0, 3, null, 0, 6, 7, 11, 7, 6, 3, null],
    leadType: 'sawtooth', drums: 'full', gain: 0.68, bassDrive: true,
  },
  victory: {
    bpm: 120, prog: [['C', 'maj'], ['F', 'maj'], ['G', 'maj'], ['C', 'maj']],
    arp: [0, 1, 2, 3, 2, 1, 2, 3], arpOct: 12, pad: true,
    lead: [0, 4, 7, 12, 7, 4, 7, 12, 7, 11, 14, 19, 14, 11, 7, null],
    leadType: 'square', drums: 'light', gain: 0.8, loop: false,
  },
  ending: {
    bpm: 78, prog: [['F', 'maj'], ['C', 'maj'], ['D', 'min'], ['B', 'maj']],
    arp: [0, 1, 2, 3, 2, 1, 0, 1], arpOct: 12, pad: true,
    lead: [0, null, 4, null, 7, null, 4, 2, 0, null, 4, null, 7, 9, 7, null],
    leadType: 'triangle', drums: false, gain: 0.8,
  },
};

export { SEMI, CHORDS, midiToFreq, TRACKS };
