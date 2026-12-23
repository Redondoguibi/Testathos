"""Exercise the real entry, room gates, combat, reward, reload and touch UI.
Use ELDORA_CHROMIUM to select a browser executable.
"""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = "http://127.0.0.1:8100/" + (sys.argv[1] if len(sys.argv)>1 else "")
out = Path("/tmp/eldora-dungeons")
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("ELDORA_CHROMIUM","/usr/bin/chromium"),
        args=["--no-sandbox","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
    p=browser.new_page(viewport={"width":960,"height":640})
    p.set_default_timeout(90000)
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    p.add_init_script("window.requestAnimationFrame=()=>0")
    p.goto(url)
    def click(text):p.get_by_role("button",name=text,exact=True).click()
    run=p.evaluate
    def step(n=1):run(f"for(let i=0;i<{n};i++)update(.05);hud();draw()")
    click("Nova aventura")
    p.wait_for_selector("#home",state="hidden")
    assert not errors,errors
    assert run("S.dungeons.length===11 && !dungeon.active()")
    # A progressed fixture provides the same loadout across the three maps.
    run("Object.assign(S,{power:4,magic:3,vigor:2,pots:18,hp:maxHP()});S.hp=maxHP();persist()")
    for n in range(3):
        # Set up near the physical door; enter with the real interaction.
        run(f"Object.assign(S,{{x:dungeon.entries[{n}].x,z:dungeon.entries[{n}].z}});update(.05);hud()")
        p.keyboard.press("t")
        click("Entrar")
        assert run(f"dungeon.active()&&S.dungeonPosition.n==={n}&&S.dungeons[{n}].runes===0")
        # Sprint/dodge toward locked first gate; collision must hold.
        run("Object.assign(S.dungeonPosition,{x:0,z:-5.7});yaw=0;stickY=1;for(let i=0;i<16;i++)update(.05);stickY=0")
        assert run("S.dungeonPosition.z>-7"),run("S.dungeonPosition")
        # Try activating rune before killing the room's guards.
        run("Object.assign(S.dungeonPosition,{x:dungeon.state().runes[0].x,z:dungeon.state().runes[0].z});update(.05)")
        p.keyboard.press("t")
        assert run(f"S.dungeons[{n}].runes===0")
        # Restore through real title screen and check physical position.
        run("persist()")
        before=run("({x:S.dungeonPosition.x,z:S.dungeonPosition.z})")
        p.reload();click("Continuar");p.wait_for_selector("#home",state="hidden")
        assert run("dungeon.active()")
        after=run("({x:S.dungeonPosition.x,z:S.dungeonPosition.z})")
        assert before==after,(before,after)
        # Exercise combat entry point and fixed-step simulation, and rune interaction.
        for room in range(4):
            run(f"""() => {{
                let d=dungeon.state(), p=S.dungeonPosition;
                for(let e of d.foes.filter(v=>v.room==={room})){{
                    if(!e.hp)continue;
                    for(let i=0;i<500&&e.hp;i++){{
                        p.x=e.x;p.z=e.z+1.1;
                        action('j');action('q');if(S.hp<55)action('f');
                        update(.05);
                        if(!S.hp||dialog.open)throw Error('combat interrupted '+JSON.stringify(S));
                    }}
                    if(e.hp)throw Error('enemy survived '+e.id);
                }}
                if({room}<3)Object.assign(p,{{x:d.runes[{room}].x,z:d.runes[{room}].z}});
            }}""")
            if room<3:
                p.keyboard.press("t")
                assert run(f"S.dungeons[{n}].runes==={room+1}")
                # Move through the gate normally, rather than teleport to next room.
                run(f"""Object.assign(S.dungeonPosition,{{x:0,z:{-7-14*room+1.3}}});yaw=0;stickY=1;for(let i=0;i<16;i++)update(.05);stickY=0""")
                assert run(f"S.dungeonPosition.z<{-7-14*room}"),run("S.dungeonPosition")
        run("Object.assign(S.dungeonPosition,dungeon.state().chestPoint);update(.05)")
        old=run("S.pots")
        p.keyboard.press("t")
        assert run(f"S.dungeons[{n}].reward&&S.pots==={old+2}")
        click("Continuar")
        p.keyboard.press("t")
        assert run(f"S.pots==={old+2}")
        run("hud();draw()")
        p.screenshot(path=out/f"realm-{n}.png")
        assert run("renderer.getContext().getError()===0")
        p.keyboard.press("Escape");click("Voltar à superfície");click("Sair")
        assert run("!dungeon.active() && S.dungeonPosition===null")
    assert run("S.dungeons.slice(0,3).every(x=>x.reward&&x.runes===3) && S.kills.length===0")
    assert run("dungeon.sword()===52&&dungeon.magic()===158&&maxHP()===180")
    # Re-enter a completed dungeon: no extra enemy or chest rewards.
    run("Object.assign(S,{x:dungeon.entries[0].x,z:dungeon.entries[0].z});update(.05)")
    p.keyboard.press("t");click("Entrar")
    assert run("dungeon.state().foes.every(e=>!e.hp)&&!dungeon.state().chest.visible")
    run("Object.assign(S.dungeonPosition,dungeon.state().chestPoint);update(.05)")
    old=run("S.pots");p.keyboard.press("t");assert run(f"S.pots==={old}")
    assert not errors,errors
    print("PASS: all three dungeon gates, reload, combat, relics, surface and no duplicates",flush=True)
    # Coarse pointer layouts, actual accessible target sizes.
    for w,h in [(390,844),(844,390)]:
        phone=browser.new_page(viewport={"width":w,"height":h},is_mobile=True,has_touch=True,device_scale_factor=1)
        phone.add_init_script("window.requestAnimationFrame=()=>0")
        phone.goto(url);phone.get_by_role("button",name="Nova aventura",exact=True).click()
        phone.wait_for_selector("#home",state="hidden")
        bounds=phone.evaluate("""Array.from(document.querySelectorAll('#hot button,#options button')).map(b=>{let r=b.getBoundingClientRect();return [r.width,r.height,r.left,r.top,r.right,r.bottom]})""")
        assert all(a[0]>=43.9 and a[1]>=43.9 and a[2]>=0 and a[3]>=0 and a[4]<=w and a[5]<=h for a in bounds),bounds
        phone.screenshot(path=out/f"mobile-{w}.png")
        phone.close()
    print("PASS: portrait and landscape touch target sizes",flush=True)
    browser.close()
