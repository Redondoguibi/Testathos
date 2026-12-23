"""From the project root, serve on localhost:8100 and run with Python Playwright."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium",
                                 args=["--no-sandbox", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 800, "height": 550})
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    # Keep rendering separate from deterministic simulation steps.
    page.add_init_script("window.requestAnimationFrame=()=>0")
    page.goto("http://127.0.0.1:8100/")
    run = page.evaluate
    page.keyboard.press("m")
    assert page.locator("dialog").is_visible()
    page.keyboard.press("Escape")
    page.keyboard.down("w")
    run("for(let i=0;i<60;i++)update(.05)")
    page.keyboard.up("w")
    assert run("S.z<13")
    run("for(let i=0;i<500&&!dialog.open;i++)update(.05)")
    assert run("S.hp===0 && dialog.open")
    page.locator("dialog button").first.click()
    assert run("S.hp===100 && S.z===29")
    # Walk roads, aim at living opponents, and pick a blessing after each seal.
    run("""() => {
    function travel(p, fight=false) {
      for(let n=0;n<520 && !dialog.open;n++){
        let a=p
        if(fight){
          let enemy=enemies.filter(e=>e.site===sites.indexOf(p)&&e.hp).sort((a,b)=>dist(a,S)-dist(b,S))[0]
          if(!enemy)break
          a=enemy
          if(dist(a,S)<5.8)action('q')
          if(dist(a,S)<2.7)action('j')
          if(S.hp<55)action('f')
          if(dialog.open)break
        }
        let d=dist(a,S)
        if(!fight&&d<.4)break
        yaw=atan2(a.x-S.x,S.z-a.z)
        stickY=d>1||!fight?1:0
        update(.05)
      }
      stickY=0
      if(!S.hp)throw Error('death in combat')
      if(!fight && dist(p,S)>1)throw Error('blocked road')
    }
    travel(chests[0])
    if(!S.loot.includes(0)) throw Error('missing chest')
    for(let i=0;i<4;i++){
      if(i===2)travel(sites[0])
      travel(sites[i],true)
      if(!cleared(i)||!dialog.open)throw Error('failed site '+i)
      if(i<3)article.querySelector('button').click()
    }
    }""")
    assert "Eldora renasce" in page.locator("dialog").inner_text()
    seed = run("S.seed")
    page.reload()
    assert run("level()===4 && S.kills.length===9 && cleared(3)")
    page.keyboard.press("Escape")
    page.get_by_text("Novo mundo", exact=True).click()
    page.get_by_text("Gerar novo mundo", exact=True).click()
    page.wait_for_load_state()
    assert run("level()===1 && S.seed!=="+str(seed))
    assert not errors, errors
    print("Passed map, movement, death, recovery, chest, seals, boss, save and reset",seed)
