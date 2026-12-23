"""Verify multi-touch and pooled particles in both surface and underground scenes."""
from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium",
                           args=["--no-sandbox","--enable-unsafe-swiftshader"])
    p = b.new_page(is_mobile=True, has_touch=True, device_scale_factor=2,
                   viewport={"width":390,"height":844})
    p.set_default_timeout(90000)
    errors = []
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.on("console",lambda m: errors.append(m.text) if m.type=="error" else None)
    p.add_init_script("window.requestAnimationFrame=()=>0")
    p.goto("http://127.0.0.1:8100/"+(sys.argv[1] if len(sys.argv)>1 else ""))
    run = p.evaluate
    def tap(label):
        p.get_by_role("button",name=label,exact=True).tap()
    tap("Nova aventura")
    p.wait_for_selector("#home",state="hidden")
    dev = p.context.new_cdp_session(p)
    def touch(kind,*points):
        dev.send("Input.dispatchTouchEvent",dict(type="touch"+kind,touchPoints=list(points)))
    def center(sel,i):
        box=p.locator(sel).bounding_box()
        return dict(x=box["x"]+box["width"]/2,y=box["y"]+box["height"]/2,id=i)
    a=center("#stick",1)
    j=center("#hot button:first-child",2)
    start=run("S.z")
    touch("Start",a)
    a["y"]-=34
    touch("Move",a)
    touch("Start",a,j)
    run("for(let i=0;i<6;i++)update(.05)")
    assert run("S.z") < start-1 and run("held.has('tap')")
    touch("End")
    assert run("!held.has('tap') && !stickY")
    for w,h in [(320,568),(360,640),(640,320),(844,390),(390,844)]:
        p.set_viewport_size(dict(width=w,height=h))
        bad=run("""[...document.querySelectorAll('#stick,#hot button,#options button,#map')].filter(e=>{
          let r=e.getBoundingClientRect()
          return r.width<43.99||r.height<43.99||r.left<0||r.right>innerWidth||r.bottom>innerHeight||
             !e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }).map(e=>[e.id,e.dataset.k,e.getBoundingClientRect().toJSON()])""")
        assert not bad,(w,bad)
    p.locator("#map").tap()
    tap("Voltar")
    print("Touch and rotation passed",flush=True)
    run("""()=>{
        window.checkParticles=root=>{
            const clouds=root.children.filter(m=>m.isPoints && m.geometry.attributes.diameter)
            if(clouds.length!==2)throw Error('missing particle layer')
            for(let m of clouds){
                const a=m.geometry.attributes
                if(a.position.count>180 || !a.position.array.every(Number.isFinite))
                    throw Error('invalid particle buffer')
            }
            if(!clouds.some(m=>m.visible && m.geometry.drawRange.count>0))throw Error('empty effects')
        }
        checkParticles(scene)
        dungeon.enter(2)
        for(let i=0;i<18;i++)update(.05)
        action('q');update(.05);update(.05);hud();draw()
        checkParticles(dungeon.scene())
    }""")
    p.screenshot(path="/tmp/eldora-effects.png")
    assert run("renderer.getContext().getError()===0")
    run("""()=>{
      const room=dungeon.scene()
      dungeon.returnSurface()
      for(let i=0;i<12;i++)update(.05)
      if(room.children.some(m=>m.isPoints))throw Error('effect left behind')
      checkParticles(scene)
    }""")
    assert not errors,errors
    print("PASS: touch, effects, scene changes and WebGL")
