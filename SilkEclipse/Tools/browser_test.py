"""Chromium 离线验收。仅接管 RAF 时钟，通过 DOM 键鼠事件操作，游戏状态只读。"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

out=Path('Build/Shots')
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    p=browser.new_page(viewport={'width':420,'height':744},has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:300]))
    p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
    p.on('request',lambda r:errors.append(r.url[:60]) if r.url.startswith('http') else None)
    p.context.set_offline(True)
    p.add_init_script("""window.requestAnimationFrame=cb=>window.raf=cb;window.now=100;
        window.advance=(n)=>{while(n>0){let k=Math.min(6,n);window.raf(now+=k*1000/60);n-=k}}""")
    def run(n):
        p.evaluate("n=>advance(n)",n)
        assert not errors,errors
    def state():
        return p.evaluate("[game.Screen,game.Stage,game.Level,game.Life,game.Score,game.Retries,game.Clock]")
    def check(name):
        assert state()[0]==name,state()
    def click(x,y):
        p.touchscreen.tap(x,y)
        run(1)
    def key(k):
        p.keyboard.press(k)
        run(1)
    def snap(name):
        p.screenshot(path=out/(name+'.png'))
        print(name,state(),flush=True)
    p.goto(Path('Build/SilkEclipse.html').resolve().as_uri())
    p.wait_for_function('window.onkeydown!=null',polling=100,timeout=30000)
    run(3);snap('home')
    click(211,600);check('opening');run(120);snap('prologue')
    key('p');s=state();run(180);assert state()==s
    key('p');run(2200);snap('knocks');run(690);check('tutorial')
    run(150);assert state()[6]==0
    click(345,96);check('play')
    # 靠近纸阵后小幅来回穿过弹道，等待生命自然耗尽。
    p.keyboard.down('ArrowUp')
    for i in range(500):
        if i==4:p.keyboard.up('ArrowUp')
        if state()[0]!='play':break
        arrow='ArrowLeft' if i%2 else 'ArrowRight'
        p.keyboard.down(arrow);run(10);p.keyboard.up(arrow)
    check('death');run(60);snap('death');run(230);check('result');snap('loss')
    key('Enter');assert state()[:6]==['play',0,0,7,0,1],state()
    # 实际移动、攻击和释放。只读画面对应的敌人对象，不覆写输入以外的值。
    driver="""steps=>{
        const press=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
        for(let i=0;i<steps && game.Screen==='play';i++){
          const list=game.Foes.slice(0,game.FoeCount);
          const f=list.sort((a,b)=>(a.Kind!==1)-(b.Kind!==1)||Math.abs(a.X-game.X)-Math.abs(b.X-game.X))[0];
          const dx=(f?f.X:210)-game.X;
          for(const [key,down] of [['ArrowRight',dx>10],['ArrowLeft',dx< -10]]){
            if(keys.has(key)!==down)press(key,down);
          }
          if(game.Stock>=1&&!game.ThreadAge&&game.BulletCount>25&&game.Inv<30)press('KeyX',true);
          if(game.ThreadAge>60)press('KeyX',false);
          advance(5)
        }
    }"""
    def fight(n):
        p.evaluate(driver,n)
        assert not errors,errors
    for stage in range(10):
        print('enter',state(),flush=True)
        assert state()[1]==stage and state()[0]=='play'
        if stage==0:run(152);snap('wave')
        if stage==3:
            run(25);snap('shield')
            assert p.evaluate('game.Foes[0].Shield')
        if stage==4:assert state()[2]==2
        if stage==5:assert state()[2]==3
        if stage==6:
            run(22);snap('close');run(53);snap('open')
        if stage==7:run(112);snap('petals')
        if stage==9:run(112);snap('rain')
        for _ in range(20):
            fight(60)
            if state()[0]=='death':click(345,38);key('Enter')
            if state()[0]!='play':break
        if stage<9:
            check('clear');run(107)
            if stage==1:
                check('weapon');snap('weapon');click(240,358);click(190,620);assert state()[2]==1
            if stage==5:check('bridge');key('Enter')
    check('victory');run(90);snap('victory');key('Enter');check('letter');snap('letter')
    key('Enter');key('2');key('1');key('1');check('knock')
    for k in ['1','1','2']:key(k)
    check('answered');snap('reply');key('Enter');check('gift');key('Enter');check('exchange');snap('exchange');key('ArrowRight');key('Enter');check('result')
    assert p.evaluate("game.MenuWeapon===3 && game.Weapon===2 && game.MenuLevel===3");snap('result')
    key('Enter');assert state()[0:4]==['play',0,0,7]
    key('p');click(180,686);check('home');click(167,673);snap('archive')
    click(180,182);check('opening');click(344,38);check('archive');click(188,687)
    click(72,675);check('practice')
    for i in range(3):
        for _ in range(4):
            if p.evaluate("game.MenuWeapon")==i+1:break
            click(213,338)
        assert p.evaluate("game.MenuWeapon")==i+1
        snap('practice'+str(i));click(200,607);check('play');run(91);snap('shot'+str(i+1))
        key('p');click(210,689);click(70,670)
    click(360,203);click(209,610)
    assert p.evaluate("game.Stage===7 && game.Talent===0")
    p.keyboard.down('ArrowLeft');run(275);p.keyboard.up('ArrowLeft')
    p.keyboard.down('x');p.keyboard.down('ArrowRight');run(99);snap("thread")
    p.keyboard.up('x');p.keyboard.up('ArrowRight');run(6);snap('cut')
    assert p.evaluate('game.Record>=6 && game.Combo>0')
    print('连裁',p.evaluate('game.Record'))
    p.evaluate("window.dispatchEvent(new Event('blur'))")
    s=state();run(100);assert s==state() and p.evaluate('game.Pause')
    p.reload()
    p.wait_for_function('window.onkeydown!=null',polling=100,timeout=30000)
    run(3);check('home')
    assert p.evaluate('game.Save.wins===1 && game.Save.checkpoint===0')
    click(100,605);check('play');assert state()[1]==0
    p.mouse.move(160,500);p.mouse.down();p.mouse.move(225,500);run(22);p.mouse.up()
    assert p.evaluate('game.X>260')
    click(177,705);assert p.evaluate('game.TouchFocus')
    run(2);assert p.evaluate('game.Slow')
    click(328,703);assert p.evaluate('game.ThreadAge>0')
    click(328,703);assert p.evaluate('!game.ThreadAge && game.Slash>0')
    key('p');click(180,686);click(351,672);check('settings')
    click(225,273);click(93,500);click(210,690)
    p.reload()
    p.wait_for_function('window.onkeydown!=null',polling=100,timeout=30000)
    run(4);assert p.evaluate('!game.Save.music && game.Save.volume===6')
    for w,h in [(390,844),(960,540),(360,640)]:
        p.set_viewport_size({'width':w,'height':h})
        b=p.locator('canvas').bounding_box()
        assert b['width']<=w+1 and b['height']<=h+1 and abs(b['width']/b['height']-420/744)<.005,b
    assert not errors,errors
    print('PASS',p.evaluate('game.Save'))
    browser.close()
