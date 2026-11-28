export function replayState(r,t,{ready,contact,end}) {
  const replay=t-contact, pulseMs=320;
  const charge=t>=ready && t<contact;
  const result=t>=end, clash=replay>=0 && !result;
  const score=[0,0], heat=[0,0], pulses=[[],[]];
  let leader=0, reversal=-Infinity;
  const live=r.liveVotes || [];
  if(charge) {
    for(const vote of r.votes) {
      const age=t-ready-vote.time;
      if(age<0) break;
      if(age<650) heat[vote.side]+=1-age/650;
    }
  }
  // Merge the two chronological streams by launch time. Equal-time points
  // land together so simultaneous support cannot create a spurious comeback.
  let recorded=0, current=0, pendingTime=-1, delta=[0,0];
  function land() {
    score[0]+=delta[0]; score[1]+=delta[1];
    const ahead=Math.sign(score[0]-score[1]);
    if(ahead && leader && ahead!==leader) reversal=pendingTime;
    if(ahead) leader=ahead;
    delta=[0,0];
  }
  while(replay>=0 && (recorded<r.votes.length || current<live.length)) {
    const a=r.votes[recorded], b=live[current];
    const useLive=b && (!a || b.time<a.time);
    const vote=useLive?b:a;
    const age=replay-vote.time;
    if(age<0) break;
    if(useLive) current++; else recorded++;
    const landing=Math.min(vote.time+pulseMs,end-contact);
    if(clash && age<950) heat[vote.side]+=1-age/950;
    if(replay<landing) pulses[vote.side].push(age/(landing-vote.time));
    else {
      if(landing!==pendingTime) { land(); pendingTime=landing; }
      delta[vote.side]++;
    }
  }
  land();
  return { replay, charge, quiet:result && !score[0] && !score[1], finish:end,
    result, clash, score, heat, pulses, lead:score[0]-score[1], reversal };
}
