(function () {
  'use strict';

  // Each cue is a minimum interval (ms) and a little score. Notes are
  // [delay ms, MIDI pitch, length ms, level, optional end pitch, triangle].
  const cues = {
    tap:     [65,  [[0, 76, 88, .35, 81]]],
    start:   [400, [[0, 60, 195, .40, 60, 1], [72, 67, 150, .35], [146, 72, 195, .38], [235, 76, 290, .35]]],
    ready:   [250, [[0, 67, 150, .37], [84, 74, 210, .34]]],
    charge:  [430, [[0, 48, 420, .38, 72, 1], [95, 67, 330, .22, 79], [250, 76, 210, .15, 84]]],
    shoot:   [92,  [[0, 80, 155, .39, 55], [9, 67, 102, .20, 52, 1]]],
    hit:     [75,  [[0, 57, 118, .57, 39, 1], [6, 75, 80, .22, 69]]],
    shield:  [250, [[0, 62, 260, .32, 69], [55, 74, 290, .26], [103, 81, 315, .19]]],
    block:   [115, [[0, 51, 150, .45, 44, 1], [6, 78, 180, .26], [38, 85, 165, .14]]],
    hurt:    [260, [[0, 62, 170, .40, 56, 1], [103, 55, 245, .48, 43, 1]]],
    jump:    [160, [[0, 46, 230, .41, 74, 1], [54, 62, 190, .24, 81]]],
    punch:   [100, [[0, 52, 175, .78, 27, 1], [17, 65, 84, .32, 36]]],
    impact:  [36,  [[0, 64, 84, .60, 30, 1], [2, 47, 155, .63, 31],
                    [4, 86, 88, .15, 68]]],
    dash:    [155, [[0, 75, 175, .30, 43, 1], [35, 49, 180, .37, 34]]],
    parry:   [180, [[0, 51, 150, .50, 35], [0, 85, 320, .32, 86],
                    [32, 92, 310, .17], [84, 74, 335, .25, 81, 1]]],
    combo:   [280, [[0, 66, 150, .29, 69, 1], [60, 73, 160, .29, 76, 1],
                    [115, 78, 260, .32, 81, 1]]],
    rage:    [800, [[0, 34, 700, .62, 53, 1], [10, 35, 710, .38, 54, 1],
                    [200, 55, 450, .31, 62], [455, 52, 580, .65, 27, 1]]],
    laser:   [180, [[0, 92, 200, .27, 55], [4, 81, 355, .39, 45, 1],
                    [30, 60, 330, .39, 30, 1]]],
    meteor:  [210, [[0, 74, 430, .38, 36, 1], [235, 49, 420, .67, 25, 1]]],
    count:   [165, [[0, 74, 220, .38], [0, 86, 130, .17]]],
    super:   [850, [[0, 43, 430, .48, 67, 1], [70, 60, 220, .32], [135, 67, 210, .30],
                    [200, 76, 230, .28], [270, 84, 355, .25], [320, 60, 700, .60, 36, 1],
                    [310, 84, 670, .35, 43, 1], [365, 72, 770, .27, 36, 1]]],
    warning: [680, [[0, 69, 195, .32, 70], [240, 69, 195, .32, 70]]],
    enemy:   [190, [[0, 46, 210, .46, 54, 1], [76, 57, 176, .24, 48]]],
    win:     [1700, [
      [0, 48, 370, .38, 48, 1], [0, 67, 170, .35], [125, 72, 175, .39],
      [250, 76, 290, .38], [470, 74, 125, .29], [565, 55, 390, .35, 55, 1],
      [565, 79, 315, .36], [813, 76, 165, .30], [935, 81, 225, .30],
      [1125, 60, 660, .40, 60, 1], [1125, 76, 530, .24], [1155, 79, 545, .21],
      [1195, 84, 640, .29]
    ]],
    again:   [340, [[0, 64, 125, .30], [85, 67, 145, .33], [170, 74, 240, .33, 76]]],
    fail:    [950, [[0, 67, 245, .34], [194, 64, 245, .32], [395, 62, 270, .30],
                    [608, 60, 540, .36], [610, 48, 485, .34, 48, 1]]]
  };

  const volume = .20;
  const last = Object.create(null);
  const voices = new Set();
  const finaleVoices = new Set();
  let finale;
  let ctx, master, noise, enabled = true;
  let track = 'off', band = null, timer = null;

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!ctx || ctx.state === 'closed') {
        stopBand();
        stopFinale();
        ctx = new Audio();
        master = ctx.createGain();
        master.gain.value = enabled ? volume : 0;
        master.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        voices.clear();
        for (const key in last) delete last[key];
      } else if (ctx.state === 'running') return;
      const pending = ctx.resume && ctx.resume();
      if (pending && pending.catch) pending.catch(function () {});
      startBand();
      // Older iOS Safari also expects a source to start inside the gesture.
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      silent.connect(master);
      silent.onended = function () { silent.disconnect(); };
      silent.start(0);
    } catch (_) { /* The game also works with audio unavailable. */ }
  }

  function enable(on) {
    enabled = !!on;
    if (!master || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    const gain = master.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(enabled ? volume : 0, now + .012);
    if (!enabled) {
      stopBand();
      stopFinale();
      // Cancel future notes too, so unmuting never resumes a previous jingle.
      voices.forEach(function (v) { v.stop(now + .013); });
      voices.clear();
      for (const key in last) delete last[key];
    } else startBand();
  }

  function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  function note(now, part, mix, pool = mix ? null : voices) {
    const start = now + part[0] / 1000;
    const end = start + part[2] / 1000;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = part[5] === 2 ? 'sawtooth' : part[5] ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(hz(part[1]), start);
    if (part[4] && part[4] !== part[1]) {
      osc.frequency.exponentialRampToValueAtTime(hz(part[4]), start + (end - start) * .83);
    }
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(part[3], start + .008);
    if (mix) env.gain.linearRampToValueAtTime(part[3] * .55, start + (end - start) * .53);
    env.gain.exponentialRampToValueAtTime(.0001, end);
    osc.connect(env);
    env.connect(mix || master);
    osc.onended = function () {
      if (pool) pool.delete(osc);
      osc.disconnect();
      env.disconnect();
    };
    osc.start(start);
    osc.stop(end + .005);
    if (pool) pool.add(osc);
  }

  // Band-pass sweeps supply thruster jets, plasma crackle and drum transients.
  // [delay ms, length ms, centre Hz, end Hz, amplitude]
  const sweeps = {
    shoot: [[0, 70, 3200, 900, .18]],
    jump: [[0, 210, 380, 2900, .50]],
    hit: [[0, 95, 1500, 270, .66]],
    punch: [[0, 180, 1250, 125, 1.10]],
    impact: [[0, 82, 3650, 450, .83]],
    dash: [[0, 225, 3800, 240, .80]],
    parry: [[0, 260, 4400, 1900, .43]],
    rage: [[0, 490, 160, 1250, .62], [460, 470, 820, 110, 1.15]],
    laser: [[0, 300, 3550, 700, .50]],
    meteor: [[0, 310, 2250, 270, .53], [235, 450, 850, 110, 1.16]],
    super: [[0, 335, 400, 4100, .58], [300, 840, 2500, 160, 1.02],
            [455, 570, 1550, 320, .75], [610, 575, 1220, 120, .72]]
  };
  function sweep(now, [delay, length, from, to, level], mix, pool = mix ? null : voices) {
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const t = now + delay * .001, end = t + length * .001;
    src.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, end);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(level, t + .005);
    env.gain.exponentialRampToValueAtTime(.0001, end);
    src.connect(filter);
    filter.connect(env);
    env.connect(mix || master);
    src.onended = () => {
      if (pool) pool.delete(src);
      src.disconnect();
      filter.disconnect();
      env.disconnect();
    };
    src.start(t);
    src.stop(end);
    if (pool) pool.add(src);
  }

  // The result stinger has its own bus and voice pool. A rapid retry can
  // silence the delayed tail without cutting off the next countdown.
  function stopFinale() {
    if (!finale) return;
    const out = finale;
    finale = null;
    if (ctx.state !== 'closed') {
      const t = ctx.currentTime;
      out.gain.setTargetAtTime(0, t, .005);
      finaleVoices.forEach(v => v.stop(t + .024));
    }
    finaleVoices.clear();
    setTimeout(() => out.disconnect(), 40);
  }

  function arena(win, now) {
    stopFinale();
    const out = finale = ctx.createGain();
    const hall = ctx.createGain();
    out.connect(master);
    hall.connect(out);
    // Three finite reflections. The low-pass absorbs the bright upper
    // partials on the way back from opposite sides of the arena.
    const damp = ctx.createBiquadFilter();
    damp.frequency.value = win ? 3600 : 1500;
    hall.connect(damp);
    for (const [time, level, pan] of [[.095,.24,-.7],[.176,.17,.7],[.342,.10,-.32]]) {
      const delay = ctx.createDelay();
      const wet = ctx.createGain();
      delay.delayTime.value = time;
      wet.gain.value = level;
      damp.connect(delay);
      delay.connect(wet);
      if (ctx.createStereoPanner) {
        const side = ctx.createStereoPanner();
        side.pan.value = pan;
        wet.connect(side);
        side.connect(out);
      } else wet.connect(out);
    }
    // A struck steel plate, descending sub and an inharmonic rim.
    const hit = (...part) => note(now, part, hall, finaleVoices);
    const air = (...part) => sweep(now, part, hall, finaleVoices);
    hit(0, 56, 175, .91, 31, 1);
    hit(0, 37, 730, .60, 29);
    hit(6, 69.4, 410, .24, 68.9);
    hit(9, 83.1, 355, .10, 82.3);
    air(0, 510, 3300, 350, 1.04);
    air(35, 905, 760, 95, .81);

    // Band-limited brass, supported by a softer, detuned string register.
    const brass = ctx.createPeriodicWave(new Float32Array(9),
      new Float32Array([0,1,.61,.38,.34,.17,.10,.05,.02]));
    const strings = ctx.createPeriodicWave(new Float32Array(6),
      new Float32Array([0,1,.38,.17,.08,.04]));
    function swell(ms, pitch, length, level, lead = false) {
      const start = now + ms / 1000, end = start + length / 1000;
      const osc = ctx.createOscillator(), env = ctx.createGain();
      osc.setPeriodicWave(lead ? brass : strings);
      osc.frequency.value = hz(pitch);
      osc.detune.setValueAtTime(lead ? -32 : 7, start);
      osc.detune.linearRampToValueAtTime(lead ? -3 : 4, start + .055);
      env.gain.setValueAtTime(0, start);
      env.gain.linearRampToValueAtTime(level, start + (lead ? .023 : .080));
      env.gain.linearRampToValueAtTime(level * .72, start + (end-start) * .57);
      env.gain.exponentialRampToValueAtTime(.0001, end);
      osc.connect(env);
      env.connect(hall);
      osc.onended = () => {
        finaleVoices.delete(osc);
        osc.disconnect();
        env.disconnect();
      };
      finaleVoices.add(osc);
      osc.start(start);
      osc.stop(end + .01);
    }
    // Voicings from the bass up. The victory cadence lifts into D major;
    // the loss settles on a soft, open D minor ninth.
    const chords = win ? [
      [0, 760, 38, 57, 62, 66], [575, 705, 43, 55, 59, 62],
      [1125, 605, 45, 52, 61, 64], [1560, 1860, 38, 57, 62, 66, 74]
    ] : [
      [0, 840, 41, 53, 57, 60], [565, 800, 40, 52, 55, 60],
      [1100, 1680, 38, 50, 53, 57, 64]
    ];
    for (const [at, len, root, ...upper] of chords) {
      swell(at, root, len, .49);
      for (const n of upper) swell(at, n, len, win ? .174 : .165);
    }
    if (win) {
      for (const [at,n,len] of [[45,62,310],[290,69,220],[447,74,208],
          [575,71,505],[955,74,215],[1125,76,350],[1390,73,210],[1560,81,1460]]) {
        swell(at, n, len, .36, true);
      }
      for (const at of [575,1125,1390,1560]) hit(at, 48, 180, .49, 29);
      air(1560, 850, 5100, 760, .72);
      hit(1560, 37, 740, .53, 30);
      [74,78,81,86,90,93,98].forEach((n,i) => hit(1850 + i * 140, n, 670, .105));
    } else {
      for (const [at,n,len] of [[40,65,630],[565,60,620],[1100,57,950]])
        swell(at, n, len, .26, true);
      air(1110, 975, 1200, 120, .51);
      hit(1100, 43, 920, .46, 26);
      hit(1700, 74, 790, .092, 73.8);
      hit(2010, 69, 790, .071, 68.9);
    }
    // Release the finite graph on the audio clock, even when the tab sleeps.
    const tail = ctx.createBufferSource();
    tail.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    tail.connect(out);
    tail.onended = () => {
      tail.disconnect();
      finaleVoices.delete(tail);
      if (finale === out) {
        out.disconnect();
        finale = null;
      }
    };
    finaleVoices.add(tail);
    tail.start(now + (win ? 3.85 : 3.2));
  }

  // "Ignition": 16 eight-bar sections. Each row is a bass note followed
  // by [sixteenth, MIDI, duration in sixteenths] for the horn line.
  const themes = {
    charge: [
      [40,0,64,3,3,71,2,6,76,5,12,74,2,14,71,2],
      [36,0,72,6,7,67,2,10,72,2,12,76,4],
      [43,0,79,5,6,78,2,8,76,3,12,74,4],
      [38,0,69,3,3,74,6,10,66,2,12,69,2,14,71,2],
      [33,0,72,3,3,76,2,6,81,5,12,79,2,14,76,2],
      [36,0,79,6,7,76,2,10,72,2,12,67,4],
      [38,0,69,3,3,74,3,6,78,4,11,76,2,13,74,3],
      [35,0,75,6,7,71,5,14,66,2]
    ],
    drive: [
      [40,0,64,2,3,64,2,6,71,3,10,67,2,12,66,2],
      [40,0,64,4,7,59,2,10,62,2,14,64,2],
      [36,0,67,2,3,67,2,6,72,3,10,71,2,12,67,3],
      [38,0,69,6,8,66,3,12,62,2,14,66,2],
      [40,0,64,2,3,67,2,6,71,3,10,76,2,12,74,2],
      [40,0,71,5,6,67,2,8,66,2,10,64,4],
      [33,0,69,3,3,72,3,6,76,4,12,72,4],
      [35,0,71,6,8,75,4,12,78,3]
    ],
    sky: [
      [36,0,76,7,8,72,3,11,67,5],
      [38,0,74,6,7,69,2,10,74,3,13,78,3],
      [40,0,79,7,7,78,2,9,76,5],
      [43,0,71,3,3,74,3,6,79,6,12,78,4],
      [36,0,76,5,6,72,2,8,76,2,10,79,6],
      [33,0,81,8,9,79,3,12,76,4],
      [35,0,78,3,3,75,3,6,71,4,11,66,2,13,71,3],
      [40,0,76,11,12,71,2,14,74,2]
    ],
    forge: [
      [40,0,64,6,10,71,3],[41,0,65,7,8,72,5],
      [40,0,64,4,6,67,6],[35,0,66,5,7,63,7],
      [36,0,60,3,4,64,3,8,67,6],[38,0,62,3,4,66,3,8,69,6],
      [35,0,71,6,7,66,5],[35,0,63,3,4,66,3,8,71,4]
    ]
  };
  // Arrangement: theme, intensity (0 = half-time interlude), key shift.
  const scores = {
    battle: [
      ['charge',2,0],['drive',1,0],['drive',2,0],['sky',3,0],
      ['forge',0,0],['charge',2,0],['sky',2,0],['drive',3,0],
      ['forge',1,2],['drive',2,2],['charge',3,2],['sky',1,2],
      ['forge',0,0],['drive',2,0],['sky',3,0],['charge',3,0]
    ],
    boss: [
      ['drive',3,2],['forge',2,2],['charge',3,2],['sky',3,2],
      ['drive',2,0],['charge',3,0],['forge',1,0],['drive',3,0],
      ['sky',2,0],['forge',2,0],['drive',3,2],['charge',2,2],
      ['sky',3,2],['forge',1,2],['drive',3,2],['charge',3,2]
    ]
  };
  let bgmEnabled = true;
  const musicLevel = .46;
  function startBand() {
    if (!enabled || !bgmEnabled || !master || !noise || ctx.state === 'closed' || band || track === 'off') return;
    const boss = track === 'boss', score = scores[track];
    const tick = 15 / (boss ? 164 : 150);
    const mix = band = ctx.createGain();
    mix.gain.value = musicLevel;
    mix.connect(master);

    // Separate harmonic profiles keep the chugging strings, guitar fifths
    // and front-line horns distinct on both laptop speakers and headphones.
    const wave = partials => ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials));
    const horns = wave([0,1,.54,.51,.38,.28,.19,.13,.09,.06,.03]);
    const cello = wave([0,1,.36,.41,.19,.12,.13,.085,.09,.075,.07,.03,.03]);
    const guitar = wave([0,1,.24,.75,.14,.60,.19,.49,.12,.31,.12,.21,.1,.14,.09,.1,.04,.07]);
    const sub = wave([0,1,.36,.14,.04]);
    function lane(pan) {
      if (!ctx.createStereoPanner) return mix;
      const node = ctx.createStereoPanner();
      node.pan.value = pan;
      node.connect(mix);
      return node;
    }
    const left = lane(-.59), right = lane(.59), front = ctx.createGain();
    front.connect(mix);
    const slap = ctx.createDelay(), echo = ctx.createGain();
    slap.delayTime.value = tick * 2.98;
    echo.gain.value = .146;
    front.connect(slap);
    slap.connect(echo);
    echo.connect(right);
    function voice(start, wave, pitch, length, level, output, bend = 0) {
      const osc = ctx.createOscillator(), env = ctx.createGain();
      const end = start + length, attack = wave === horns ? .022 : .005;
      osc.setPeriodicWave(wave);
      osc.frequency.value = hz(pitch);
      if (bend) {
        osc.detune.setValueAtTime(bend, start);
        osc.detune.linearRampToValueAtTime(bend * .04, start + .06);
      }
      env.gain.setValueAtTime(0, start);
      env.gain.linearRampToValueAtTime(level, start + attack);
      env.gain.linearRampToValueAtTime(level * (wave === cello ? .38 : .76), start + length * .72);
      env.gain.exponentialRampToValueAtTime(.0001, end);
      osc.connect(env);
      env.connect(output);
      osc.onended = () => { osc.disconnect(); env.disconnect(); };
      osc.start(start);
      osc.stop(end + .005);
    }
    let i = 0, t = ctx.currentTime + .025;
    function step() {
      const section = (i >> 7) % score.length, bar = (i >> 4) % 8, beat = i % 16;
      const [theme, power, key] = score[section];
      const line = themes[theme][bar], root = line[0] + key;
      const fill = bar === 7 && beat >= 10;
      const accent = beat === 0 || beat === 6 || beat === 10;
      const drum = (...part) => note(t,part,mix);
      const hiss = (...part) => sweep(t,part,mix);

      // Kick, alternating snares, metallic hats and descending tom rolls.
      const kick = power === 0 ? [0,6,14] : power === 3 ?
        [0,2,6,7,8,10,14,15] : bar % 2 ? [0,3,6,8,11,14] : [0,2,6,8,10];
      if (!fill && kick.includes(beat)) {
        drum(0,43,155,accent ? .87 : .66,29);
        drum(0,65,48,.32,32,1);
        hiss(0,60,2870,580,.24);
      }
      if (fill) {
        drum(0,62-(beat-10)*3,177,.51,45-(beat-10)*2,1);
        hiss(0,115,2800,670,.40);
      } else if (power === 0 ? beat === 8 : beat % 8 === 4) {
        drum(0,58,139,.44,52);
        hiss(0,205,3750,1220,.80);
        hiss(15,220,1880,970,.33);
      }
      if (beat === 0 && bar % 4 === 0) {
        hiss(0,990,7450,2350,.49);
        drum(0,39,490,.47,26);
      } else if (beat % 2 === 0 || (power === 3 && beat % 4 === 3))
        hiss(0,beat === 14 ? 170 : 77,8800,5500,beat % 4 === 2 ? .20 : .105);
      if (bar === 7 && beat === 8) hiss(0,770,610,6850,.44);

      // The sub pulses under offbeat bowed accents; power chords are
      // doubled on the sides, with a small pick delay and tuning spread.
      if (!fill && beat % 4 === 0) {
        voice(t+.014,sub,root-12,tick*4,.40,mix);
        if (power !== 0) voice(t+.01,cello,root,tick*1.7,.30,mix,24);
      }
      if (!fill && (accent || (power && [3,7,12,15].includes(beat)))) {
        const sustain = (power === 0 || !beat) ? 3.3 : 1.35;
        const pitch = root + (beat === 7 || beat === 15 ? 7 : 0);
        voice(t,cello,pitch+12,tick*sustain,.22,left,17);
        voice(t+.008,cello,pitch+.04,tick*sustain,.27,right,32);
      }
      if (!fill && power && (accent || (power === 3 && [3,8,14].includes(beat)))) {
        const length = tick * (beat === 0 ? 3.4 : beat === 6 ? 2.4 : 1.56);
        voice(t,guitar,root+.055,length,.24,left,38);
        voice(t+.012,guitar,root+6.95,length,.20,right,31);
        if (power === 3) voice(t+.004,guitar,root+12,length,.14,right,22);
      }
      for (let n = 1; n < line.length; n += 3) {
        if (line[n] !== beat) continue;
        const pitch = line[n+1]+key, length = (line[n+2]+.46)*tick;
        voice(t,horns,pitch,length,power ? .39 : .28,front,-31);
        voice(t+.013,cello,pitch-11.96,length,.23,front,14);
        if (power >= 2) voice(t+.009,horns,pitch+.065,length,.16,left,16);
        if (power === 3 && length > .39) voice(t+.027,guitar,pitch-12.05,length,.14,right,47);
      }
    }
    function schedule() {
      if (band !== mix) return;
      if (ctx.state === 'closed') return stopBand();
      const now = ctx.currentTime;
      if (t < now) t = now + .015;
      while (t < now + .32) {
        step();
        t += tick;
        i++;
      }
    }
    timer = setInterval(schedule, 90);
    schedule();
  }
  function bgm(on) {
    bgmEnabled = !!on;
    if (bgmEnabled) startBand();
    else stopBand();
  }
  function stopBand() {
    clearInterval(timer);
    if (!band) return;
    const old = band;
    band = null;
    if (ctx.state !== 'running') return old.disconnect();
    old.gain.cancelScheduledValues(ctx.currentTime);
    old.gain.setTargetAtTime(0, ctx.currentTime, .012);
    setTimeout(() => old.disconnect(), 90);
  }
  function music(name) {
    const next = name === 'battle' || name === 'boss' ? name : 'off';
    if (next !== 'off') stopFinale();
    if (next !== track) stopBand();
    track = next;
    startBand();
  }

  // Each suit has a wind-up timbre and a short, repeatable contact sound.
  const signatures=[
    [[[0,36,540,.63,77,1],[133,48,500,.4,84],[315,62,320,.36,94]],[[0,510,200,2400,.72]]],
    [[[0,86,340,.27,90],[70,93,470,.18,97],[244,48,190,.27,73,1]],[[86,350,180,6300,.63]]],
    [[[0,70,430,.26],[78,77,370,.22],[155,82,490,.22],[232,89,560,.14]],[[85,430,350,5900,.6]]],
    [[[0,30,680,.86,26,1],[150,41,330,.57,22],[340,33,380,.65,17,1]],[[0,645,130,650,.85],[360,500,730,98,1.1]]],
    [[[0,57,640,.26,96],[138,64,500,.21,101],[321,87,425,.15,68]],[[0,700,490,3200,.72]]],
    [[[0,42,890,.69,23],[145,60,690,.26,42],[241,67,580,.21,40]],[[0,810,1700,188,.8]]]
  ];
  const contacts=[
    [[[0,53,345,.71,23,1],[6,77,200,.22,39]],[[0,320,2700,118,.95]]],
    [[[0,95,213,.21,83],[24,63,194,.4,28,1]],[[0,180,4800,850,1.09]]],
    [[[0,82,155,.21,36,2],[66,38,240,.52,24]],[[0,119,5400,250,1],[62,221,1200,440,.52]]],
    [[[0,49,640,.91,19,1],[82,32,590,.7,20],[194,38,450,.49,24]],[[0,560,880,103,1.2],[100,270,2500,110,.67]]],
    [[[0,84,190,.21,50,1],[16,51,207,.36,25]],[[0,160,3100,410,.66]]],
    [[[0,34,330,.67,23],[17,51,190,.24,69]],[[0,259,900,185,.8]]]
  ];
  contacts.forEach(([notes,noise],i)=>{cues['strike'+i]=[65,notes];sweeps['strike'+i]=noise});
  function play(name) {
    if (!enabled || !ctx || !master || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    if (name === 'victory' || name === 'defeat') {
      if (finale && now - last[name] < 1) return;
      last[name] = now;
      return arena(name === 'victory', now);
    }
    if (!Object.prototype.hasOwnProperty.call(cues, name)) return;
    const cue = cues[name];
    if ((now - last[name]) * 1000 < cue[0]) return;
    if (voices.size >= 26 && name !== 'win' && name !== 'fail' && name !== 'super') return;
    last[name] = now;
    if (band && ['warning','super','rage','hurt','laser'].includes(name)) {
      band.gain.cancelScheduledValues(now);
      band.gain.setTargetAtTime(.23, now, .014);
      band.gain.setTargetAtTime(musicLevel, now + (name === 'super' ? .66 : .24), .10);
    }
    if(name==='super'&&typeof pick!=='undefined'){
      const [notes,rush]=signatures[pick.mech];
      notes.forEach(part=>note(now,part));rush.forEach(part=>sweep(now,part));return
    }
    for (const part of cue[1]) note(now, part);
    if (sweeps[name]) for (const part of sweeps[name]) sweep(now, part);
  }

  window.SFX = { unlock, enable, play, music, bgm };
})();
