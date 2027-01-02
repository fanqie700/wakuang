using static System.Math;

namespace Silk
{
    public partial class Game
    {
        // 绕原图关节点旋转。每片保留原画布的中心，故缩放也要补偿枢轴。
        void Limb(string name, double x, double y, double size, double px, double py, double angle, double sx, double sy)
        {
            double dx = (px - 313.5) * size / 627, dy = (py - 313.5) * size / 627;
            c.Image(name, x + dx - Cos(angle) * dx * sx + Sin(angle) * dy * sy, y + dy - Sin(angle) * dx * sx - Cos(angle) * dy * sy, size * sx, size * sy, angle, 1);
        }

        void Hero(double fall)
        {
            double t = Time / 60.0;
            if (Screen == "tutorial")
                t = Clock / 60.0;
            double x = X, y = Y + fall * 22, a = Lean * .22 + fall * .84;
            double fold = Slow ? .6 : ThreadAge > 0 ? .26 : 0;
            if (Screen == "tutorial")
                fold = Max(fold, Max(0, 1 - Clock / 90.0));
            double beat = .11 * Sin(8 * t), size = 54;
            for (int j = -1; j <= 1; j += 2)
            {
                double spread = 1 - fold * .43 - j * Lean * .1;
                Limb(j < 0 ? "leftWing" : "rightWing", x, y, size, 313 + j * 42, 251, a + j * (beat + fold + Max(0, Slash - 10) * -.028) + fall * (j < 0 ? 1.4 : .1), spread, 1);
                Limb(j < 0 ? "ribbonL" : "ribbonR", x, y, size, 313 + j * 19, 286, Silk * .54 + j * .16 * Sin(t * 5 + j) + fall * .6, 1, 1);
            }

            Limb("coat", x, y, size, 313, 313, a, 1, 1);
            Limb("hair", x, y, size, 313, 230, a * .7 + .07 * Sin(t * 4), 1, 1);
            for (int j = -1; j <= 1; j += 2)
            {
                double pull = ThreadAge > 0 ? (j < 0 ? 1 : -1) : 0;
                double handX = x + j * (11 + Abs(pull) * 7), handY = y - 4 + pull * 9;
                c.Line(x + j * 4, y - 5, handX, handY, 3, "#235957");
                c.Dot(handX, handY, 1.8, paper, 0);
                c.Line(handX, handY + 3, handX + (Slow ? 0 : j * 4), handY - 11, 1.3, gold);
            }
        }

        void Umbrella(double x, double y, double broken)
        {
            int beat = BossPose;
            double t = World / 60.0, wind = Min(1, Max(0, (beat - 39) / 27.0));
            double close = beat < 39 ? Min(1, beat / 21.0) : 1 - wind;
            if (Stage == 7)
                close = Max(0, 1 - beat / 19.0);
            if (Stage == 9)
                close *= .4;
            double width = 51 - 33 * close;
            double tilt = Stage == 7 ? Direction * Max(0, beat - 12) * .012 : (Aim - PI / 2) * .58 * close;
            double lift = close * 10;
            double cx = x - 12 * broken, cy = y - 12 - lift + 32 * broken;
            double angle = tilt + broken * 1.4;
            // 可伸缩伞骨。折伞时逐根倾倒，不旋转整幅人物。
            for (int i = 0; i < 40; i++)
            {
                double a = i * PI / 20 + angle;
                double dx = Cos(a) * width, dy = Sin(a) * 42;
                if (broken > 0 && i > 32)
                {
                    dx *= .5;
                    dy += 33 * broken;
                }

                c.Line(cx, cy, cx + dx, cy + dy, 9, i % 4 < 2 ? "#9e1c29" : "#bf2930");
                if (i % 4 == 0)
                    c.Line(cx, cy, cx + dx, cy + dy, 1.3, gold);
                c.Dot(cx + dx, cy + dy, 1.8, gold, 0);
            }

            if (Stage == 7)
                for (int j = 0; j < 3; j++)
                {
                    double a = angle + PI * (.32 + .18 * j) + (Direction < 0 ? PI : 0);
                    c.Line(cx, cy, cx + width * Cos(a), cy + 42 * Sin(a), 3, "#fff3a0");
                    Gem(cx + width * Cos(a), cy + 42 * Sin(a), 4, gold);
                }

            double step = Stage == 8 ? 7 * Cos(beat * .083) : 0;
            double lean = .06 * Sin(t * 3) + broken * .38;
            Limb("dress", x, y + step + broken * 10, 120, 320, 330, lean, 1, 1 - broken * .3);
            Limb("sleeveL", x, y - lift * .52, 120, 288, 318, tilt * .14 + close * .32 + broken * .6, 1, 1);
            Limb("sleeveR", x, y + step * .3, 120, 389, 319, -.44 * close + Sin(t * 3) * .13 + broken, 1, 1);
            Limb("face", x, y - lift * .5 + broken * 7, 120, 320, 265, lean + close * .11, 1, 1);
            double hx = x - 6 - 6 * close, hy = y - lift * .42;
            c.Line(hx, hy, cx, cy, 3, "#eeaf55");
            c.Dot(hx, hy, 2.7, paper, 0);
            if (Stage != 7 && beat < 40 && broken == 0)
            {
                for (int i = 0; i < 10; i++)
                {
                    double l = 29 + 11 * i;
                    c.Line(x + Cos(Aim) * l, y + Sin(Aim) * l, x + Cos(Aim) * (l + 5), y + Sin(Aim) * (l + 5), 1.5, beat < 21 ? muted : gold);
                }

                c.Line(hx, hy, x + Cos(Aim) * 29, y + Sin(Aim) * 29, 2, gold);
                c.Dot(x + Cos(Aim) * 29, y + Sin(Aim) * 29, 3 + close * 3, jade, 1.6);
            }

            if (Stage == 9)
                c.Image("lamp", x - 39, y + 49, 33, 33, .15, 1);
        }

        void Bird(double x, double y, double size, string color)
        {
            for (int j = -1; j <= 1; j += 2)
            {
                c.Line(x, y, x + j * size, y - size * .57, size * .39, color);
                c.Line(x, y, x + j * size * .42, y + size * .74, size * .28, color);
            }

            Gem(x, y, size * .36, paper);
        }

        void EnemyView(Enemy f)
        {
            double x = f.X, y = f.Y, d = sizes[f.Kind];
            if (f.Kind == 5)
                Umbrella(x, y, 0);
            else if (f.Kind == 0)
                Bird(x, y, 14, "#ff8371");
            else if (f.Kind == 2)
            {
                for (int j = -5; j <= 5; j++)
                {
                    double a = j * .23 + .18 * Sin(f.Age * .06);
                    c.Line(x, y + 10, x + Sin(a) * 27, y + 10 - Cos(a) * 27, 7, j % 2 == 0 ? "#44abbb" : "#68d6d1");
                    c.Line(x, y + 10, x + Sin(a) * 27, y + 10 - Cos(a) * 27, 1, paper);
                }

                Gem(x, y + 10, 4, red);
            }
            else
            {
                if (f.Shield)
                {
                    c.Dot(x, y, 42, jade, 2);
                    for (int j = 0; j < FoeCount; j++)
                        if (Foes[j].Kind == 1)
                            c.Line(x, y, Foes[j].X, Foes[j].Y, 2, gold);
                }

                c.Image(f.Kind == 1 ? "lamp" : "owl", x, y, d, d, .085 * Sin(f.Age * .08), 1);
                if (f.Kind >= 3 && f.Age >= 40 && (f.Age - 40) % (f.Kind == 4 ? 102 : 138) < 32)
                    c.Line(x, y, x + 450 * Cos(f.Aim), y + 450 * Sin(f.Aim), 1.4, "#ffd18599");
            }

            if (f.Kind < 5)
            {
                c.Box(x - d * .36, y + d * .5, d * .72, 3, ink);
                c.Box(x - d * .36, y + d * .5, d * .72 * Max(0, f.Hp / f.Full), 3, f.Shield ? jade : gold);
            }

            if (f.Id == (Slow ? Lock : Target))
                for (int j = -1; j <= 1; j += 2)
                    for (int k = -1; k <= 1; k += 2)
                    {
                        double a = x + j * d * .5, b = y + k * d * .48;
                        c.Line(a, b, a - j * 7, b, 1.5, gold);
                        c.Line(a, b, a, b - k * 7, 1.5, gold);
                    }
        }
    }
}
