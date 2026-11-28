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
  const recent = new Map();
  let round = null;
  function observe(message, now) {
    const parts = message.segments || [];
    const faces = parts.filter(p => p.type === 'emote' && p.code);
    if (!faces.length || !message.user) return;
    const login = (message.login || message.user).toLowerCase();
    const line = parts.map(p => p.type === 'emote' ? p.code : p.value).join('').trim();
    const cmd = /^!(3VE|EV3)\s+(\S+)\s+@(\w+)$/i.exec(line);
    const fighter = { ...faces.at(-1), name: message.user, color: /^#[\da-f]{6}$/i.test(message.color) ? message.color : '#d4e4ff' };
    if (round && now >= round.start + clock.finish) round = null;
    if (cmd) {
      const target = cmd[3].toLowerCase();
      const rival = recent.get(target);
      if (round || login === target || !rival || faces.length !== 1 || cmd[2] !== fighter.code || rival.code === fighter.code) return;
      const left = cmd[1].toUpperCase() === '3VE';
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
  return { observe, get round() { return round; } };
}

export function mountFaceoff(canvas, preview, pinned, onRecap) {
  const params = new URLSearchParams(location.search);
  const ascii = params.get('faceoffStyle') === 'ascii';
  const clock = timing(params.get('faceoffSeconds'));
  const game = faceoffChat(clock), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const demo = preview === 'faceoff';
  const enabled = demo || (!pinned && !preview);
  let visible = !document.hidden, timer, loaded, arena;
  const ctx = canvas.getContext('2d');
  let reported;
  function report(round, now) {
    if (!onRecap || demo || !round || round === reported || now - round.start < clock.end) return;
    reported = round;
    const { lead, score, reversal } = replayState(round,clock.end,clock);
    if (!lead || !Number.isFinite(reversal)) return;
    const winner = lead > 0 ? 0 : 1;
    const left = Math.max(0,(clock.end-clock.contact-reversal)/1000);
    onRecap({ id: 'faceoff-'+round.start, kind:'faceoff', actor:round.fighters[winner].name,
      detail:score[winner]+'–'+score[1-winner]+' · took lead with '+left.toFixed(1)+'s left',
      sequence:Math.max(1,Math.round(round.start)), received_at:Math.round(Date.now()-(now-round.start-clock.end)) });
  }
  function draw() {
    clearTimeout(timer);
    const r = game.round;
    const now = performance.now();
    report(r,now);
    const t = r ? now - r.start : Infinity;
    const finish = clock.finish;
    if (!visible || t >= finish) { canvas.hidden = true; return; }
    canvas.hidden = false;
    if (ascii) paintAsciiFaceoff(ctx, r, loaded, t, clock, reduced.matches);
    else {
      arena ??= drawArena(canvas);
      paintFaceoff(ctx, arena, r, loaded, t, clock, reduced.matches);
    }
    timer = setTimeout(draw, reduced.matches ? 250 : ascii ? 65 : 33);
  }
  function observe(m) {
    if (!enabled) return;
    const before = game.round;
    const now = performance.now();
    report(before,now);
    game.observe(m,now);
    if (game.round && before !== game.round) {
      if (!ascii && (demo || Math.random() < 1/3)) {
        game.round.rallySide = Math.random() < .5 ? 0 : 1;
      }
      loaded = game.round.fighters.map(f => {
        if (!f.url) return null;
        const img = new Image(); img.src = f.url; return img;
      });
      draw();
    }
  }
  if (demo) {
    const face = code => ({type:'emote',code});
    observe({user:'Relay',color:'#80e8ef',segments:[face('Comet')]});
    observe({user:'Echo',color:'#ff9677',segments:[{value:'!3VE '},face('Nova'),{value:' @Relay'}]});
    for (const [time,side] of [[350,0],[650,0],[1100,0],[2300,1],[3250,1],[4050,1],[4940,1],[5400,1]])
      game.round.votes.push({time:time / 6000 * (clock.close - READY),side});
    const duration=clock.end-clock.contact;
    for(const [fraction,side] of [[.31,0],[.34,0],[.52,1],[.74,1],[.76,1],[.79,1],[.91,0]])
      game.round.liveVotes.push({time:fraction*duration,side});
  }
  return { observe, setVisible(value) { visible = value; draw(); } };
}
