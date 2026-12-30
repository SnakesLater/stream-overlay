import { paintPromo, promoReveal } from './promo-banners.js';
import { ARENAS, faceoffLandscape } from './artwork/faceoff-landscape.js';
import { fighterBodies, paintOverdrive, updatedRecords } from './artwork/faceoff-overdrive.js';
import { replayState } from './faceoff-replay.js';
import { paintAsciiFaceoff } from './artwork/faceoff-ascii.js';
import { drawArena, paintFaceoff } from './artwork/faceoff-arena.js';

// All times are relative to the accepted challenge, in milliseconds.
export const READY = 2700, SPAM = 4100;
export function timing(seconds = 9) {
  const close = SPAM + Math.min(30, Math.max(3, Number(seconds) || 9)) * 1000;
  const contact = close + 1100;
  const end = contact + (close - READY) + 320;
  return { ready: READY, spam: SPAM, close, contact, end, finish: end + 2300 };
}

const TAUNTS = [
  'Square up, snack size!',
  'Duel me, you crouton!',
  'Catch these pixels!',
  'Best two out of fist?',
  'Parry this bad idea!',
  'I cast hands. Your move.',
];
export function faceoffChat(clock = timing()) {
  let lines = [], lastLine, nextDrop = Math.random() < .5;
  function nextLine() {
    if (!lines.length) {
      lines = TAUNTS.slice();
      for (let i=lines.length-1;i>0;i--) {
        const j=Math.floor(Math.random()*(i+1));
        [lines[i],lines[j]]=[lines[j],lines[i]];
      }
      if (lines.at(-1)===lastLine) [lines[0],lines[lines.length-1]]=[lastLine,lines[0]];
    }
    lastLine=lines.pop();
    return lastLine;
  }
  // Real votes carry server-relative offsets so all viewers replay the same
  // contest. Preview fixtures enter through this same path.
  function serverEvent(event,now) {
    if (!event) return;
    if (event.fighters) {
      const fighters = event.fighters.map((f,i)=>({...f,
        color:/^#[\da-f]{6}$/i.test(f.color)?f.color:'#d4e4ff',
        outfit:i===event.attacker?'gi':'armor'}));
      round={...event,start:now,fighters,taunt:nextLine(),drop:nextDrop,votes:[],liveVotes:[]};
      nextDrop=!nextDrop;
    } else if(round) {
      const {elapsed,side}=event;
      if(elapsed<clock.close) round.votes.push({time:elapsed-READY,side});
      else round.liveVotes.push({time:Math.max(0,elapsed-clock.contact),side});
    }
  }
  const recent = new Map();
  let round = null;
  function observe(message, now) {
    const parts = message.segments || [];
    const faces = parts.filter(p => p.type === 'emote' && p.code);
    if (!faces.length || !message.user) return;
    const login = (message.login || message.user).toLowerCase();
    const line = parts.map(p => p.type === 'emote' ? p.code : p.value).join('').trim();
    const cmd = /^!(3VE|EV3|3V3)\s+(\S+)\s+@(\w+)$/i.exec(line);
    const fighter = { ...faces.at(-1), name: message.user, color: /^#[\da-f]{6}$/i.test(message.color) ? message.color : '#d4e4ff' };
    if (round && now >= round.start + clock.finish) round = null;
    if (cmd) {
      const target = cmd[3].toLowerCase();
      const rival = recent.get(target);
      if (round || login === target || !rival || faces.length !== 1 || cmd[2] !== fighter.code || rival.code === fighter.code) return;
      const left = cmd[1].toUpperCase() !== 'EV3';
      const challenger = {...fighter, outfit:'gi'};
      const defender = {...rival, outfit:'armor'};
      round = { start:now, taunt:nextLine(), drop:nextDrop, attacker:left ? 0 : 1,
        fighters:left ? [challenger, defender] : [defender, challenger], votes:[], liveVotes:[] };
      nextDrop = !nextDrop;
    } else if (round) {
      const time = now - round.start - READY;
      const matches = round.fighters.map(f => faces.some(p => p.code === f.code));
      const elapsed = now - round.start;
      if (time >= 0 && elapsed < clock.end && matches[0] !== matches[1]) {
        const side = matches[0] ? 0 : 1;
        if (elapsed < clock.close) round.votes.push({time,side});
        else round.liveVotes.push({time:Math.max(0,elapsed-clock.contact),side});
      }
    }
    recent.delete(login);
    recent.set(login, fighter);
    if (recent.size > 4096) recent.delete(recent.keys().next().value);
  }
  return { observe, serverEvent, get round() { return round; } };
}

function shuffled(values) {
  const bag = values.slice();
  for (let i=bag.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [bag[i],bag[j]]=[bag[j],bag[i]];
  }
  return bag;
}

// Page-local exhibition. Feed the same replay and result code as live voting.
export function faceoffPreview(clock, loop, preset, pin) {
  const roster = ['Nova','Comet','Bolt','Hoot','Shade','Drift'];
  let winners = [], arenas = [];
  function nextArena(previous) {
    if (ARENAS.includes(pin)) return pin;
    if (!loop) return ARENAS[0];
    if (!arenas.length) {
      arenas = shuffled(ARENAS);
      if (arenas.at(-1) === previous) arenas.unshift(arenas.pop());
    }
    return arenas.pop();
  }
  return previous => {
    const records = previous
      ? updatedRecords(previous.records, replayState(previous,clock.end,clock).score)
      : {lifetime:[[18,9,2],[14,11,1]],pair:[4,3,1]};
    const codes = loop
      ? shuffled(roster.filter(code=>!previous?.fighters.some(f=>f.code===code)))
      : roster;
    const fighters = [
      {name:'Echo',color:'#ff9677',code:codes[0]},
      {name:'Relay',color:'#80e8ef',code:codes[1]},
    ];
    const bodies = fighterBodies(null,preset,previous?.bodies);
    const arenaName = nextArena(previous?.arenaName);
    const span = clock.close - READY;
    if (!loop) {
      const votes = [[350,0],[650,0],[1100,0],[2300,1],[3250,1],[4050,1],[4940,1],[5400,1]]
        .map(([time,side])=>({time:time/6000*span,side}));
      const liveVotes = [[.31,0],[.34,0],[.52,1],[.74,1],[.76,1],[.79,1],[.91,0]]
        .map(([fraction,side])=>({time:fraction*(clock.end-clock.contact),side}));
      return {fighters,bodies,records,votes,liveVotes,arenaName};
    }
    if (!winners.length) winners=shuffled([0,0,1,1]);
    const winner=winners.pop();
    // Only Echo and Relay compete here, always on the same sides. Seed a
    // defending champion so the first shuffle shows a defense and a transfer.
    const title = previous?.resultTitle ?? {holder:winner, streak:3};
    const resultTitle = {holder:winner, streak:title.holder===winner ? title.streak+1 : 1};
    const losing=4+Math.floor(Math.random()*5);
    const winning=losing+1+Math.floor(Math.random()*4);
    const sides=shuffled([...Array(winning).fill(winner),...Array(losing).fill(1-winner)]);
    // Interleave recorded votes and live pulses, keeping each stream chronological.
    const votes=[],liveVotes=[];
    sides.forEach((side,i)=>{
      const time=(i+.25+Math.random()*.5)*span/sides.length;
      (i%2 ? liveVotes : votes).push({time,side});
    });
    return {fighters,bodies,records,votes,liveVotes,arenaName,title,resultTitle};
  };
}

export function mountFaceoff(canvas, preview, pinned, panel) {
  const params = new URLSearchParams(location.search);
  const ascii = params.get('faceoffStyle') === 'ascii';
  const canyon = params.get('faceoffStyle') === 'canyon';
  const clock = timing(params.get('faceoffSeconds'));
  const game = faceoffChat(clock), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const demo = preview === 'faceoff';
  const loop = demo && params.get('loop') === '1';
  const nextPreview = demo && faceoffPreview(clock,loop,params.get('bodies'),params.get('arena'));
  const enabled = demo || (!pinned && !preview);
  let visible = !document.hidden, timer, loaded, arena;
  let covering = false;
  let fixtures = [], fixtureIndex = 0, nextPromo = 1000;
  const ctx = canvas.getContext('2d');
  let reported, pausedAt = visible ? null : performance.now();
  function startPreview(now) {
    nextPromo = 1000;
    const {votes,liveVotes,...event}=nextPreview(game.round);
    game.serverEvent({...event,attacker:0,demo:true},now);
    Object.assign(game.round,{votes,liveVotes});
    loadFighters();
  }
  function report(round, now) {
    if (!panel || demo || !round || round === reported || now - round.start < clock.end) return;
    reported = round;
    const { lead, score, reversal } = replayState(round,clock.end,clock);
    if (!lead || !Number.isFinite(reversal)) return;
    const winner = lead > 0 ? 0 : 1;
    const left = Math.max(0,(clock.end-clock.contact-reversal)/1000);
    panel.updateActivity({event: { id: 'faceoff-'+round.start, kind:'faceoff', actor:round.fighters[winner].name,
      detail:score[winner]+'–'+score[1-winner]+' · took lead with '+left.toFixed(1)+'s left',
      sequence:Math.max(1,Math.round(round.start)), received_at:Math.round(Date.now()-(now-round.start-clock.end)) }});
  }
  function draw() {
    clearTimeout(timer);
    const now = performance.now();
    if (visible && loop && now-game.round.start >= clock.finish) startPreview(now);
    const r = game.round;
    report(r,now);
    const elapsed = r ? now - r.start : Infinity;
    const finished = elapsed >= clock.finish;
    if (!finished && !covering) {
      covering = true;
      panel?.setRealtime(true);
    }
    if (!visible) { canvas.hidden = true; return; }
    if (demo && fixtures.length && elapsed >= nextPromo && !finished) {
      panel?.showAlert(fixtures[fixtureIndex++ % fixtures.length]);
      nextPromo = elapsed + 6500;
    }
    // A late promo may hold the verdict. Never stretch voting or scoring.
    const promo = covering && panel?.promoFrame(finished);
    if (finished && !promo && covering) {
      covering = false;
      panel?.setRealtime(false);
    }
    const t = Math.min(elapsed, clock.finish - 1);
    if (!covering) {
      canvas.hidden = true;
      if (r) {
        r.landscape = null;
        loaded = null;
      }
      return;
    }
    canvas.hidden = false;
    const reveal = promo ? promoReveal(now - promo.start, reduced.matches) : 0;
    if (ascii) paintAsciiFaceoff(ctx, r, loaded, t, clock, reduced.matches);
    else if (!canyon) paintOverdrive(ctx,r,loaded,t,clock,reduced.matches,reveal);
    else {
      arena ??= drawArena(canvas);
      paintFaceoff(ctx, arena, r, loaded, t, clock, reduced.matches);
    }
    if (promo) paintPromo(ctx, promo, reveal, {top: ascii || canyon, inset: canyon ? 256 : 0});
    timer = setTimeout(draw, reduced.matches ? 250 : ascii ? 65 : 33);
  }
  function loadFighters() {
    if (!ascii && !canyon) game.round.landscape = faceoffLandscape(game.round.arenaName);
    if (canyon && (demo || Math.random() < 1/3)) {
      game.round.rallySide = Math.random() < .5 ? 0 : 1;
    }
    loaded = game.round.fighters.map(f => {
      if (!f.url) return null;
      const img = new Image(); img.src = f.url; return img;
    });
  }
  if (demo) {
    startPreview(performance.now());
    draw();
  }
  return {
    previewPromos(items) { if (demo) fixtures = items; },
    seconds: enabled && !demo ? (clock.close-SPAM)/1000 : null,
    observe(m) {
      if (!enabled || demo || !m.duel) return;
      const now = performance.now();
      report(game.round,now);
      if (m.duel.fighters) Object.assign(clock,timing(m.duel.seconds));
      game.serverEvent(m.duel,now);
      if (m.duel.fighters) {
        if (!ascii && !canyon) game.round.bodies = fighterBodies(m.id);
        loadFighters();
        draw();
      }
    },
    setVisible(value) {
      if (visible === value) return;
      visible = value;
      if (loop) {
        if (!visible) pausedAt = performance.now();
        else game.round.start += performance.now() - pausedAt;
      }
      draw();
    },
  };
}
