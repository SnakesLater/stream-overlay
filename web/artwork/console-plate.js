import{CONSOLE_COLORS as defaults,CONSOLE_MODULES,text,line,screw,screen}from'./console-graphics.js';
const TAU=Math.PI*2;
export function paintConsolePlate(p,c=defaults){
 p.fillStyle='#080a09';p.fillRect(0,0,1854,206);
 for(const[x,w,label]of CONSOLE_MODULES){
  p.fillStyle=c.shadow;p.fillRect(x,1,w,204);p.fillStyle=c.shell;p.fillRect(x+3,4,w-6,198);
  // Three-pixel outset bevel, with broad highlights kept on the metal alone.
  for(let i=0;i<3;i++){line(p,x+i,2+i,x+w-i-1,2+i,i===0?c.edge:c.lip);line(p,x+i,2+i,x+i,203-i,c.edge);line(p,x+i,203-i,x+w-i,203-i,c.shadow);line(p,x+w-i-1,3+i,x+w-i-1,203-i,c.shadow);}
  p.fillStyle='#25292a';p.fillRect(x+4,5,w-8,22);line(p,x+5,28,x+w-5,28,'#0e1010');
  if(x<1297)text(p,label,x+14,20,11,c.muted,'left',true);
  else text(p,label,1515,20,11,c.muted,'left',true);
  for(const y of[8,197]){screw(p,x+7,y);screw(p,x+w-8,y);}
 }
 // Power module: recessed battery percentage, signed flow and thermal ladder.
 screen(p,15,51,104,43);screen(p,130,51,122,43);screen(p,17,107,236,20);
 text(p,'BATTERY CAP',17,103,8);text(p,'−60',17,139,8);text(p,'0',135,139,8,c.muted,'center');text(p,'+60 W',253,139,8,c.muted,'right');
 line(p,135,105,135,130,c.muted);
 text(p,'GPU TEMP',17,154,10);screen(p,17,162,178,15);
 for(const degrees of[40,60,80,95]){const x=18+(degrees-40)/55*175;line(p,x,179,x,183,c.muted);text(p,`${degrees}°`,x,193,8,c.muted,degrees===40?'left':degrees===95?'right':'center');}
 // Rocker status plates with their own lip and tiny selector groove.
 for(const x of[292,477]){
  p.fillStyle=c.lip;p.fillRect(x-1,33,177,64);line(p,x,33,x+175,33,c.edge,2);line(p,x+175,33,x+175,97,c.shadow,2);
  screen(p,x+7,65,159,13);p.fillStyle='#111515';p.fillRect(x+2,39,2,18);
 }
 screen(p,292,109,237,69);
 for(let x=300;x<527;x+=23)line(p,x,114,x,175,'#153027');
 for(let y=120;y<178;y+=12)line(p,296,y,526,y,'#153027');
 screen(p,542,125,110,53);text(p,'THREAD MATRIX',543,119,9);
 // Coolant sight glass and a removable magnetic storage cartridge.
 text(p,'RAM',690,41,9);screen(p,690,48,226,16);
 for(let i=0;i<=15;i++)line(p,691+i*14.8,48,691+i*14.8,48+(i%5===0?7:3),'#52615b');
 p.fillStyle='#292e2d';p.fillRect(687,87,233,57);line(p,687,87,920,87,c.edge);line(p,920,88,920,144,c.shadow,2);
 screen(p,692,106,220,9);screw(p,691,92);screw(p,916,138);
 line(p,689,149,918,149,'#464d4b');text(p,'TCP RTT',690,161,9);text(p,'ms',772,188,10);
 // Recessed cartridge bay: title glass, tape window, and analyzer below.
 screen(p,952,33,324,25);
 text(p,'EJECT',1267,51,9,c.muted,'right',true);
 p.fillStyle=c.shadow;p.fillRect(950,62,328,90);
 p.strokeStyle=c.edge;p.lineWidth=2;p.strokeRect(953,64,322,85);
 p.fillStyle='#111819';p.fillRect(958,69,312,75);
 line(p,959,69,1269,69,c.lip,2);line(p,959,144,1269,144,c.shadow,2);
 text(p,'LAGRANG3  /  MAGNETIC AUDIO',1114,81,10,c.muted,'center',true);
 screen(p,1071,91,86,30);
 text(p,'SIDE A',1114,135,10,c.muted,'center',true);
 for(const x of[971,1257])screw(p,x,134);
 screen(p,952,157,324,37);
 text(p,'SIGNAL',960,169,9,c.muted);
 // Tactical scope stays 200px wide. Its contacts occupy a separate outer rail.
 p.fillStyle=c.shadow;p.beginPath();p.arc(1400,103,101,0,TAU);p.fill();p.fillStyle=c.glass;p.beginPath();p.arc(1400,103,97,0,TAU);p.fill();
 for(const[r,color]of[[100,c.edge],[97,'#071a13'],[91,'#28694e'],[75,'#23523e'],[50,'#193b2d'],[25,'#193b2d']]){p.strokeStyle=color;p.lineWidth=r===100?3:1;p.beginPath();p.arc(1400,103,r,0,TAU);p.stroke();}
 for(let i=0;i<48;i++){const a=i/48*TAU,r=i%4?88:85;line(p,1400+Math.cos(a)*r,103+Math.sin(a)*r,1400+Math.cos(a)*91,103+Math.sin(a)*91,'#34795b');}
 line(p,1308,103,1492,103,'#28513e');line(p,1400,11,1400,195,'#28513e');
 text(p,'AUDIENCE',1400,38,9,c.muted,'center');text(p,'CHAT CONTACTS',1400,175,9,c.muted,'center');
 screen(p,1514,34,325,132);
 for(const y of[74,114])line(p,1519,y,1832,y,'#23362d');
 for(let y=37;y<166;y+=3){p.fillStyle='#0e1712';p.fillRect(1515,y,323,1);}
 text(p,'MOD',1540,183,9,c.cyan);text(p,'SUB',1608,183,9,c.green);text(p,'GIFT',1678,183,9,c.amber);text(p,'FOLLOW',1756,183,9,c.muted);
 text(p,'OBSERVED CHAT CONTACTS',1518,196,8,c.muted);
 // Label-scale texture stays on the cached glass, never over live text.
 for(const[x,y,w,h]of[[15,51,104,43],[130,51,122,43],[952,33,324,25],[952,157,324,37]])for(let at=y+2;at<y+h;at+=3){p.fillStyle='#101a14';p.fillRect(x+1,at,w-2,1);}
}
