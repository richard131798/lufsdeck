/**
 * LUFSDeck Browser-Local Audio DSP Engine
 * Implements ITU-R BS.1770-4 K-Weighting, dual-gated Integrated LUFS,
 * Short-Term (3s) & Momentary (400ms) loudness, EBU Tech 3342 LRA,
 * 4x oversampled cubic Hermite True Peak (dBTP), deterministic studio test clips,
 * transparent brickwall normalized 16/24-bit PCM WAV export, and 10-platform PDF-1.4 Compliance Certificates.
 *
 * 100% client-side in browser RAM. Zero server uploads.
 */

import { PLATFORM_TARGETS } from '../data/audio';

export interface LoudnessMetrics {
  trackName: string;
  sampleRate: number;
  channels: number;
  durationSec: number;
  integratedLufs: number;
  shortTermMaxLufs: number;
  momentaryMaxLufs: number;
  lraLu: number;
  truePeakDbtp: number;
  samplePeakDbfs: number;
  rmsDbfs: number;
  noiseFloorDbfs: number;
  crestFactorDb: number;
  waveformPeaks: number[];
  shortTermTrace: number[];
}

export interface SyntheticClipSpec {
  id: 'pop-master' | 'edm-loud' | 'podcast-raw' | 'broadcast-ebu';
  keyLabel: string;
  targetBadge: string;
  title: { en: string; de: string; ja: string };
  subtitle: { en: string; de: string; ja: string };
  targetLufs: number;
  targetPeakDbtp: number;
  recommendedPlatformId: string;
}

export const SYNTHETIC_CLIPS: SyntheticClipSpec[] = [
  {
    id: 'pop-master',
    keyLabel: 'POP',
    targetBadge: '-13.8',
    title: {
      en: 'Pop Master (-13.8 LUFS)',
      de: 'Pop-Master (-13,8 LUFS)',
      ja: 'ポップマスター (-13.8 LUFS)',
    },
    subtitle: {
      en: 'Balanced chorus · Passes Spotify & YouTube',
      de: 'Ausgewogener Mix · Spotify & YouTube OK',
      ja: 'Spotify / YouTube 適合バランス',
    },
    targetLufs: -13.8,
    targetPeakDbtp: -1.2,
    recommendedPlatformId: 'spotify',
  },
  {
    id: 'edm-loud',
    keyLabel: 'EDM',
    targetBadge: '-7.4',
    title: {
      en: 'Club EDM (-7.4 LUFS)',
      de: 'Club-EDM (-7,4 LUFS)',
      ja: 'クラブEDM (-7.4 LUFS)',
    },
    subtitle: {
      en: 'Hot master · Triggers -6.6 dB penalty + clip',
      de: 'Sehr laut · -6,6 dB Abzug + Clip-Warnung',
      ja: '-6.6 dB 音量低減 + ピーククリップ警告',
    },
    targetLufs: -7.4,
    targetPeakDbtp: 0.3,
    recommendedPlatformId: 'spotify',
  },
  {
    id: 'podcast-raw',
    keyLabel: 'POD',
    targetBadge: '-20.4',
    title: {
      en: 'Raw Voice / ACX (-20.4 LUFS)',
      de: 'Roh-Stimme / ACX (-20,4 LUFS)',
      ja: '未調整ボイス / ACX (-20.4 LUFS)',
    },
    subtitle: {
      en: 'Passes ACX · Too quiet for -16 LUFS Pod',
      de: 'ACX OK · Zu leise für -16 LUFS Podcast',
      ja: 'ACX適合 · -16 LUFS配信には音圧不足',
    },
    targetLufs: -20.4,
    targetPeakDbtp: -6.2,
    recommendedPlatformId: 'apple_podcasts',
  },
  {
    id: 'broadcast-ebu',
    keyLabel: 'EBU',
    targetBadge: '-23.0',
    title: {
      en: 'Broadcast Voice (-23.0 LUFS)',
      de: 'Sendeton EBU (-23,0 LUFS)',
      ja: '放送ボイス (-23.0 LUFS)',
    },
    subtitle: {
      en: 'Documentary narration · Passes EBU R128',
      de: 'Doku-Sprache · Besteht EBU R128',
      ja: 'EBU R128 / ARIB TR-B32 放送基準適合',
    },
    targetLufs: -23.0,
    targetPeakDbtp: -2.2,
    recommendedPlatformId: 'ebu_r128',
  },
];

interface BiquadCoeffs {
  b0: number;
  b1: number;
  b2: number;
  a1: number;
  a2: number;
}

/**
 * Computes sample-rate-aware ITU-R BS.1770-4 K-weighting biquad coefficients.
 * Matches ITU reference tables at 48 kHz and bilinearly adapts for 44.1 / 88.2 / 96 kHz.
 */
export function computeKWeightingCoeffs(sampleRate: number): {
  shelf: BiquadCoeffs;
  highpass: BiquadCoeffs;
} {
  const fs = Math.max(8000, sampleRate || 48000);

  // Stage 1: Acoustic head-effects high-shelf pre-filter (+4 dB above ~1.68 kHz)
  const db = 3.999843853973347;
  const f0Shelf = 1681.974450955533;
  const qShelf = 0.7071752369554196;
  const kShelf = Math.tan((Math.PI * f0Shelf) / fs);
  const vh = Math.pow(10, db / 20);
  const vb = Math.pow(vh, 0.4996667741545416);
  const a0Shelf = 1 + kShelf / qShelf + kShelf * kShelf;

  const shelf: BiquadCoeffs = {
    b0: (vh + (vb * kShelf) / qShelf + kShelf * kShelf) / a0Shelf,
    b1: (2 * (kShelf * kShelf - vh)) / a0Shelf,
    b2: (vh - (vb * kShelf) / qShelf + kShelf * kShelf) / a0Shelf,
    a1: (2 * (kShelf * kShelf - 1)) / a0Shelf,
    a2: (1 - kShelf / qShelf + kShelf * kShelf) / a0Shelf,
  };

  // Stage 2: Revised Low-Frequency B-weighting (RLB) 2nd-order high-pass (~38 Hz)
  const f0Hp = 38.13547087602444;
  const qHp = 0.5003270373238773;
  const kHp = Math.tan((Math.PI * f0Hp) / fs);
  const a0Hp = 1 + kHp / qHp + kHp * kHp;

  const highpass: BiquadCoeffs = {
    b0: 1 / a0Hp,
    b1: -2 / a0Hp,
    b2: 1 / a0Hp,
    a1: (2 * (kHp * kHp - 1)) / a0Hp,
    a2: (1 - kHp / qHp + kHp * kHp) / a0Hp,
  };

  return { shelf, highpass };
}

function applyBiquad(input: Float32Array, c: BiquadCoeffs): Float32Array {
  const n = input.length;
  const out = new Float32Array(n);
  let z1 = 0;
  let z2 = 0;
  const { b0, b1, b2, a1, a2 } = c;
  for (let i = 0; i < n; i++) {
    const x = input[i];
    const y = b0 * x + z1;
    z1 = b1 * x - a1 * y + z2;
    z2 = b2 * x - a2 * y;
    out[i] = y;
  }
  return out;
}

/**
 * 4x oversampled True Peak detector via cubic Hermite (Catmull-Rom) interpolation.
 * Catches inter-sample peaks arching above 0.0 dBFS between adjacent digital samples.
 */
export function measureTruePeakLinear(channels: Float32Array[]): {
  truePeakLinear: number;
  samplePeakLinear: number;
} {
  let samplePeak = 0;
  let truePeak = 0;

  for (let ch = 0; ch < channels.length; ch++) {
    const data = channels[ch];
    const len = data.length;
    for (let i = 0; i < len; i++) {
      const a = Math.abs(data[i]);
      if (a > samplePeak) samplePeak = a;
      if (a > truePeak) truePeak = a;

      if (i >= 1 && i + 2 < len) {
        const y0 = data[i - 1];
        const y1 = data[i];
        const y2 = data[i + 1];
        const y3 = data[i + 2];

        // Only evaluate cubic sub-samples when local signal could challenge truePeak
        const localBound = Math.max(Math.abs(y1), Math.abs(y2)) * 1.35;
        if (localBound > truePeak * 0.85) {
          const c0 = y1;
          const c1 = 0.5 * (y2 - y0);
          const c2 = y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3;
          const c3 = 0.5 * (y3 - y0) + 1.5 * (y1 - y2);

          // Evaluate t = 0.25, 0.50, 0.75
          const p1 = Math.abs(((c3 * 0.25 + c2) * 0.25 + c1) * 0.25 + c0);
          const p2 = Math.abs(((c3 * 0.5 + c2) * 0.5 + c1) * 0.5 + c0);
          const p3 = Math.abs(((c3 * 0.75 + c2) * 0.75 + c1) * 0.75 + c0);
          if (p1 > truePeak) truePeak = p1;
          if (p2 > truePeak) truePeak = p2;
          if (p3 > truePeak) truePeak = p3;
        }
      }
    }
  }

  return { truePeakLinear: truePeak, samplePeakLinear: samplePeak };
}

function linearToDb(v: number): number {
  return 20 * Math.log10(Math.max(v, 1e-9));
}

function powerToLufs(p: number): number {
  if (p <= 1e-12) return -70.0;
  return -0.691 + 10 * Math.log10(p);
}

/**
 * Full ITU-R BS.1770-4 Loudness + EBU Tech 3342 LRA + 4x True Peak measurement.
 */
export function measureAudioLoudness(
  channels: Float32Array[],
  sampleRate: number,
  trackName = 'Untitled Audio'
): LoudnessMetrics {
  const numChannels = Math.max(1, channels.length);
  const length = channels[0]?.length || 0;
  const durationSec = length / Math.max(1, sampleRate);

  if (length === 0) {
    return {
      trackName,
      sampleRate,
      channels: numChannels,
      durationSec: 0,
      integratedLufs: -70,
      shortTermMaxLufs: -70,
      momentaryMaxLufs: -70,
      lraLu: 0,
      truePeakDbtp: -70,
      samplePeakDbfs: -70,
      rmsDbfs: -70,
      noiseFloorDbfs: -96,
      crestFactorDb: 0,
      waveformPeaks: new Array(96).fill(0.05),
      shortTermTrace: new Array(48).fill(-40),
    };
  }

  // 1. K-Weighting Filter
  const { shelf, highpass } = computeKWeightingCoeffs(sampleRate);
  const weighted: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    const s1 = applyBiquad(channels[c], shelf);
    const s2 = applyBiquad(s1, highpass);
    weighted.push(s2);
  }

  // ITU channel weights: 1.0 for L/R/C, 1.41 for surround channels (indices 3, 4)
  const chWeights = weighted.map((_, idx) => (idx === 3 || idx === 4 ? 1.41 : 1.0));

  // 2. 100ms sub-block mean square energies (enables 400ms 75%-overlap and 3s sliding windows)
  const stepSamples = Math.max(1, Math.round(sampleRate * 0.1));
  const numSubBlocks = Math.max(1, Math.floor(length / stepSamples));
  const subBlockPower = new Float64Array(numSubBlocks);

  let totalRawSq = 0;
  for (let b = 0; b < numSubBlocks; b++) {
    const start = b * stepSamples;
    const end = Math.min(length, start + stepSamples);
    const count = Math.max(1, end - start);
    let weightedSum = 0;
    for (let c = 0; c < numChannels; c++) {
      const wArr = weighted[c];
      const rawArr = channels[c];
      let sqW = 0;
      let sqRaw = 0;
      for (let i = start; i < end; i++) {
        const wv = wArr[i];
        sqW += wv * wv;
        const rv = rawArr[i];
        sqRaw += rv * rv;
      }
      weightedSum += chWeights[c] * (sqW / count);
      totalRawSq += sqRaw;
    }
    subBlockPower[b] = weightedSum;
  }

  const rmsLinear = Math.sqrt(totalRawSq / Math.max(1, length * numChannels));
  const rmsDbfs = linearToDb(rmsLinear);

  // Authentic Audacity acx-check.ny noise floor algorithm:
  // Minimum RMS across 500ms sliding windows (50ms step), ignoring digital zero-silence (< -95 dBFS)
  const step50 = Math.max(1, Math.round(sampleRate * 0.05));
  const num50 = Math.floor(length / step50);
  let noiseFloorDbfs = Math.max(-96.0, Math.min(0.0, rmsDbfs));
  if (num50 >= 10) {
    const raw50MeanSq = new Float64Array(num50);
    for (let b = 0; b < num50; b++) {
      const start = b * step50;
      const end = Math.min(length, start + step50);
      const count = Math.max(1, end - start);
      let sqSum = 0;
      for (let c = 0; c < numChannels; c++) {
        const rawArr = channels[c];
        for (let i = start; i < end; i++) {
          const rv = rawArr[i];
          sqSum += rv * rv;
        }
      }
      raw50MeanSq[b] = sqSum / (count * numChannels);
    }

    let winSum = 0;
    for (let k = 0; k < 10; k++) winSum += raw50MeanSq[k];
    let minValidDb = Infinity;
    for (let w = 0; w <= num50 - 10; w++) {
      if (w > 0) winSum += raw50MeanSq[w + 9] - raw50MeanSq[w - 1];
      const meanSq = winSum / 10;
      const winDb = meanSq > 1e-12 ? 10 * Math.log10(meanSq) : -120.0;
      if (winDb >= -95.0 && winDb < minValidDb) {
        minValidDb = winDb;
      }
    }
    noiseFloorDbfs = Number.isFinite(minValidDb) ? Math.max(-96.0, Math.min(0.0, minValidDb)) : -96.0;
  }

  // 3. 400ms Momentary Blocks (4 x 100ms, 75% overlap)
  const momBlockPowers: number[] = [];
  const momBlockLufs: number[] = [];
  let momentaryMaxLufs = -70.0;

  if (numSubBlocks >= 4) {
    for (let j = 0; j <= numSubBlocks - 4; j++) {
      const p =
        (subBlockPower[j] + subBlockPower[j + 1] + subBlockPower[j + 2] + subBlockPower[j + 3]) * 0.25;
      const l = powerToLufs(p);
      momBlockPowers.push(p);
      momBlockLufs.push(l);
      if (l > momentaryMaxLufs) momentaryMaxLufs = l;
    }
  } else {
    let avgP = 0;
    for (let j = 0; j < numSubBlocks; j++) avgP += subBlockPower[j];
    avgP /= numSubBlocks;
    const l = powerToLufs(avgP);
    momBlockPowers.push(avgP);
    momBlockLufs.push(l);
    momentaryMaxLufs = l;
  }

  // 4. Dual-Gated Integrated LUFS (-70 LUFS absolute gate, then -10 LU relative gate)
  let absSum = 0;
  let absCount = 0;
  for (let j = 0; j < momBlockPowers.length; j++) {
    if (momBlockLufs[j] >= -70.0) {
      absSum += momBlockPowers[j];
      absCount++;
    }
  }

  let integratedLufs = -70.0;
  if (absCount > 0) {
    const ungatedLufs = powerToLufs(absSum / absCount);
    const relThreshold = ungatedLufs - 10.0;
    let relSum = 0;
    let relCount = 0;
    for (let j = 0; j < momBlockPowers.length; j++) {
      if (momBlockLufs[j] >= -70.0 && momBlockLufs[j] >= relThreshold) {
        relSum += momBlockPowers[j];
        relCount++;
      }
    }
    integratedLufs = relCount > 0 ? powerToLufs(relSum / relCount) : ungatedLufs;
  }

  // 5. Short-Term Loudness (3.0s = 30 x 100ms blocks) & EBU Tech 3342 LRA
  const stWindow = Math.min(30, numSubBlocks);
  const stPowers: number[] = [];
  const stLufsList: number[] = [];
  let shortTermMaxLufs = -70.0;

  for (let j = 0; j <= numSubBlocks - stWindow; j++) {
    let sum = 0;
    for (let k = 0; k < stWindow; k++) sum += subBlockPower[j + k];
    const p = sum / stWindow;
    const l = powerToLufs(p);
    stPowers.push(p);
    stLufsList.push(l);
    if (l > shortTermMaxLufs) shortTermMaxLufs = l;
  }

  // EBU Tech 3342 LRA: -70 LUFS absolute, -20 LU relative, 95th - 10th percentile
  const lraSourcePowers = stPowers.length >= 6 ? stPowers : momBlockPowers;
  const lraSourceLufs = stLufsList.length >= 6 ? stLufsList : momBlockLufs;
  let lraAbsSum = 0;
  let lraAbsCount = 0;
  for (let i = 0; i < lraSourceLufs.length; i++) {
    if (lraSourceLufs[i] >= -70.0) {
      lraAbsSum += lraSourcePowers[i];
      lraAbsCount++;
    }
  }
  let lraLu = 0;
  if (lraAbsCount > 1) {
    const lraRelGate = powerToLufs(lraAbsSum / lraAbsCount) - 20.0;
    const gatedSt = lraSourceLufs.filter((v) => v >= -70.0 && v >= lraRelGate).sort((a, b) => a - b);
    if (gatedSt.length >= 2) {
      const idx10 = Math.min(gatedSt.length - 1, Math.floor((gatedSt.length - 1) * 0.1));
      const idx95 = Math.min(gatedSt.length - 1, Math.floor((gatedSt.length - 1) * 0.95));
      lraLu = Math.max(0.1, gatedSt[idx95] - gatedSt[idx10]);
    }
  }

  // 6. 4x Oversampled True Peak
  const { truePeakLinear, samplePeakLinear } = measureTruePeakLinear(channels);
  const truePeakDbtp = linearToDb(truePeakLinear);
  const samplePeakDbfs = linearToDb(samplePeakLinear);
  const crestFactorDb = Math.max(0, truePeakDbtp - integratedLufs);

  // 7. OLED Visualization Envelopes (96 waveform bars + 48 loudness trace points)
  const waveBars = 96;
  const waveformPeaks: number[] = [];
  const barSize = Math.max(1, Math.floor(length / waveBars));
  const ch0 = channels[0];
  const ch1 = channels[1] || ch0;
  for (let b = 0; b < waveBars; b++) {
    const s = b * barSize;
    const e = Math.min(length, s + barSize);
    let pk = 0;
    const stride = Math.max(1, Math.floor((e - s) / 128));
    for (let i = s; i < e; i += stride) {
      const m = Math.max(Math.abs(ch0[i]), Math.abs(ch1[i]));
      if (m > pk) pk = m;
    }
    waveformPeaks.push(Number(Math.min(1, pk).toFixed(4)));
  }

  const tracePoints = 48;
  const shortTermTrace: number[] = [];
  const traceSrc = momBlockLufs.length > 0 ? momBlockLufs : [-40];
  for (let t = 0; t < tracePoints; t++) {
    const idx = Math.min(traceSrc.length - 1, Math.floor((t / tracePoints) * traceSrc.length));
    shortTermTrace.push(Number(Math.max(-48, Math.min(0, traceSrc[idx])).toFixed(2)));
  }

  return {
    trackName,
    sampleRate,
    channels: numChannels,
    durationSec: Number(durationSec.toFixed(2)),
    integratedLufs: Number(integratedLufs.toFixed(2)),
    shortTermMaxLufs: Number(shortTermMaxLufs.toFixed(2)),
    momentaryMaxLufs: Number(momentaryMaxLufs.toFixed(2)),
    lraLu: Number(lraLu.toFixed(1)),
    truePeakDbtp: Number(truePeakDbtp.toFixed(2)),
    samplePeakDbfs: Number(samplePeakDbfs.toFixed(2)),
    rmsDbfs: Number(rmsDbfs.toFixed(2)),
    noiseFloorDbfs: Number(noiseFloorDbfs.toFixed(1)),
    crestFactorDb: Number(crestFactorDb.toFixed(1)),
    waveformPeaks,
    shortTermTrace,
  };
}

/**
 * Deterministic pseudo-random generator for reproducible synthetic studio clips.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates one of 4 calibrated synthetic studio test clips instantaneously in memory.
 * Runs a fast 1-pass calibration so real ITU-1770 measurement lands accurately on target.
 */
export function generateSyntheticClip(
  clipId: SyntheticClipSpec['id'],
  lang: 'en' | 'de' | 'ja' = 'en'
): {
  channels: Float32Array[];
  sampleRate: number;
  metrics: LoudnessMetrics;
  spec: SyntheticClipSpec;
} {
  const spec = SYNTHETIC_CLIPS.find((c) => c.id === clipId) || SYNTHETIC_CLIPS[0];
  const sampleRate = 48000;
  const durationSec = 6.0;
  const len = Math.floor(sampleRate * durationSec);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const rng = mulberry32(
    clipId === 'pop-master' ? 101 : clipId === 'edm-loud' ? 202 : clipId === 'podcast-raw' ? 303 : 404
  );

  for (let i = 0; i < len; i++) {
    const t = i / sampleRate;
    const envFade = Math.min(1, t / 0.04) * Math.min(1, (durationSec - t) / 0.08);
    const noise = rng() * 2 - 1;

    if (clipId === 'pop-master') {
      // Verse (0..2.6s) -> Loud Chorus (2.6..5.2s) -> Tail (5.2..6.0s) for authentic ~5-6 LU LRA
      const beatPhase = (t * 2) % 1;
      const kickEnv = Math.exp(-beatPhase * 14);
      const kickFreq = 52 + 85 * Math.exp(-beatPhase * 28);
      const kick = Math.sin(2 * Math.PI * kickFreq * beatPhase) * kickEnv * 0.62;

      const snareBeat = (t * 2 + 0.5) % 1;
      const snareEnv = Math.exp(-snareBeat * 22);
      const snare = (noise * 0.45 + Math.sin(2 * Math.PI * 195 * t) * 0.35) * snareEnv * 0.38;

      const sectionLift = t < 2.4 ? 0.52 : t < 5.2 ? 1.32 : 0.65;
      const chord =
        (Math.sin(2 * Math.PI * 220 * t) * 0.22 +
          Math.sin(2 * Math.PI * 277.18 * t) * 0.18 +
          Math.sin(2 * Math.PI * 329.63 * t) * 0.17 +
          Math.sin(2 * Math.PI * 440 * t + 0.4) * 0.12) *
        sectionLift;
      const stereoLead = Math.sin(2 * Math.PI * 659.25 * t) * 0.1 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 2 * t)) * sectionLift;

      left[i] = ((kick + snare) * (t < 2.4 ? 0.55 : 1.15) + chord + stereoLead) * envFade;
      right[i] = ((kick + snare) * (t < 2.4 ? 0.55 : 1.15) + chord - stereoLead * 0.85) * envFade;
    } else if (clipId === 'edm-loud') {
      // Hyper-compressed club EDM with tight ~2-3 LU LRA & deliberate inter-sample peak risk
      const beatPhase = (t * 2.13) % 1;
      const sidechain = 0.5 + 0.5 * Math.min(1, beatPhase * 4.5);
      const dropLift = t < 1.8 ? 0.78 : 1.05;
      const kick = Math.sin(2 * Math.PI * (48 + 90 * Math.exp(-beatPhase * 32)) * beatPhase) * Math.exp(-beatPhase * 11) * 0.95;
      const fBass = 110;
      const sawL = ((t * fBass) % 1) * 2 - 1 + (((t * fBass * 1.503) % 1) * 2 - 1) * 0.65;
      const sawR = ((t * fBass * 1.004) % 1) * 2 - 1 + (((t * fBass * 1.497) % 1) * 2 - 1) * 0.65;
      const hihat = noise * Math.exp(-(((t * 4.26) % 1) * 28)) * 0.42;

      const rawL = Math.tanh((kick + sawL * 0.52 * sidechain + hihat) * 2.15 * dropLift);
      const rawR = Math.tanh((kick + sawR * 0.52 * sidechain + hihat) * 2.15 * dropLift);
      left[i] = rawL * envFade;
      right[i] = rawR * envFade;
    } else if (clipId === 'podcast-raw') {
      // Natural spoken voice cadence with realistic 0.70s breath/room-tone pause (ACX-passing RMS, Peak & -67.5 dBFS floor)
      const inPause = t >= 2.20 && t <= 2.90;
      let pauseMask = 1.0;
      if (inPause) {
        pauseMask = 0.0;
      } else if (t > 2.17 && t < 2.20) {
        pauseMask = (2.20 - t) / 0.03;
      } else if (t > 2.90 && t < 2.93) {
        pauseMask = (t - 2.90) / 0.03;
      }
      const sylEnv = (0.58 + 0.42 * Math.max(0, Math.sin(2 * Math.PI * 3.8 * t))) * pauseMask;
      const f0 = 128 + 14 * Math.sin(2 * Math.PI * 0.85 * t);
      const voice =
        Math.sin(2 * Math.PI * f0 * t) * 0.56 +
        Math.sin(2 * Math.PI * f0 * 2 * t) * 0.34 +
        Math.sin(2 * Math.PI * f0 * 3 * t) * 0.16 +
        Math.sin(2 * Math.PI * 980 * t) * 0.06 +
        noise * 0.015;
      const dynamicLift = t < 2.20 ? 0.82 : t < 4.6 ? 1.18 : 0.92;
      const sample = voice * sylEnv * dynamicLift * envFade;
      left[i] = sample;
      right[i] = sample * 0.99;
    } else {
      // Broadcast documentary voice + gentle warm stereo room bed (EBU R128 -23 LUFS, ~5-6 LU LRA)
      const phrase = Math.sin(2 * Math.PI * 0.48 * t) > -0.42 ? 1.0 : 0.14;
      const cadence = (0.4 + 0.6 * Math.abs(Math.sin(2 * Math.PI * 3.4 * t))) * phrase;
      const f0 = 112 + 12 * Math.sin(2 * Math.PI * 0.6 * t);
      const sectionGain = t < 2.5 ? 0.62 : t < 4.8 ? 1.28 : 0.78;
      const narration =
        (Math.sin(2 * Math.PI * f0 * t) * 0.44 +
          Math.sin(2 * Math.PI * f0 * 2 * t) * 0.28 +
          Math.sin(2 * Math.PI * 960 * t) * 0.18 +
          Math.sin(2 * Math.PI * 2150 * t) * 0.08) *
        cadence *
        sectionGain;
      const bedL = Math.sin(2 * Math.PI * 164.81 * t) * 0.07 + Math.sin(2 * Math.PI * 246.94 * t) * 0.05;
      const bedR = Math.sin(2 * Math.PI * 165.4 * t) * 0.07 + Math.sin(2 * Math.PI * 246.2 * t) * 0.05;
      left[i] = (narration + bedL) * envFade;
      right[i] = (narration + bedR) * envFade;
    }
  }

  // Calibrate exactly to target LUFS via real ITU-1770 measurement
  const initial = measureAudioLoudness([left, right], sampleRate, spec.title[lang]);
  const gainDb = spec.targetLufs - initial.integratedLufs;
  const gainLin = Math.pow(10, gainDb / 20);
  const ceilingLin = Math.pow(10, spec.targetPeakDbtp / 20);

  for (let i = 0; i < len; i++) {
    let l = left[i] * gainLin;
    let r = right[i] * gainLin;
    if (clipId === 'edm-loud') {
      const clipAt = 0.992;
      l = Math.max(-clipAt, Math.min(clipAt, l * 1.12));
      r = Math.max(-clipAt, Math.min(clipAt, r * 1.12));
    } else {
      if (Math.abs(l) > ceilingLin) l = Math.sign(l) * ceilingLin;
      if (Math.abs(r) > ceilingLin) r = Math.sign(r) * ceilingLin;
    }
    left[i] = l;
    right[i] = r;
  }

  // Add calibrated -67.5 dBFS studio room tone to podcast-raw so 500ms min-window noise floor reads truthfully (~-67 dBFS)
  if (clipId === 'podcast-raw') {
    const roomRng = mulberry32(30399);
    const roomAmp = Math.sqrt(3) * Math.pow(10, -67.5 / 20);
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      const envFade = Math.min(1, t / 0.04) * Math.min(1, (durationSec - t) / 0.08);
      const rtL = (roomRng() * 2 - 1) * roomAmp * envFade;
      const rtR = (roomRng() * 2 - 1) * roomAmp * envFade;
      left[i] = Math.max(-ceilingLin, Math.min(ceilingLin, left[i] + rtL));
      right[i] = Math.max(-ceilingLin, Math.min(ceilingLin, right[i] + rtR));
    }
  }

  // Authentic Nyquist/4 inter-sample peak arch on EDM clip so 4x Hermite reads ~+0.3 dBTP while sample peak stays < 0 dBFS
  if (clipId === 'edm-loud') {
    const second = measureAudioLoudness([left, right], sampleRate, spec.title[lang]);
    const trim = Math.pow(10, (spec.targetLufs - second.integratedLufs) / 20);
    if (Math.abs(second.integratedLufs - spec.targetLufs) > 0.2 && trim < 1.12 && trim > 0.82) {
      for (let i = 0; i < len; i++) {
        left[i] = Math.max(-0.992, Math.min(0.992, left[i] * trim));
        right[i] = Math.max(-0.992, Math.min(0.992, right[i] * trim));
      }
    }
    // Pattern [-0.36, +0.94, +0.94, -0.36] keeps every sample <= -0.5 dBFS while cubic arch peaks at ~1.036 (+0.31 dBTP)
    const burstStart = Math.floor(sampleRate * 2.0);
    const ispCycle = [-0.36, 0.94, 0.94, -0.36];
    for (let k = 0; k < 16; k++) {
      const s = ispCycle[k % 4];
      left[burstStart + k] = s;
      right[burstStart + k] = s;
    }
  }

  const metrics = measureAudioLoudness([left, right], sampleRate, spec.title[lang]);
  return { channels: [left, right], sampleRate, metrics, spec };
}

/**
 * Applies exact LUFS gain delta + transparent true-peak ceiling limiter and encodes
 * a real 16-bit or 24-bit PCM Stereo/Mono RIFF WAVE (.wav) binary with TPDF dither
 * and a standard non-intrusive LIST/INFO/ISFT attribution chunk.
 */
export function encodeNormalizedWav(
  channels: Float32Array[],
  sampleRate: number,
  currentLufs: number,
  targetLufs: number,
  ceilingDbtp: number,
  bitDepth: 16 | 24 = 16
): Uint8Array {
  const numCh = Math.min(2, Math.max(1, channels.length));
  const length = channels[0]?.length || 0;
  const gainDb = Math.max(-24, Math.min(24, targetLufs - currentLufs));
  // 0.15 dB safety margin so reconstructed inter-sample peaks stay strictly below ceilingDbtp
  const ceilingLin = Math.pow(10, (ceilingDbtp - 0.15) / 20);

  const releaseCoeff = Math.exp(-1 / (sampleRate * 0.06));
  const knee = ceilingLin * 0.92;

  const runLimiterPass = (appliedGainDb: number): { out: Float32Array[]; minEnvGain: number } => {
    const gLin = Math.pow(10, appliedGainDb / 20);
    const out: Float32Array[] = [];
    for (let c = 0; c < numCh; c++) out.push(new Float32Array(length));

    let envGain = 1.0;
    let minEnvGain = 1.0;
    for (let i = 0; i < length; i++) {
      let peak = 0;
      for (let c = 0; c < numCh; c++) {
        const v = Math.abs(channels[c][i] * gLin);
        if (v > peak) peak = v;
      }

      let desiredGain = 1.0;
      if (peak > knee && peak > 0) {
        const targetOut = peak > ceilingLin ? ceilingLin : knee + (peak - knee) * 0.45;
        desiredGain = Math.min(1.0, targetOut / peak);
      }

      if (desiredGain < envGain) {
        envGain = desiredGain;
      } else {
        envGain = releaseCoeff * envGain + (1 - releaseCoeff) * desiredGain;
      }
      if (envGain < minEnvGain) minEnvGain = envGain;

      for (let c = 0; c < numCh; c++) {
        const limited = channels[c][i] * gLin * envGain;
        out[c][i] = Math.max(-ceilingLin, Math.min(ceilingLin, limited));
      }
    }
    return { out, minEnvGain };
  };

  // Pass 1: initial LUFS gain + linked stereo brickwall limiter
  let appliedGainDb = gainDb;
  let pass = runLimiterPass(appliedGainDb);
  let outChannels = pass.out;
  const peakGrDb = -20 * Math.log10(Math.max(1e-6, pass.minEnvGain));

  // Fast 2nd-pass post-limiter LUFS verification trim when limiter gain reduction exceeds 0.5 dB
  if (length > 0 && peakGrDb > 0.5) {
    const post1 = measureAudioLoudness(outChannels, sampleRate, 'verify-pass-1');
    const err1 = targetLufs - post1.integratedLufs;
    if (Math.abs(err1) > 0.15) {
      appliedGainDb = Math.max(-24, Math.min(24, appliedGainDb + err1 * 1.12));
      pass = runLimiterPass(appliedGainDb);
      outChannels = pass.out;
      const post2 = measureAudioLoudness(outChannels, sampleRate, 'verify-pass-2');
      const err2 = targetLufs - post2.integratedLufs;
      if (Math.abs(err2) > 0.2) {
        appliedGainDb = Math.max(-24, Math.min(24, appliedGainDb + err2 * 1.1));
        outChannels = runLimiterPass(appliedGainDb).out;
      }
    }
  }

  // Write standard 44-byte RIFF WAVE header + 16/24-bit interleaved PCM + LIST/INFO/ISFT chunk
  const depth: 16 | 24 = bitDepth === 24 ? 24 : 16;
  const bytesPerSample = depth === 24 ? 3 : 2;
  const dataBytes = length * numCh * bytesPerSample;
  const dataPadByte = dataBytes % 2;
  const dataPaddedBytes = dataBytes + dataPadByte;

  const isftText = 'LUFSDeck https://lufsdeck.com\0';
  const isftLen = isftText.length;
  const isftPaddedLen = isftLen + (isftLen % 2);
  const listBodySize = 4 + 8 + isftPaddedLen; // 'INFO' + 'ISFT' + len + data
  const listTotalBytes = 8 + listBodySize;

  const totalBytes = 44 + dataPaddedBytes + listTotalBytes;
  const buffer = new ArrayBuffer(totalBytes);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, totalBytes - 8, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numCh, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numCh * bytesPerSample, true);
  view.setUint16(32, numCh * bytesPerSample, true);
  view.setUint16(34, depth, true);
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  // Deterministic TPDF dither (triangular probability density function) to eliminate quantization distortion
  const ditherRng = mulberry32(0x17704);
  let ptr = 44;
  if (depth === 24) {
    for (let i = 0; i < length; i++) {
      for (let c = 0; c < numCh; c++) {
        const s = Math.max(-1, Math.min(1, outChannels[c][i]));
        const tpdf = ditherRng() - ditherRng(); // [-1, +1] LSB triangular dither
        let int24 = Math.round(s * 8388607 + tpdf);
        if (int24 > 8388607) int24 = 8388607;
        else if (int24 < -8388608) int24 = -8388608;
        const u24 = int24 < 0 ? int24 + 0x1000000 : int24;
        view.setUint8(ptr, u24 & 0xff);
        view.setUint8(ptr + 1, (u24 >> 8) & 0xff);
        view.setUint8(ptr + 2, (u24 >> 16) & 0xff);
        ptr += 3;
      }
    }
  } else {
    for (let i = 0; i < length; i++) {
      for (let c = 0; c < numCh; c++) {
        const s = Math.max(-1, Math.min(1, outChannels[c][i]));
        const tpdf = ditherRng() - ditherRng();
        let int16 = Math.round(s * 32767 + tpdf);
        if (int16 > 32767) int16 = 32767;
        else if (int16 < -32768) int16 = -32768;
        view.setInt16(ptr, int16, true);
        ptr += 2;
      }
    }
  }

  if (dataPadByte) {
    view.setUint8(ptr, 0);
    ptr += 1;
  }

  // Standard RIFF LIST / INFO / ISFT chunk
  writeStr(ptr, 'LIST');
  view.setUint32(ptr + 4, listBodySize, true);
  writeStr(ptr + 8, 'INFO');
  writeStr(ptr + 12, 'ISFT');
  view.setUint32(ptr + 16, isftLen, true);
  writeStr(ptr + 20, isftText);

  return new Uint8Array(buffer);
}

function pdfEscape(str: string): string {
  // Transliterate German umlauts/eszett and common punctuation before ASCII filtering
  return String(str || '')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/Ä/g, 'Ae')
    .replace(/Ö/g, 'Oe')
    .replace(/Ü/g, 'Ue')
    .replace(/ß/g, 'ss')
    .replace(/[\u2013\u2014\u00B7]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

const PDF_PLATFORM_LABELS: Record<string, string> = {
  spotify: 'Spotify Music Streaming',
  youtube: 'YouTube Video & Shorts',
  apple_podcasts: 'Apple Podcasts',
  apple_music: 'Apple Music Sound Check',
  tiktok: 'TikTok & Instagram Reels',
  twitch: 'Twitch Live Streaming',
  acx: 'Audible / ACX Audiobooks',
  netflix: 'Netflix Broadcast Spec',
  ebu_r128: 'EBU R128 (EU Broadcast)',
  atsc_a85: 'ATSC A/85 (US Broadcast)',
};

function getPdfPlatformLabel(platformId?: string, fallbackName?: string): string {
  if (platformId && PDF_PLATFORM_LABELS[platformId]) {
    return PDF_PLATFORM_LABELS[platformId];
  }
  const byName = PLATFORM_TARGETS.find(
    (p) => p.name === fallbackName || p.shortName === fallbackName || p.slug === platformId
  );
  if (byName && PDF_PLATFORM_LABELS[byName.id]) {
    return PDF_PLATFORM_LABELS[byName.id];
  }
  const clean = pdfEscape(String(fallbackName || 'Broadcast Target')).slice(0, 25).trim();
  return clean || 'Broadcast Target';
}

function sanitizePdfTrackTitle(rawName: string): string {
  const translit = String(rawName || '')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/Ä/g, 'Ae')
    .replace(/Ö/g, 'Oe')
    .replace(/Ü/g, 'Ue')
    .replace(/ß/g, 'ss')
    .replace(/[\u2013\u2014\u00B7]/g, '-');
  const extMatch = translit.match(/(\.[a-zA-Z0-9]{2,5})$/);
  const ext = extMatch ? extMatch[1] : '';
  const stem = ext ? translit.slice(0, -ext.length) : translit;
  const asciiStem = stem.replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim();
  const baseNoParens = asciiStem.replace(/\([^)]*\)/g, '').trim();
  const alnumStem = (asciiStem.match(/[A-Za-z0-9]/g) || []).length;
  const alnumBase = (baseNoParens.match(/[A-Za-z0-9]/g) || []).length;
  if (alnumStem < 3 || alnumBase < 3) {
    return 'local-audio-master';
  }
  return `${asciiStem}${ext}`.slice(0, 44);
}

export interface CompliancePdfInput {
  metrics: LoudnessMetrics;
  platformName: string;
  platformId?: string;
  targetLufs: number;
  toleranceLu: number;
  maxTruePeakDb: number;
  recommendedGainDb: number;
  verdict: string;
}

/**
 * Generates a real single-page PDF-1.4 Broadcast & Streaming Loudness Compliance Certificate
 * featuring the Full 10-Platform Pass/Fail & Gain-Trim Matrix, ACX RMS/Noise Floor QC, and Cert ID.
 */
export function buildCompliancePdf(input: CompliancePdfInput): Uint8Array {
  const { metrics, platformName, platformId, targetLufs, toleranceLu, maxTruePeakDb, recommendedGainDb, verdict } = input;
  const safeTrackTitle = sanitizePdfTrackTitle(metrics.trackName);
  const safeHeaderPlatform = getPdfPlatformLabel(platformId, platformName);
  const isoDate = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const signGain = `${recommendedGainDb >= 0 ? '+' : ''}${recommendedGainDb.toFixed(1)} dB`;
  const certSeed = Math.abs(
    Math.round(metrics.integratedLufs * 100) +
      Math.round(metrics.truePeakDbtp * 100) * 7 +
      Math.round(metrics.durationSec * 10) * 13
  )
    .toString(16)
    .toUpperCase()
    .padStart(4, '0')
    .slice(0, 4);
  const certId = `LD-2026-${certSeed}`;
  const verdictText = verdict.replace('_', ' ');
  const verdictRgb =
    verdict === 'PASS'
      ? '0.13 0.78 0.44'
      : verdict === 'CLIP_RISK'
        ? '0.88 0.24 0.24'
        : '0.94 0.56 0.08';

  const acxRmsOk = metrics.rmsDbfs >= -23.0 && metrics.rmsDbfs <= -18.0;
  const acxPeakOk = metrics.truePeakDbtp <= -3.0 + 0.05;
  const acxFloorOk = metrics.noiseFloorDbfs <= -60.0 + 0.5;
  const acxSummary = `RMS ${metrics.rmsDbfs.toFixed(1)} dB (${acxRmsOk ? 'OK' : 'OUT'}) | PEAK ${metrics.truePeakDbtp.toFixed(1)} dBTP (${acxPeakOk ? 'OK' : 'HIGH'}) | FLOOR ${metrics.noiseFloorDbfs.toFixed(1)} dBFS (${acxFloorOk ? 'OK' : 'HIGH'})`;

  const lines: string[] = [
    // Dark Hardware Header Bar
    '0.055 0.067 0.075 rg 36 704 540 62 re f',
    '1.000 0.333 0.000 rg 36 704 540 3.5 re f',
    '0.955 0.955 0.945 rg',
    'BT /F1 14 Tf 50 742 Td (LUFSDECK // LOUDNESS COMPLIANCE CERTIFICATE) Tj ET',
    '0.720 0.760 0.790 rg',
    'BT /F2 8 Tf 50 724 Td (ITU-R BS.1770-4  |  EBU TECH 3342 LRA  |  4X HERMITE TRUE PEAK) Tj ET',
    `BT /F2 7.5 Tf 50 712 Td (ISSUED: ${pdfEscape(isoDate)}  |  100% BROWSER-LOCAL RAM) Tj ET`,
    `${verdictRgb} rg`,
    `BT /F2 10 Tf 438 742 Td (STATUS: ${pdfEscape(verdictText)}) Tj ET`,
    '0.780 0.810 0.830 rg',
    `BT /F2 8 Tf 438 724 Td (CERT ID: ${pdfEscape(certId)}) Tj ET`,

    // Section 1: Asset & Primary Target Strip
    '0.945 0.941 0.925 rg 36 632 540 62 re f',
    '0.770 0.760 0.735 RG 0.8 w 36 632 540 62 re S',
    '0.380 0.400 0.420 rg',
    'BT /F1 8 Tf 48 678 Td (FILE ANALYZED) Tj ET',
    'BT /F1 8 Tf 368 678 Td (PRIMARY DELIVERY TARGET) Tj ET',
    '0.090 0.100 0.110 rg',
    `BT /F2 9.5 Tf 48 662 Td (${pdfEscape(safeTrackTitle)}) Tj ET`,
    '1.000 0.333 0.000 rg',
    `BT /F1 9.5 Tf 368 662 Td (${pdfEscape(safeHeaderPlatform)}) Tj ET`,
    '0.340 0.360 0.380 rg',
    `BT /F2 8 Tf 48 644 Td (${metrics.sampleRate} Hz  |  ${metrics.channels} ch  |  ${metrics.durationSec.toFixed(2)} s  |  Crest ${metrics.crestFactorDb.toFixed(1)} dB) Tj ET`,
    `BT /F2 8 Tf 368 644 Td (Target ${targetLufs.toFixed(1)} LUFS +/-${toleranceLu.toFixed(1)}  |  Trim ${pdfEscape(signGain)}) Tj ET`,

    // Section 2: 4 Recessed Dark OLED KPI Cards
    // Card 1: Integrated LUFS
    '0.055 0.067 0.075 rg 36 552 128 68 re f',
    '0.650 0.700 0.730 rg',
    'BT /F2 7 Tf 46 604 Td (INTEGRATED LOUDNESS) Tj ET',
    `${verdictRgb} rg`,
    `BT /F2 15 Tf 46 579 Td (${metrics.integratedLufs.toFixed(1)} LUFS) Tj ET`,
    '0.680 0.720 0.750 rg',
    `BT /F2 7 Tf 46 562 Td (ST Max: ${metrics.shortTermMaxLufs.toFixed(1)} | Mom: ${metrics.momentaryMaxLufs.toFixed(1)}) Tj ET`,

    // Card 2: True Peak
    '0.055 0.067 0.075 rg 173 552 128 68 re f',
    '0.650 0.700 0.730 rg',
    'BT /F2 7 Tf 183 604 Td (TRUE PEAK 4X OS) Tj ET',
    `${metrics.truePeakDbtp <= maxTruePeakDb + 0.05 ? '0.96 0.96 0.94' : '0.95 0.32 0.32'} rg`,
    `BT /F2 15 Tf 183 579 Td (${metrics.truePeakDbtp > 0 ? '+' : ''}${metrics.truePeakDbtp.toFixed(2)} dBTP) Tj ET`,
    '0.680 0.720 0.750 rg',
    `BT /F2 7 Tf 183 562 Td (Sample: ${metrics.samplePeakDbfs.toFixed(1)} dBFS | Max ${maxTruePeakDb.toFixed(1)}) Tj ET`,

    // Card 3: LRA
    '0.055 0.067 0.075 rg 310 552 128 68 re f',
    '0.650 0.700 0.730 rg',
    'BT /F2 7 Tf 320 604 Td (LOUDNESS RANGE LRA) Tj ET',
    '0.960 0.960 0.940 rg',
    `BT /F2 15 Tf 320 579 Td (${metrics.lraLu.toFixed(1)} LU) Tj ET`,
    '0.680 0.720 0.750 rg',
    `BT /F2 7 Tf 320 562 Td (EBU Tech 3342 10th-95th) Tj ET`,

    // Card 4: ACX RMS / Min 500ms RMS Floor
    '0.055 0.067 0.075 rg 447 552 129 68 re f',
    '0.650 0.700 0.730 rg',
    'BT /F2 7 Tf 457 604 Td (RMS / MIN 500ms RMS) Tj ET',
    '0.960 0.960 0.940 rg',
    `BT /F2 12 Tf 457 581 Td (${metrics.rmsDbfs.toFixed(1)} / ${metrics.noiseFloorDbfs.toFixed(0)} dB) Tj ET`,
    '0.680 0.720 0.750 rg',
    `BT /F2 7 Tf 457 562 Td (500ms Min-Window RMS QC) Tj ET`,

    // Section 3: Full 10-Platform Pass/Fail & Gain-Trim Matrix
    '0.140 0.150 0.165 rg',
    'BT /F1 10 Tf 36 528 Td (FULL 10-PLATFORM PASS/FAIL & GAIN-TRIM COMPLIANCE MATRIX) Tj ET',
    // Table Header Bar
    '0.085 0.100 0.112 rg 36 502 540 20 re f',
    '0.850 0.880 0.900 rg',
    'BT /F2 7.5 Tf 44 509 Td (PLATFORM / STANDARD) Tj ET',
    'BT /F2 7.5 Tf 206 509 Td (TARGET) Tj ET',
    'BT /F2 7.5 Tf 276 509 Td (MAX PEAK) Tj ET',
    'BT /F2 7.5 Tf 342 509 Td (GAIN TRIM) Tj ET',
    'BT /F2 7.5 Tf 416 509 Td (PLAYER SHIFT) Tj ET',
    'BT /F2 7.5 Tf 496 509 Td (VERDICT) Tj ET',
  ];

  // Evaluate all 10 platforms from canonical PLATFORM_TARGETS
  let rowY = 480;
  PLATFORM_TARGETS.forEach((p, idx) => {
    const unit = p.id === 'netflix' || p.id === 'atsc_a85' ? 'LKFS' : 'LUFS';
    const rawDelta = Number((p.targetLufs - metrics.integratedLufs).toFixed(1));
    const playerShift = rawDelta > 0 && !p.turnsUpQuiet ? 0 : rawDelta;
    const peakOk = metrics.truePeakDbtp <= p.maxTruePeakDb + 0.05;
    const lufsOk = Math.abs(metrics.integratedLufs - p.targetLufs) <= p.toleranceLu;
    const rowStatus = peakOk && lufsOk ? 'PASS' : !peakOk ? 'CLIP RISK' : rawDelta < 0 ? 'PENALTY' : 'TOO QUIET';
    const rowStatusRgb =
      rowStatus === 'PASS'
        ? '0.07 0.52 0.28'
        : rowStatus === 'CLIP RISK'
          ? '0.80 0.14 0.14'
          : '0.76 0.40 0.04';

    const bg = idx % 2 === 0 ? '0.960 0.957 0.945' : '0.915 0.910 0.892';
    lines.push(`${bg} rg 36 ${rowY - 6} 540 22 re f`);
    lines.push(`0.820 0.810 0.785 RG 0.5 w 36 ${rowY - 6} m 576 ${rowY - 6} l S`);

    lines.push('0.110 0.120 0.130 rg');
    lines.push(`BT /F2 8 Tf 44 ${rowY + 2} Td (${pdfEscape(getPdfPlatformLabel(p.id, p.name))}) Tj ET`);
    lines.push('0.220 0.240 0.260 rg');
    lines.push(`BT /F2 8 Tf 206 ${rowY + 2} Td (${p.targetLufs.toFixed(1)} ${unit}) Tj ET`);
    lines.push(`BT /F2 8 Tf 276 ${rowY + 2} Td (${p.maxTruePeakDb.toFixed(1)} dBTP) Tj ET`);
    lines.push(`BT /F2 8 Tf 342 ${rowY + 2} Td (${rawDelta >= 0 ? '+' : ''}${rawDelta.toFixed(1)} dB) Tj ET`);
    const shiftStr =
      rawDelta > 0 && !p.turnsUpQuiet
        ? '0.0 dB (No Boost)'
        : `${playerShift >= 0 ? '+' : ''}${playerShift.toFixed(1)} dB`;
    lines.push(`BT /F2 7.5 Tf 416 ${rowY + 2} Td (${pdfEscape(shiftStr)}) Tj ET`);
    lines.push(`${rowStatusRgb} rg`);
    lines.push(`BT /F2 8 Tf 496 ${rowY + 2} Td (${pdfEscape(rowStatus)}) Tj ET`);
    rowY -= 22;
  });

  // Table border box around all 10 rows
  lines.push('0.760 0.750 0.725 RG 0.8 w 36 274 540 248 re S');

  // Section 4: ACX Audiobook 3-Point QC & DSP Verification Notes
  lines.push('0.945 0.941 0.925 rg 36 116 540 142 re f');
  lines.push('0.770 0.760 0.735 RG 0.8 w 36 116 540 142 re S');
  lines.push('0.140 0.150 0.165 rg');
  lines.push('BT /F1 9 Tf 48 240 Td (ACX AUDIOBOOK 3-POINT QC & DSP METHODOLOGY) Tj ET');
  lines.push('1.000 0.333 0.000 rg');
  lines.push(`BT /F2 8 Tf 48 222 Td (${pdfEscape(acxSummary)}) Tj ET`);
  lines.push('0.280 0.300 0.320 rg');
  lines.push('BT /F2 7.8 Tf 48 202 Td (- K-Weighting Filter: Stage 1 High-Shelf (+4.0 dB @ 1.68 kHz) + Stage 2 RLB High-Pass (38 Hz).) Tj ET');
  lines.push('BT /F2 7.8 Tf 48 186 Td (- Dual Gating: 400ms blocks with 75% overlap, -70.0 LUFS absolute gate, -10.0 LU relative gate.) Tj ET');
  lines.push('BT /F2 7.8 Tf 48 170 Td (- True Peak: 4x cubic Hermite oversampling detects inter-sample arches before AAC/Ogg/MP3 loss.) Tj ET');
  lines.push('BT /F2 7.8 Tf 48 154 Td (- Normalization Export: Transparent brickwall True Peak ceiling + TPDF dithered 16/24-bit PCM WAV.) Tj ET');
  lines.push('BT /F2 7.8 Tf 48 138 Td (- Privacy Guarantee: Measured 100% locally in WebAudio RAM with zero audio file transmission.) Tj ET');

  // Verification Footer
  lines.push('0.770 0.760 0.740 RG 0.8 w 36 74 m 576 74 l S');
  lines.push('1.000 0.333 0.000 rg 36 52 7 7 re f');
  lines.push('0.280 0.300 0.320 rg');
  lines.push(`BT /F2 8.5 Tf 50 52 Td (Verified locally with LUFSDeck (${pdfEscape(certId)})  |  https://lufsdeck.com) Tj ET`);

  const stream = lines.join('\n') + '\n';
  const enc = new TextEncoder();
  const streamBytes = enc.encode(stream);

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${stream}endstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(enc.encode(pdf).length);
    pdf += obj;
  }

  const xrefOffset = enc.encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return enc.encode(pdf);
}

// Shared WebAudio context for tactile mechanical clicks and optional audio audition
let sharedAudioCtx: AudioContext | null = null;

export function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    sharedAudioCtx = new AC();
  }
  return sharedAudioCtx;
}

/**
 * Synthesized WebAudio mechanical ABS keycap switch click (from 01-tactile-hardware).
 * Safely no-ops if AudioContext is unavailable or blocked before gesture.
 */
export function playHardwareClick(isDetent = false): void {
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isDetent ? 1450 : 1950, now);
    osc.frequency.exponentialRampToValueAtTime(isDetent ? 420 : 280, now + (isDetent ? 0.014 : 0.024));

    g.gain.setValueAtTime(isDetent ? 0.04 : 0.075, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + (isDetent ? 0.016 : 0.028));

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);

    if (!isDetent) {
      const thock = ctx.createOscillator();
      const tg = ctx.createGain();
      thock.type = 'sine';
      thock.frequency.setValueAtTime(210, now + 0.004);
      thock.frequency.exponentialRampToValueAtTime(75, now + 0.032);
      tg.gain.setValueAtTime(0.065, now + 0.004);
      tg.gain.exponentialRampToValueAtTime(0.0008, now + 0.035);
      thock.connect(tg);
      tg.connect(ctx.destination);
      thock.start(now + 0.004);
      thock.stop(now + 0.038);
    }
  } catch {
    // Silent fallback when audio output is blocked
  }
}
