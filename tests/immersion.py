"""Exercise existing saves, interactive bells, companion, clock, audio and weather."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, os

out = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/eldora-immersion")
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("ELDORA_CHROMIUM","/usr/bin/chromium"),
                                 args=["--no-sandbox", "--enable-unsafe-swiftshader"])
    p=browser.new_page(viewport={"width":1080,"height":680})
    p.set_default_timeout(90000)
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.on("console",lambda m: errors.append(m.text) if m.type=="error" else None)
    p.add_init_script("window.requestAnimationFrame=()=>0")
    p.goto("http://127.0.0.1:8100/Eldora.html")
    run=p.evaluate
    def click(label):
        p.get_by_role('button',name=label,exact=True).click()
    def capture(name):
        p.screenshot(path=out/f'{name}.png')
        assert not errors,errors
        assert run("renderer.getContext().getError()===0")
        print(name,flush=True)

    click('Nova aventura')
    p.wait_for_selector("#home",state="hidden")
    capture('sunset')
    p.keyboard.press('t')
    click('Noite')
    run("frame(last+50)")
    assert run("cinema.playing && cinema.shot.rest")
    run("for(let i=0;i<90;i++)cinema.tick(.05);update(.04);hud();draw()")
    assert run('S.hour>22 && air.day.value===0')
    capture('night')
    run("trackQuest(4)")
    run("""()=>{
       function walk(target){
        for(let i=0;i<500&&dist(S,target)>.45;i++){
         yaw=atan2(target.x-S.x,S.z-target.z)
         stickY=1;update(.05)
        }
        stickY=0
        if(dist(S,target)>1)throw Error("road blocked: "+JSON.stringify(S))
       }
       function ring(n){
        walk(bells[n]);action('t')
        if(!dialog.open||!S.bells.includes(n)) throw Error('bell '+n)
        article.querySelector('button').click();update(.05)
       }
       ring(0);ring(0)
       if(S.bells.length!==1||!pilgrimage.fox.visible)throw Error('duplicate or missing fox')
       walk(bases[2]);ring(2);walk(bases[2]);walk(spawn);walk(bases[1]);ring(1)
    }""")
    assert run("finished(4)&&S.bells.length===3")
    run('S.mp=0;update(.05)')
    assert abs(run("S.mp")-.65)<.001
    run("S.hour=22;yaw=0;action('g');for(let i=0;i<80;i++)update(.05);hud();draw()")
    capture('aurora')
    run('S.hour=22;Object.assign(S,spawn);action("g");for(let i=0;i<88;i++)update(.05);hud();draw()')
    capture('fox')
    run('S.hour=19.5;for(let i=0;i<14;i++) update(.05);hud();draw()')
    capture('rain')
    assert run("atmosphere.state.storm>.8 && soundtrack.voices.size<=40")
    run("""()=>{
       const meter=audio.createAnalyser()
       window.meter=meter
       soundtrack.tap(meter)
       soundtrack.bell(0,bells[0],true)
    }""")
    p.wait_for_timeout(110)
    amplitude='''()=>{let a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a);return Math.max(...a.map(Math.abs))}'''
    peak=run(amplitude)
    print('Audio peak',peak,flush=True)
    assert .001<peak<1
    run("S.muted=true;soundtrack.volume()")
    p.wait_for_timeout(700)
    assert run(amplitude)<.0001
    run('persist()')
    p.reload()
    click("Continuar")
    p.wait_for_selector("#home",state="hidden")
    assert run("S.bells.length===3 && pilgrimage.fox.visible && S.hour>=19.5")
    assert not errors,errors
