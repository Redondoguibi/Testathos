"""Measure boss progression with repeatable game actions (not a human playthrough).
Each loadout has three earned blessings per region and three potions.
Boss prerequisites are seeded; movement, hurt, cooldowns and attacks are real.
"""
import os,sys,json
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("ELDORA_CHROMIUM","/usr/bin/chromium"),args=["--no-sandbox","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
 p=b.new_page(viewport={"width":800,"height":550})
 p.add_init_script("window.requestAnimationFrame=()=>0")
 p.goto("http://127.0.0.1:8100/"+(sys.argv[1] if len(sys.argv)>1 else ""))
 p.get_by_role("button",name="Nova aventura",exact=True).click()
 p.wait_for_selector("#home",state="hidden")
 results=p.evaluate("""() => {
  const initial=JSON.parse(JSON.stringify(S)), foes=enemies.map(e=>({x:e.x,z:e.z,hp:e.hp}));
  let results=[];
  function reset(n,build){
    Object.assign(S,JSON.parse(JSON.stringify(initial)),build,{track:n,pots:3,loot:Array.from({length: n*3},(_,i)=>i),met:true});
    S.hp=maxHP();S.mp=100;
    for(let e of enemies){Object.assign(e,foes[e.id],{wind:0,cd:0,stun:0,hit:0});if(!e.boss&&Math.floor(e.site/4)===n)e.hp=0;}
    S.charges.fill(8);timers.fill(0);inv=0;dash=hit=0;spellClock=2.5;for(let s of spells)scene.remove(s.m);spells.length=0;
    if(dialog.open)dialog.close();
  }
  for(let n of [0,1,2]) for(let build of [{power:3+n*3,magic:0,vigor:0},{power:0,magic:3+n*3,vigor:0},{power:1+n,magic:1+n,vigor:1+n}]){
    reset(n,build);const e=enemies.find(e=>e.site===n*4+3);
    S.x=e.x;S.z=e.z+5;
    for(var i=0;i<1200&&e.hp&&S.hp&&!dialog.open;i++){
      let d=dist(S,e);
      // Intentional melee approach, magic when ready, retreat during telegraph, potion when injured.
      let away=e.wind>0&&d<4.25;
      yaw=atan2(e.x-S.x,S.z-e.z);
      stickY=away?-1:d>2.8?1:0;
      if(!away&&d<3.45)action('j');
      if(d<5.9)action('q');
      if(S.hp<maxHP()*.45)action('f');
      update(.05);
    }
    stickY=0;results.push({region:n,build,seconds:Math.round(i*.05*10)/10,hp:S.hp,max:maxHP(),pots:S.pots,bossHP:e.hp});
  }
  return results;
 }""")
 print(json.dumps(results,indent=2))
 assert all(r["bossHP"]==0 and r["hp"]>0 for r in results),results
 for j in range(3):
  assert results[j+6]["seconds"]>results[j]["seconds"],results
 assert min(r["seconds"] for r in results)>=7,results
 b.close()
