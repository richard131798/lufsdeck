import type { McpToolDef } from '@mf/core/mcp';
import { SITE } from '../config/site';
import {
  COMPARISONS,
  PLATFORM_TARGETS,
  STANDARD_GUIDES,
  evaluateLoudnessCompliance,
  type PlatformTarget,
} from '../data/audio';

/**
 * Per-site read-only MCP tools exposed via:
 *   - POST /mcp (Streamable HTTP JSON-RPC 2.0)
 *   - GET  /mcp/server-card (SEP-2127 Server Card)
 *   - GET  /.well-known/ai-catalog.json (ARD 1.0)
 *   - Browser WebMCP (document.modelContext / navigator.modelContext)
 *
 * All loudness targets, ITU-R BS.1770-4 math, and comparison datasets import
 * directly from src/data/audio.ts (single source of truth).
 * Strictly read-only: zero D1 writes, zero checkout or mutation actions.
 */
export const SITE_MCP_QUERIES: string[] = [
  'Evaluate whether an audio track Integrated LUFS and True Peak dBTP pass Spotify, YouTube, Apple Podcasts, Audible ACX, Netflix, EBU R128, or ATSC A/85 specs',
  'List all 10 streaming, podcast, video, and broadcast loudness targets with target LUFS, tolerance LU, max True Peak dBTP, and recommended LRA ranges',
  'Look up full technical loudness specification, codec headroom notes, and walk-away guidance for a specific platform slug',
  'Calculate exact linear gain adjustment in dB to move a mix from measured LUFS to a target LUFS and project resulting True Peak dBTP clipping risk',
  'Compare browser-local LUFS meters, streaming targets, and podcast microphones side by side with winner-first technical verdicts',
  'Check simultaneous European EBU R128 (-23 LUFS / -1 dBTP) and US FCC CALM Act ATSC A/85 (-24 LKFS / -2 dBTP) broadcast compliance',
];

const LRA_BY_PLATFORM_ID: Record<string, string> = {
  spotify: '5 to 9 LU (modern pop/rock); 10 to 15 LU (acoustic/jazz)',
  youtube: '5 to 8 LU (spoken dialogue & tutorials)',
  apple_podcasts: '4 to 8 LU (consistent mobile & car listening)',
  apple_music: '6 to 12 LU (preserves album dynamics under Sound Check)',
  tiktok: '4 to 6 LU (tight mobile speaker intelligibility)',
  twitch: '5 to 8 LU (live OBS vocal chain above game SFX)',
  acx: '4 to 7 LU (steady spoken narration with <= -60 dB floor)',
  netflix: '10 to 18 LU (theatrical cinema dynamics, dialogue-gated)',
  ebu_r128: '5 to 15 LU (<= 20 LU broadcast comfort limit)',
  atsc_a85: '5 to 15 LU (US FCC CALM Act anchor compliance)',
};

const DECK_PARAM_BY_ID: Record<string, string> = {
  spotify: 'spotify-lufs',
  youtube: 'youtube-lufs',
  apple_podcasts: 'apple-podcasts-lufs',
  apple_music: 'apple-music-sound-check',
  tiktok: 'tiktok-reels-lufs',
  twitch: 'twitch-live-lufs',
  acx: 'audible-acx-rms-lufs',
  netflix: 'netflix-broadcast-lufs',
  ebu_r128: 'ebu-r128-europe',
  atsc_a85: 'atsc-a85-us-tv',
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function parseFiniteNum(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function resolvePlatform(raw: unknown): PlatformTarget | undefined {
  const q = String(raw || '')
    .trim()
    .toLowerCase();
  if (!q) return undefined;
  const exact = PLATFORM_TARGETS.find(
    (p) =>
      p.slug.toLowerCase() === q ||
      p.id.toLowerCase() === q ||
      (DECK_PARAM_BY_ID[p.id] || '') === q ||
      p.shortName.toLowerCase() === q
  );
  if (exact) return exact;
  return PLATFORM_TARGETS.find(
    (p) =>
      p.slug.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      p.id.replace(/_/g, '-').includes(q)
  );
}

function buildDeckUrl(platformId: string): string {
  const param = DECK_PARAM_BY_ID[platformId] || 'spotify-lufs';
  return `${SITE.url}/?platform=${param}#lufs-deck`;
}

export const SITE_MCP_TOOLS: McpToolDef[] = [
  {
    name: 'evaluate_loudness_compliance',
    title: 'Evaluate Audio Loudness & True Peak Compliance',
    description:
      'Evaluate a track measured Integrated LUFS and True Peak (dBTP) against any of the 10 LUFSDeck delivery targets (Spotify, YouTube, Apple Podcasts, Apple Music, TikTok/Reels, Twitch, Audible ACX, Netflix, EBU R128, ATSC A/85). Returns PASS/CLIP_RISK/ATTENUATED/TOO_QUIET status, recommended gain adjustment in dB, predicted platform playback shift, and clipping flags. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        measuredLufs: {
          type: 'number',
          description: 'Measured Integrated loudness in LUFS (typically -40 to -3, e.g. -14.2).',
        },
        measuredTruePeakDb: {
          type: 'number',
          description: 'Measured Maximum True Peak in dBTP (typically -24 to +6, e.g. -1.1).',
        },
        platformSlug: {
          type: 'string',
          description:
            'Platform slug or id (e.g. "spotify-lufs", "spotify", "youtube-lufs", "apple-podcasts-lufs", "audible-acx-rms-lufs", "ebu-r128-europe", "atsc-a85-us-tv"). Defaults to "spotify-lufs".',
        },
      },
      required: ['measuredLufs', 'measuredTruePeakDb'],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    handler: (args) => {
      const measuredLufs = parseFiniteNum(args?.measuredLufs, -14.0, -70, 0);
      const measuredTruePeakDb = parseFiniteNum(args?.measuredTruePeakDb, -1.0, -60, 12);
      const resolved = resolvePlatform(args?.platformSlug) || PLATFORM_TARGETS[0];
      const evaluation = evaluateLoudnessCompliance(measuredLufs, measuredTruePeakDb, resolved.slug);
      const projectedPeakAfterNormalize = round2(measuredTruePeakDb + evaluation.recommendedGainDb);
      const limiterRequired = projectedPeakAfterNormalize > resolved.maxTruePeakDb;

      return {
        ...evaluation,
        platformSlug: resolved.slug,
        platformId: resolved.id,
        category: resolved.category,
        toleranceLu: resolved.toleranceLu,
        recommendedLra: LRA_BY_PLATFORM_ID[resolved.id] || '5 to 10 LU',
        clippingStatus: evaluation.peakOk
          ? 'SAFE_HEADROOM'
          : `EXCEEDS_CEILING_BY_${round2(measuredTruePeakDb - resolved.maxTruePeakDb)}_DB`,
        projectedTruePeakAfterLinearNormalizeDb: projectedPeakAfterNormalize,
        brickwallLimiterRequiredOnNormalize: limiterRequired,
        links: {
          platformGuideUrl: `${SITE.url}/platforms/${resolved.slug}/`,
          liveDeckUrl: buildDeckUrl(resolved.id),
        },
      };
    },
  },
  {
    name: 'list_platform_targets',
    title: 'List All 10 Streaming, Podcast & Broadcast Loudness Targets',
    description:
      'Return all 10 canonical LUFSDeck delivery targets with Integrated LUFS target, allowed +/- LU tolerance, maximum True Peak (dBTP), recommended Loudness Range (LRA), whether the platform boosts quiet tracks, codec headroom notes, and guide URLs. Optionally filter by category. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          enum: ['Music Streaming', 'Podcast & Spoken', 'Video & Social', 'Broadcast TV'],
          description: 'Optional delivery category filter.',
        },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    handler: (args) => {
      const rawCategory = String(args?.category || '')
        .trim()
        .toLowerCase();
      const filtered = rawCategory
        ? PLATFORM_TARGETS.filter((p) => p.category.toLowerCase() === rawCategory)
        : PLATFORM_TARGETS;

      return {
        standardBasis: 'ITU-R BS.1770-4 (K-weighted, 400ms overlapping blocks, -70/-10 LU dual gating)',
        totalCount: filtered.length,
        platforms: filtered.map((p) => ({
          slug: p.slug,
          id: p.id,
          name: p.name,
          shortName: p.shortName,
          category: p.category,
          targetLufs: p.targetLufs,
          toleranceLu: p.toleranceLu,
          maxTruePeakDb: p.maxTruePeakDb,
          recommendedLra: LRA_BY_PLATFORM_ID[p.id] || '5 to 10 LU',
          turnsUpQuiet: p.turnsUpQuiet,
          codecNote: p.codecNote,
          links: {
            guideUrl: `${SITE.url}/platforms/${p.slug}/`,
            liveDeckUrl: buildDeckUrl(p.id),
          },
        })),
        platformsHubUrl: `${SITE.url}/platforms/`,
      };
    },
  },
  {
    name: 'get_platform_spec',
    title: 'Get Full Technical Specification for a Delivery Platform',
    description:
      'Return complete loudness engineering metadata for a given platform slug or id (such as "spotify-lufs", "youtube-lufs", "apple-podcasts-lufs", "audible-acx-rms-lufs", "netflix-broadcast-lufs", "ebu-r128-europe", or "atsc-a85-us-tv"), including target LUFS, tolerance, max dBTP, LRA range, codec behavior, walk-away guidance, and FAQs. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        platformSlug: {
          type: 'string',
          description: 'Platform slug, id, or short name (e.g. "spotify-lufs", "youtube", "ebu-r128", "acx").',
        },
      },
      required: ['platformSlug'],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    handler: (args) => {
      const target = resolvePlatform(args?.platformSlug);
      if (!target) {
        return {
          found: false,
          requested: String(args?.platformSlug || ''),
          availableSlugs: PLATFORM_TARGETS.map((p) => p.slug),
        };
      }
      return {
        found: true,
        spec: {
          slug: target.slug,
          id: target.id,
          name: target.name,
          shortName: target.shortName,
          category: target.category,
          targetLufs: target.targetLufs,
          toleranceLu: target.toleranceLu,
          maxTruePeakDb: target.maxTruePeakDb,
          recommendedLra: LRA_BY_PLATFORM_ID[target.id] || '5 to 10 LU',
          turnsUpQuiet: target.turnsUpQuiet,
          codecNote: target.codecNote,
          summary: target.uniqueIntro,
          bestFor: target.bestFor,
          whoShouldSkip: target.whoShouldSkip,
          faqs: target.faqs,
        },
        links: {
          platformGuideUrl: `${SITE.url}/platforms/${target.slug}/`,
          liveDeckUrl: buildDeckUrl(target.id),
        },
      };
    },
  },
  {
    name: 'calculate_gain_adjustment',
    title: 'Calculate Exact LUFS Gain Adjustment & Projected True Peak',
    description:
      'Compute the exact linear gain trim or boost (in dB) needed to shift an audio file from measuredLufs to targetLufs, project the resulting True Peak (dBTP), and report whether brickwall True Peak limiting is required to stay at or below maxTruePeakDb. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        measuredLufs: {
          type: 'number',
          description: 'Current Integrated loudness of the audio file in LUFS (e.g. -19.5).',
        },
        targetLufs: {
          type: 'number',
          description: 'Desired Integrated loudness target in LUFS (e.g. -14.0 or -16.0 or -23.0).',
        },
        measuredTruePeakDb: {
          type: 'number',
          description: 'Current Maximum True Peak in dBTP (default -2.0).',
        },
        maxTruePeakDb: {
          type: 'number',
          description: 'Maximum allowed True Peak ceiling in dBTP (default -1.0; use -2.0 for US TV/Netflix or -3.0 for ACX).',
        },
      },
      required: ['measuredLufs', 'targetLufs'],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    handler: (args) => {
      const measuredLufs = parseFiniteNum(args?.measuredLufs, -18.0, -70, 0);
      const targetLufs = parseFiniteNum(args?.targetLufs, -14.0, -40, -5);
      const measuredTruePeakDb = parseFiniteNum(args?.measuredTruePeakDb, -2.0, -60, 12);
      const maxTruePeakDb = parseFiniteNum(args?.maxTruePeakDb, -1.0, -12, 0);

      const gainAdjustmentDb = round2(targetLufs - measuredLufs);
      const linearGainScalar = round2(Math.pow(10, gainAdjustmentDb / 20));
      const projectedTruePeakDb = round2(measuredTruePeakDb + gainAdjustmentDb);
      const overshootDb = round2(Math.max(0, projectedTruePeakDb - maxTruePeakDb));
      const limiterRequired = overshootDb > 0;
      const direction =
        gainAdjustmentDb > 0.05 ? 'BOOST' : gainAdjustmentDb < -0.05 ? 'ATTENUATE' : 'ON_TARGET';

      return {
        inputs: {
          measuredLufs: round2(measuredLufs),
          targetLufs: round2(targetLufs),
          measuredTruePeakDb: round2(measuredTruePeakDb),
          maxTruePeakDb: round2(maxTruePeakDb),
        },
        calculation: {
          direction,
          gainAdjustmentDb,
          linearGainScalar,
          projectedTruePeakDb,
          ceilingOvershootDb: overshootDb,
          brickwallLimiterRequired: limiterRequired,
          recommendedAction: limiterRequired
            ? `Apply ${gainAdjustmentDb >= 0 ? '+' : ''}${gainAdjustmentDb} dB gain followed by a 4x oversampled True Peak brickwall limiter at ${maxTruePeakDb.toFixed(1)} dBTP (${overshootDb} dB peak catch).`
            : `Apply ${gainAdjustmentDb >= 0 ? '+' : ''}${gainAdjustmentDb} dB clean linear gain; projected peak (${projectedTruePeakDb} dBTP) clears the ${maxTruePeakDb.toFixed(1)} dBTP ceiling with zero limiting needed.`,
        },
        links: {
          liveDeckUrl: `${SITE.url}/#lufs-deck`,
          truePeakGuideUrl: `${SITE.url}/standards/true-peak-intersample-clipping-guide/`,
        },
      };
    },
  },
  {
    name: 'compare_loudness_meters',
    title: 'Compare Loudness Meters, Streaming Specs & Studio Microphones',
    description:
      'Return structured Winner-First comparisons from LUFSDeck (LUFSDeck vs Auphonic, LUFSDeck vs Loudness Penalty, Spotify vs Apple Music LUFS, LUFS vs RMS vs True Peak, EBU R128 vs ATSC A/85, and Shure SM7B vs Rode PodMic). Optionally filter by slug or keyword. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description:
            'Optional comparison slug or search keyword (e.g. "lufsdeck-vs-auphonic", "loudness-penalty", "ebu-r128", "sm7b"). Omit to list all 6 comparisons.',
        },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    handler: (args) => {
      const q = String(args?.slug || '')
        .trim()
        .toLowerCase();
      const matched = q
        ? COMPARISONS.filter(
            (c) =>
              c.slug.toLowerCase().includes(q) ||
              c.title.toLowerCase().includes(q) ||
              c.leftName.toLowerCase().includes(q) ||
              c.rightName.toLowerCase().includes(q)
          )
        : COMPARISONS;

      return {
        totalCount: matched.length,
        comparisons: matched.map((c) => ({
          slug: c.slug,
          title: c.title,
          leftName: c.leftName,
          rightName: c.rightName,
          verdictBadge: c.verdictBadge,
          winnerSummary: c.winnerSummary,
          whoShouldSkip: c.whoShouldSkip,
          criteriaRows: c.rows,
          faqs: c.faqs,
          url: `${SITE.url}/compare/${c.slug}/`,
        })),
        compareHubUrl: `${SITE.url}/compare/`,
        standardsCount: STANDARD_GUIDES.length,
      };
    },
  },
  {
    name: 'check_broadcast_standard',
    title: 'Check Dual EBU R128 (EU) & ATSC A/85 (US) Broadcast Compliance',
    description:
      'Simultaneously evaluate an audio mix against European EBU R128 (-23.0 LUFS +/- 0.5 LU, -1.0 dBTP max) and US FCC CALM Act ATSC A/85 (-24.0 LKFS +/- 2.0 LU, -2.0 dBTP max). Returns pass/fail status for both regions, individual gain adjustments, and whether the mix sits inside the dual-region safe window (-23.0 LUFS / <= -2.0 dBTP). Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        measuredLufs: {
          type: 'number',
          description: 'Measured Integrated loudness in LUFS / LKFS (e.g. -23.2).',
        },
        measuredTruePeakDb: {
          type: 'number',
          description: 'Measured Maximum True Peak in dBTP (e.g. -2.1).',
        },
      },
      required: ['measuredLufs', 'measuredTruePeakDb'],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    handler: (args) => {
      const measuredLufs = parseFiniteNum(args?.measuredLufs, -23.0, -70, 0);
      const measuredTruePeakDb = parseFiniteNum(args?.measuredTruePeakDb, -2.0, -60, 12);

      const ebu = evaluateLoudnessCompliance(measuredLufs, measuredTruePeakDb, 'ebu-r128-europe');
      const atsc = evaluateLoudnessCompliance(measuredLufs, measuredTruePeakDb, 'atsc-a85-us-tv');
      const passesEbu = ebu.status === 'PASS';
      const passesAtsc = atsc.status === 'PASS';
      const passesBoth = passesEbu && passesAtsc;

      return {
        measured: {
          integratedLufs: round2(measuredLufs),
          truePeakDbtp: round2(measuredTruePeakDb),
        },
        ebuR128: {
          region: 'Europe (ARD, ZDF, BBC, France Televisions)',
          targetSpec: '-23.0 LUFS (+/- 0.5 LU), max -1.0 dBTP',
          passes: passesEbu,
          status: ebu.status,
          lufsOk: ebu.lufsOk,
          peakOk: ebu.peakOk,
          recommendedGainDb: ebu.recommendedGainDb,
        },
        atscA85: {
          region: 'United States (FCC CALM Act / Extreme Reach)',
          targetSpec: '-24.0 LKFS (+/- 2.0 LU), max -2.0 dBTP',
          passes: passesAtsc,
          status: atsc.status,
          lufsOk: atsc.lufsOk,
          peakOk: atsc.peakOk,
          recommendedGainDb: atsc.recommendedGainDb,
        },
        dualRegionVerdict: {
          passesBoth,
          dualSafeWindow: '-23.0 LUFS (+/- 0.5 LU) with True Peak capped at <= -2.0 dBTP',
          guidance: passesBoth
            ? 'PASS: This mix clears both European EBU R128 and US ATSC A/85 tolerances simultaneously.'
            : !ebu.peakOk || !atsc.peakOk
              ? 'FAIL (PEAK): Lower your True Peak brickwall limiter to -2.0 dBTP to satisfy US ATSC A/85 and EBU R128.'
              : 'ADJUST GAIN: Normalize to -23.0 LUFS with a -2.0 dBTP ceiling for dual-region safety, or deliver separate -23.0 LUFS (EU) and -24.0 LKFS (US) stems.',
        },
        links: {
          ebuGuideUrl: `${SITE.url}/platforms/ebu-r128-europe/`,
          atscGuideUrl: `${SITE.url}/platforms/atsc-a85-us-tv/`,
          broadcastComparisonUrl: `${SITE.url}/compare/ebu-r128-vs-atsc-a85/`,
          liveDeckUrl: `${SITE.url}/?platform=ebu-r128-europe#lufs-deck`,
        },
      };
    },
  },
];
