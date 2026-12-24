"""Rest through the real interaction and travel UI; verify skip, save and controls."""
import os, sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("ELDORA_CHROMIUM", "/usr/bin/chromium"),
        args=["--no-sandbox", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
    p = browser.new_page(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True, device_scale_factor=1)
    p.set_default_timeout(90000)
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.add_init_script("window.requestAnimationFrame=()=>0;localStorage.setItem('eldora-settings',JSON.stringify({muted:true,low:true}))")
    p.goto("http://127.0.0.1:8100/"+(sys.argv[1] if len(sys.argv)>1 else ""))
    def tap(name):
        p.get_by_role("button",name=name,exact=True).tap()
    tap("Nova aventura")
    p.wait_for_selector("#home",state="hidden")
    r=p.evaluate
    # Cancel must not change health, game time or location.
    r("S.hp=40;S.mp=18;S.hour=16;persist();hud()")
    p.locator("#interact").tap()
    tap("Voltar")
    assert r("S.hp===40&&S.mp===18&&S.hour===16&&!cinema.shot")
    # All nine campfires, all four choices, including overnight transition.
    labels=[("Noite",22),("Amanhecer",6.6),("Meio-dia",12),("Pôr do sol",17)]
    for i in range(9):
        r(f"""Object.assign(S,bases[{i}]);S.checkpoint={i};S.hp=40;S.mp=18;
              S.hour=16;atmosphere.tick(0,false);update(.01);hud()""")
        # Keyboard input uses the same action as pointer. Tap actual prompt if available.
        assert r("!atmosphere.state.battle")
        p.keyboard.press("t")
        if i >= 3:
            tap("Descansar")
        name,hour=labels[i%4]
        tap(name)
        assert r(f"S.hour==={hour}&&S.hp===maxHP()&&S.mp===100&&cinema.shot.rest")
        assert r(f"JSON.parse(localStorage.getItem(key)).hour==={hour}")
        r("frame(last+50)")
        assert r("cinema.playing&&heroDepth.value===0&&!player.sword.visible")
        # Inputs during the scene cannot advance combat, movement or simulation.
        frozen=r("[S.x,S.z,S.hp,S.mp,S.hour,time,...timers]")
        p.keyboard.down("w");p.keyboard.press("j")
        r("for(let j=0;j<38;j++)cinema.tick(.05);draw()")
        assert r("[S.x,S.z,S.hp,S.mp,S.hour,time,...timers]")==frozen
        assert r("player.body.position.y<.6&&player.legs[0].knee.rotation.x < -1")
        assert r("renderer.getContext().getError()===0")
        if i==0:
            p.screenshot(path="/tmp/camp-final-portrait.png")
        else:
            p.screenshot(path=f"/tmp/camp-final-{i}.png")
        if i%3==0:
            p.locator("#film").tap()
        elif i%3==1:
            p.keyboard.press("Escape")
        else:
            r("for(let j=0;j<60;j++)cinema.tick(.05)")
        p.keyboard.up("w")
        assert r("!cinema.playing&&!cinema.shot&&player.sword.visible&&player.cape.scale.y===1&&player.legs[0].thigh.position.y===.85&&dist(S,player.position)<.001&&$('#hud').style.visibility===''")
        assert r("[S.x,S.z,S.hp,S.mp,S.hour,time,...timers]")==frozen
        print("PASS camp",i,name,flush=True)
    # Fast travel through menu, preserving the chosen hour and arrival.
    r("S.camps=Array.from({length:9},(_,i)=>i);S.hour=12;S.hp=40;S.mp=18;hud()")
    p.keyboard.press("Escape")
    tap("Fogueiras • Viagem rápida")
    tap(r("campName(0)"))
    assert r("S.checkpoint===0&&dist(S,bases[0])<.001&&S.hour===12&&cinema.shot.rest")
    r("frame(last+50)")
    p.locator("#film").tap()
    assert r("dist(S,player.position)<.001&&JSON.parse(localStorage.getItem(key)).checkpoint===0")
    # Movement and rest with calm mode (no cinematic).
    r("profile.calm=true;update(.01);hud()")
    p.keyboard.press("t")
    tap("Noite")
    assert r("S.hour===22&&!cinema.shot&&S.hp===maxHP()")
    r("update(.01);persist()")
    p.reload()
    tap("Continuar")
    p.wait_for_selector("#home",state="hidden")
    assert r("S.hour>=22&&S.checkpoint===0&&S.hp===maxHP()&&!cinema.shot")
    before=r("S.z")
    p.keyboard.down("s");r("for(let i=0;i<5;i++)update(.05);hud()");p.keyboard.up("s")
    assert r("S.z")!=before
    assert not errors,errors
    print("PASS travel, reload, calm mode and return to movement",flush=True)
    browser.close()
