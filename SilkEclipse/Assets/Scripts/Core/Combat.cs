using static System.Math;

namespace Silk
{
    public class Enemy
    {
        public int Kind, Age, Id;
        public double X, Y, Sx, Sy, Hp, Full, Radius, Aim;
        public bool Shield;
    }

    public class Bolt
    {
        public double X, Y, U, V, Curve, Power;
        public int Age, Color, Delay, First, Second, Count, Seek, Side;
        public bool Grazed;
    }

    public partial class Game
    {
        public Enemy[] Foes = new Enemy[24];
        public Bolt[] Bullets = new Bolt[900], Shots = new Bolt[300], Effects = new Bolt[180];
        public int FoeCount, BulletCount, ShotCount, FxCount, NextSpawn, Target, Lock, Salvo;
        public int ThreadAge, Caught, Slash, LastCut;
        public double AnchorX, AnchorY;
        int serial;
        readonly double[] health = new double[]
        {
            13,
            24,
            41,
            85,
            213,
            355
        };
        readonly double[] radii = new double[]
        {
            12,
            18,
            23,
            28,
            37,
            31
        };
        readonly double[] sizes = new double[]
        {
            31,
            56,
            56,
            79,
            114,
            120
        };
        readonly double[] sway = new double[]
        {
            29,
            18,
            10,
            66,
            113,
            65
        };
        void InitializePools()
        {
            for (int i = 0; i < Foes.Length; i++)
                Foes[i] = new Enemy();
            for (int i = 0; i < Bullets.Length; i++)
                Bullets[i] = new Bolt();
            for (int i = 0; i < Shots.Length; i++)
                Shots[i] = new Bolt();
            for (int i = 0; i < Effects.Length; i++)
                Effects[i] = new Bolt();
        }

        double Distance(double x, double y, double a, double b)
        {
            return Sqrt((x - a) * (x - a) + (y - b) * (y - b));
        }

        double Segment(double x, double y)
        {
            double u = X - AnchorX, v = Y - AnchorY;
            double t = Max(0, Min(1, ((x - AnchorX) * u + (y - AnchorY) * v) / Max(.00001, u * u + v * v)));
            return Distance(x, y, AnchorX + t * u, AnchorY + t * v);
        }

        void Move(double dx, double dy)
        {
            double v = (Slow ? 103 : 246) * (ThreadAge > 0 && Talent == 2 ? 1.35 : 1) / 60.0;
            double n = Max(1, Distance(dx, dy, 0, 0));
            X = Min(411, Max(9, X + v * dx / n));
            Y = Min(651, Max(94, Y + v * dy / n));
            Lean += (dx / n - Lean) * .23;
            Silk += (Lean - Silk) * .15;
            heldSlow = Slow ? heldSlow + 1 : 0;
            Inv = Max(0, Inv - 1);
            if (TipTime > 0)
                TipTime--;
            if (flash > 0)
                flash--;
            if (Slash > 0)
                Slash--;
            if (Combo > 0)
                Combo--;
            if (ThreadAge > 0 && ++ThreadAge >= 120)
                Cut();
            for (int i = FxCount - 1; i >= 0; i--)
            {
                var b = Effects[i];
                b.X += b.U;
                b.Y += b.V;
                if (++b.Age > 26)
                    Remove(Effects, i, --FxCount);
            }
        }

        void Teach()
        {
            if (!TutorialMoved)
            {
                Clock = 0;
                return;
            }

            World++;
            if (Clock >= 360 && Clock < 825 && Clock % 80 == 40)
                for (int i = -1; i <= 1; i++)
                    Fire(X + i * 34 - 20, Y - 103, 1.38, 92, 0, 0);
            if (Clock == 840)
            {
                if (tutorialHit == 0)
                {
                    AnchorX = X > 210 ? X - 110 : X + 110;
                    AnchorY = Y;
                    Slash = 23;
                    Cue = "cut";
                    Spark(X, Y, 2, 16);
                }

                BulletCount = 0;
                ThreadAge = 0;
                Stock = 2;
            }

            if (Clock == 1320)
            {
                AdvanceScene();
                return;
            }

            if (ThreadAge == 0 || World % 2 == 0)
                MoveBullets(true);
        }

        void Combat()
        {
            Time++;
            StageTime++;
            Stock = Min(2, Stock + .085 / 60);
            fraction += ThreadAge > 0 ? (Talent == 2 ? .35 : .54) : 1;
            bool advance = fraction >= 1;
            if (advance)
            {
                fraction -= 1;
                World++;
                Enemies();
            }

            Target = FindTarget(X, 0);
            if (!Slow || !Alive(Lock))
                Lock = Target;
            if (StageTime % 6 == 1)
                Shoot();
            MoveShots();
            if (advance)
                MoveBullets(false);
            for (int i = 0; i < FoeCount; i++)
            {
                Enemy f = Foes[i];
                if (f.Hp > 0 && f.Age >= 20 && Distance(f.X, f.Y, X, Y) < f.Radius * .76)
                    Hurt();
            }

            CleanUp();
            // 同帧最后一次反击和致命弹相撞时，段落突破优先。
            if (FoeCount == 0 && (Stage >= 6 || NextSpawn >= Formation(Stage).Length))
            {
                Complete();
                return;
            }

            if (Life <= 0)
            {
                Won = false;
                EndTime = StageTime;
                if (Practice)
                    Go("result");
                else
                {
                    deathLength = (Save.gallery & 2) == 0 ? 240 : 36;
                    Keep(2);
                    Go("death");
                }
            }
        }

        void Hurt()
        {
            if (Inv > 0)
                return;
            Clean = false;
            Life--;
            Inv = 150;
            Stock = Min(2, Stock + .65);
            flash = 29;
            Cue = "hit";
            ThreadAge = Caught = 0;
            Spark(X, Y, 1, 19);
            if (Life > 0)
                ClearNear(X, Y, 111, false);
        }

        void ClearNear(double x, double y, double r, bool award)
        {
            for (int j = BulletCount - 1; j >= 0; j--)
            {
                Bolt b = Bullets[j];
                if (Distance(b.X, b.Y, x, y) < r)
                {
                    if (award)
                    {
                        Score += 25;
                        Spark(b.X, b.Y, 2, 2);
                    }

                    Remove(Bullets, j, --BulletCount);
                }
            }
        }

        // 交换池尾和被回收项。所有池都按存活数量遍历，不分配单发 GameObject。
        void Remove(Bolt[] pool, int i, int end)
        {
            Bolt b = pool[i];
            pool[i] = pool[end];
            pool[end] = b;
        }

        void Spark(double x, double y, int color, int n)
        {
            for (int j = 0; j < n && FxCount < Effects.Length; j++)
            {
                Bolt b = Effects[FxCount++];
                b.X = x;
                b.Y = y;
                b.Color = color;
                b.Age = 0;
                double turn = (Seed + World) % 360 * .017453;
                b.U = Cos(j * 2.4 + turn) * (1 + j % 3);
                b.V = Sin(j * 2.4 + turn) * (1 + j % 3);
            }
        }

        void Pin()
        {
            if (ThreadAge > 0)
                return;
            if (Screen == "tutorial" && Clock < 360)
                return;
            if (Stock < 1)
            {
                Notify("丝线不足  ·  贴近弹缘回复");
                return;
            }

            if (Screen == "play")
                Stock -= 1;
            ThreadAge = 1;
            Caught = 0;
            AnchorX = X;
            AnchorY = Y;
            Cue = "pin";
        }

        bool Reach(Bolt b)
        {
            return Segment(b.X, b.Y) < (Talent == 0 ? 45 : 28) + 4 || Distance(X, Y, b.X, b.Y) < 58;
        }

        void Cut()
        {
            if (ThreadAge == 0)
                return;
            int n = Caught;
            for (int j = BulletCount - 1; j >= 0; j--)
            {
                Bolt b = Bullets[j];
                if (!Reach(b))
                    continue;
                Spark(b.X, b.Y, 2, 3);
                n++;
                Remove(Bullets, j, --BulletCount);
            }

            ThreadAge = Caught = 0;
            LastCut = n;
            Inv = Max(Inv, 28);
            Slash = 24;
            Cue = "cut";
            if (Screen == "tutorial")
            {
                if (n >= 3)
                    tutorialHit = 1;
                return;
            }

            for (int i = 0; i < Min(n, 36); i++)
            {
                double t = (i + 1.0) / (Min(n, 36) + 1);
                Shot(AnchorX + (X - AnchorX) * t, AnchorY + (Y - AnchorY) * t, 0, Talent == 1 ? 6.6 : 4, 3, 4 + i % 9, 0);
            }

            if (n >= 6 && Level >= 3)
                Combo = 180;
            Record = Max(Record, n);
            Cuts += n;
            Score += 130 * n + 7 * n * n;
            Notify(n == 0 ? "收针  ·  护身" : n >= 6 && Level >= 3 ? "裁断 " + n + "  ·  三轴共鸣" : "裁断 " + n + "  ·  归燕反击");
        }

        void Fire(double x, double y, double a, double speed, int color, double curve)
        {
            if (BulletCount >= Bullets.Length)
                return;
            Bolt b = Bullets[BulletCount++];
            b.X = x;
            b.Y = y;
            b.U = Cos(a) * speed * (Hard ? 1.12 : 1) / 60;
            b.V = Sin(a) * speed * (Hard ? 1.12 : 1) / 60;
            b.Color = color;
            b.Curve = curve;
            b.Age = 0;
            b.Grazed = false;
        }

        void MoveBullets(bool safe)
        {
            bool contact = false;
            for (int j = BulletCount - 1; j >= 0; j--)
            {
                Bolt b = Bullets[j];
                if (++b.Age < 111 && b.Curve != 0)
                {
                    double a = b.Curve / 60, u = b.U;
                    b.U = u * Cos(a) - b.V * Sin(a);
                    b.V = b.V * Cos(a) + u * Sin(a);
                }

                b.X += b.U;
                b.Y += b.V;
                double d = Distance(X, Y, b.X, b.Y);
                if (b.X < -12 || b.X > 432 || b.Y < 48 || b.Y > 681)
                {
                    Remove(Bullets, j, --BulletCount);
                    continue;
                }

                if (ThreadAge > 0 && d > 23 && Caught < 36 && Segment(b.X, b.Y) < (Talent == 0 ? 30 : 15) + 4)
                {
                    Caught++;
                    Remove(Bullets, j, --BulletCount);
                    continue;
                }

                if (safe)
                    continue;
                if (d < 4 + 2.7 && Inv <= 0)
                    contact = true;
                else if (!b.Grazed && d < 22 && Inv < 54)
                {
                    b.Grazed = true;
                    Grazes++;
                    Score += 75;
                    Stock = Min(2, Stock + (Talent == 3 ? .082 : .041));
                    Spark(b.X, b.Y, 0, 2);
                }
            }

            if (contact)
                Hurt();
        }
    }
}
