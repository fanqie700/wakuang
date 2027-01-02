using static System.Math;

namespace Silk
{
    public partial class Game
    {
        public double Aim, Gap;
        public int BossPose, Direction;
        public void Spawn(int kind, double x, double y)
        {
            Enemy f = Foes[FoeCount++];
            f.Kind = kind;
            f.Id = ++serial;
            f.Age = 0;
            f.Sx = f.X = x;
            f.Sy = f.Y = y;
            f.Aim = PI / 2;
            f.Shield = false;
            f.Radius = radii[kind];
            f.Hp = f.Full = kind == 5 ? (health[5] + 20 * (Stage - 6)) * (Hard ? 1.08 : 1) : health[kind] * (Hard ? 1.12 : 1);
        }

        void CleanUp()
        {
            bool lamp = false;
            for (int i = FoeCount - 1; i >= 0; i--)
            {
                Enemy f = Foes[i];
                if (f.Hp > 0)
                {
                    if (f.Kind == 1)
                        lamp = true;
                    continue;
                }

                if (f.Kind != 5)
                {
                    Kills++;
                    Score += f.Kind == 4 ? 5600 : f.Kind == 1 ? 1600 : 620;
                    Stock = Min(2, Stock + (f.Kind == 1 ? .46 : .038));
                    if (f.Kind == 1 || f.Kind == 4)
                    {
                        ClearNear(f.X, f.Y, f.Kind == 1 ? 164 : 580, true);
                        if (f.Kind == 1)
                            Notify("熄灯消弹   ·   丝线 +46%");
                        Cue = "clear";
                    }
                }

                Spark(f.X, f.Y, 2, 22);
                Foes[i] = Foes[--FoeCount];
                Foes[FoeCount] = f;
            }

            for (int i = 0; i < FoeCount; i++)
                Foes[i].Shield = Foes[i].Kind == 3 && lamp;
        }

        void Ring(double x, double y, int n, double a, double v, int c, double curve, double petal)
        {
            if (Hard)
                n += 2;
            for (int j = 0; j < n; j++)
            {
                double theta = j * 2 * PI / n;
                double radius = Stage >= 6 ? 44 : 0;
                Fire(x + Cos(a + theta) * radius, y + Sin(a + theta) * radius, a + theta, v * (1 + petal * Cos(5 * theta)), c, curve);
            }
        }

        void Fan(double x, double y, int n, double a, double v, int c, double spread)
        {
            if (Hard)
                n += 2;
            for (int j = 0; j < n; j++)
                Fire(x, y, a + spread * (j - (n - 1) * .5), v, c, 0);
        }

        void Enemies()
        {
            if (Stage >= 6)
            {
                Pattern(Foes[0]);
                return;
            }

            var row = Formation(Stage);
            while (NextSpawn < row.Length && row[NextSpawn] <= World)
            {
                Spawn((int)row[NextSpawn + 1], row[NextSpawn + 2], row[NextSpawn + 3]);
                NextSpawn += 4;
            }

            bool lamp = false;
            for (int i = 0; i < FoeCount; i++)
                if (Foes[i].Kind == 1 && Foes[i].Hp > 0)
                    lamp = true;
            for (int i = 0; i < FoeCount; i++)
            {
                Enemy f = Foes[i];
                int k = f.Kind, n = ++f.Age;
                double t = n / 60.0;
                f.X = f.Sx + Sin(t * (k == 0 ? 1.34 : .95)) * (f.Sx < 210 ? 1 : -1) * sway[k];
                f.Y = 60 + (f.Sy - 60) * Min(1, n / 38.0) + 12 * Sin(t * 2 + f.Sx);
                if (k == 0)
                    f.Y += Min(195, t * 33);
                f.Shield = k == 3 && lamp;
                if (n < 39 || f.Hp <= 0)
                    continue;
                double x = f.X, y = f.Y, a = Atan2(Y - y, X - x);
                if (k == 0 && n % 132 == 49)
                    Fan(x, y, 2, a, 122, 1, .23);
                if (k == 1 && n % 125 == 55)
                    Ring(x, y, 10, t * .3, 86, 2, 0, 0);
                if (k == 2 && n % 114 == 56)
                    for (int j = -2; j <= 2; j++)
                        Fire(x + 17 * j, y, PI / 2 + .025 * j, 101, 0, 0);
                if (k >= 3)
                {
                    bool big = k == 4;
                    int beat = (n - 40) % (big ? 102 : 138);
                    if (beat == 0)
                        f.Aim = a;
                    if (beat == 32)
                        Fan(x, y, big ? 7 : 5, f.Aim, 164, 1, .145);
                    if (n % (big ? 39 : 77) == 1)
                        Ring(x, y, big ? 13 : 9, .6 * t, 94, 0, .06, 0);
                    if (big && n > 260 && n % 165 == 0)
                        for (int j = -3; j <= 3; j++)
                            if (j != 0)
                                Fire(x, y, PI / 2 + .21 * j, 135, 2, 0);
                }
            }
        }

        // 动作和弹幕都读 World。抬肩 0 帧，锁定 21 帧，离伞 39 帧，66 帧收袖。
        void Pattern(Enemy f)
        {
            int n = World;
            double t = n / 60.0;
            f.Age = n;
            double x = f.X = 210 + 65 * Sin(.81 * t) * Cos(t * .29), y = f.Y = 156 + 27 * Sin(t * 1.45);
            BossPose = (n - 1) % (Stage == 8 ? 72 : Stage == 9 ? 175 : 118);
            if (BossPose <= 21)
                Aim = Atan2(Y - y, X - x);
            if (Stage == 6)
            {
                if (n % 65 == 1)
                    Ring(x, y, 21, t * .44, 86, 0, 0, .15);
                if (BossPose == 39)
                    Fan(x, y, 5, Aim, 154, 1, .14);
            }
            else if (Stage == 7)
            {
                BossPose = (n - 1) % 162;
                Direction = (n - 1) % 324 < 162 ? 1 : -1;
                if (BossPose > 12 && n % 25 == 1)
                    Ring(x, y, 10, t * .45 * Direction, 103, n % 50 == 1 ? 1 : 3, .12 * Direction, .21);
                if (BossPose == 19)
                    Ring(x, y, 24, -t * Direction, 74, 0, 0, 0);
            }
            else if (Stage == 8)
            {
                if (BossPose == 39)
                    Fan(x, y, 7, Aim, 147, 2, .175);
                if (n % 34 == 1)
                    for (int j = -1; j <= 1; j += 2)
                        Fan(x + j * 66, y, 4, PI / 2 + .51 * j * Sin(t * 2), 110, j == 1 ? 0 : 1, .22);
            }
            else
            {
                if (n % 112 == 1)
                {
                    int curtain = (int)Floor(n / 112.0);
                    Gap = curtain < 2 ? Max(70, Min(350, X)) : 210 + 123 * Sin(curtain * .94);
                    for (int j = 8; j < 420; j += 19)
                        if (Abs(j - Gap) > (Hard ? 46 : 52))
                            Fire(j, 66, PI / 2, 92, curtain % 2 == 0 ? 2 : 0, 0);
                }

                if (n % 32 == 1)
                    Ring(x, y, 12, t * .36, 104, 1, .09, 0);
                if (BossPose == 39)
                    Fan(x, y, 3, Aim, 146, 1, .16);
            }
        }
    }
}
