/* Expressive articulated cast. All character art is drawn locally, not sprite-swapped. */
(function (G) {
  'use strict';
  const U=G.U,TAU=Math.PI*2;
  function limb(ctx,a,b,c,color,width){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.stroke();
  }
  function ellipse(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fill();}
  function ari(ctx,p,time,run,opts){
    opts=opts||{};const feet=p.y+p.h,cx=p.x+p.w/2,chapter=run?G.Chapters.get(run.chapter).index:0;
    const speed=Math.min(1,Math.abs(p.vx)/190),moving=p.onGround&&speed>.1,cycle=p.walkPhase||time*5;
    const open=opts.open==null?chapter/5:opts.open,glide=p.gliding,climb=p.climbing,dash=p.dashTimer>0;
    const bob=moving?Math.abs(Math.sin(cycle))*2.2:Math.sin(time*2)*.65;
    const lean=(dash?.32:clamp(p.vx/900,-.14,.14))+(1-open)*.055;
    const skin='#a96f58',ink='#354553',coat='#dda36f',coatLight='#efc38e',pants='#526577',satchel='#866657',red='#b96f68';
    ctx.save();ctx.translate(cx,feet);ctx.globalAlpha=.18;ellipse(ctx,0,2,18+speed*5,4,ink);ctx.restore();
    ctx.save();ctx.translate(cx,feet-bob);ctx.scale(p.facing||1,1);ctx.rotate(p.dead?1.15:lean);
    if(p.invuln>0&&Math.floor(p.invuln*18)%2===0)ctx.globalAlpha=.45;
    let hip=[-1,-25],shoulder=[0,-43],head=[2,-55];
    let legA=moving?Math.sin(cycle)*.75:.08,legB=moving?Math.sin(cycle+Math.PI)*.75:-.08;
    if(!p.onGround&&!climb){legA=glide?-.25:.45;legB=glide?.35:-.5;}
    if(climb){legA=Math.sin(time*7)*.55;legB=-legA;}
    const knee1=[-4+Math.sin(legA)*10,-13],foot1=[-3+Math.sin(legA)*17,-1-Math.max(0,Math.cos(legA))*3];
    const knee2=[3+Math.sin(legB)*10,-13],foot2=[3+Math.sin(legB)*17,-1-Math.max(0,Math.cos(legB))*3];
    limb(ctx,hip,knee2,foot2,'#405466',5.5);limb(ctx,hip,knee1,foot1,pants,6);
    limb(ctx,knee2,foot2,[foot2[0]+5,foot2[1]],'#374554',5);limb(ctx,knee1,foot1,[foot1[0]+5,foot1[1]],'#40505c',5);
    // Satchel sits behind the body; the unopened letter remains visible.
    ctx.save();ctx.translate(-9,-31);ctx.rotate(-.1-speed*.08);ctx.fillStyle=satchel;ctx.beginPath();ctx.roundRect(-8,-7,16,18,3);ctx.fill();ctx.strokeStyle='#604d46';ctx.lineWidth=1.3;ctx.stroke();
    ctx.fillStyle='#eee4cf';ctx.fillRect(-5,-9,10,7);ellipse(ctx,0,-5,1.8,1.8,red);ctx.restore();
    // Jacket is an irregular painted shape with a dry-brush highlight.
    ctx.fillStyle=coat;ctx.beginPath();ctx.moveTo(-8,-46);ctx.quadraticCurveTo(2,-51,10,-43);ctx.lineTo(13,-23);ctx.lineTo(4,-20);ctx.lineTo(-1,-25);ctx.lineTo(-8,-20);ctx.lineTo(-13,-25);ctx.closePath();ctx.fill();
    ctx.fillStyle=coatLight;ctx.globalAlpha*=.55;ctx.beginPath();ctx.moveTo(-6,-43);ctx.lineTo(1,-45);ctx.lineTo(3,-25);ctx.lineTo(-3,-25);ctx.closePath();ctx.fill();ctx.globalAlpha=p.invuln>0&&Math.floor(p.invuln*18)%2===0?.45:1;
    ctx.strokeStyle=ink;ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(2,-44);ctx.lineTo(3,-25);ctx.stroke();ctx.fillStyle=ink;ctx.fillRect(6,-31,4,3);
    let handA=[8,-29],handB=[-9,-30],elbowA=[12,-36],elbowB=[-13,-36];
    if(moving){const swing=Math.sin(cycle)*10;handA=[9+swing,-27];handB=[-8-swing,-28];elbowA=[10+swing*.45,-36];elbowB=[-11-swing*.45,-35];}
    if(glide){elbowA=[19,-43];handA=[30,-49];elbowB=[-18,-42];handB=[-29,-47];}
    else if(climb){elbowA=[8,-51];handA=[5,-61+Math.sin(time*7)*5];elbowB=[-8,-42];handB=[-5,-52-Math.sin(time*7)*5];}
    else if(p.interactTimer>0){elbowA=[13,-36];handA=[24,-39];}
    else if(!open&&moving===false){handA=[0,-31];elbowA=[10,-36];}
    else if(p.pulseTimer>0){elbowA=[15,-40];handA=[27,-43];}
    limb(ctx,shoulder,elbowB,handB,coat,5);limb(ctx,elbowB,handB,handB,skin,4);limb(ctx,shoulder,elbowA,handA,coatLight,5);ellipse(ctx,handA[0],handA[1],2.6,2.6,skin);
    // Neck, face, and hair are intentionally simple at gameplay scale.
    ctx.fillStyle=skin;ctx.fillRect(-1,-51,6,7);ellipse(ctx,head[0],head[1],8.5,10,skin);
    ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(-7,-57);ctx.quadraticCurveTo(-9,-68,3,-67);ctx.quadraticCurveTo(13,-64,10,-55);ctx.lineTo(7,-59);ctx.lineTo(5,-53);ctx.lineTo(1,-60);ctx.lineTo(-4,-54);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(-6,-61);ctx.lineTo(-12,-58);ctx.lineTo(-7,-55);ctx.fill();
    ellipse(ctx,7,-55,1.05,1.25,ink);ctx.strokeStyle=rgba(ink,.55);ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(7,-50);ctx.lineTo(10,-50+(p.hurtTimer>0?2:0));ctx.stroke();
    // Sera's red thread becomes a loose scarf as Ari grows more open.
    ctx.strokeStyle=red;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-4,-47);ctx.quadraticCurveTo(-14-speed*16,-43+Math.sin(time*3)*2,-24-speed*24,-38+Math.sin(time*2)*4);ctx.stroke();
    ctx.strokeStyle='#d99485';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-4,-48);ctx.lineTo(7,-47);ctx.stroke();
    if(p.gliding){ctx.strokeStyle=rgba('#f5e7c8',.65);ctx.lineWidth=1.5;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,-30,30+i*8,.3,2.5);ctx.stroke();}}
    ctx.restore();
  }
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function rgba(hex,a){return U.rgba(hex,a);}

  function crow(ctx,x,y,time,opts){
    opts=opts||{};const fly=opts.flying!==false,bond=opts.bond!==false,face=opts.facing||1,flap=Math.sin(time*(fly?15:2));
    ctx.save();ctx.translate(x,y+(fly?Math.sin(time*3+x)*2:0));ctx.scale(face,1);const ink='#293e4d',light='#536879';
    if(fly){ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(-2,0);ctx.quadraticCurveTo(-18,-15-flap*8,-30,-9-flap*6);ctx.quadraticCurveTo(-17,1,-4,5);ctx.fill();ctx.beginPath();ctx.moveTo(2,0);ctx.quadraticCurveTo(15,-15+flap*8,26,-10+flap*6);ctx.quadraticCurveTo(15,2,4,5);ctx.fill();}
    else{ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(-3,-2);ctx.lineTo(-12,5);ctx.lineTo(-2,6);ctx.fill();}
    ellipse(ctx,0,0,8,5.5,ink);ellipse(ctx,6,-5,5,5,ink);ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(-17,-5);ctx.lineTo(-13,3);ctx.fill();ctx.fillStyle='#d5aa78';ctx.beginPath();ctx.moveTo(10,-6);ctx.lineTo(18,-3);ctx.lineTo(10,-2);ctx.fill();ellipse(ctx,7,-6,1,1,'#f4e7c7');
    ctx.strokeStyle='#c48876';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(2,4);ctx.lineTo(2,8);ctx.stroke();ctx.strokeStyle='#e2c5a1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-2,4);ctx.lineTo(3,4);ctx.stroke();
    if(!bond){ctx.strokeStyle='#e5d6be';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-6,-3);ctx.lineTo(3,4);ctx.stroke();}
    ctx.restore();
  }
  function npc(ctx,n,time,run){
    const id=n.id,th=n.theme||'#7e8c96',skin=id==='nim'?'#8e5e4e':id==='vei'?'#a87560':'#b77e61',ink='#394552';
    if(id==='conductor'){
      ctx.save();ctx.translate(n.x,n.y-58);ctx.fillStyle='#6d7e89';ctx.beginPath();ctx.roundRect(-25,-28,50,54,9);ctx.fill();ctx.fillStyle='#e8dfcc';ctx.fillRect(-18,-19,36,19);ellipse(ctx,0,-9,5,5,Math.sin(time*2)>.8?'#e5ad88':'#586878');
      ctx.strokeStyle='#455562';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-17,26);ctx.lineTo(-22,47);ctx.moveTo(17,26);ctx.lineTo(22,47);ctx.stroke();ctx.restore();return;
    }
    const broad=id==='bram'?1.35:1,tall=id==='cael'?1.12:id==='mae'?.9:1,trapped=n.trapped&&!run.flags.bramRescued;
    ctx.save();ctx.translate(n.x,n.y);if(trapped)ctx.rotate(-.36);ctx.scale((n.facing||-1)*broad,tall);
    ctx.globalAlpha=.16;ellipse(ctx,0,2,16,4,ink);
    const step=Math.sin(time*1.4+n.x)*.5,coat=id==='cael'?'#596c7b':id==='vei'?'#879d81':id==='nim'?'#b98c7c':id==='mae'?'#9c8ca3':'#a38368';
    limb(ctx,[-3,-23],[-5,-12],[-6+step,0],ink,6);limb(ctx,[3,-23],[5,-12],[7-step,0],ink,6);
    ctx.fillStyle=coat;ctx.beginPath();ctx.moveTo(-11,-47);ctx.lineTo(10,-47);ctx.lineTo(id==='cael'?16:12,-20);ctx.lineTo(-13,-20);ctx.closePath();ctx.fill();
    if(id==='vei'||id==='mae'){ctx.fillStyle=rgba('#e5d6bf',.45);ctx.beginPath();ctx.moveTo(-13,-47);ctx.lineTo(0,-30);ctx.lineTo(13,-47);ctx.lineTo(7,-54);ctx.lineTo(-8,-53);ctx.closePath();ctx.fill();}
    const gesture=id==='cael'&&run.flags.caelTrust?[17,-43]:[10,-28];limb(ctx,[6,-43],[12,-36],gesture,coat,5);ellipse(ctx,gesture[0],gesture[1],2.6,2.6,skin);
    ellipse(ctx,0,-57,9,10,skin);ctx.fillStyle=id==='mae'?'#d7d0c6':ink;ctx.beginPath();ctx.arc(0,-59,9,Math.PI,TAU);ctx.lineTo(8,-55);ctx.lineTo(4,-62);ctx.lineTo(-7,-54);ctx.closePath();ctx.fill();
    if(id==='cael'){
      ctx.strokeStyle='#b96f68';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-7,-46);ctx.lineTo(9,-45);ctx.stroke();
      if(!run.flags.caelMet){ctx.fillStyle='#d9d5ca';ctx.beginPath();ctx.moveTo(-8,-60);ctx.lineTo(8,-60);ctx.lineTo(6,-51);ctx.lineTo(-6,-51);ctx.closePath();ctx.fill();ctx.fillStyle=ink;ctx.fillRect(-5,-57,10,2);}
      else ellipse(ctx,5,-56,1,1,ink);
    }else ellipse(ctx,5,-56,1,1,ink);
    if(id==='bram'){ctx.fillStyle='#5a4c45';ctx.fillRect(-9,-39,18,5);ctx.strokeStyle='#d2b183';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-8,-45);ctx.lineTo(-13,-24);ctx.stroke();}
    if(id==='nim'){ctx.fillStyle='#ede3d2';ctx.fillRect(8,-34,13,18);ctx.strokeStyle=ink;ctx.lineWidth=.7;for(let y=-31;y<-19;y+=3){ctx.beginPath();ctx.moveTo(10,y);ctx.lineTo(18,y);ctx.stroke();}}
    ctx.restore();
  }

  function enemy(ctx,e,time){
    const cx=e.x+e.w/2,cy=e.y+e.h/2,stunned=e.stun>0,hot=e.state==='windup',ink='#425366',glow=stunned?'#a7c6c4':hot?'#e88f81':'#d9b18e';
    ctx.save();ctx.translate(cx,cy);ctx.scale(e.facing||1,1);if(stunned)ctx.rotate(Math.sin(time*20)*.08);
    if(e.type==='crawler'){
      ctx.fillStyle=ink;ctx.beginPath();ctx.roundRect(-19,-9,35,18,6);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=4;for(let s of [-1,1]){ctx.beginPath();ctx.moveTo(s*10,6);ctx.lineTo(s*17,15);ctx.lineTo(s*23,15);ctx.stroke();}ellipse(ctx,14,-3,4,3,glow);
    }else if(e.type==='turret'){
      ctx.fillStyle=ink;ctx.fillRect(-14,-16,28,24);ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-10,7);ctx.lineTo(-20,22);ctx.moveTo(10,7);ctx.lineTo(20,22);ctx.stroke();ctx.fillRect(0,-10,28,6);ellipse(ctx,0,-8,4,4,glow);
    }else{
      ctx.fillStyle=rgba('#e5dfd2',.88);ctx.strokeStyle=ink;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-19,0);ctx.quadraticCurveTo(-12,-18,0,-16);ctx.quadraticCurveTo(16,-18,20,0);ctx.quadraticCurveTo(8,15,-10,11);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(-16,0);ctx.lineTo(-30,-8);ctx.lineTo(-23,6);ctx.fill();ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(29,-8);ctx.lineTo(24,6);ctx.fill();ellipse(ctx,5,-2,6,5,glow);ellipse(ctx,6,-2,2,2,ink);
      if(e.type==='watcher'){ctx.strokeStyle=rgba(glow,.28);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(8,4);ctx.lineTo(50,70);ctx.lineTo(-20,70);ctx.closePath();ctx.stroke();}
    }
    if(hot){ctx.strokeStyle=rgba('#e88f81',.75);ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,26+Math.sin(time*12)*4,0,TAU);ctx.stroke();}
    if(stunned){ctx.strokeStyle='#e8dfc7';ctx.lineWidth=1.5;for(let i=0;i<3;i++){const a=time*3+i*TAU/3;ctx.beginPath();ctx.moveTo(Math.cos(a)*18,-23+Math.sin(a)*5);ctx.lineTo(Math.cos(a)*23,-23+Math.sin(a)*5);ctx.stroke();}}
    ctx.restore();
  }
  function projectile(ctx,b,time){
    ctx.save();ctx.translate(b.x,b.y);const color=b.friendly?'#f2d6a0':'#d88880';G.Art.wash(ctx,0,0,24,color,.35);ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,b.r||5,0,TAU);ctx.fill();ctx.strokeStyle='#fff1d0';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-b.vx*.035,-b.vy*.035);ctx.lineTo(0,0);ctx.stroke();ctx.restore();
  }
  function custodian(ctx,b,time){
    if(!b)return;const x=b.x,y=b.y,active=b.active&&!b.defeated;ctx.save();ctx.translate(x,y);const ink='#39465d',wash=b.defeated?'#9cbab4':'#c4a8ca';
    G.Art.wash(ctx,0,-130,190,wash,active?.2:.07);ctx.strokeStyle=ink;ctx.lineWidth=12;ctx.lineCap='round';const arm=active?Math.sin(time*1.8)*24:55;
    ctx.beginPath();ctx.moveTo(-42,-145);ctx.lineTo(-110,-105+arm);ctx.lineTo(-130,-30);ctx.moveTo(42,-145);ctx.lineTo(110,-105-arm);ctx.lineTo(130,-30);ctx.stroke();
    ctx.fillStyle=rgba('#8990a7',.9);ctx.beginPath();ctx.moveTo(-55,-190);ctx.lineTo(55,-190);ctx.lineTo(76,-60);ctx.lineTo(36,0);ctx.lineTo(-36,0);ctx.lineTo(-76,-60);ctx.closePath();ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#d8d4ca';ctx.beginPath();ctx.ellipse(0,-174,47,37,0,0,TAU);ctx.fill();ellipse(ctx,0,-172,18,12,b.defeated?'#98b7ae':active?'#e5938b':'#a99bb6');ellipse(ctx,0,-172,6,6,ink);
    for(let i=0;i<3;i++){ctx.fillStyle=b.nodes>i?'#acd0ba':'#e6c193';ctx.fillRect(-34+i*27,-90,12,25);}
    if(active&&b.state==='windup'){ctx.strokeStyle=rgba('#edaaa0',.65);ctx.lineWidth=3;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,-172,40+i*12+(time*30)%12,0,TAU);ctx.stroke();}}
    ctx.restore();
  }
  function portrait(ctx,who,x,y,size,mood){
    ctx.save();ctx.translate(x,y);const s=size/70;ctx.scale(s,s);const id=who.toLowerCase();let skin='#aa725a',hair='#354553',coat='#dda36f';
    if(id.includes('cael')||id.includes('keeper'))coat='#596c7b';if(id.includes('vei'))coat='#879d81';if(id.includes('nim')){coat='#b98c7c';skin='#8e5e4e';}if(id.includes('bram'))coat='#a38368';if(id.includes('mae')){coat='#9c8ca3';hair='#d7d0c6';}
    ellipse(ctx,0,0,34,34,'rgba(238,231,220,.75)');ctx.fillStyle=coat;ctx.beginPath();ctx.moveTo(-29,34);ctx.quadraticCurveTo(-25,10,0,12);ctx.quadraticCurveTo(25,10,29,34);ctx.fill();ellipse(ctx,0,-5,18,21,skin);
    ctx.fillStyle=hair;ctx.beginPath();ctx.arc(0,-9,19,Math.PI,TAU);ctx.lineTo(16,-4);ctx.lineTo(10,-13);ctx.lineTo(3,-5);ctx.lineTo(-5,-14);ctx.lineTo(-16,-3);ctx.closePath();ctx.fill();ellipse(ctx,7,-5,1.5,1.8,hair);ellipse(ctx,-7,-5,1.5,1.8,hair);
    ctx.strokeStyle=hair;ctx.lineWidth=1.2;ctx.beginPath();if(mood==='hurt'){ctx.moveTo(-5,7);ctx.quadraticCurveTo(0,3,5,7);}else{ctx.moveTo(-5,5);ctx.quadraticCurveTo(0,8,5,5);}ctx.stroke();ctx.restore();
  }
  G.Character={ari,crow,npc,enemy,projectile,custodian,portrait};
})(window.G);
