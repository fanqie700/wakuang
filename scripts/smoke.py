"""用 Playwright 操作游戏发行包。用虚拟时钟控制按下时机，只读取绘制指令和存档。"""
import math
import sys
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else Path('release/wakuang-mvp.html').resolve().as_uri()
offline = url.startswith('file:')
out = Path('release/smoke')
out.mkdir(parents=True, exist_ok=True)
paths = {'1A': [3, 4], '1B': [1, 8], '2A': [1, 6, 7], '2B': [1, 2, 3, 6], '3A': [1, 3, 10, 11, 4], '3B': [1, 2, 5, 8, 11], '4A': [1, 5, 2, 6, 12, 13], '4B': [1, 2, 3, 11, 13]}
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
    p = b.new_page(viewport={'width': 360, 'height': 640}, has_touch=True, is_mobile=True)
    errors = []
    remote = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    p.on('request', lambda req: remote.append(req.url) if req.url.startswith('http') else None)
    p.add_init_script("""window.words={};const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText,line=proto.lineTo;
 proto.fillText=function(text,x,y,...rest){words[y+','+x]=text;return draw.call(this,text,x,y,...rest)};
 proto.lineTo=function(x,y){if(this.canvas.width===360&&this.canvas.height===640&&Math.hypot(x-180,y-22)>80)window.angle=Math.atan2(x-180,y-22)*180/Math.PI;return line.call(this,x,y)}""")
    p.clock.install(time='2026-09-01T12:00:00Z')
    p.clock.pause_at('2026-09-01T12:00:01Z')
    if offline:
        p.context.set_offline(True)
    p.goto(url, wait_until='networkidle')

    def run(ms):
        p.clock.run_for(ms)
        assert not errors, errors

    def pic(name):
        p.screenshot(path=out / (name + '.png'))
        print('screenshot', name, flush=True)

    def tap(x, y):
        p.touchscreen.tap(x, y)
        run(32)

    def save():
        return p.evaluate("JSON.parse(localStorage.getItem('glow.run'))?.data")

    def word(value):
        assert p.evaluate('v=>Object.values(words).includes(v)', value), p.evaluate('words')

    def aim(angle):
        """读取实际瞄准线，等待它摆到目标矿心附近。"""
        for _ in range(110):
            a = p.evaluate('window.angle')
            if a != None and abs(a - angle) < 1.05:
                return
            run(32 if a == None or abs(a - angle) < 6 else 112)
        raise ValueError((a, angle))
    try:
        run(200)
        pic('home')
        tap(92, 550)
        word('玩法手册')
        tap(35, 36)
        tap(180, 550)
        word('矿井图鉴')
        pic('book')
        tap(30, 30)
        tap(266, 550)
        word('设置')
        tap(100, 232)
        tap(100, 232)
        tap(30, 30)
        tap(180, 470)
        tap(120, 170)
        pic('select')
        tap(310, 46)
        pic('map')
        tap(34, 30)
        tap(171, 555)
        run(32)
        pic('lesson1')
        assert save()['hooks'] == 5
        if '--short' in sys.argv:
            tap(299, 580)
        else:
            aim(48)
            tap(103, 588)
            run(1730)
            word('本次获得 26 电')
            tap(110, 578)
            tap(110, 578)
            run(2300)
            pic('lesson2')
            word('震采 +34')
            tap(112, 590)
            run(430)
            word('本次获得 34 电')
            tap(100, 590)
        tap(180, 588)
        run(1900)
        pic('shock')
        word('震采  +52')
        tap(325, 30)
        pic('pause')
        tap(160, 473)
        pic('continue')
        p.reload(wait_until='networkidle')
        run(200)
        assert save()['status'] == 'paused'
        tap(180, 430)
        tap(180, 365)
        p.keyboard.press('Space')
        run(1000)
        pic('station1')
        assert save()['energy'] == 52, save()
        if '--short' in sys.argv:
            print('PASS short', errors, remote if offline else '', flush=True)
            if offline:
                assert not remote
            sys.exit(0)
        for st in range(1, 4):
            tap(180, 438)
            s = save()
            print('station', st + 1, s['map'], s['choices'], s['parts'], flush=True)
            if st == 1:
                tap(160, 290)
                tap(201, 481)
                assert save()['parts'] == 1 and save()['refreshed']
            tap(150, 176 if st < 3 else 390)
            pic('between' + str(st))
            tap(180, 553)
            s = save()
            assert s['status'] == 'playing'
            if st == 3:
                pic('dual')
            for id in paths[s['map']]:
                s = save()
                if s['status'] == 'won':
                    break
                ore = next((o for o in s['ores'] if o['id'] == id), None)
                if not ore:
                    continue
                a = math.degrees(math.atan2(ore['x'] - 180, ore['y'] - 22))
                aim(a)
                tap(165, 593)
                run(1400)
                for _ in range(24):
                    if save()['hooks'] < s['hooks']:
                        break
                    run(115)
                print('delivery', id, save()['energy'], save()['hooks'], flush=True)
            run(450)
            pic('station' + str(st + 1))
            assert save()['status'] == 'won', save()
        s = save()
        tap(158, 417)
        assert save()['stage'] == 0 and save()['seeds'] == s['seeds'] and (save()['parts'] == 1)
        tap(120, 390)
        tap(180, 555)
        for i in range(5):
            aim(30)
            tap(170, 582)
            run(1456)
        pic('lost')
        assert save()['status'] == 'lost', save()
        tap(145, 416)
        assert save()['seeds'] == s['seeds']
        tap(130, 280)
        tap(180, 553)
        assert save()['hooks'] == 5
        tap(320, 30)
        tap(168, 475)
        tap(170, 430)
        tap(175, 370)
        assert save()['status'] == 'playing'
        if offline:
            assert not remote, remote
        print('PASS FULL', errors, flush=True)
    except Exception:
        print(errors, flush=True)
        pic('error')
        raise
    finally:
        b.close()
