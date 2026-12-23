"""Regression: real mobile gate crossing, route reuse, new boss balance and cutscene skip.
Serve the project on port 8100. ELDORA_CHROMIUM selects the executable.
"""
import os, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("ELDORA_CHROMIUM","/usr/bin/chromium"),args=["--no-sandbox","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
 p=b.new_page(viewport={"width":844,"height":390},is_mobile=True,has_touch=True,device_scale_factor=1);p.set_default_timeout(90000)
 errors=[];p.on("pageerror",lambda e:errors.append(str(e)));p.add_init_script("window.requestAnimationFrame=()=>0;localStorage.setItem('eldora-settings',JSON.stringify({muted:true,low:true}))")
 p.goto("http://127.0.0.1:8100/" + (sys.argv[1] if len(sys.argv)>1 else ""));p.get_by_role("button",name="Nova aventura",exact=True).tap();p.wait_for_selector("#home",state="hidden");r=p.evaluate
 r("Object.assign(S,{power:3,magic:3,vigor:3,pots:12,bells:[0,1,2],herbs:[0,1,2,3,4],delivered:true,loot:[0,1,2,3,4,5,6]});S.hp=maxHP();")
 print("Loaded",flush=True)
 # A normal touch movement and dodge must not cross a closed gate; open it through UI.
 r("Object.assign(S,point(frontier.lands[4].stops[0].x,frontier.lands[4].stops[0].z+.3));yaw=0;update(.05);hud()")
 dev=p.context.new_cdp_session(p);box=p.locator("#stick").bounding_box();x=box["x"]+box["width"]/2;y=box["y"]+box["height"]/2
 def walk():
  dev.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y,"id":1}]})
  dev.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":x,"y":y-34,"id":1}]})
  r("for(let i=0;i<25;i++)update(.05);hud()")
  dev.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
 walk();closed=r("S.z-frontier.lands[4].stops[0].z");print("closed",closed,flush=True);assert closed>-2.3
 r("yaw=0;action(' ');for(let i=0;i<15;i++)update(.05);hud()");assert r("S.z-frontier.lands[4].stops[0].z>-2.3")
 p.locator("#interact").tap();assert r("S.voyages[4]===1");walk();opened=r("S.z-frontier.lands[4].stops[0].z");print("open",opened,flush=True);assert opened<-4
 # Cistern and new route update transition.
 r("Object.assign(S,point(frontier.lands[4].stops[1].x,frontier.lands[4].stops[1].z));for(let i=0;i<105;i++)update(.05);hud()")
 assert r("S.voyages[4]===2&&dist(pilgrimage.route().at(-1),voyages.goal(4))<.01")
 print("PASS gate/cistern/automatic route",flush=True)
 # Test route after a map marker plus walking, and stationary cache invalidation.
 r("Object.assign(S,point(locals.places().find(v=>v.i===0).x,locals.places().find(v=>v.i===0).z));update(.05);hud()")
 p.locator("#interact").tap();p.get_by_role("button",name="Encontrar Bento",exact=True).tap();r("update(.05);hud()")
 result=r("""()=>{const goal={...S.pin};let route=pilgrimage.route().slice();let old=pilgrimage.route();for(let i=0;i<20;i++)update(.05);if(old!==pilgrimage.route())throw Error('route rebuilt while stationary');for(const p of route){for(let t=0;t<500&&dist(S,p)>.55;t++){yaw=atan2(p.x-S.x,S.z-p.z);stickY=1;update(.05)}stickY=0;if(dist(S,p)>.7)throw Error('route blocked')};return {dist:dist(S,goal),pin:S.pin}}""")
 print("route",result,flush=True);assert result["dist"]<.7 and result["pin"] is None
 # All five active frontier bosses with actual damage, cooldowns and projectiles.
 for i in [1,3,4,5,6]:
  res=r(f"""()=>{{S.voyages.fill(4);if({i}<6)S.voyages[{i}]=2;S.duel=true;S.eclipse=false;S.track={i}+5;S.hp=maxHP();S.mp=100;S.pots=12;timers.fill(0);inv=0;hit=dash=0;spellClock=.01;
    const e=voyages.active().find(v=>v.i==={i});S.x=e.x;S.z=e.z+9;update(.05);
    const count=spells.filter(v=>v.owner===e).length;let steps=0;
    for(;steps<1200&&e.hp&&S.hp&&!dialog.open;steps++){{let d=dist(S,e);yaw=atan2(e.x-S.x,S.z-e.z);let away=e.wind>0&&d<4.25;stickY=away?-1:d>2.8?1:0;if(!away&&d<3.45)action('j');if(d<5.9)action('q');if(S.hp<maxHP()*.45)action('f');update(.05)}}
    stickY=0;return {{i:{i},count,seconds:steps*.05,hp:S.hp,boss:e.hp,max:e.max,stage:S.voyages[{i}],eclipse:S.eclipse}}}}""")
  print("BOSS",res,flush=True);assert res["boss"]==0 and res["hp"]>0 and res["count"]>0
  r("for(let s of spells)scene.remove(s.m);spells.length=0;if(dialog.open)dialog.close();if(cinema.shot)cinema.stop()")
 # Cinema use current real game frame/skip.
 r("S.voyages[2]=3;S.track=7;Object.assign(S,point(frontier.lands[2].stops[3].x,frontier.lands[2].stops[3].z));update(.05);hud()")
 p.locator("#interact").tap();p.get_by_role("button",name="Explorar",exact=True).tap();r("frame(last+50)");assert r("cinema.playing&&heroDepth.value===0")
 p.locator("#film").tap();assert r("!cinema.playing&&document.querySelector('#hud').style.visibility===''")
 print("PASS cutscene skip and disabled dither",flush=True)
 r("dungeon.enter(9);Object.assign(S.dungeonPosition,{x:6.6,z:3.9});yaw=1.57;update(.05);hud();draw()")
 assert r("heroDepth.value===0&&dungeon.state().viewProps.some(v=>v.mesh.material.transparent)")
 assert r("renderer.getContext().getError()===0")
 print("PASS obstructing castle props turn translucent, errors",errors,flush=True);assert not errors
 b.close()
