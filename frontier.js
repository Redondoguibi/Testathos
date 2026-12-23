"use strict";
// Stable ordering: camp i+3 and chapter i+5 belong to the same expedition.
const reaches=[
 ["Mata de Lúmen","A luz perdida","Ceifador de Lúmen",0x59ffcf,0x245c59,0x23cfad,0x7acbc0,
 "Acorde o espírito dos cogumelos na fonte e conduza sua luz até o ninho. Se ele ficar para trás, espere um pouco. O Ceifador guarda a árvore-mãe.",
 ["Acorde o espírito","Guie a luz ao ninho","Vença o Ceifador","Cure a árvore-mãe"],"A floresta respira outra vez. Um ponto verde acende no céu do norte."],
 ["Altos do Vento","Correio das nuvens","Lanceiro da Rajada",0xffd56a,0x95ae60,0xf0bd52,0xffdea4,
 "Leve a carta da torre até o moinho. O selo de vento dura nove segundos. Se o tempo acabar, busque outro na torre. O Lanceiro bloqueia o caminho para o farol.",
 ["Receba a carta","Corra ao moinho","Derrote o Lanceiro","Acenda o farol"],"As pás voltam a girar. A carta mostra um observatório além do farol."],
 ["Agulhas de Safira","O céu partido","Astrônoma de Vidro",0x92afff,0x594987,0x829aff,0xada1fa,
 "Leia a inscrição da luneta e alinhe o espelho com o astro correto. Recupere a lente da Astrônoma e projete a constelação perdida.",
 ["Leia a luneta","Alinhe o espelho","Vença a Astrônoma","Projete as estrelas"],"Os cristais projetam um arco de estrelas sobre os Altos do Vento."],
 ["Pomar de Seda","Sementes da lua","Jardineiro de Ferro",0xff96d7,0x809945,0xf98cb4,0xffbcd0,
 "Descanse até a noite na fogueira. A flor abre entre 19h e 6h. Leve sua semente à clareira e liberte o pomar do Jardineiro.",
 ["Colha a flor à noite","Plante na clareira","Vença o Jardineiro","Faça o pomar florescer"],"As pétalas sobem em espiral. Cada uma traz o desenho de uma estrela."],
 ["Costa de Nácar","A voz das marés","Corsário do Abismo",0x58eaff,0xc6ac70,0x37936e,0xa0e9ee,
 "Abra a comporta junto à nascente e fique no círculo da cisterna durante cinco segundos para restaurar a água. Derrube o Corsário e envie um sinal à frota.",
 ["Abra a comporta","Encha a cisterna","Vença o Corsário","Chame a frota"],"As velas da frota reaparecem no horizonte. Um clarão azul responde do norte."],
 ["Deserto de Cobre","Coração de bronze","Colosso de Cobre",0xff7937,0xc77742,0xc14b28,0xffae68,
 "Busque a chave na ruína. Use o pulso arcano duas vezes junto ao núcleo. Desmonte o Colosso e reative o relógio solar.",
 ["Recolha a chave","Use o pulso no núcleo","Vença o Colosso","Ligue o relógio solar"],"O relógio aponta para o norte. A sombra de sua agulha atravessa seis estrelas."]
].map(([region,title,boss,tint,ground,leaf,fog,desc,tasks,end])=>({region,title,boss,tint,ground,leaf,fog,desc,tasks,end}));
const lastStar={title:"A sétima estrela",region:"Observatório do Norte",desc:"Conclua as seis expedições e siga além do moinho dos Altos do Vento. Vença o Eclipse e dê um destino à luz das estrelas.",boss:"Arauto do Eclipse",tint:0xffecad};

function planFrontier(){
 const pole=point(0,-185);
 const lands=reaches.map((theme,i)=>{
  const x=(i%3-1)*76,sign=i<3?-1:1,at=(u,v)=>point(x+u,sign*v);
  const camp=at(0,73),stops=[at(-13,94),at(12,122),at(-5,149),at(4,164)],cache=at(i%2?27:-27,140);
  const from=sign>0?bases[[1,0,2][i%3]]:sites[[7,3,11][i%3]];
  const route=[from,camp,...stops];
  for(let k=1;k<route.length;k++)roads.push([route[k-1],route[k]]);
  bases.push(camp);
  return {theme,i,x,sign,camp,stops,cache};
 });
 for(const [a,b] of [[0,1],[1,2],[3,4],[4,5]]){
  roads.push([lands[a].camp,lands[b].camp],[lands[a].stops[3],lands[b].stops[3]]);
 }
 roads.push([lands[1].stops[3],pole]);
 return {lands,pole};
}
function frontierIndex(x,z){
 return Math.abs(z)<54?-1:(z>0?3:0)+(x< -38?0:x>38?2:1);
}
function campName(i){return i<3?chapters[i].region:reaches[i-3].region}
function placeName(){const i=frontierIndex(S.x,S.z);return i<0?chapters[regionAt(S.x)].region:reaches[i].region}
function terrainTint(col,x,z,p){
 const theme=reaches[frontierIndex(x,z)];
 if(!theme)return;
 const c=new T.Color(p<1.8?0xe0b477:theme.ground);
 if(p>=1.8)c.lerp(new T.Color(theme.leaf),.13*(1+sin(x*.52+z*.32)));
 col.lerp(c,clamp((Math.abs(z)-54)/14));
}
// One stream per region. Detail settings only affect small plants.
function buildFrontier(){
 landmarks();
 const flat=hoop.clone().rotateX(PI/2),stem=loft([[0,1],[.22,.59],[.7,.41],[1,.24]],8);
 const hat=loft([[0,.65],[.08,1],[.22,.97],[.6,.72],[.92,.36],[1,0]],12);
 const crown=new T.IcosahedronGeometry(1,1),wood=material("wood",0x634037);
 const palm=grid(7,2,(u,v)=>[u,.37*sin(PI*u)-.27*u,(v-.5)*.33*sin(PI*u)]);
 const mesa=loft([[0,1],[.28,.86],[.31,.75],[.76,.57],[.8,.72],[.95,.67],[1,.38]],9);
 for(const {theme,i,x,sign,camp,stops,cache} of frontier.lands){
  let seed=87315+i*191;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const leaf=material("silk",theme.leaf),lit=material("light",theme.tint),rock=material("stone",theme.ground);
  for(let k=0;k<(profile.low?240:460);k++){
   const px=x+rand()*74-37,pz=sign*(55+rand()*134),y=height(px,pz),h=2.6+rand()*6,a=rand()*6.28;
   if(path(px,pz)<3.8||dist(cache,{x:px,z:pz})<4||dist(frontier.pole,{x:px,z:pz})<10)continue;
   if(k>115){
    for(let j=0;j<3;j++)part(terrain,jewel,j===1&&k%9===0?lit:leaf,px+j*.24,y+.22,pz,.105,h*.06,.082,j*.38-.38,a);
    continue;
   }
   if(i===2||i===5){
    for(let j=-1;j<=1;j++){
     let size=h*(j?.52:1);
     if(i===2)part(terrain,jewel,j===1&&k%5===0?lit:leaf,px+j*.82,y+size*.31,pz,.66,size*.74,.72,-.28*j,a);
     else part(terrain,mesa,j?rock:leaf,px+j*1.3,y-.6,pz,1.15,size,1.29,0,a);
    }
   }else{
    part(terrain,stem,wood,px,y-.36,pz,h*.08,h+.4,h*.08,0,a);
    if(i===0){
     part(terrain,hat,leaf,px,y+h,pz,h*.39,h*.27,h*.39);
     part(terrain,moulding,lit,px,y+h,pz,h*.27,.09,h*.27);
    }else if(i===4){
     for(let j=0;j<7;j++)part(terrain,palm,leaf,px,y+h,pz,2.6,2.7,2.5,0,a+j*.898);
    }else for(let j=0;j<4;j++)
      part(terrain,crown,leaf,px+cos(a+j)*1.18,y+h-.51*j,pz+sin(a+j)*1.18,h*.31,h*.27,h*.3,0,a);
   }
   obstacles.push({x:px,z:pz,r:i===5?1.85:i===2?1.24:.57});
  }
  for(const [j,p] of stops.entries()){
   const y=height(p.x,p.z),r=j===3?3:2.35;
   part(terrain,flat,lit,p.x,y+.17,p.z,r);
   for(const s of [-1,1]){
    const xx=p.x+r*s,yy=height(xx,p.z),h=j===3?9:j===2?3:5;
    part(terrain,stem,rock,xx,yy-.45,p.z,.81,h,.81);
    part(terrain,moulding,brass,xx,yy+h-.46,p.z,.53,.24,.53);
    part(terrain,jewel,lit,xx,yy+h+.22,p.z,.4,1,.4);
    part(terrain,pennant,leaf,xx,yy+h-1,p.z,.9,1.72,1,0,s*1.57);
   }
   if(j===3){
    part(terrain,hoop,brass,p.x,y+8,p.z,2.9);
    part(terrain,hoop,lit,p.x,y+8,p.z,2.45);
   }
  }
  for(let j=0;j<4;j++){
   const px=camp.x+(j%2?1:-1)*(10+j*2),pz=camp.z+sign*(j<2?7:-7),y=height(px,pz);
   part(terrain,mesa,masonry,px,y-1,pz,3.1,4.8,3.1);
   part(terrain,finial,leaf,px,y+2.8,pz,3.21,4.5,3.21);
   for(let k=0;k<6;k++)part(terrain,windowPane,fire,px+1.99*sin(k*PI/3),y+1.6,pz+1.99*cos(k*PI/3),.45,1.16,.34,0,k*PI/3);
  }
 }
 for(let j=0;j<12;j++){
   const a=j*PI/6,x=10*sin(a),z=frontier.pole.z+7*cos(a),y=height(x,z);
   if(Math.abs(x)<2)continue;
   part(terrain,stem,masonry,x,y-.5,z,1,11,1);
   part(terrain,finial,brass,x,y+9,z,1,4,1);
 }
}
// Silhouettes that remain readable even before the objective gem appears.
function landmarks(){
 const {lands}=frontier;
 const ball=new T.IcosahedronGeometry(1,2);
 const bark=material("wood",0x60413a);
 const branch=loft([[0,1],[.35,.73],[1,.36]],9);
 for(const i of [0,3]){
  const {stops,theme}=lands[i],p=stops[3],z=p.z+(i?6:-6),y=height(p.x,z);
  const leaf=material("silk",theme.leaf),heart=material("light",theme.tint);
  part(terrain,branch,bark,p.x,y-1,z,1.62,12,1.62);
  for(let k=0;k<13;k++){
   const a=k*2.4,r=3.6+sin(k)*1.7,h=y+11+cos(k*4)*2;
   const x=p.x+r*cos(a),w=z+r*sin(a);
   part(terrain,branch,bark,p.x,y+5,w-.5*r*sin(a),.58,7,.55,-.67,-a);
   part(terrain,ball,leaf,x,h,w,3.8,2.5,3.7,0,a);
   part(terrain,jewel,heart,x,h-2.8,w,.19,.69,.19);
  }
 }
 const sapphire=material("light",0xb4eaff);
 for(const p of lands[2].stops.slice(0,2)){
  const y=height(p.x,p.z);
  for(let k=0;k<3;k++)
   part(terrain,hoop,k===1?sapphire:brass,p.x,y+3.3,p.z,2.4+k*.4,2.4+k*.4,2.4+k*.4,.25,k*.78);
 }
 const copper=material("steel",0xd8753f);
 for(const p of [lands[5].stops[1],lands[5].stops[3]]){
  const y=height(p.x,p.z),flat=hoop.clone().rotateX(PI/2);
  for(let k=0;k<12;k++){
   const a=k*PI/6,x=p.x+5*cos(a),z=p.z+5*sin(a);
   part(terrain,finial,copper,x,height(x,z)-.35,z,.53,1.7+cos(a),.53);
  }
  part(terrain,flat,brass,p.x,y+.3,p.z,4.4);
  part(terrain,jewel,fire,p.x,y+3,p.z,.72,1.32,.72);
 }
 // A low aqueduct runs alongside the coastal road.
 const blue=material("light",0x47b5db);
 for(let k=0;k<7;k++){
  let x=23,z=96+7*k;
  part(terrain,column,masonry,x,0,z,1.65,1.68,1.65);
  if(k>0){
   part(terrain,hoop,slate,x,1.2,z-3.5,3.6,3.6,11,0,PI/2);
   part(terrain,moulding,blue,x,5.03,z-3.5,.19,7.1,.19,PI/2,PI/2);
  }
 }
 const p=lands[4].stops[1];
 part(terrain,moulding,material("steel",0x37a4ca),p.x,height(p.x,p.z)+.1,p.z,2.18,.16,2.18);
}

function createVoyages(){
 const {lands,pole}=frontier;
 const count=()=>S.voyages.filter(v=>v===4).length;
 const highest=()=>count()===6;
 const guards=[], markers=[], chests=[];
 function guardian(i,p,theme){
  const m=knight(true,true,i%4),max=[325,410,480,360,510,605,1040][i];
  m.scale.setScalar(i===6?2:1.5);
  m.visible=false;
  m.position.set(p.x,height(p.x,p.z),p.z);
  const ring=shape(m,"ring","#ff5140",0,.12,0,1);
  ring.rotation.x=PI/2;
  ring.visible=false;
  aura(m,3.5,theme.tint,1.6);
  for(let k=0;k<6+i;k++){
   let a=2*PI*k/(6+i);
   shape(m.body,"gem",theme.tint,.87*sin(a),.72+cos(a),.35,.075,.22,.075,-a);
  }
  guards.push({expedition:true,i,name:theme.boss,x:p.x,z:p.z,m,ring,boss:true,site:[3,3,7,3,7,11,11][i],max,hp:max,cd:.65,wind:0,stun:0,hit:0});
 }
 for(const {i,theme,stops,cache} of lands){
  guardian(i,stops[2],theme);
  const m=group(scene,cache.x,height(cache.x,cache.z),cache.z);
  treasure(m);aura(m,2.2,theme.tint,.76);
  chests.push(m);
  const badge=group();
  shape(badge,"gem",theme.tint,0,0,0,.31,.74,.31);
  aura(badge,2.7,theme.tint);
  const orbit=part(badge,hoop,brass,0,0,0,.92);
  orbit.rotation.z=.33;
  markers.push(badge);
 }
 guardian(6,pole,lastStar);
 const star=group(scene,pole.x,height(pole.x,pole.z)+5,pole.z);
 for(let j=0;j<3;j++){
  const m=part(star,hoop,brass,0,0,0,3+j*.56);
  m.rotation.y=j*PI/3;
 }
 const suns=reaches.map((t,i)=>shape(star,"gem",t.tint,3*sin(i*PI/3),3*cos(i*PI/3),0,.31,.61,.31));
 const core=shape(star,"gem",lastStar.tint,0,0,0,1);
 aura(core,7,lastStar.tint);
 const mill=lands[1].stops[1],hub=group(scene,mill.x+4,height(mill.x,mill.z)+5,mill.z);
 part(scene,column,masonry,hub.position.x,hub.position.y-5,hub.position.z+.4,1,2,1);
 for(let j=0;j<4;j++){
  const arm=group(hub);
  arm.rotation.z=j*PI/2;
  part(arm,moulding,leather,0,2,0,.11,4,.11);
  part(arm,pennant,material("silk",0xfbf1c2),.32,2.6,0,.65,1.8,.7);
 }
 shape(hub,"gem",0xffcb66,0,0,0,.45);
 const wisp=group();
 shape(wisp,"gem",reaches[0].tint,0,0,0,.17,.26,.17);
 aura(wisp,2.3,reaches[0].tint);
 wisp.position.set(S.x,height(S.x,S.z)+1,S.z);
 let filling=0;
 function active(){
  return guards.filter(e=>e.i===6?highest()&&!S.eclipse:S.voyages[e.i]===2);
 }
 function goal(i){
  if(i===6){
   if(highest())return pole;
   i=S.voyages.findIndex(v=>v<4);
  }
  return lands[i].stops[S.voyages[i]]??null;
 }
 function hint(i){
  if(i===6)return !highest()?"Expedições • "+count()+"/6":S.eclipse?"Escolha a bênção":"Vença o Arauto";
  const stage=S.voyages[i];
  if(stage===1){
   if(i===1)return "Entregue • "+Math.ceil(S.race)+" s";
   if(i===4)return "Cisterna • "+Math.floor(filling*20)+"%";
   if(i===5)return "Pulso arcano • "+S.pulses+"/2";
  }
  return reaches[i].tasks[stage]??"Concluída";
 }
 function advanceLand(i){
  const t=reaches[i],p=goal(i);
  effects.scatter(p,30,1,t.tint);
  soundtrack?.chime();
  S.track=i+5;
  dungeon.clearTarget();
  const stage=++S.voyages[i];
  if(i===1)S.race=stage===1?9:0;
  if(stage===4){
   S.pots+=2;
   S.hp=maxHP();S.mp=100;
   const next=highest()?11:5+S.voyages.findIndex(v=>v<4);
   S.track=next;
   panel(t.title,t.end+"<p>+2 poções • Vida e energia restauradas</p>"+count()+"/6 estrelas • "+chapters[next].region,[["Seguir a trilha",()=>trackQuest(next)],["Explorar"]]);
  }else notice(t.region+" • "+hint(i));
  persist();
 }
 function won(e){
  e.m.visible=false;
  S.mp=100;S.pots++;
  if(e.i===6){
   S.eclipse=true;
   persist();notice("Eclipse vencido • Toque a estrela");
  }else advanceLand(e.i);
 }
 function pulse(){
  if(S.voyages[5]===1&&dist(goal(5),S)<5){
   effects.scatter(goal(5),24,1,reaches[5].tint);
   if(++S.pulses===2)advanceLand(5);
   else {notice(hint(5));persist()}
  }
 }
 function reward(kind){
  if(S.starGift)return;
  S.starGift=kind;S.hp=maxHP();
  followNext();soundtrack?.chime();effects.scatter(pole,85,2,lastStar.tint);
  panel("Um céu inteiro","O Eclipse se desfaz. Os seis caminhos ficam abertos, e a sétima estrela viaja com você.<p>"+(kind==="life"?"+35 de vida máxima":"+10 de dano de espada")+"</p>",[["Continuar explorando"]]);
 }
 const clue="Não tenho luz própria. Desapareço e volto a crescer a cada mês.";
 function nearby(){
  if(dist(S,pole)<4&&!S.starGift)return ["Tocar a estrela",()=>{
   if(!S.eclipse)return notice(hint(6));
   panel("A sétima estrela","Escolha uma bênção permanente.",[["Abrigo • +35 de vida",()=>reward("life")],["Fulgor • +10 de espada",()=>reward("blade")],["Escolher depois"]]);
  }];
  for(const {i,theme,cache,stops,camp} of lands){
   if(!S.caches.includes(i)&&dist(S,cache)<2.8)return ["Abrir tesouro",()=>{
    S.caches.push(i);S.pots+=3;chests[i].visible=false;
    persist();effects.scatter(cache,44,1,theme.tint);notice("Tesouro • +3 poções • "+S.caches.length+"/6");
   }];
   const stage=S.voyages[i];
   if(stage===4)continue;
   if(dist(S,camp)<1.9)return ["Acampamento",()=>panel(theme.title,theme.desc+"<p>"+hint(i)+"</p>",[["Acompanhar missão",()=>trackQuest(i+5)],["Descansar",()=>pilgrimage.interact()],["Voltar"]])];
   if(dist(S,stops[stage])>3.25||stage===2)continue;
   return [theme.tasks[stage],()=>{
    if(!stage){
     if(i===3&&S.hour>=6&&S.hour<19)return notice("Flor fechada • Descanse até a noite na fogueira");
     if(i===0)wisp.position.copy(player.position);
     advanceLand(i);
     if(i===2)panel("Inscrição na luneta",clue,[["Memorizar"]]);
     return;
    }
    if(stage===1){
     if(i===0&&dist(wisp.position,S)>4)return notice("Espere a luz chegar ao ninho");
     if(i===2)return panel("O espelho",clue,["Sol","Lua","Cometa"].map((name,j)=>[name,()=>j===1?advanceLand(2):notice("O reflexo se apaga • Tente de novo")]));
     if(i===4)return notice("Fique no círculo por cinco segundos");
     if(i===5)return notice("Use o pulso arcano • Q");
    }
    advanceLand(i);
   }];
  }
 }
 function interact(){
  const a=nearby();
  if(!a)return false;
  if(atmosphere.state.battle)notice("Termine o combate primeiro");
  else a[1]();
  return true;
 }
 function prompt(battle){
  const a=nearby();
  if(!a||battle)return;
  $("#interact").hidden=false;$("#interact").textContent=a[0]+" • T";
 }
 function tick(dt){
  if(dialog.open)return;
  if(S.voyages[1]===1&&(S.race-=dt)<=0){
   S.voyages[1]=0;S.race=0;persist();notice("O selo expirou • Volte à torre");
  }
  if(S.voyages[4]===1&&dist(S,goal(4))<2.5){
   filling+=dt;
   if(filling>=5)advanceLand(4);
  }else filling=0;
  hub.rotation.z=time*(S.voyages[1]===4?1.3:.12);
  star.rotation.y=time*.33;
  core.visible=highest();
  suns.forEach((m,i)=>m.visible=S.voyages[i]===4);
  wisp.visible=S.voyages[0]===1;
  if(wisp.visible){
   const p=wisp.position,d=dist(p,S),speed=Math.min(1,dt*5.5/Math.max(.01,d));
   p.x+=(S.x-p.x)*speed;p.z+=(S.z-p.z)*speed;p.y=height(p.x,p.z)+1.45+.21*sin(time*4);
  }
  for(const {i,cache,stops} of lands){
   chests[i].visible=!S.caches.includes(i)&&dist(S,cache)<46;
   const m=markers[i],p=goal(i)??stops[3];
   m.visible=dist(p,S)<79&&S.voyages[i]!==2;
   m.position.set(p.x,height(p.x,p.z)+(S.voyages[i]===4?8:1.8)+.22*sin(time*2),p.z);
   m.rotation.y=time;
  }
 }
 function map(ctx,icon,full){
  for(const {i,cache,stops} of lands){
   icon(goal(i)??stops[3],finished(i+5)?"#76ffbd":"#ff8abd",2.15,PI/4);
   if(!S.caches.includes(i)&&dist(S,cache)<23)icon(cache,"#ffb44d",1.28,0);
  }
  icon(pole,highest()?"#ffffaa":"#b1a6a0",2.6,PI/4);
 }
 return {active,goal,hint,won,pulse,tick,prompt,interact,map};
}
