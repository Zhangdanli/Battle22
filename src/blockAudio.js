(() => {
  'use strict';

  function createAudio(cues, bpm, beat) {
    const eighth = 30 / bpm;
    let ctx, enabled = true, musicOn = false, timer, next, step = 0;
    const band = new Set(), effects = new Set();
    const last = new Map();
    const hz = pitch => 440 * 2 ** ((pitch - 69) / 12);

    // Keep scheduled notes in their own group so pausing the music doesn't
    // interrupt a line clear. Muting cancels even notes that haven't begun.
    function silence(group) {
      if (ctx && ctx.state !== 'closed') {
        const t = ctx.currentTime;
        for (const {osc, env, start} of group) {
          const g = env.gain;
          if (start >= t) {
            osc.stop(t);
            continue;
          }
          if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t);
          else {
            const level = g.value;
            g.cancelScheduledValues(t);
            g.setValueAtTime(level, t);
          }
          g.setTargetAtTime(0, t, .006);
          osc.stop(t + .032);
        }
      }
      group.clear();
    }

    function note(group, t, pitch, duration, level, endPitch = pitch, attack = .007, pan = 0) {
      const osc = ctx.createOscillator(), env = ctx.createGain();
      const side = pan && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      const voice = {osc, env, start:t};
      const end = t + duration;
      osc.type = pitch < 50 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(hz(pitch), t);
      if (endPitch !== pitch) osc.frequency.exponentialRampToValueAtTime(hz(endPitch), t + duration * .65);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(level, t + attack);
      if (attack > .1) env.gain.linearRampToValueAtTime(level * .72, t + duration * .7);
      env.gain.exponentialRampToValueAtTime(.00001, end);
      osc.connect(env);
      if (side) {
        side.pan.value = pan;
        env.connect(side);
        side.connect(ctx.destination);
      } else env.connect(ctx.destination);
      group.add(voice);
      osc.onended = () => {
        group.delete(voice);
        osc.disconnect();
        env.disconnect();
        side?.disconnect();
      };
      osc.start(t);
      osc.stop(end + .002);
    }

    function play(name) {
      if (!enabled || !ctx || ctx.state === 'closed' || !Object.hasOwn(cues, name)) return;
      const t = ctx.currentTime;
      if (t - last.get(name) < .055 || (name === 'lock' && t - last.get('drop') < .09)) return;
      if (name === 'start' || name === 'over' || name === 'win') silence(effects);
      last.set(name, t);
      for (const [delay, ...args] of cues[name]) note(effects, t + delay, ...args);
    }

    const instrument = (...args) => note(band, ...args);
    function schedule() {
      const now = ctx.currentTime;
      if (next < now) next = now + .016;
      while (next < now + .27) {
        beat(next, step++, instrument);
        next += eighth;
      }
    }
    function sync() {
      if (!enabled || !musicOn || ctx?.state !== 'running') {
        clearInterval(timer);
        timer = null;
        silence(band);
      } else if (timer == null) {
        next = ctx.currentTime + .02;
        schedule();
        timer = setInterval(schedule, 95);
      }
    }
    function unlock() {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        if (!ctx || ctx.state === 'closed') {
          effects.clear();
          last.clear();
          ctx = new Audio();
          ctx.onstatechange = sync;
        }
        if (ctx.state !== 'running') ctx.resume().catch(() => {});
        sync();
      } catch { /* Playing without Web Audio is supported. */ }
    }
    function enable(on) {
      enabled = !!on;
      if (!enabled) { silence(effects); last.clear(); }
      sync();
    }
    function music(on) {
      musicOn = !!on;
      sync();
    }
    return {unlock, enable, music, play};
  }

  // Delay, pitch, duration, amplitude, optional glide target.
  const blockCues = {
    move:   [[0,69,.094,.035,72]],
    rotate: [[0,72,.15,.052],[.043,79,.21,.034]],
    drop:   [[0,72,.14,.055,49],[.053,46,.23,.10,34]],
    lock:   [[0,55,.16,.060,48],[0,76,.081,.025]],
    ready:  [[0,67,.25,.060],[.08,74,.37,.041]],
    start:  [[0,55,.5,.076],[.085,69,.32,.051],[.17,72,.55,.057],[.32,79,.67,.043]],
    clear:  [[0,60,.44,.069],[.05,67,.45,.062],[.12,76,.54,.052],[.19,81,.64,.033]],
    bonus:  [[0,48,.73,.089],[.04,67,.54,.055],[.09,72,.6,.052],[.16,76,.6,.048],
             [.24,81,.73,.041],[.31,84,.8,.033],[.47,79,.68,.028]],
    over:   [[0,69,.55,.057],[.16,67,.55,.062],[.38,62,.57,.057],[.61,60,.87,.056],[.61,48,1,.079]]
  };

  // 94 BPM. Each voicing contains the bass, a three-note pad, and a
  // high extension. Syncopated chimes move between the stereo channels.
  const chords = [
    [41,57,60,64,67], [43,55,59,62,69], [40,55,59,62,67], [45,57,60,64,71],
    [38,53,57,60,64], [43,55,60,62,69], [36,55,59,64,67], [40,55,57,62,69],
    [41,57,60,64,69], [40,55,60,64,67], [38,53,57,60,67], [43,55,59,62,69],
    [45,57,60,64,67], [40,55,59,62,71], [41,57,60,64,67], [43,55,60,62,69]
  ];
  const patterns = [
    [0,0,3,4,0,0,2,0], [1,0,0,3,0,2,0,4],
    [0,4,0,3,2,0,0,1], [3,0,0,2,0,0,4,0]
  ];
  function blockBeat(t, i, note) {
    const bar = Math.floor(i / 8), pos = i % 8;
    const notes = chords[bar % chords.length];
    const section = Math.floor(bar / 4) % 8;
    if (!pos) {
      for (let j = 1; j <= 3; j++) {
        note(t, notes[j], 3.35, .019, notes[j] + (j - 2) * .06, .44, (j - 2) * .46);
      }
      note(t, notes[0], 2.3, .067, notes[0], .033);
    }
    const index = patterns[(bar + Math.floor(section / 2)) % 4][pos];
    if (index && (section !== 6 || pos < 4)) {
      const pitch = notes[index] + 12, pan = index % 2 ? .33 : -.33;
      note(t, pitch, 1.06, .026, pitch, .013, pan);
      note(t + .47, pitch, .94, .007, pitch, .022, -pan);
    }
    if (section !== 6) {
      if (!pos || (pos === 4 && section)) note(t, 47, .22, .062, 32);
      if (pos === 5 && section % 2) note(t, notes[0] + 12, .76, .031);
      if (section >= 2 && (pos === 2 || pos === 6)) note(t, 79, .059, .011, 64);
    }
  }

  const raceCues = {
    ready:   [[0,69,.24,.072],[0,81,.10,.022]],
    start:   [[0,50,.5,.084],[0,74,.37,.075],[.089,78,.28,.056],[.175,81,.68,.058]],
    star:    [[0,81,.10,.035],[.052,86,.21,.029]],
    gem:     [[0,78,.15,.037],[.052,85,.26,.034],[.104,90,.22,.018]],
    ingot:   [[0,74,.24,.038],[.06,81,.29,.04],[.12,86,.32,.035],[.18,90,.34,.026]],
    jump:    [[0,60,.28,.057,83],[.045,67,.2,.021,86]],
    slide:   [[0,71,.21,.052,44],[.04,56,.17,.037,40]],
    hit:     [[0,49,.41,.11,29],[0,55,.22,.072,44],[.08,42,.31,.061,31]],
    clear:   [[0,69,.2,.046],[.078,74,.31,.038]],
    perfect: [[0,62,.28,.049],[.05,69,.24,.043],[.10,78,.28,.039],[.15,83,.47,.034]],
    finish:  [[0,74,.33,.052],[.11,78,.3,.049],[.21,81,.61,.048]],
    win:     [[0,50,.65,.082],[0,69,.24,.066],[.12,74,.26,.065],[.24,78,.3,.053],
              [.42,81,.42,.052],[.68,74,1,.055],[.68,78,1,.043],[.68,86,1.19,.041],[.68,38,.87,.084]]
  };

  // A bouncing bass, offbeat chord stabs and a mallet melody in D major.
  // Alternate the answer to the four-bar phrase on each pass.
  const raceChords = [
    [38,57,62,66,69], [45,57,61,64,69], [47,59,62,66,71], [43,55,59,62,67],
    [38,57,62,66,69], [42,54,57,61,66], [43,55,59,62,67], [45,57,61,64,69]
  ];
  const hooks = [
    [3,0,4,0,0,3,2,1], [2,0,0,1,3,0,0,0],
    [0,2,3,4,0,0,3,0], [3,0,0,2,1,0,0,3]
  ];
  function raceBeat(t, i, note) {
    const bar = Math.floor(i / 8), pos = i % 8, phrase = Math.floor(bar / 4);
    const chord = raceChords[bar % 8];
    if (!(pos % 2)) {
      note(t, 47, .19, .066, 29);
      note(t, chord[0] + (pos === 6 ? 7 : 0), .42, .055);
      if (pos === 2 || pos === 6) note(t, 78, .074, .020, 49);
    } else {
      for (let j = 1; j <= 3; j++) note(t, chord[j], .21, .017, chord[j], .009, (j-2)*.32);
    }
    const hook = hooks[(bar + (phrase % 3) * 2) % 4];
    if (hook[pos]) {
      const pitch = chord[hook[pos]];
      note(t, pitch, .51, .041);
      note(t, pitch + 12, .18, .012);
    }
  }

  window.BlockAudio = createAudio(blockCues, 94, blockBeat);
  window.RaceAudio = createAudio(raceCues, 132, raceBeat);
})();
