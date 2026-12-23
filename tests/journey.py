"""Play all four adventures from the title screen with fixed simulation steps."""
from playwright.sync_api import sync_playwright
import os, sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("ELDORA_CHROMIUM","/usr/bin/chromium"),
                                 args=["--no-sandbox", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 800, "height": 550})
    page.set_default_timeout(90000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script("window.requestAnimationFrame=()=>0")
    page.goto("http://127.0.0.1:8100/" + (sys.argv[1] if len(sys.argv)>1 else ""))
    run = page.evaluate

    def click(label):
        page.get_by_role("button", name=label, exact=True).click()

    click("Aventuras")
    click("Voltar")
    click("Opções")
    click("Voltar")
    click("Nova aventura")
    page.wait_for_selector("#home",state="hidden")
    for key in ["l","m","i"]:
        page.keyboard.press(key)
        assert page.locator("dialog").is_visible()
        page.keyboard.press("Escape")
    page.keyboard.press("l")
    page.get_by_role("button", name="Luzes do Norte", exact=False).click()
    click("Acompanhar missão")
    assert run("S.track===1 && objective().x < -45")
    page.keyboard.down("w")
    run("for(let i=0;i<60;i++)update(.05)")
    page.keyboard.up("w")
    assert run("S.z<13")
    run("for(let i=0;i<500&&!dialog.open;i++)update(.05)")
    assert run("S.hp===0 && dialog.open")
    page.locator("dialog button").first.click()
    assert run("S.hp===100 && S.z===29")
    run("""() => {
      function travel(p,site=-1){
        for(let i=0;i<800;i++){
          if(dialog.open){
            if(article.querySelector('h1').textContent.startsWith('Mira,')){
              article.querySelector('button:last-child').click()
            }else break
          }
          const enemy=enemies.filter(e=>e.hp&&e.site===site).sort((a,b)=>dist(a,S)-dist(b,S))[0]
          const dest=enemy||p
          if(site>=0){
            if(dist(dest,S)<5.8)action("q")
            if(dist(dest,S)<2.7)action("j")
            if(S.hp<55)action("f")
            if(dialog.open)break
          }else if(dist(p,S)<.42)break
          yaw=atan2(dest.x-S.x,S.z-dest.z)
          stickY=dist(dest,S)>(enemy?1:.3)?1:0
          update(.05)
        }
        stickY=0
        if(!S.hp)throw Error("death at "+site)
        if(site<0&&dist(p,S)>(p===mira?2.6:1))throw Error("blocked at "+JSON.stringify([p,S]))
      }
      travel(chests[0])
      if(!S.loot.includes(0))throw Error("missing chest")
      function fight(i){
        travel(sites[i],i)
        if(!cleared(i)||!dialog.open)throw Error("failed "+i+JSON.stringify(S))
        article.querySelector("button").click()
      }
      fight(0);fight(1);travel(sites[0]);fight(2);fight(3)
      travel(sites[0]);travel(spawn)
      for(const n of [1,2]){
        travel(bases[n])
        const i=n*4
        fight(i);fight(i+2);travel(sites[i]);fight(i+1);fight(i+3)
        travel(sites[i+1]);travel(bases[n]);travel(spawn)
      }
      travel(mira)
    }""")
    print(run("JSON.stringify(S)"))
    assert run("S.delivered && level()===10 && S.kills.length===27 && S.camps.length===3")
    page.reload()
    click("Continuar")
    page.wait_for_selector("#home",state="hidden")
    assert run("S.delivered && S.kills.length===27 && ranks()===9")
    page.keyboard.press("Escape")
    click("Fogueiras • Viagem rápida")
    click("Serra de Nival")
    assert run("S.checkpoint===1 && S.x===-72 && S.hp===125")
    page.keyboard.press("Escape")
    click("Salvar e voltar ao menu")
    click("Nova aventura")
    click("Cancelar")
    click("Nova aventura")
    click("Recomeçar")
    page.wait_for_selector("#home",state="hidden")
    assert run("level()===1 && !S.delivered && S.kills.length===0")
    assert not errors, errors
    print("Passed title, controls, recovery, all adventures, saves and restart")
