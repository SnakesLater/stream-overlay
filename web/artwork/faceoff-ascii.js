import { replayState } from '../faceoff-replay.js';

const clamp = value => Math.max(0, Math.min(1, value));

export function paintAsciiFaceoff(ctx, round, images, t, clock, still) {
  const { replay, charge, quiet, result, clash, score, lead, finish } = replayState(round,t,clock);
  const {width,height} = ctx.canvas;
  const mid = width / 2;
  const beat = still ? 0 : Math.floor(t / 130);
  const impact = mid + Math.tanh(lead / 5) * 420;
  function ink(text,x,y,size,color,widthLimit=1750) {
    ctx.font = '700 '+size+'px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText(text,x,y,widthLimit);
  }
  ctx.fillStyle = '#081322';
  ctx.fillRect(0,0,width,height);
  ink('─'.repeat(172),mid,158,18,'#34475c');
  round.fighters.forEach((f,i) => {
    const dir = i ? -1 : 1;
    const attacker = i === round.attacker;
    const travel = still ? Number(t >= clock.ready) : clamp((t-2050)/650);
    const walk = still || attacker ? 0 : 110*(1-clamp(t/1500));
    let x = mid-dir*(215+walk+travel*442);
    if (result && !still && (quiet ? !attacker : lead*dir <= 0)) x -= dir*90*clamp((t-finish)/300);
    const y = 68-Math.sin(Math.PI*travel)*28;
    if (charge) {
      for (let j=-3;j<=3;j++) {
        const flicker = (beat+j+3)%3;
        ink(['^','/\\','/  \\'][flicker],x+j*24,102-(3-Math.abs(j))*10-flicker*8,20,f.color);
        ink(j<0?'(':j>0?')':'|',x+j*24,145,26,f.color);
      }
    }
    const img = images[i];
    if (img?.naturalWidth) {
      const scale = 63/Math.max(img.naturalWidth,img.naturalHeight);
      const w=img.naturalWidth*scale, h=img.naturalHeight*scale;
      ctx.drawImage(img,x-w/2,y-h/2,w,h);
    } else ink(f.code,x,y+9,29,f.color,194);
    const point = (attacker && t>1000 && t<2050) || clash;
    ink(point ? (i?' <──┤':'├──> ') : '╱│╲', x+(point?dir*20:0), y+43,28,f.color);
    ink(!attacker && (t<1500 || quiet && result) && beat%2 ? '└┐' : '╱ ╲',x,y+72,27,f.color);
    ink(f.name+' · '+f.code,x,187,23,f.color,450);
    if (clash) {
      const hand=x+dir*64;
      const tip=quiet ? hand+dir*100*Math.sin(Math.PI*clamp(replay/900)) : hand+(impact-hand)*clamp(replay/220);
      const length=Math.abs(hand-tip), cells=Math.floor(length/14);
      if (cells) ink((i?'≪':'≫').repeat(cells),(tip+hand)/2,110,27,f.color,length);
    }
  });
  let banner=t<650?'':t<clock.ready?round.taunt:t<clock.spam?'Ready…':t<clock.close?'SPAM!  '+Math.ceil((clock.close-t)/1000):'NOW KITH!';
  if (clash && replay>=220) {
    const cut=Math.floor((replay-220)/55)+1;
    banner=[...banner].map((ch,i)=>Math.abs(i-4)<cut?' ':ch).join('');
    if (!quiet) ink(beat%2?'✴':'※',impact,119,52,'#ffebad');
  }
  if (result) banner=quiet?'…ANYWAY.':lead?round.fighters[lead>0?0:1].name+' WINS!':'DOUBLE KNOCKBACK!';
  const shake=!still && t>=clock.close && replay<0 ? (beat%2?6:-6) : 0;
  ink(banner,mid+shake,t<clock.ready?197:91,t<clock.ready?25:48,'#ffe2a2',800);
  if (replay>=0) ink(score.join('  /  '),mid,181,23,'#c8d9eb');
}
