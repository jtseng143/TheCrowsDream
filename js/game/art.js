/* Watercolour environment renderer: warm paper, translucent washes, sparse ink. */
(function (G) {
  'use strict';
  const W=960, H=540, U=G.U, TAU=Math.PI*2;
  const cache = Object.create(null);
  function rgba(hex,a){ return U.rgba(hex,a); }
  function ellipse(ctx,x,y,rx,ry,color,alpha){
    ctx.save(); ctx.globalAlpha=alpha==null?1:alpha; ctx.fillStyle=color; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,TAU); ctx.fill(); ctx.restore();
  }
  function wash(ctx,x,y,r,color,a){
    const g=ctx.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,rgba(color,a)); g.addColorStop(.55,rgba(color,a*.45)); g.addColorStop(1,rgba(color,0));
    ctx.fillStyle=g; ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function line(ctx,color,width,points){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.stroke();
  }
  function sky(ctx,theme,hope){
    const key=theme.sky.join('')+hope; if(cache[key]){ctx.drawImage(cache[key],0,0);return;}
    const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
    const grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,theme.sky[0]);grad.addColorStop(.72,theme.sky[1]);grad.addColorStop(1,theme.paper);g.fillStyle=grad;g.fillRect(0,0,W,H);
    [[170,130,260,theme.accent,.16],[780,110,300,theme.sky[0],.20],[520,360,360,theme.glow,.13]].forEach(a=>wash(g,a[0],a[1],a[2],a[3],a[4]+hope*.025));
    g.globalAlpha=.11;g.fillStyle=theme.paper;
    for(let i=0;i<14;i++){g.beginPath();g.ellipse((i*157)%1100-60,70+(i%5)*63,110+(i%3)*30,16+(i%4)*5,-.1,0,TAU);g.fill();}
    g.globalAlpha=1;cache[key]=c;ctx.drawImage(c,0,0);
  }
  function ridge(ctx,camX,base,color,amp,step,seed){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(0,base);
    for(let x=0;x<=W+step;x+=step){const wx=x+camX;const y=base-Math.sin(wx*.0017+seed)*amp-Math.sin(wx*.0041+seed*2)*amp*.32;ctx.lineTo(x,y);}
    ctx.lineTo(W,H);ctx.closePath();ctx.fill();
  }
  function ruins(ctx,level,cam,time){
    const th=level.chapter.theme, far=-((cam.x*.10)%310), mid=-((cam.x*.22)%430);
    ctx.save();ctx.globalAlpha=.24;ctx.fillStyle=th.far;
    for(let i=-1;i<5;i++){const x=far+i*310,h=60+(i%3+3)%3*22;ctx.fillRect(x,H-180-h,100,h+180);ctx.fillRect(x+118,H-180-h*.7,58,h*.7+180);
      ctx.beginPath();ctx.moveTo(x-8,H-180-h);ctx.lineTo(x+42,H-210-h);ctx.lineTo(x+110,H-180-h);ctx.fill();}
    ctx.globalAlpha=.25;ctx.fillStyle=th.mid;
    for(let i=-1;i<4;i++){const x=mid+i*430;ctx.fillRect(x+40,H-230,22,230);ctx.fillRect(x+220,H-250,25,250);ctx.fillRect(x+28,H-250,232,14);
      ctx.beginPath();ctx.arc(x+141,H-160,72,Math.PI,0);ctx.lineWidth=16;ctx.strokeStyle=th.mid;ctx.stroke();}
    ctx.restore();
    if(level.id==='glasswood'){
      ctx.save();ctx.globalAlpha=.22;ctx.strokeStyle=th.mid;ctx.lineWidth=4;
      for(let i=0;i<12;i++){const x=((i*137-cam.x*.17)%1200+1200)%1200-100;const h=100+(i%4)*35;line(ctx,th.mid,4,[[x,H-90],[x+8,H-90-h],[x-20,H-140-h]]);line(ctx,th.mid,3,[[x+5,H-130-h*.6],[x+45,H-170-h*.7]]);}ctx.restore();
    }
    if(level.id==='drowned'){
      ctx.save();ctx.globalAlpha=.22;ctx.strokeStyle=th.ink;ctx.lineWidth=2;for(let i=0;i<8;i++){const x=i*180-(cam.x*.3%180);ctx.beginPath();ctx.moveTo(x,H-130);ctx.lineTo(x+70,H-310);ctx.lineTo(x+140,H-130);ctx.stroke();}ctx.restore();
    }
    if(level.id==='chorus'){
      ctx.save();ctx.globalAlpha=.18;for(let i=0;i<9;i++){const x=i*130-(cam.x*.12%130);wash(ctx,x,120+(i%3)*60,100,th.accent,.13);line(ctx,th.ink,8,[[x,0],[x,H-90]]);}ctx.restore();
    }
    // distant birds move independently of Ari's journey
    ctx.save();ctx.globalAlpha=.35;ctx.strokeStyle=th.ink;ctx.lineWidth=1.2;
    for(let i=0;i<5;i++){const x=((time*8+i*173-cam.x*.04)%1100+1100)%1100-60,y=90+(i%3)*32;ctx.beginPath();ctx.arc(x,y,7,3.5,5.9);ctx.arc(x+13,y,7,3.5,5.9);ctx.stroke();}ctx.restore();
  }
  function background(ctx,level,cam,time,hope){
    const th=level.chapter.theme;sky(ctx,th,hope||0);ellipse(ctx,760-cam.x*.015,120,45,45,th.glow,.58);wash(ctx,760-cam.x*.015,120,150,th.glow,.16);
    ridge(ctx,cam.x*.04,H-130,rgba(th.far,.42),65,70,level.chapter.index+1);
    ridge(ctx,cam.x*.08,H-90,rgba(th.mid,.32),38,55,level.chapter.index+3);
    ruins(ctx,level,cam,time);
    const haze=ctx.createLinearGradient(0,H-180,0,H);haze.addColorStop(0,rgba(th.paper,0));haze.addColorStop(1,rgba(th.paper,.44));ctx.fillStyle=haze;ctx.fillRect(0,H-180,W,180);
  }

  function platform(ctx,p,th,time){
    const wobble=Math.sin(p.x*.17)*3;ctx.save();
    ctx.fillStyle=p.kind==='glass'?rgba(th.accent,.45):p.kind==='train'?rgba(th.edge,.88):p.kind==='machine'?rgba(th.near,.94):rgba(th.ground,.92);
    ctx.beginPath();ctx.moveTo(p.x,p.y+5);ctx.lineTo(p.x+8,p.y+wobble);ctx.lineTo(p.x+p.w*.35,p.y+2-wobble);ctx.lineTo(p.x+p.w*.7,p.y-1+wobble);ctx.lineTo(p.x+p.w,p.y+3);ctx.lineTo(p.x+p.w,p.y+p.h);ctx.lineTo(p.x,p.y+p.h);ctx.closePath();ctx.fill();
    ctx.fillStyle=rgba(th.edge,p.kind==='earth'?.72:.85);ctx.fillRect(p.x,p.y,p.w,p.kind==='earth'?7:5);
    ctx.strokeStyle=rgba(th.ink,.48);ctx.lineWidth=1.25;ctx.beginPath();ctx.moveTo(p.x,p.y+5);ctx.quadraticCurveTo(p.x+p.w*.45,p.y-3+wobble,p.x+p.w,p.y+3);ctx.stroke();
    if(p.kind==='earth'){
      ctx.globalAlpha=.18;ctx.fillStyle=th.paper;for(let x=p.x+17;x<p.x+p.w;x+=53)ctx.fillRect(x,p.y+22+(x%4)*9,18,2);
      ctx.globalAlpha=.55;ctx.strokeStyle=th.near;ctx.lineWidth=1.3;
      for(let x=p.x+8;x<p.x+p.w;x+=19){const sway=Math.sin(time*1.1+x*.05)*3;ctx.beginPath();ctx.moveTo(x,p.y);ctx.quadraticCurveTo(x+sway,p.y-9,x+sway+2,p.y-15-(x%9));ctx.stroke();}
    }else{ctx.globalAlpha=.3;for(let x=p.x+12;x<p.x+p.w;x+=38){ctx.fillStyle=th.paper;ctx.fillRect(x,p.y+9,20,2);}}
    ctx.restore();
  }
  function ladder(ctx,l,th){
    ctx.save();ctx.strokeStyle=rgba(th.ink,.58);ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(l.x+3,l.y);ctx.lineTo(l.x+3,l.y+l.h);ctx.moveTo(l.x+l.w-3,l.y);ctx.lineTo(l.x+l.w-3,l.y+l.h);ctx.stroke();
    ctx.strokeStyle=rgba(th.edge,.8);ctx.lineWidth=2;for(let y=l.y+8;y<l.y+l.h;y+=18){ctx.beginPath();ctx.moveTo(l.x+3,y);ctx.lineTo(l.x+l.w-3,y);ctx.stroke();}ctx.restore();
  }
  function gate(ctx,g,th,open,time){
    const lift=open?g.h+15:0;ctx.save();ctx.translate(0,-lift);ctx.globalAlpha=open?.2:1;ctx.fillStyle=rgba(th.near,.88);ctx.fillRect(g.x,g.y,g.w,g.h);ctx.fillStyle=rgba(th.edge,.65);
    for(let y=g.y+12;y<g.y+g.h;y+=25)ctx.fillRect(g.x-5,y,g.w+10,4);ctx.strokeStyle=th.ink;ctx.lineWidth=2;ctx.strokeRect(g.x,g.y,g.w,g.h);
    ellipse(ctx,g.x+g.w/2,g.y+25,5+Math.sin(time*3),5+Math.sin(time*3),open?th.glow:th.accent,.8);ctx.restore();
  }
  function hazard(ctx,h,th,time){
    ctx.save();const water=h.type==='water'||h.type==='flood';ctx.fillStyle=water?rgba('#92bfd0',.64):h.type==='storm'?rgba(th.far,.35):rgba(th.accent,.32);ctx.fillRect(h.x,h.y,h.w,h.h);
    ctx.strokeStyle=water?rgba(th.paper,.75):rgba(th.glow,.8);ctx.lineWidth=2;
    for(let x=h.x;x<h.x+h.w;x+=24){const yy=h.y+Math.sin(time*2.5+x*.08)*3;ctx.beginPath();ctx.moveTo(x,yy);ctx.quadraticCurveTo(x+6,yy-4,x+12,yy);ctx.quadraticCurveTo(x+18,yy+4,x+24,yy);ctx.stroke();}ctx.restore();
  }
  function building(ctx,x,y,w,h,th,ruined){
    ctx.fillStyle=rgba(th.paper,.58);ctx.strokeStyle=rgba(th.ink,.55);ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-w/2,y);ctx.lineTo(x-w/2,y-h);ctx.lineTo(x+w*.32,y-h-(ruined?20:0));ctx.lineTo(x+w/2,y-h+12);ctx.lineTo(x+w/2,y);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle=rgba(th.accent,.35);ctx.beginPath();ctx.moveTo(x-w/2-8,y-h+3);ctx.lineTo(x,y-h-45);ctx.lineTo(x+w/2+8,y-h+8);ctx.closePath();ctx.fill();
    ctx.fillStyle=rgba(th.ink,.5);for(let wx=x-w/2+20;wx<x+w/2-10;wx+=44)ctx.fillRect(wx,y-h+35,19,27);ctx.fillRect(x-12,y-42,24,42);
  }
  function tree(ctx,d,th,time,glass){
    const h=120+(d.seed||d.x)%80,sway=Math.sin(time*.65+d.x)*3;ctx.save();ctx.translate(d.x,d.y);ctx.strokeStyle=rgba(th.ink,.52);ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-5,-h*.5,sway,-h);ctx.stroke();
    ctx.lineWidth=3;for(let s of [-1,1]){ctx.beginPath();ctx.moveTo(0,-h*.55);ctx.quadraticCurveTo(s*25,-h*.7,s*42+sway,-h*.82);ctx.stroke();}
    ctx.fillStyle=rgba(glass?th.accent:th.mid,glass?.28:.36);for(let i=0;i<5;i++){ctx.beginPath();ctx.ellipse((i-2)*22+sway,-h-(i%2)*20,36,glass?50:27,i*.3,0,TAU);ctx.fill();}
    if(glass){ctx.strokeStyle=rgba(th.paper,.55);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-40,-h-20);ctx.lineTo(30,-h+15);ctx.moveTo(-15,-h-50);ctx.lineTo(45,-h-5);ctx.stroke();}ctx.restore();
  }

  function decor(ctx,d,level,time,run){
    const th=level.chapter.theme,x=d.x,y=d.y;ctx.save();
    switch(d.type){
      case 'house': case 'ticketOffice': building(ctx,x,y,190,125,th,true);break;
      case 'vesperHouse': building(ctx,x,y,230,175,th,false);
        ctx.fillStyle=rgba(th.accent,.55);ctx.fillRect(x-55,y-115,42,64);ctx.fillStyle=th.paper;ctx.font='7px sans-serif';ctx.textAlign='center';ctx.fillText('SILENCE',x-34,y-88);ctx.fillText('IS SAFETY',x-34,y-77);break;
      case 'school': building(ctx,x,y,240,140,th,true);line(ctx,th.ink,4,[[x,y-140],[x,y-215]]);ellipse(ctx,x,y-218,18,15,th.edge,.8);ellipse(ctx,x,y-212,4,5,th.ink,.7);break;
      case 'station': building(ctx,x,y,350,150,th,false);ctx.fillStyle=th.ink;ctx.font='11px sans-serif';ctx.textAlign='center';ctx.fillText('L O W H O L L O W',x,y-110);break;
      case 'greenhouse':
        ctx.fillStyle=rgba(th.paper,.35);ctx.strokeStyle=rgba(th.ink,.5);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-170,y);ctx.lineTo(x-150,y-130);ctx.lineTo(x,y-190);ctx.lineTo(x+150,y-130);ctx.lineTo(x+170,y);ctx.closePath();ctx.fill();ctx.stroke();
        for(let i=-2;i<=2;i++)line(ctx,rgba(th.ink,.35),1,[[x+i*55,y-155],[x+i*70,y]]);if(run.flags.garden)for(let i=0;i<18;i++){ellipse(ctx,x-140+i*16,y-10-(i%3)*8,5,8,i%2?'#b4c99b':'#e6b58f',.8);}break;
      case 'archive': case 'keep': case 'printShop': building(ctx,x,y,d.type==='keep'?330:260,d.type==='keep'?240:170,th,false);
        if(d.type==='printShop')for(let i=0;i<7;i++){ctx.save();ctx.translate(x-90+i*30,y-20-(i%2)*12);ctx.rotate(Math.sin(time+i)*.03);ctx.fillStyle=th.paper;ctx.fillRect(-11,-16,22,16);ctx.restore();}break;
      case 'transport': case 'ambulance':
        ctx.fillStyle=rgba(th.near,.72);ctx.beginPath();ctx.roundRect(x-105,y-85,210,75,12);ctx.fill();ctx.fillStyle=rgba(th.paper,.4);ctx.fillRect(x-70,y-72,55,28);ctx.fillRect(x+5,y-72,55,28);
        ellipse(ctx,x-65,y-8,25,25,th.ink,.75);ellipse(ctx,x+65,y-8,25,25,th.ink,.75);
        if(d.type==='ambulance'){ctx.fillStyle=th.accent;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(x-20+i*22,y-55,9,3.5,5.9);ctx.arc(x-8+i*22,y-55,9,3.5,5.9);ctx.fill();}}break;
      case 'train':
        ctx.fillStyle=rgba(th.edge,.65);ctx.beginPath();ctx.roundRect(x-220,y-105,440,100,18);ctx.fill();ctx.strokeStyle=rgba(th.ink,.45);ctx.lineWidth=2;ctx.stroke();
        for(let i=-3;i<=3;i++){ctx.fillStyle=rgba(th.ink,.4);ctx.fillRect(x+i*52-17,y-85,34,35);ctx.fillStyle=rgba(th.paper,.4);ctx.fillRect(x+i*52-13,y-81,26,4);}
        ellipse(ctx,x-140,y-3,19,19,th.ink,.7);ellipse(ctx,x+140,y-3,19,19,th.ink,.7);break;
      case 'glassTree':tree(ctx,d,th,time,true);break;
      case 'deadTree':case 'orchard':tree(ctx,d,th,time,false);break;
      case 'grave':
        for(let i=-1;i<=1;i++){ctx.fillStyle=rgba(th.paper,.6);ctx.beginPath();ctx.roundRect(x+i*38-12,y-55-(i%2)*8,24,55+(i%2)*8,8);ctx.fill();ellipse(ctx,x+i*38,y-57,5,8,th.accent,.8);}break;
      case 'loudspeaker': case 'signal':
        line(ctx,th.ink,5,[[x,y],[x,y-170]]);ctx.fillStyle=rgba(th.near,.85);ctx.beginPath();ctx.moveTo(x,y-170);ctx.lineTo(x+45,y-185);ctx.lineTo(x+45,y-145);ctx.closePath();ctx.fill();
        ctx.strokeStyle=rgba(th.accent,.35+Math.sin(time*3)*.1);for(let r=20;r<55;r+=15){ctx.beginPath();ctx.arc(x+45,y-165,r,-.7,.7);ctx.stroke();}break;
      case 'machine': case 'assembly':
        ctx.fillStyle=rgba(th.near,.62);ctx.fillRect(x-75,y-170,150,170);ctx.fillStyle=rgba(th.paper,.14);for(let i=0;i<4;i++)ctx.fillRect(x-55,y-150+i*34,110,16);
        ellipse(ctx,x,y-145,7,7,th.glow,.6+.2*Math.sin(time*2+d.x));line(ctx,rgba(th.edge,.45),4,[[x-75,y-140],[x-120,y-80],[x-100,y]]);break;
      case 'nursery':
        for(let i=-2;i<=2;i++){line(ctx,rgba(th.edge,.55),3,[[x+i*52,y-170],[x+i*52,y-70]]);ctx.fillStyle=rgba(th.paper,.35);ctx.beginPath();ctx.moveTo(x+i*52-18,y-80);ctx.lineTo(x+i*52+18,y-80);ctx.lineTo(x+i*52+24,y-20);ctx.lineTo(x+i*52-24,y-20);ctx.closePath();ctx.fill();}break;
      case 'custodian':break;
      case 'seraDesk':
        ctx.fillStyle=rgba(th.near,.65);ctx.fillRect(x-90,y-55,180,55);ctx.fillStyle=th.paper;ctx.save();ctx.translate(x,y-70);ctx.rotate(-.08);ctx.fillRect(-35,-20,70,40);ctx.strokeStyle=th.accent;ctx.beginPath();ctx.moveTo(-25,-10);ctx.lineTo(25,-10);ctx.moveTo(-25,0);ctx.lineTo(15,0);ctx.stroke();ctx.restore();break;
      case 'tower':
        line(ctx,rgba(th.ink,.55),9,[[x-70,y],[x,y-230],[x+70,y]]);for(let i=0;i<4;i++)line(ctx,rgba(th.edge,.55),4,[[x-55+i*12,y-i*50],[x+55-i*12,y-i*50]]);break;
      case 'dish':
        line(ctx,th.ink,10,[[x,y],[x,y-180]]);ctx.fillStyle=rgba(th.paper,.65);ctx.beginPath();ctx.ellipse(x,y-190,100,32,-.35,0,Math.PI);ctx.lineTo(x,y-190);ctx.fill();ellipse(ctx,x+30,y-205,8,8,th.glow,.8);break;
      case 'letterTree':
        line(ctx,th.ink,5,[[x,y],[x,y-130]]);for(let i=0;i<9;i++){const a=i*2.4;ctx.save();ctx.translate(x+Math.sin(a)*60,y-110+(i%4)*18);ctx.rotate(Math.sin(time+a)*.08);ctx.fillStyle=th.paper;ctx.fillRect(-9,-12,18,24);ctx.restore();}break;
      case 'lift':building(ctx,x,y,220,210,th,false);break;
      default:building(ctx,x,y,140,110,th,true);
    }ctx.restore();
  }

  function thing(ctx,o,level,time,run){
    const th=level.chapter.theme,bob=Math.sin(time*2+o.x)*4;ctx.save();ctx.translate(o.x,o.y);
    if(o.type==='memory'){
      wash(ctx,0,-34+bob,55,th.glow,.28);ctx.translate(0,-34+bob);ctx.rotate(Math.sin(time+o.x)*.12);ctx.fillStyle=th.paper;ctx.beginPath();ctx.moveTo(-13,-9);ctx.lineTo(14,-5);ctx.lineTo(9,12);ctx.lineTo(-12,8);ctx.closePath();ctx.fill();ctx.strokeStyle=rgba(th.ink,.55);ctx.lineWidth=1;ctx.stroke();ctx.beginPath();ctx.moveTo(-9,-4);ctx.lineTo(8,0);ctx.moveTo(-8,1);ctx.lineTo(5,5);ctx.stroke();
    }else if(o.type==='lever'){
      ctx.fillStyle=rgba(th.near,.8);ctx.fillRect(-13,-32,26,32);ctx.strokeStyle=th.ink;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,-28);ctx.lineTo(run.flags[o.action]?13:-13,-53);ctx.stroke();ellipse(ctx,run.flags[o.action]?13:-13,-53,5,5,th.accent,1);
    }else if(o.type==='node'){
      wash(ctx,0,-35,60,th.accent,.18);ctx.strokeStyle=run.flags[o.id]?th.glow:th.accent;ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,-35,17,0,TAU);ctx.stroke();for(let i=0;i<6;i++){const a=i*TAU/6+time*(run.flags[o.id]?0:.25);ctx.beginPath();ctx.moveTo(Math.cos(a)*17,-35+Math.sin(a)*17);ctx.lineTo(Math.cos(a)*25,-35+Math.sin(a)*25);ctx.stroke();}ellipse(ctx,0,-35,5,5,th.ink,.8);
    }else if(o.type==='keepsake'){
      wash(ctx,0,-23+bob,35,th.glow,.25);ctx.fillStyle=th.glow;ctx.save();ctx.translate(0,-23+bob);ctx.rotate(time*.3);ctx.fillRect(-5,-5,10,10);ctx.restore();
    }else if(o.type==='ability'){
      ctx.strokeStyle=th.accent;ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,-25,15,0,TAU);ctx.stroke();for(let i=0;i<4;i++)line(ctx,th.glow,1,[[0,-25],[Math.cos(time+i*1.57)*35,-25+Math.sin(time+i*1.57)*35]]);
    }else if(o.type==='finale'){
      wash(ctx,0,-55,130,th.glow,.35);ctx.fillStyle=th.paper;ctx.save();ctx.translate(0,-52+Math.sin(time)*2);ctx.rotate(-.04);ctx.fillRect(-31,-22,62,44);ctx.strokeStyle=rgba(th.ink,.45);ctx.strokeRect(-31,-22,62,44);ctx.beginPath();ctx.moveTo(-31,-22);ctx.lineTo(0,3);ctx.lineTo(31,-22);ctx.stroke();ellipse(ctx,0,5,6,6,th.accent,.9);ctx.restore();
    }else if(o.type==='exit'){
      ctx.strokeStyle=rgba(th.ink,.55);ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-90);ctx.stroke();ctx.fillStyle=rgba(th.paper,.8);ctx.fillRect(-6,-94,92,33);ctx.fillStyle=th.ink;ctx.font='10px sans-serif';ctx.textAlign='left';ctx.fillText(level.id==='dawn'?'LISTEN':'THE WAY ON →',4,-73);
    }else if(o.type==='shelter'){
      ctx.fillStyle=rgba('#a8c6a2',.6);ctx.beginPath();ctx.moveTo(-65,0);ctx.lineTo(0,-95);ctx.lineTo(65,0);ctx.fill();wash(ctx,0,-35,85,th.glow,.22);
    }
    ctx.restore();
  }
  function checkpoint(ctx,c,level,time,active){
    const th=level.chapter.theme;ctx.save();ctx.translate(c.x,c.y);line(ctx,rgba(th.ink,.65),3,[[0,0],[0,-64]]);ctx.fillStyle=rgba(th.paper,.8);ctx.beginPath();ctx.moveTo(-13,-65);ctx.lineTo(13,-65);ctx.lineTo(9,-43);ctx.lineTo(-9,-43);ctx.closePath();ctx.fill();
    if(active){wash(ctx,0,-54,75,th.glow,.35);ellipse(ctx,0,-54,4+Math.sin(time*3),4+Math.sin(time*3),th.glow,.9);}else ellipse(ctx,0,-54,3,3,th.ink,.5);ctx.restore();
  }
  function weather(ctx,level,cam,time,amount){
    const type=level.chapter.theme.weather,th=level.chapter.theme;ctx.save();const n=type==='rain'||type==='storm'?65:28;
    for(let i=0;i<n;i++){const seed=i*83.17,x=((seed*13+time*(type==='rain'||type==='storm'?-95:9))%1100+1100)%1100-70,y=((seed*7+time*(type==='rain'||type==='storm'?330:14+i%5))%650+650)%650-50;
      ctx.globalAlpha=(.12+(i%5)*.035)*(amount==null?1:amount);
      if(type==='rain'||type==='storm'){ctx.strokeStyle=th.paper;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-9-(type==='storm'?10:0),y+24);ctx.stroke();}
      else{ctx.fillStyle=i%3?th.paper:th.accent;ctx.save();ctx.translate(x,y);ctx.rotate(time+i);ctx.beginPath();ctx.ellipse(0,0,type==='motes'?1.5:3,type==='motes'?1.5:1.4,0,0,TAU);ctx.fill();ctx.restore();}}
    ctx.restore();
  }
  let paperCanvas=null;
  function paper(ctx){
    if(!paperCanvas){paperCanvas=document.createElement('canvas');paperCanvas.width=paperCanvas.height=256;const g=paperCanvas.getContext('2d'),img=g.createImageData(256,256);
      for(let i=0;i<img.data.length;i+=4){const v=210+Math.random()*45;img.data[i]=v;img.data[i+1]=v*.98;img.data[i+2]=v*.94;img.data[i+3]=20+Math.random()*18;}g.putImageData(img,0,0);
      g.globalAlpha=.1;for(let i=0;i<80;i++){g.strokeStyle=i%2?'#fff':'#6b625c';g.beginPath();const x=Math.random()*256,y=Math.random()*256;g.moveTo(x,y);g.lineTo(x+Math.random()*30-15,y+Math.random()*5);g.stroke();}}
    ctx.save();ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.14;ctx.fillStyle=ctx.createPattern(paperCanvas,'repeat');ctx.fillRect(0,0,W,H);ctx.restore();
  }
  G.Art={background,platform,ladder,gate,hazard,decor,thing,checkpoint,weather,paper,ellipse,wash,line,building,tree};
})(window.G);