using System;
using Silk;

class Program
{
    static void Main()
    {
        Game.Verify();
        Emitter.Export();
        Console.WriteLine("已生成浏览器共用代码");
    }
}

namespace Silk
{
    // 只编译到命令行测试程序集，不随游戏或浏览器导出。
    public partial class Game
    {
        static int assertions;
        static void Check(bool ok, string title)
        {
            if (!ok)
                throw new Exception("未通过 " + title);
            assertions++;
        }

        static Game Fresh(int stage = 0)
        {
            var g = new Game();
            g.Boot(new Journal());
            g.Start(false);
            g.Enter(stage);
            return g;
        }

        static void Frames(Game g, int n, double dx = 0)
        {
            for (int i = 0; i < n; i++)
                g.Step(dx, 0, false);
        }

        public static void Verify()
        {
            var g = new Game();
            g.Boot(new Journal());
            g.Key("enter");
            Frames(g, 419);
            Check(g.ShotIndex() == 0, "第一镜");
            Frames(g, 1);
            Check(g.ShotIndex() == 1, "第二镜");
            g.Suspend();
            Frames(g, 300);
            Check(g.Clock == 420, "演出暂停");
            g.Key("home");
            Check(g.Save.gallery == 0, "中途退出不记录");
            g.Start(false);
            Frames(g, 3000);
            Check(g.Screen == "tutorial" && g.Save.gallery == 1, "50秒序章");
            Frames(g, 600);
            Check(g.Clock == 0 && g.FoeCount == 0, "无操作不出怪");
            Frames(g, 370, 1);
            g.Key("down");
            Frames(g, 40, -1);
            g.Key("up");
            Frames(g, 910);
            Check(g.Screen == "play" && g.Life == 7 && g.Stock == 2 && g.Score == 0, "教学零消耗");
            g = Fresh();
            g.Spawn(3, 210, 140);
            g.Spawn(1, 90, 210);
            g.CleanUp();
            Check(g.Foes[0].Shield, "单灯也有盾");
            g.Shot(210, 145, 0, 10, 0, 0, 0);
            g.MoveShots();
            Check(g.Foes[0].Hp == 82, "护盾生效");
            g.Fire(96, 200, 0, 1, 2, 0);
            g.Fire(386, 200, 0, 1, 2, 0);
            g.Foes[1].Hp = 0;
            g.Stock = 0;
            g.CleanUp();
            Check(!g.Foes[0].Shield && g.BulletCount == 1 && g.Stock == .46, "灯灵定域消弹回线与破盾");
            g = Fresh(6);
            g.X = 10;
            Frames(g, 93);
            Check(g.Foes[0].Hp == 355, "离轴无隐形伤害");
            g = Fresh(6);
            Frames(g, 22);
            var a = g.Aim;
            Frames(g, 17, 1);
            Check(g.Aim == a && g.BossPose == 38, "锁定后移动不追踪");
            int n = g.BulletCount;
            Frames(g, 1);
            Check(g.BulletCount == n + 5, "0.65秒五发点名");
            g = Fresh();
            g.Weapon = 1;
            g.Level = 2;
            for (int i = 0; i < 4; i++)
                g.Spawn(3, 210, 450 - i * 65);
            g.Shot(210, 500, 0, 12, 1, 0, 0);
            for (int i = 0; i < 35; i++)
                g.MoveShots();
            Check(g.Foes[0].Hp == 73 && g.Foes[1].Hp == 79 && g.Foes[2].Hp == 82 && g.Foes[3].Hp == 85, "三级穿透去重及衰减");
            g = Fresh();
            g.Weapon = 2;
            g.Level = 2;
            g.Shoot();
            double sum = 0;
            for (int i = 0; i < g.ShotCount; i++)
                sum += g.Shots[i].Power;
            Check(g.ShotCount == 5 && sum == 15, "雨剪上限");
            g = Fresh();
            g.Weapon = 3;
            g.Level = 2;
            g.Spawn(1, 80, 144);
            g.Spawn(1, 350, 160);
            g.Shoot();
            for (int i = 0; i < 10; i++)
                g.MoveShots();
            Check(g.Shots[1].Seek != g.Shots[2].Seek, "双燕分攻");
            g.Slow = true;
            g.Lock = g.Foes[0].Id;
            g.MoveShots();
            Check(g.Shots[1].Seek == g.Shots[2].Seek, "归巢燕慢移集火");
            for (int w = 1; w <= 3; w++)
            {
                g = Fresh();
                g.Weapon = w;
                g.Level = 3;
                g.Pin();
                g.X += 90;
                for (int i = 0; i < 6; i++)
                    g.Fire(210 + i * 10, 554, 0, 0, 1, 0);
                g.Cut();
                Check(g.Cuts == 6 && g.Combo == 180 && g.Stock == 1 && g.ShotCount == 6, "六发联动 " + w);
                g.Shoot();
                Check(g.ShotCount == (w == 2 ? 16 : 10), "联动弹道 " + w);
                for (int i = 0; i < 180; i++)
                    g.Move(0, 0);
                Check(g.Combo == 0 && g.Stock == 1, "到期不回线 " + w);
            }

            g = Fresh();
            g.Talent = 3;
            g.Stock = 0;
            g.Inv = 0;
            g.Fire(225, 554, 0, 0, 1, 0);
            g.MoveBullets(false);
            g.MoveBullets(false);
            Check(g.Grazes == 1 && g.Stock == .082, "擦弹一次与续弦");
            g.Fire(216.8, 554, 0, 0, 1, 0);
            g.MoveBullets(false);
            Check(g.Life == 7, "白心外侧");
            g.Fire(216.69, 554, 0, 0, 1, 0);
            g.MoveBullets(false);
            g.Hurt();
            Check(g.Life == 6 && g.Inv == 150, "白心内侧和受击保护");
            g = Fresh(8);
            g.Life = 1;
            g.Inv = 0;
            g.Fire(g.X, g.Y, 0, 0, 2, 0);
            g.Shot(210, 164, 0, 500, 3, 0, 0);
            g.Step(0, 0, false);
            Check(g.Life == 1 && g.Screen == "clear" && g.Perfect == 0, "同帧突破优先");
            g = Fresh(7);
            g.Weapon = 2;
            g.Level = 3;
            g.Life = 1;
            g.Inv = 0;
            g.Hurt();
            g.Step(0, 0, false);
            Check(g.Screen == "death", "死亡");
            g.Key("skip");
            g.Key("enter");
            Check(g.Life == 7 && g.Retries == 1 && g.Score == 0 && g.Level == 3 && g.Weapon == 2 && g.Stage == 7, "续关保留升级");
            var h = new Game();
            h.Boot(g.Save);
            h.Start(true);
            h.Key("home");
            h.Key("resume");
            Check(h.Stage == 7 && h.Level == 3 && h.Retries == 1, "检查点恢复与练习隔离");
            g.Go("knock");
            g.Key("long");
            g.Key("short");
            g.Key("short");
            Check(g.Mistake && g.Score == 0, "暗号错误");
            g.Key("short");
            g.Key("short");
            g.Key("long");
            Check(g.Screen == "answered" && g.Score == 3000, "暗号奖励");
            g.Key("long");
            Check(g.Score == 3000, "奖励唯一");
            g.Weapon = 2;
            g.Level = 3;
            g.Key("enter");
            g.Key("enter");
            Check(g.Screen == "exchange" && g.Selection == 1, "默认保留本幕武器");
            g.Key("right");
            g.Key("enter");
            Check(g.Screen == "result" && g.MenuWeapon == 3 && g.MenuLevel == 3 && g.Weapon == 2 && g.Save.wins == 1, "换装传承与成绩隔离");
            for (int w = 1; w <= 3; w++)
                RunAct(w);
            Console.WriteLine("通过 " + assertions + " 项 C# 断言");
        }

        static void RunAct(int weapon)
        {
            var g = Fresh();
            int stages = 0;
            for (int cycle = 0; cycle < 6000; cycle++)
            {
                if (g.Screen == "weapon")
                {
                    g.Key("pick" + (weapon - 1));
                    g.Key("enter");
                }

                if (g.Screen == "bridge")
                    g.Key("enter");
                if (g.Screen == "death")
                {
                    g.Key("skip");
                    g.Key("enter");
                }

                if (g.Screen == "victory")
                    break;
                stages |= 1 << g.Stage;
                Enemy target = null;
                double best = double.MaxValue;
                for (int i = 0; i < g.FoeCount; i++)
                {
                    var f = g.Foes[i];
                    double d = Math.Abs(f.X - g.X) - (f.Kind == 1 ? 500 : 0);
                    if (d < best)
                    {
                        target = f;
                        best = d;
                    }
                }

                if (g.Stock >= 1 && g.ThreadAge == 0 && g.BulletCount > 25 && g.Inv < 30)
                    g.Key("down");
                if (g.ThreadAge > 60)
                    g.Key("up");
                var dx = (target?.X ?? 210) - g.X;
                Frames(g, 5, dx > 10 ? 1 : dx < -10 ? -1 : 0);
            }

            Check(stages == 1023 && g.Screen == "victory" && g.Weapon == weapon && g.Level == 3, "十段通关 " + weapon);
            Console.WriteLine(g.Weapons[weapon] + " 通过六波四章，得分 " + g.Score + "，续关 " + g.Retries);
        }
    }
}
