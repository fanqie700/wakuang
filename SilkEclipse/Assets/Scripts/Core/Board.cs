using static System.Math;

namespace Silk
{
    public partial class Game
    {
        string[] colors = new string[]
        {
            "#42ddff",
            "#ff496e",
            "#ffb239",
            "#b28aff"
        };
        void Board()
        {
            bool teach = Screen == "tutorial";
            c.Image("RainLane", 210, 372, 420, 744, 0, .85);
            Rain();
            for (int i = 0; i < 3; i++)
                c.Line(7, 288 - i * 18, 23, 288 - i * 18, 2, i < 2 ? jade : paper);
            if (teach)
            {
                c.Dot(210, 554, 10 + Clock % 160, jade, 1);
                if (Clock >= 360 && Clock < 840)
                    for (int i = -1; i <= 1; i++)
                        Bird(210 + i * 67 + Cos(Clock * .02) * 30, 184 + i * 17, 15, paper);
                if (Clock < 840)
                {
                    c.Dot(210, 272, 17, ink, 0);
                    c.Dot(210, 272, 16, gold, 2);
                }
                else
                {
                    double t = Min(1, Max(0, (Clock - 840) / 70.0));
                    c.Line(120, 295, 305, 266, 2, red);
                    c.Line(110, 251, 237 - 95 * t, 240, 2, jade);
                    c.Line(237 + 72 * t, 240, 335, 232, 2, jade);
                    Bird(X + (210 - X) * t, Y + (272 - Y) * t, 16, gold);
                    if (t < 1)
                        c.Dot(210, 272, 17, ink, 0);
                }
            }

            for (int i = 0; i < FoeCount; i++)
                EnemyView(Foes[i]);
            if (Stage == 9 && Gap > 0)
            {
                c.Dot(Gap, 93, 7, gold, 2);
                Gem(Gap, 93, 3, gold);
                if (World < 225)
                    Text("灯下留隙", Gap, 115, 12, gold);
            }

            for (int i = 0; i < ShotCount; i++)
            {
                var b = Shots[i];
                if (b.Delay > 0)
                    continue;
                if (b.Color == 2 || b.Color == 3)
                    Bird(b.X, b.Y, 6, b.Color == 3 ? gold : jade);
                else
                {
                    c.Line(b.X, b.Y, b.X - b.U * 1.9, b.Y - b.V * 1.9, b.Color == 1 ? 3 : 1.6, b.Color == 4 ? gold : jade);
                    c.Dot(b.X, b.Y, 1.7, paper, 0);
                }
            }

            if (Save.rain)
                for (int i = 0; i < FxCount; i++)
                {
                    var b = Effects[i];
                    Gem(b.X, b.Y, 2.8 - b.Age * .1, colors[b.Color]);
                }

            if (ThreadAge > 0 || Slash > 0)
            {
                if (ThreadAge > 0)
                {
                    c.Line(AnchorX, AnchorY, X, Y, Talent == 0 ? 90 : 56, "#ffc36e2d");
                    c.Line(AnchorX, AnchorY, X, Y, 4, red);
                    for (int i = 1; i <= Caught; i++)
                    {
                        double t = i / (Caught + 1.0);
                        Gem(AnchorX + (X - AnchorX) * t, AnchorY + (Y - AnchorY) * t, 3, paper);
                    }

                    Gem(AnchorX, AnchorY, 7, gold);
                }

                c.Line(AnchorX, AnchorY, X, Y, Slash > 0 && Slash <= 20 ? Slash * .4 : 1, paper);
                if (Slash > 0)
                    c.Dot(X, Y, 64 - Slash * 2, gold, 1.8);
            }

            Hero(0);
            if (Inv > 0 || Slow)
                c.Dot(X, Y, 18 + 3 * Sin(Clock * .3), Slow ? jade : paper, 1);
            if (flash > 0)
                c.Box(0, 64, 420, 606, "#ff4d4926");
            for (int i = 0; i < BulletCount; i++)
            {
                var b = Bullets[i];
                c.Dot(b.X, b.Y, 6.4, "#031026db", 0);
                c.Dot(b.X, b.Y, 5, colors[b.Color], 0);
                if (b.Color % 2 == 1)
                    Gem(b.X, b.Y, 3, paper);
                else
                    c.Dot(b.X, b.Y, 2.2, "#ffffff", 0);
                if (ThreadAge > 0 && Reach(b))
                    c.Dot(b.X, b.Y, 8, gold, 1.1);
            }

            c.Dot(X, Y, 5, ink, 0);
            c.Dot(X, Y, 2.7, "#ffffff", 0);
            c.Box(0, 0, 420, 64, "#051323");
            c.Text(teach ? "门底下有人" : Stage < 6 ? "乌衣巷   /   " + Names[Stage] : "听霖   /   " + Names[Stage], 14, 20, 17, paper, -1);
            c.Text(teach ? "练习不消耗体力与丝线" : (Stage < 6 ? "道中   " + (Stage + 1) + " / 6" : "弹章   " + (Stage - 5) + " / 4") + "   ·   " + Weapons[Weapon] + "   " + Level + " 轴", 15, 44, 12, muted, -1);
            c.Text("" + Score, 342, 30, 19, jade, 1);
            c.Box(373, 20, 4, 20, paper);
            c.Box(385, 20, 4, 20, paper);
            Hit(351, 0, 69, 64, "pause");
            c.Box(0, 61, 420, 3, "#314659");
            c.Box(0, 61, 420 * (Stage < 6 ? (Stage + 1) / 6.0 : FoeCount > 0 ? Foes[0].Hp / Foes[0].Full : 0), 3, Stage < 6 ? jade : red);
            c.Box(0, 670, 420, 74, "#041220");
            c.Box(0, 670, 420, 1, gold);
            for (int i = 0; i < Life; i++)
                Gem(20 + 15 * i, 691, 6, red);
            c.Text("擦弹 " + Grazes + "  ·  裁断 " + Cuts, 13, 720, 12, muted, -1);
            Btn(149, 683, 57, 43, Slow ? "收翼" : "慢移", "focus");
            Text(Combo > 0 ? "共鸣" : "丝线", 244, 694, 13, Combo > 0 ? jade : paper);
            for (int i = 0; i < 2; i++)
            {
                c.Box(215 + i * 31, 710, 28, 5, "#3e4f63");
                c.Box(215 + i * 31, 710, 28 * Max(0, Min(1, Stock - i)), 5, gold);
            }

            Btn(285, 681, 123, 51, ThreadAge > 0 ? "裁断 " + Caught : "裁线  X", "thread", Stock >= 1 || ThreadAge > 0);
            if (teach)
            {
                c.Box(10, 333, 400, 83, "#031020ec");
                Text(Clock < 360 ? "门底下有人敲了三声" : Clock < 840 ? "横移挂住三颗蓝弹" : "听霖   ·   红的别剪！", 210, 358, 19, paper);
                Text(!TutorialMoved ? "拖动或按方向键飞行" : Clock < 360 ? "触碰白心才会受伤" : Clock < 840 ? "按住 X 横移再松开，或点两次裁线" : tutorialHit > 0 ? "纸燕啄开了黑结" : "纸燕示范收线，丝线已补满", 210, 393, 14, jade);
                Btn(310, 78, 96, 38, "跳过", "skip");
            }
            else if (Screen == "clear")
            {
                c.Box(0, 276, 420, 125, "#031022eb");
                Text(Stage == 3 ? "第二轴  ·  火力进阶" : Stage == 4 ? "第三轴  ·  裁线共鸣" : Stage >= 6 && Clean ? "无伤收录" : "雨路已开", 210, 318, 26, gold);
                Text(Stage == 4 ? "一裁六发，主武器强化三秒" : Names[Stage] + "   ·   突破", 210, 365, 15, paper);
            }
            else if (TipTime > 0 || Clock < 125)
            {
                c.Box(57, 72, 306, 29, "#071322df");
                Text(TipTime > 0 ? Tip : Hints[Stage], 210, 87, 13, gold);
            }
        }
    }
}
