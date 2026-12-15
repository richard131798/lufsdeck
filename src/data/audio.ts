export interface PlatformTarget {
  slug: string;
  id: string;
  name: string;
  shortName: string;
  category: 'Music Streaming' | 'Podcast & Spoken' | 'Video & Social' | 'Broadcast TV';
  targetLufs: number;
  toleranceLu: number;
  maxTruePeakDb: number;
  turnsUpQuiet: boolean;
  codecNote: string;
  metaTitle: string;
  metaDesc: string;
  uniqueIntro: string;
  bestFor: string[];
  whoShouldSkip: string;
  faqs: { q: string; a: string }[];
}

export interface ComparisonSpec {
  slug: string;
  title: string;
  metaTitle: string;
  metaDesc: string;
  leftName: string;
  rightName: string;
  verdictBadge: string;
  winnerSummary: string;
  whoShouldSkip: string;
  studioHref: string;
  studioLabel: string;
  rows: { criterion: string; left: string; right: string; winner: 'left' | 'right' | 'tie' }[];
  faqs: { q: string; a: string }[];
}

export interface StandardGuideSpec {
  slug: string;
  title: string;
  metaTitle: string;
  metaDesc: string;
  category: string;
  readMin: number;
  tldr: string;
  studioHref: string;
  studioLabel: string;
  recommendedPartners: ('sweetwater' | 'bhaudio' | 'thomann' | 'pluginboutique' | 'riverside')[];
  sections: { heading: string; paragraphs: string[]; formula?: string; bullets?: string[] }[];
  whoShouldSkip: string;
  faqs: { q: string; a: string }[];
}

export const PLATFORM_TARGETS: PlatformTarget[] = [
  {
    slug: 'spotify-lufs',
    id: 'spotify',
    name: 'Spotify Music Streaming',
    shortName: 'Spotify',
    category: 'Music Streaming',
    targetLufs: -14.0,
    toleranceLu: 1.0,
    maxTruePeakDb: -1.0,
    turnsUpQuiet: true,
    codecNote: 'Ogg Vorbis / AAC 96-320 kbps; uses -2.0 dBTP headroom recommendation for loud masters above -11 LUFS.',
    metaTitle: 'Spotify LUFS Loudness Target (-14 LUFS & -1 dBTP)',
    metaDesc: 'Exact 2026 Spotify loudness normalization target (-14 LUFS integrated, -1.0 dBTP true peak). Measure your track locally and check gain penalty.',
    uniqueIntro: 'Spotify normalizes playback to -14.0 LUFS Integrated in Normal mode. Tracks louder than -14 LUFS are turned down linearly with zero extra compression, while quiet acoustic tracks turned up use a soft limiter if peaks hit -1.0 dBTP.',
    bestFor: ['Indie musicians, beatmakers, and mastering engineers checking Spotify Loudness Penalty', 'Avoiding lossy AAC/Ogg inter-sample clipping distortion at -1.0 to -2.0 dBTP'],
    whoShouldSkip: 'Skip destroying club EDM or metal punch just to hit -14.0 LUFS exactly: mastering at -9 to -11 LUFS is still common when listeners disable Normalize Audio, as long as True Peak stays <= -1.0 dBTP.',
    faqs: [
      { q: 'Does Spotify penalize a -9 LUFS master by adding distortion?', a: 'No. Spotify applies clean linear gain reduction (-5 dB) when turning a loud track down; distortion only happens if your True Peak exceeds -1.0 dBTP and clips during Ogg/AAC encoding.' },
      { q: 'Should I set True Peak to -1.0 dBTP or -2.0 dBTP for Spotify?', a: 'Use -1.0 dBTP for dynamic masters near -14 LUFS, and -2.0 dBTP if your master is hotter than -11 LUFS.' },
    ],
  },
  {
    slug: 'youtube-lufs',
    id: 'youtube',
    name: 'YouTube Video & Shorts',
    shortName: 'YouTube',
    category: 'Video & Social',
    targetLufs: -14.0,
    toleranceLu: 1.0,
    maxTruePeakDb: -1.0,
    turnsUpQuiet: false,
    codecNote: 'Opus 128-160 kbps / AAC. IMPORTANT: YouTube turns loud videos DOWN to -14 LUFS but NEVER turns quiet videos UP.',
    metaTitle: 'YouTube LUFS Loudness Standard (-14 LUFS · Never Boosts)',
    metaDesc: 'Check your video audio against YouTube -14 LUFS & -1.0 dBTP limit. YouTube never boosts quiet audio, so uploading at -22 LUFS leaves viewers cranking volume.',
    uniqueIntro: 'Unlike Spotify, YouTube loudness normalization is strictly one-way: anything louder than -14.0 LUFS gets attenuated ("Content loudness +X dB" in Stats for Nerds), while anything quieter than -14.0 LUFS is NEVER boosted: making quiet talking-head videos sound weak next to competitors.',
    bestFor: ['YouTube creators, video essays, tutorials, and Shorts editors', 'Fixing quiet voiceovers that sit at -22 to -26 LUFS out of Premiere or DaVinci'],
    whoShouldSkip: 'Skip squashing quiet cinematic dialogue scenes to -8 LUFS; hit -14.0 to -15.0 LUFS Integrated with -1.0 dBTP ceiling so YouTube leaves your mix untouched at 100% playback gain.',
    faqs: [
      { q: 'Why does my YouTube video sound quieter than everyone else?', a: 'Because YouTube NEVER turns quiet videos up. If your video exports at -21 LUFS, viewers hear it 7 dB quieter than a properly normalized -14 LUFS channel.' },
      { q: 'How do I check my uploaded YouTube loudness?', a: 'Right-click any YouTube player and click Stats for Nerds: look for "Content loudness" near 0.0 dB.' },
    ],
  },
  {
    slug: 'apple-podcasts-lufs',
    id: 'apple_podcasts',
    name: 'Apple Podcasts (Stereo / Mono)',
    shortName: 'Apple Pod',
    category: 'Podcast & Spoken',
    targetLufs: -16.0,
    toleranceLu: 1.0,
    maxTruePeakDb: -1.0,
    turnsUpQuiet: false,
    codecNote: 'AAC / MP3 96-192 kbps. Apple specifies -16 LUFS (+/- 1 LU) with -1.0 dBTP ceiling for consistent car and AirPods listening.',
    metaTitle: 'Apple Podcasts LUFS Standard (-16 LUFS & -1 dBTP)',
    metaDesc: 'Verify podcast episodes against Apple Podcasts -16 LUFS (+/- 1 LU) and -1.0 dBTP spec locally in your browser with zero upload wait.',
    uniqueIntro: 'Apple Podcasts defines the de facto global podcast loudness standard: -16.0 LUFS Integrated (+/- 1.0 LU) with a -1.0 dBTP True Peak limit. Hitting -16 LUFS ensures listeners driving on highways hear every word cleanly without jumping for the volume knob between episodes.',
    bestFor: ['Solo and interview podcasters exporting from GarageBand, Audacity, Reaper, or Logic', 'Matching host and remote guest volume cleanly before RSS publishing'],
    whoShouldSkip: 'Skip mastering stereo podcasts to -19 LUFS mono guidelines unless your RSS feed strictly outputs single-channel mono MP3 files.',
    faqs: [
      { q: 'Should a mono podcast be -16 LUFS or -19 LUFS?', a: 'Today, Apple Podcasts and Spotify both recommend -16 LUFS for stereo and -16 to -19 LUFS for mono; -16 LUFS works cleanly across modern mobile apps and car stereos.' },
    ],
  },
  {
    slug: 'apple-music-sound-check',
    id: 'apple_music',
    name: 'Apple Music (Sound Check)',
    shortName: 'Apple Music',
    category: 'Music Streaming',
    targetLufs: -16.0,
    toleranceLu: 1.0,
    maxTruePeakDb: -1.0,
    turnsUpQuiet: true,
    codecNote: 'Apple Digital Masters (AAC 256 kbps / ALAC Lossless). Sound Check normalizes playback around -16 LUFS.',
    metaTitle: 'Apple Music LUFS Spec (-16 LUFS Sound Check, -1 dBTP)',
    metaDesc: 'Check tracks for Apple Music Sound Check (-16 LUFS) and Apple Digital Masters (-1.0 dBTP true peak) locally in your browser.',
    uniqueIntro: 'Apple Music Sound Check normalizes albums and playlists around -16.0 LUFS: 2 dB quieter than Spotify: while Apple Digital Masters guidelines strictly forbid inter-sample true peaks exceeding -1.0 dBTP.',
    bestFor: ['Mastering engineers preparing Apple Digital Masters lossless WAV files', 'Checking Sound Check gain shift between albums and singles'],
    whoShouldSkip: 'Skip delivering two separate stereo masters for Spotify and Apple Music unless budget permits: one clean master with True Peak <= -1.0 dBTP translates cleanly to both.',
    faqs: [
      { q: 'Does Apple Music use ITU-1770 LUFS directly?', a: 'Sound Check uses Apple proprietary perceptual loudness metadata that aligns closely with -16 LUFS Integrated across modern pop and acoustic releases.' },
    ],
  },
  {
    slug: 'tiktok-reels-lufs',
    id: 'tiktok',
    name: 'TikTok & Instagram Reels',
    shortName: 'TikTok/Reels',
    category: 'Video & Social',
    targetLufs: -14.0,
    toleranceLu: 1.5,
    maxTruePeakDb: -1.0,
    turnsUpQuiet: false,
    codecNote: 'Aggressive mobile AAC re-encoding; hitting -14 LUFS with tight voice dynamics prevents phone speaker mud.',
    metaTitle: 'TikTok & Instagram Reels LUFS Standard (-14 LUFS)',
    metaDesc: 'Optimize vertical short-form voiceovers and music for TikTok and Instagram Reels at -14 LUFS and -1.0 dBTP without mobile speaker distortion.',
    uniqueIntro: 'Short-form feeds play back primarily on tiny smartphone speakers where uncontrolled low-end rumble and -24 LUFS voice tracks vanish instantly. Targeting -14.0 LUFS Integrated with a -1.0 dBTP limiter ceiling keeps vertical hooks crisp and scroll-stopping.',
    bestFor: ['TikTok, Instagram Reels, and YouTube Shorts creators', 'Fixing harsh clipping caused by stacking music beds over unnormalized voiceovers'],
    whoShouldSkip: 'Skip leaving 14+ LU dynamic range on 30-second vertical voice clips: tight 4-6 LU loudness range performs far better on phone speakers.',
    faqs: [
      { q: 'Does TikTok normalize loudness?', a: 'Yes, TikTok attenuates overly loud uploads roughly around -14 LUFS while rarely boosting quiet phone-mic recordings.' },
    ],
  },
  {
    slug: 'twitch-live-lufs',
    id: 'twitch',
    name: 'Twitch & Live Streaming',
    shortName: 'Twitch Live',
    category: 'Video & Social',
    targetLufs: -16.0,
    toleranceLu: 2.0,
    maxTruePeakDb: -1.5,
    turnsUpQuiet: false,
    codecNote: 'Live AAC 160-320 kbps from OBS Studio. Target -16 to -14 LUFS for voice with -1.5 dBTP brickwall safety.',
    metaTitle: 'Twitch & OBS Audio LUFS Target (-16 to -14 LUFS)',
    metaDesc: 'Calibrate OBS Studio mic + game audio mix to -16 LUFS Integrated and -1.5 dBTP True Peak so Twitch streams never clip or sound whisper-quiet.',
    uniqueIntro: 'Live streams do not get offline post-processing, so setting your OBS microphone chain to land around -16.0 LUFS with a -1.5 dBTP limiter keeps shouts from distorting while keeping calm commentary audible above game SFX.',
    bestFor: ['Twitch, Kick, and YouTube Live streamers tuning OBS chains', 'Auditing recorded VOD clips before repurposing to YouTube'],
    whoShouldSkip: 'Skip running zero limiter on live mic chains: one excited shout without a True Peak brickwall clips viewers headphones instantly.',
    faqs: [
      { q: 'How loud should game audio sit below my voice on Twitch?', a: 'Keep game/background audio roughly 12 to 18 dB below your vocal level (around -28 to -32 LUFS) so speech stays clear.' },
    ],
  },
  {
    slug: 'audible-acx-rms-lufs',
    id: 'acx',
    name: 'Audible / ACX Audiobooks',
    shortName: 'ACX Audio',
    category: 'Podcast & Spoken',
    targetLufs: -20.0,
    toleranceLu: 2.0,
    maxTruePeakDb: -3.0,
    turnsUpQuiet: false,
    codecNote: 'ACX mandates -23 dB to -18 dB RMS (closely tracking -20 LUFS for speech), strict -3.0 dB peak ceiling, and <= -60 dB noise floor.',
    metaTitle: 'Audible ACX Loudness Spec (-20 LUFS / -3 dB Peak)',
    metaDesc: 'Verify audiobook chapters against Audible ACX submission rules (-23 to -18 dB RMS / ~-20 LUFS and strict -3.0 dB peak ceiling) locally in your browser.',
    uniqueIntro: 'Audible ACX runs automated rejection checks on every chapter upload: loudness must sit strictly between -23 dB and -18 dB RMS (centered near -20.0 LUFS for spoken narration), peaks must NEVER exceed -3.0 dB, and room tone must sit below -60 dB.',
    bestFor: ['Audiobook narrators and indie authors preparing Audible/Findaway chapters', 'Catching stray plosive peaks above -3.0 dB before ACX auto-rejection'],
    whoShouldSkip: 'Skip normalizing audiobooks to -14 LUFS podcast levels: ACX will immediately reject any chapter louder than -18 dB RMS or peaking above -3.0 dB.',
    faqs: [
      { q: 'Why does ACX fail files that peak at -1.0 dB?', a: 'ACX enforces a strict -3.0 dB maximum peak ceiling across every chapter: 2 dB stricter than Spotify or Apple Podcasts.' },
    ],
  },
  {
    slug: 'netflix-broadcast-lufs',
    id: 'netflix',
    name: 'Netflix & Streaming Cinema',
    shortName: 'Netflix',
    category: 'Broadcast TV',
    targetLufs: -27.0,
    toleranceLu: 2.0,
    maxTruePeakDb: -2.0,
    turnsUpQuiet: false,
    codecNote: 'Netflix specifies -27 LKFS (+/- 2 LU) dialogue-gated loudness and strict -2.0 dBTP maximum true peak.',
    metaTitle: 'Netflix Loudness Spec (-27 LKFS & -2 dBTP True Peak)',
    metaDesc: 'Verify film & documentary deliverables against Netflix -27 LUFS/LKFS (+/- 2 LU) and -2.0 dBTP True Peak broadcast standards.',
    uniqueIntro: 'Netflix cinema delivery uses -27.0 LKFS (+/- 2 LU, dialogue-gated) with a hard -2.0 dBTP ceiling so explosive action sequences retain wide theatrical dynamic range while spoken dialogue remains consistent across titles.',
    bestFor: ['Documentary filmmakers, indie post-houses, and cinema sound mixers', 'Pre-checking mixes before QC lab delivery'],
    whoShouldSkip: 'Skip delivering web YouTube trailers at -27 LUFS: web promo cuts belong at -14 LUFS while full streaming masters deliver at -27 LKFS.',
    faqs: [
      { q: 'What is the difference between LKFS and LUFS?', a: 'None numerically: 1 LKFS equals exactly 1 LUFS. LKFS is the ITU/North American broadcast term; LUFS is the EBU/global term.' },
    ],
  },
  {
    slug: 'ebu-r128-europe',
    id: 'ebu_r128',
    name: 'EBU R128 (European Broadcast)',
    shortName: 'EBU R128',
    category: 'Broadcast TV',
    targetLufs: -23.0,
    toleranceLu: 0.5,
    maxTruePeakDb: -1.0,
    turnsUpQuiet: false,
    codecNote: 'Strict European TV & radio delivery standard: -23.0 LUFS (+/- 0.5 LU for live/short, +/- 1.0 LU) and -1.0 dBTP ceiling.',
    metaTitle: 'EBU R128 Loudness Standard (-23 LUFS & -1 dBTP)',
    metaDesc: 'Verify broadcast mixes against strict European EBU R128 compliance (-23.0 LUFS +/- 0.5 LU, -1.0 dBTP True Peak) using local ITU-R BS.1770-4 metering.',
    uniqueIntro: 'EBU R128 is the mandatory loudness standard across European television and public radio (ARD, ZDF, BBC, France Télévisions): -23.0 LUFS Integrated within +/- 0.5 LU tolerance and a hard -1.0 dBTP maximum true peak.',
    bestFor: ['European commercial TV spots, radio ads, and documentary post-production', 'Checking strict +/- 0.5 LU compliance before station ingest'],
    whoShouldSkip: 'Skip targeting -23 LUFS for Spotify or YouTube uploads: -23 LUFS will sound 9 dB too quiet on YouTube.',
    faqs: [
      { q: 'What happens if a German TV commercial fails EBU R128 by 1.5 LU?', a: 'Automated broadcast ingest servers reject the deliverable immediately until normalized to -23.0 LUFS (+/- 0.5 LU).' },
    ],
  },
  {
    slug: 'atsc-a85-us-tv',
    id: 'atsc_a85',
    name: 'ATSC A/85 CALM Act (US Broadcast)',
    shortName: 'ATSC A/85',
    category: 'Broadcast TV',
    targetLufs: -24.0,
    toleranceLu: 2.0,
    maxTruePeakDb: -2.0,
    turnsUpQuiet: false,
    codecNote: 'US FCC CALM Act legal broadcast standard: -24.0 LKFS (+/- 2 LU) anchor loudness and -2.0 dBTP True Peak max.',
    metaTitle: 'ATSC A/85 CALM Act Loudness (-24 LKFS & -2 dBTP)',
    metaDesc: 'Check US TV commercials and broadcast mixes against FCC CALM Act ATSC A/85 compliance: -24.0 LKFS (+/- 2 LU) and -2.0 dBTP True Peak.',
    uniqueIntro: 'Enforced in the United States under the FCC CALM Act to end blaring TV commercials, ATSC A/85 requires broadcast programs and ad spots to measure -24.0 LKFS/LUFS (+/- 2.0 LU) with True Peaks capped strictly at -2.0 dBTP.',
    bestFor: ['US television commercial editors, ad agencies, and broadcast producers', 'Verifying -24 LKFS / -2 dBTP compliance before Extreme Reach or Comcast ingest'],
    whoShouldSkip: 'Skip mixing podcasts at -24 LKFS: smartphone listeners on trains will barely hear your voice at full volume.',
    faqs: [
      { q: 'How does ATSC A/85 differ from EBU R128?', a: 'ATSC A/85 targets -24 LKFS (+/- 2 LU) with a stricter -2.0 dBTP ceiling; EBU R128 targets -23 LUFS (+/- 0.5 LU) with a -1.0 dBTP ceiling.' },
    ],
  },
];

export const COMPARISONS: ComparisonSpec[] = [
  {
    slug: 'lufsdeck-vs-auphonic',
    title: 'LUFSDeck ($29 Once) vs Auphonic ($11-$99/mo): Privacy & ROI',
    metaTitle: 'LUFSDeck vs Auphonic: Local LUFS Normalization (2026)',
    metaDesc: 'Compare browser-local LUFSDeck ($29 one-time, zero uploads, unlimited hours) vs cloud-metered Auphonic ($11-$99/mo) for podcast & YouTube loudness.',
    leftName: 'LUFSDeck ($29 Once)',
    rightName: 'Auphonic ($11-$99/mo)',
    verdictBadge: 'LUFSDeck for Zero-Sub Local Speed · Auphonic for Cloud AI Cleanup',
    winnerSummary: 'LUFSDeck runs 100% locally in your browser with zero file uploads, zero monthly minute caps, and a $29 one-time Mastering Pack for unlimited normalized WAV exports. Pick Auphonic if you want server-side AI hum removal, automatic multi-track ducking, and direct RSS publishing.',
    whoShouldSkip: 'Skip LUFSDeck if you need heavy cloud AI de-reverb on echoey Zoom calls; pick LUFSDeck if your recordings are clean and you refuse to pay monthly per-hour processing bills.',
    studioHref: '/#lufs-deck',
    studioLabel: 'Test LUFSDeck Meter Free in Browser →',
    rows: [
      { criterion: 'Pricing Model', left: 'Free meter + $29 one-time unlimited WAV export', right: '2 hrs/mo free, then $11-$99/mo credits', winner: 'left' },
      { criterion: 'File Privacy & Speed', left: '100% browser-local (zero upload wait)', right: 'Cloud upload & server queue', winner: 'left' },
      { criterion: 'ITU-1770 LUFS & True Peak', left: 'Live OLED meter + 10 platform checks', right: 'Automated target loudness export', winner: 'tie' },
      { criterion: 'Cloud AI De-Reverb & Multi-Track', left: 'Focused loudness + true-peak brickwall', right: 'Full cloud AI speech restoration', winner: 'right' },
    ],
    faqs: [
      { q: 'Does LUFSDeck ever upload my unreleased music or client podcast?', a: 'Never. All WebAudio K-weighting metering, gain adjustment, brickwall limiting, and WAV encoding run strictly inside your browser RAM.' },
    ],
  },
  {
    slug: 'lufsdeck-vs-loudness-penalty',
    title: 'LUFSDeck vs Loudness Penalty: Free Analysis + Real WAV Export',
    metaTitle: 'LUFSDeck vs Loudness Penalty: LUFS Metering & Export',
    metaDesc: 'Both check Spotify and YouTube gain penalties locally: here is how LUFSDeck adds EBU R128/ACX broadcast checks and one-click normalized WAV export.',
    leftName: 'LUFSDeck',
    rightName: 'Loudness Penalty',
    verdictBadge: 'LUFSDeck Adds Podcasts, Broadcast & WAV Export',
    winnerSummary: 'Loudness Penalty is a great music-only preview tool, whereas LUFSDeck adds podcast (-16 LUFS), Audible ACX (-20 LUFS / -3 dBTP), and EBU R128 / ATSC A/85 broadcast targets plus one-click normalized WAV mastering right inside the same tactile hardware deck.',
    whoShouldSkip: 'Skip switching if you already own the Loudness Penalty DAW plugin inside Pro Tools and never need standalone browser WAV normalization.',
    studioHref: '/#lufs-deck',
    studioLabel: 'Compare 10 Platforms Live on LUFSDeck →',
    rows: [
      { criterion: 'Supported Platform Targets', left: '10 (Music + Podcast + Video + TV Broadcast)', right: '5 music streaming platforms', winner: 'left' },
      { criterion: 'Normalized WAV Export', left: 'Built-in ($29 one-time Pro Pack)', right: 'Analysis only (no audio export)', winner: 'left' },
      { criterion: 'Built-In Instant Test Tones', left: '4 realistic presets (test in 1 click)', right: 'Requires uploading your own file', winner: 'left' },
      { criterion: 'DAW VST/AU Plugin Version', left: 'Browser-local web deck', right: 'Paid VST/AU plugin available', winner: 'right' },
    ],
    faqs: [
      { q: 'Can I test LUFSDeck without an audio file on my phone or laptop?', a: 'Yes. Click any of the 4 built-in synthesized studio test clips (Pop Master -13.8, Club EDM -7.4, Raw Voice / ACX -20.4, Broadcast Voice EBU -23.0) to see live LUFS, True Peak, and platform pass/fail telemetry immediately.' },
    ],
  },
  {
    slug: 'spotify-vs-apple-music-lufs',
    title: 'Spotify (-14 LUFS) vs Apple Music (-16 LUFS): How to Master One File',
    metaTitle: 'Spotify (-14 LUFS) vs Apple Music (-16 LUFS) Guide',
    metaDesc: 'Should you master to -14 LUFS or -16 LUFS? Exact gain-shift math showing why one clean -14 to -12 LUFS master with -1.0 dBTP peak works everywhere.',
    leftName: 'Spotify (-14 LUFS)',
    rightName: 'Apple Music (-16 LUFS)',
    verdictBadge: 'Deliver One Clean Master at <= -1.0 dBTP',
    winnerSummary: 'You do NOT need separate masters for Spotify and Apple Music. Master for the musical punch your genre demands (typically -14 to -10 LUFS) while enforcing a strict -1.0 dBTP True Peak ceiling; Spotify and Apple Music both apply clean linear volume matching without squashing dynamics.',
    whoShouldSkip: 'Skip chasing exact -16.0 LUFS on energetic pop/hip-hop if listeners have Sound Check turned off: -12 to -10 LUFS preserves impact while still staying distortion-free at -1.0 dBTP.',
    studioHref: '/platforms/spotify-lufs/',
    studioLabel: 'Check Spotify & Apple Music Penalty Live →',
    rows: [
      { criterion: 'Normalization Target', left: '-14.0 LUFS Integrated', right: '-16.0 LUFS (Sound Check)', winner: 'tie' },
      { criterion: 'True Peak Ceiling', left: '-1.0 dBTP (-2.0 if louder than -11 LUFS)', right: '-1.0 dBTP (Apple Digital Masters)', winner: 'tie' },
      { criterion: 'Normalization Default', left: 'ON by default (Normal mode)', right: 'ON on modern iOS / macOS', winner: 'tie' },
    ],
    faqs: [
      { q: 'If I upload a -14 LUFS track to Apple Music, what happens?', a: 'Sound Check cleanly lowers playback by 2.0 dB with zero dynamic compression or sonic degradation.' },
    ],
  },
  {
    slug: 'lufs-vs-rms-vs-true-peak',
    title: 'LUFS vs RMS vs True Peak (dBTP): Which Audio Meter Matters?',
    metaTitle: 'LUFS vs RMS vs True Peak (dBTP): Studio Meter Guide',
    metaDesc: 'Clear breakdown of ITU-1770 LUFS (human ear K-weighting), RMS (electrical average), and True Peak dBTP (inter-sample clipping prevention).',
    leftName: 'LUFS (Perceptual Loudness)',
    rightName: 'RMS & True Peak',
    verdictBadge: 'Use LUFS for Loudness + True Peak for Safety',
    winnerSummary: 'Use Integrated LUFS to match how loud human ears perceive your track across Spotify, YouTube, and podcasts. Use True Peak (dBTP) to guarantee zero inter-sample distortion during MP3/AAC encoding. Only check legacy RMS when delivering Audible ACX audiobooks.',
    whoShouldSkip: 'Skip relying solely on standard DAW sample-peak meters (dBFS): a track showing -0.1 dBFS can actually clip to +1.4 dBTP after AAC streaming conversion.',
    studioHref: '/#lufs-deck',
    studioLabel: 'Measure LUFS + True Peak Live →',
    rows: [
      { criterion: 'Human Ear Frequency Weighting', left: 'Yes (K-weighting + 400ms gating)', right: 'No (RMS treats 30Hz & 3kHz equally)', winner: 'left' },
      { criterion: 'Prevents MP3/AAC Clipping', left: 'Measured separately via True Peak', right: 'True Peak (4x oversampling) catches ISP', winner: 'right' },
      { criterion: 'Used By Modern Platforms', left: 'Spotify, YouTube, Apple, EBU, Netflix', right: 'Audible ACX uses RMS + Peak', winner: 'left' },
    ],
    faqs: [
      { q: 'How can True Peak exceed 0.0 dB when digital samples stop at 0 dBFS?', a: 'When a digital-to-analog converter or AAC codec reconstructs the smooth analog waveform between two adjacent full-scale samples, the reconstructed arc arches above 0 dBFS: causing inter-sample clipping.' },
    ],
  },
  {
    slug: 'ebu-r128-vs-atsc-a85',
    title: 'EBU R128 (-23 LUFS) vs ATSC A/85 (-24 LKFS): Broadcast Delivery',
    metaTitle: 'EBU R128 vs ATSC A/85 Broadcast Loudness Comparison',
    metaDesc: 'Exact tolerance and True Peak differences between European EBU R128 (-23 LUFS, -1 dBTP) and US FCC CALM Act ATSC A/85 (-24 LKFS, -2 dBTP).',
    leftName: 'EBU R128 (Europe)',
    rightName: 'ATSC A/85 (USA)',
    verdictBadge: '1 LU & 1 dBTP Separation · Never Mix Up Specs',
    winnerSummary: 'Both standards rely on the exact same ITU-R BS.1770-4 K-weighting algorithm, yet European stations enforce -23.0 LUFS (+/- 0.5 LU, -1.0 dBTP) while US FCC CALM Act stations enforce -24.0 LKFS (+/- 2.0 LU, -2.0 dBTP).',
    whoShouldSkip: 'Skip shipping an EBU R128 master (-1.0 dBTP) to a US TV network without trimming peaks to -2.0 dBTP, or automated US QC will reject it.',
    studioHref: '/platforms/ebu-r128-europe/',
    studioLabel: 'Test EBU R128 & ATSC A/85 Live →',
    rows: [
      { criterion: 'Target Integrated Loudness', left: '-23.0 LUFS', right: '-24.0 LKFS', winner: 'tie' },
      { criterion: 'Allowed Tolerance', left: '+/- 0.5 LU (strict)', right: '+/- 2.0 LU', winner: 'right' },
      { criterion: 'Max True Peak Ceiling', left: '-1.0 dBTP', right: '-2.0 dBTP (stricter)', winner: 'left' },
    ],
    faqs: [
      { q: 'Can one mix pass both EBU R128 and ATSC A/85?', a: 'A -23.0 LUFS mix with True Peak capped at -2.0 dBTP technically sits inside ATSC A/85 (+/- 2 LU) AND EBU R128 (+/- 0.5 LU), though dedicated regional passes are safest for strict QC.' },
    ],
  },
  {
    slug: 'shure-sm7b-vs-rode-podmic',
    title: 'Shure SM7B ($399) vs Rode PodMic ($99): Voice Noise Floor & LUFS',
    metaTitle: 'Shure SM7B vs Rode PodMic: Podcast Audio & Gain (2026)',
    metaDesc: 'Honest comparison of the $399 Shure SM7B vs $99 Rode PodMic: preamp gain needs (+60 dB vs +55 dB), proximity warmth, and clean -16 LUFS mastering.',
    leftName: 'Shure SM7B ($399)',
    rightName: 'Rode PodMic ($99)',
    verdictBadge: 'SM7B for Velvet Broadcast Warmth · PodMic for 4x Value',
    winnerSummary: 'The Shure SM7B remains the broadcast gold standard for smooth upper-mid vocal weight and room rejection, yet requires +60 dB of clean preamp gain (or the active SM7dB). The $99 Rode PodMic delivers 85% of the clarity for a quarter of the price once EQ-tamed and normalized to -16 LUFS.',
    whoShouldSkip: 'Skip buying a $399 SM7B to plug into a noisy budget interface without enough gain: a $99 PodMic + $199 Focusrite Scarlett 4th Gen beats a hiss-ridden SM7B chain.',
    studioHref: '/platforms/apple-podcasts-lufs/',
    studioLabel: 'Test Podcast Voice at -16 LUFS →',
    rows: [
      { criterion: 'Street Price', left: '$399 (SM7B) / $499 (SM7dB active)', right: '$99 (XLR) / $199 (PodMic USB)', winner: 'right' },
      { criterion: 'Required Clean Preamp Gain', left: '+60 dB (demanding)', right: '+50 to +55 dB (easier to drive)', winner: 'right' },
      { criterion: 'Plosive & Room Rejection', left: 'Best-in-class foam + internal shock', right: 'Good, benefits from external foam', winner: 'left' },
      { criterion: 'Vocal Tone Out of Box', left: 'Warm, smooth broadcast mids', right: 'Brighter presence peak (~4 kHz)', winner: 'left' },
    ],
    faqs: [
      { q: 'Does a more expensive microphone make hitting -16 LUFS easier?', a: 'Yes indirectly: lower self-noise and better room rejection let you apply clean gain and gentle limiting without lifting distracting room hiss.' },
    ],
  },
];

export const STANDARD_GUIDES: StandardGuideSpec[] = [
  {
    slug: 'itu-r-bs-1770-4-k-weighting-explained',
    title: 'ITU-R BS.1770-4 K-Weighting & Gated LUFS Math Explained',
    metaTitle: 'ITU-R BS.1770-4 K-Weighting & LUFS Algorithm Guide',
    metaDesc: 'How LUFSDeck calculates true ITU-R BS.1770-4 Integrated LUFS locally: 2-stage K-weighting biquad filter, 400ms overlapping blocks, and -70/-10 LU gating.',
    category: 'DSP Engineering',
    readMin: 6,
    tldr: 'True LUFS passes audio through a 2-stage K-weighting filter (high-shelf head acoustics + 38 Hz RLB high-pass), integrates 400ms blocks with 75% overlap, and discards silence via dual -70 LUFS absolute and -10 LU relative gates.',
    studioHref: '/#lufs-deck',
    studioLabel: 'Run Local ITU-1770 Analysis Now →',
    recommendedPartners: ['pluginboutique', 'sweetwater'],
    sections: [
      {
        heading: 'Why K-Weighting Beats Raw RMS',
        paragraphs: [
          'Human ears are far more sensitive to 2 kHz-5 kHz speech presence than to 30 Hz sub-bass rumble. ITU-R BS.1770-4 applies a +4 dB high-shelf filter above 1.5 kHz and a second-order high-pass filter below 38 Hz so the meter mirrors true psychoacoustic loudness.',
          'Dual gating then prevents quiet pauses between sentences from dragging down your average score: first an absolute gate drops blocks below -70 LUFS, then a relative gate drops blocks more than 10 LU below the ungated average.',
        ],
        formula: 'LUFS = -0.691 + 10 * log10( sum(G_i * z_i) )  |  Absolute Gate: -70 LUFS · Relative Gate: -10 LU',
      },
    ],
    whoShouldSkip: 'Skip coding custom biquad coefficients by hand unless building an audio plugin: LUFSDeck executes the exact ITU-1770-4 filter pipeline locally inside your browser.',
    faqs: [
      { q: 'Why does my DAW peak meter say -1 dB while LUFS reads -18 LUFS?', a: 'Peak meters show instantaneous millisecond transients (like a snare hit), whereas Integrated LUFS averages perceived energy over the entire program.' },
    ],
  },
  {
    slug: 'true-peak-intersample-clipping-guide',
    title: 'True Peak (dBTP) & Inter-Sample Clipping: Why -1.0 dBTP Matters',
    metaTitle: 'True Peak (dBTP) & Inter-Sample Clipping Guide (2026)',
    metaDesc: 'Learn why 0.0 dBFS WAV files clip to +1.5 dBTP on Spotify AAC and Apple Music, and how 4x oversampled True Peak limiting eliminates digital distortion.',
    category: 'Mastering',
    readMin: 5,
    tldr: 'Standard sample-peak meters miss waveform arches occurring BETWEEN digital samples. Cap your final limiter at -1.0 dBTP (or -2.0 dBTP for hot club masters / US TV) to survive AAC, Ogg, and MP3 encoding cleanly.',
    studioHref: '/#lufs-deck',
    studioLabel: 'Inspect True Peak Headroom Live →',
    recommendedPartners: ['pluginboutique', 'bhaudio'],
    sections: [
      {
        heading: 'Safe True Peak Ceilings by Delivery Target',
        paragraphs: [
          'Lossy codecs (AAC, Ogg Vorbis, MP3, Opus) discard high-frequency phase information, routinely adding +0.5 to +1.5 dB of peak overshoot on dense mixes.',
        ],
        bullets: [
          'Spotify / YouTube / Apple Podcasts / EBU R128: -1.0 dBTP max.',
          'Hot masters louder than -11 LUFS on Spotify: -2.0 dBTP recommended.',
          'US TV ATSC A/85 & Netflix Cinema: -2.0 dBTP mandatory ceiling.',
          'Audible / ACX Audiobooks: -3.0 dB peak mandatory ceiling.',
        ],
      },
    ],
    whoShouldSkip: 'Skip obsessing over -0.9 vs -1.1 dBTP on uncompressed 24-bit archival stems that will still be mixed downstream.',
    faqs: [
      { q: 'Does setting a limiter to -1.0 dBTP make my track sound quieter?', a: 'No: 1 dB of peak ceiling barely alters perceived loudness while saving your chorus from harsh crunch on AirPods and Bluetooth speakers.' },
    ],
  },
  {
    slug: 'podcast-vocal-chain-to-hit-16-lufs',
    title: '5-Step Podcast Vocal Chain to Hit -16 LUFS Cleanly Every Episode',
    metaTitle: 'Podcast Vocal Chain for -16 LUFS: 5-Step Mixing Guide',
    metaDesc: 'Exact 5-step podcast processing chain (80 Hz HPF, gentle 3:1 compression, de-esser, -16 LUFS normalization, -1 dBTP limiter) for broadcast-grade speech.',
    category: 'Podcasting',
    readMin: 6,
    tldr: 'Hit clean -16 LUFS speech without pumping room noise by following 5 stages in order: 80 Hz High-Pass Filter -> Subtractive EQ -> 3:1 Vocal Compressor (3-5 dB GR) -> Integrated LUFS Normalize to -16 -> -1.0 dBTP Brickwall Limiter.',
    studioHref: '/platforms/apple-podcasts-lufs/',
    studioLabel: 'Normalize Podcast WAV to -16 LUFS →',
    recommendedPartners: ['riverside', 'sweetwater'],
    sections: [
      {
        heading: 'Start With Clean Local Capture',
        paragraphs: [
          'No limiter can fix compressed Zoom dropouts. Recording separate local 48 kHz WAV tracks (via Riverside.fm or a local hardware recorder) gives you clean headroom before running LUFSDeck normalization.',
        ],
        bullets: [
          '1. High-Pass Filter at 80 Hz (12 dB/oct) removes desk bumps and AC rumble before metering.',
          '2. Gentle 3:1 compressor (10ms attack, 80ms release) tames sudden laughs by 3-5 dB.',
          '3. Target -16.0 LUFS Integrated and -1.0 dBTP True Peak on final export.',
        ],
      },
    ],
    whoShouldSkip: 'Skip heavy 10:1 radio broadcast crushing on intimate storytelling podcasts: keeping 6-9 LU dynamic range prevents listener ear fatigue over 60-minute episodes.',
    faqs: [
      { q: 'Should I normalize before or after adding intro music?', a: 'Level each speaker track first so host and guest match, duck music 15 dB under speech, then verify the final full mix at -16.0 LUFS.' },
    ],
  },
  {
    slug: 'youtube-audio-mastering-checklist',
    title: 'YouTube Audio Loudness Checklist: Never Upload a Quiet Video Again',
    metaTitle: 'YouTube Audio Mastering & -14 LUFS Checklist (2026)',
    metaDesc: 'Fix quiet Premiere Pro and DaVinci Resolve exports: hit -14.0 LUFS Integrated and -1.0 dBTP so YouTube Stats for Nerds reads 0.0 dB.',
    category: 'Video Creators',
    readMin: 5,
    tldr: 'Because YouTube turns loud videos down to -14 LUFS but NEVER boosts quiet ones, exporting raw camera audio at -23 LUFS cuts your perceived energy in half. Normalize your final dialogue stem to -14.0 LUFS / -1.0 dBTP before rendering.',
    studioHref: '/platforms/youtube-lufs/',
    studioLabel: 'Check Video Audio Against YouTube -14 LUFS →',
    recommendedPartners: ['bhaudio', 'sweetwater'],
    sections: [
      {
        heading: 'Music Bed vs Voice Balance for Retention',
        paragraphs: [
          'Viewers click off videos with muffled or fatiguing audio within 10 seconds. Keep dialogue anchored around -14 to -15 LUFS and park background BGM tracks at -30 to -34 LUFS with a gentle dip around 2.5 kHz.',
        ],
      },
    ],
    whoShouldSkip: 'Skip normalizing ambient ASMR rain or sleep videos to -14 LUFS: gentle ambient content naturally belongs around -20 to -24 LUFS.',
    faqs: [
      { q: 'Does DaVinci Resolve have a built-in YouTube LUFS export?', a: 'Yes, under Deliver -> Audio -> Normalize Audio -> YouTube (-14 LUFS), and you can double-check any rendered clip in LUFSDeck in 2 seconds.' },
    ],
  },
  {
    slug: 'acx-audiobook-compliance-troubleshooting',
    title: 'Passing Audible ACX Audio QC on the First Upload (-20 LUFS / -3 dB)',
    metaTitle: 'Audible ACX Audio QC Checklist: Fix Rejections (2026)',
    metaDesc: 'Solve the 3 most common Audible ACX automated rejections: RMS outside -23 to -18 dB, peaks over -3.0 dB, and room noise floor louder than -60 dB.',
    category: 'Audiobooks',
    readMin: 5,
    tldr: 'Every ACX chapter must hit three strict specs simultaneously: loudness between -23 and -18 dB RMS (~-20 LUFS), hard peaks <= -3.0 dB, and room-tone noise floor <= -60 dB, exported as 192 kbps CBR MP3 at 44.1 kHz.',
    studioHref: '/platforms/audible-acx-rms-lufs/',
    studioLabel: 'Check Chapter Against ACX Limits →',
    recommendedPartners: ['sweetwater', 'thomann'],
    sections: [
      {
        heading: 'The 3-Number ACX Pass Formula',
        paragraphs: [
          'ACX rejections almost always come from a single stray plosive peaking at -2.4 dB or an air conditioner pushing room tone to -56 dB. Run a brickwall limiter at -3.2 dBTP and verify every chapter before zipping your book.',
        ],
      },
    ],
    whoShouldSkip: 'Skip applying aggressive noise gates that chop off breath endings to silence (-infinity dB): ACX human reviewers reject unnatural dead-silence gaps.',
    faqs: [
      { q: 'Does ACX require mono or stereo chapters?', a: 'Mono is strongly recommended for spoken audiobooks, and all chapters in a title must match the same channel format.' },
    ],
  },
  {
    slug: 'dynamic-range-lra-vs-loudness-war',
    title: 'Loudness Range (LRA) & Crest Factor: Ending the Loudness War',
    metaTitle: 'Loudness Range (LRA) & Dynamic Range Guide (2026)',
    metaDesc: 'Understand EBU Loudness Range (LRA) and Crest Factor so your masters sound punchy, open, and louder AFTER streaming normalization turns squashed tracks down.',
    category: 'Mastering',
    readMin: 5,
    tldr: 'When streaming apps level all tracks to -14 LUFS, hyper-compressed -6 LUFS tracks get turned down 8 dB and sound flat and lifeless, while dynamic -12 to -14 LUFS masters retain explosive drum transients and wide emotional lift.',
    studioHref: '/#lufs-deck',
    studioLabel: 'Inspect Your Track LRA & Dynamic Range →',
    recommendedPartners: ['pluginboutique', 'thomann'],
    sections: [
      {
        heading: 'Healthy LRA Ranges by Genre',
        paragraphs: [
          'Loudness Range (LRA, measured in LU) quantifies the spread between the quietest 10% and loudest 95% of your program.',
        ],
        bullets: [
          'Podcasts & Commercial Ads: 4 to 7 LU (consistent intelligibility everywhere).',
          'Modern Pop / Rock / Electronic: 5 to 9 LU (tight punch with chorus lift).',
          'Acoustic / Jazz / Classical / Cinema: 10 to 18 LU (natural expressive dynamics).',
        ],
      },
    ],
    whoShouldSkip: 'Skip chasing 14 LU dynamic range on club techno or festival dubstep: dense 5-6 LU energy is an intentional aesthetic choice on dancefloors.',
    faqs: [
      { q: 'What is a healthy Crest Factor (Peak minus LUFS)?', a: 'Around 10 to 13 dB for punchy modern music and 12 to 15 dB for clean natural podcast speech.' },
    ],
  },
];

export function evaluateLoudnessCompliance(
  integratedLufs: number,
  truePeakDbtp: number,
  targetId: string
) {
  const target = PLATFORM_TARGETS.find((p) => p.id === targetId || p.slug === targetId) || PLATFORM_TARGETS[0];
  const gainDeltaDb = Number((target.targetLufs - integratedLufs).toFixed(2));
  const predictedPlaybackGainDb =
    gainDeltaDb > 0 && !target.turnsUpQuiet ? 0 : gainDeltaDb;
  const peakOk = truePeakDbtp <= target.maxTruePeakDb + 0.05;
  const lufsOk = Math.abs(integratedLufs - target.targetLufs) <= target.toleranceLu;
  const status = peakOk && lufsOk ? 'PASS' : !peakOk ? 'CLIP_RISK' : gainDeltaDb < 0 ? 'ATTENUATED' : 'TOO_QUIET';
  return {
    platform: target.name,
    targetLufs: target.targetLufs,
    maxTruePeakDb: target.maxTruePeakDb,
    measuredLufs: Number(integratedLufs.toFixed(2)),
    measuredTruePeakDbtp: Number(truePeakDbtp.toFixed(2)),
    recommendedGainDb: gainDeltaDb,
    platformPlaybackShiftDb: predictedPlaybackGainDb,
    turnsUpQuiet: target.turnsUpQuiet,
    peakOk,
    lufsOk,
    status,
  };
}

export function getPlatformBySlug(slug: string): PlatformTarget | undefined {
  return PLATFORM_TARGETS.find((p) => p.slug === slug);
}
export function getComparisonBySlug(slug: string): ComparisonSpec | undefined {
  return COMPARISONS.find((c) => c.slug === slug);
}
export function getStandardBySlug(slug: string): StandardGuideSpec | undefined {
  return STANDARD_GUIDES.find((s) => s.slug === slug);
}
