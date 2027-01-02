using static System.Math;

namespace Silk
{
    public partial class Game
    {
        bool Alive(int id)
        {
            for (int i = 0; i < FoeCount; i++)
                if (Foes[i].Id == id && Foes[i].Hp > 0)
                    return true;
            return false;
        }

        int FindTarget(double x, int side)
        {
            double best = 10000;
            int id = -1;
            for (int i = 0; i < FoeCount; i++)
            {
                Enemy f = Foes[i];
                if (f.Hp <= 0)
                    continue;
                double d = Abs(x - f.X) + .05 * (275 - f.Y);
                if (f.Id == Target)
                    d -= 9;
                if (side != 0)
                {
                    d += side * (210 - f.X) * .86;
                    if (Level >= 2 && f.Kind == 1)
                        d = side * (210 - f.X) - 1000;
                }

                if (d < best)
                {
                    best = d;
                    id = f.Id;
                }
            }

            return id;
        }

        void Shot(double x, double y, double angle, double power, int type, int delay, int side)
        {
            if (ShotCount >= Shots.Length)
                return;
            Bolt b = Shots[ShotCount++];
            b.X = x;
            b.Y = y;
            b.U = Sin(angle) * 10;
            b.V = -Cos(angle) * 10;
            b.Power = power;
            b.Color = type;
            b.Age = 0;
            b.Delay = delay;
            b.Count = 0;
            b.First = b.Second = -1;
            b.Side = side;
            b.Seek = -1;
        }

        void Shoot()
        {
            double m = Talent == 5 && heldSlow >= 30 ? 1.15 : 1;
            Salvo++;
            if (Weapon == 0 || Weapon == 1)
            {
                for (int j = -1; j <= 1; j += 2)
                {
                    double x = X + j * (Slow ? 3 : 8);
                    Shot(x, Y - 10, 0, (Weapon == 0 ? 5 : 7) * m, Weapon, 0, j);
                    if (Weapon == 1 && Combo > 0)
                        Shot(x, Y - 10, 0, 3.5 * m, 1, 9, j);
                }
            }
            else if (Weapon == 2)
            {
                int n = Level >= 2 ? 2 : 1;
                // 每轮中心 9，两翼合计 6，即远距 90、近距最多 150 DPS。
                for (int j = -n; j <= n; j++)
                {
                    double a = j * (Slow ? .062 : .19);
                    Shot(X, Y - 9, a, (j == 0 ? 9 : 3.0 / n) * m, 4, 0, j);
                    if (Combo > 0)
                        Shot(X + j * 22, Y - 8, -a, 1.4 * m, 4, 4, j);
                }
            }
            else
            {
                Shot(X, Y - 9, 0, 4.5 * m, 0, 0, 0);
                for (int j = -1; j <= 1; j += 2)
                    Shot(X + j * 19, Y - 6, j * .34, 3.5 * m, 2, 0, j);
                if (Combo > 0)
                    Shot(AnchorX, AnchorY, 0, 3, 2, 0, 0);
            }
        }

        void MoveShots()
        {
            for (int j = ShotCount - 1; j >= 0; j--)
            {
                Bolt b = Shots[j];
                if (b.Delay > 0)
                {
                    b.Delay--;
                    continue;
                }

                b.Age++;
                if ((b.Color == 2 && b.Age > 8) || b.Color == 3)
                {
                    if (Slow && b.Color == 2 && Level >= 2)
                        b.Seek = Lock;
                    if (!Alive(b.Seek))
                        b.Seek = FindTarget(b.X, b.Color == 3 ? 0 : b.Side);
                    for (int i = 0; i < FoeCount; i++)
                    {
                        var f = Foes[i];
                        if (f.Id != b.Seek)
                            continue;
                        double a = Atan2(f.Y - b.Y, f.X - b.X);
                        double steer = b.Color == 3 ? 1 : .33;
                        b.U += (Cos(a) * 9 - b.U) * steer;
                        b.V += (Sin(a) * 9 - b.V) * steer;
                    }
                }

                b.X += b.U;
                b.Y += b.V;
                bool gone = b.Age > 120 || b.X < -20 || b.X > 440 || b.Y < 48 || b.Y > 680;
                for (int i = 0; i < FoeCount && !gone; i++)
                {
                    Enemy f = Foes[i];
                    if (f.Id == b.First || f.Id == b.Second || f.Hp <= 0 || Distance(f.X, f.Y, b.X, b.Y) > f.Radius + 3)
                        continue;
                    f.Hp -= b.Power * (f.Shield ? .3 : 1);
                    Spark(b.X, b.Y, b.Color == 3 ? 2 : 0, 2);
                    if (b.Count == 0)
                        b.First = f.Id;
                    else
                        b.Second = f.Id;
                    b.Count++;
                    b.Power *= .5;
                    gone = b.Color != 1 || b.Count >= (Level >= 2 ? 3 : 2);
                }

                if (gone)
                    Remove(Shots, j, --ShotCount);
            }
        }
    }
}
