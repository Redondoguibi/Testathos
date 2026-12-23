"""Render a fixed world at every encounter. Pass an output directory for screenshots."""
import json
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

out = Path(sys.argv[1] if len(sys.argv) > 1 else "captures")
out.mkdir(parents=True, exist_ok=True)
save = dict(seed=245442, x=0, z=29, hp=100, mp=100, pots=3, kills=[], loot=[],
            power=0, magic=0, vigor=0, muted=False)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium",
                                 args=["--no-sandbox", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 880, "height": 560})
    page.set_default_timeout(90000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script("window.requestAnimationFrame=()=>0;"
                         f"localStorage.setItem('eldora-v1',JSON.stringify({json.dumps(save)}))")
    page.goto("http://127.0.0.1:8100/")
    page.get_by_role("button", name="Continuar").click()
    page.wait_for_selector("#home",state="hidden")
    for site, name in [(-1,"vale"),(3,"fortaleza"),(4,"serra"),(7,"geada"),(8,"brasa"),(11,"cinzas")]:
        if site >= 0:
            page.evaluate("""i=>{
                S.x=sites[i].x; S.z=sites[i].z+(i%4===3?9:7);
                S.track=Math.floor(i/4);
                if(i%4===3){
                  S.kills=enemies.filter(e=>!e.boss&&e.site<i).map(e=>e.id);
                  enemies.filter(e=>!e.boss&&e.site<i).forEach(e=>e.hp=0);
                  S.charges.fill(8,0,i);S.power=ranks();
                }
                time+=.35;
                for(let j=0;j<10;j++)update(.04);hud();draw()
            }""",site)
        page.screenshot(path=out / f"{name}.png")
        assert page.evaluate("renderer.getContext().getError()===0")
        assert not errors, errors
        print(name, page.evaluate("renderer.info.memory"), flush=True)
