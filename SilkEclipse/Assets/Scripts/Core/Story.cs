using static System.Math;

namespace Silk
{
    public partial class Game
    {
        string[] sceneNames = new string[]
        {
            "两声短响",
            "从里头开门",
            "一年后 · 七月十五",
            "落针前",
            "等第三声",
            "镜头过水"
        };
        string[] voices = new string[]
        {
            "雨巷  ·  入夜",
            "阿梭    /    沈渡",
            "南巷的喊声",
            "阿梭",
            "门下",
            "沈渡"
        };
        string[] words = new string[]
        {
            "他两手端着馄饨，用肘碰了两下门。",
            "“醋呢？”   “自个儿拿。烫。”",
            "“南巷的，灯朝河心！”",
            "水过第二道白漆。针尖还没落下。",
            "两下轻响。她贴住门，等那一声长响。",
            "水下的人收回手。他身后亮起整条街。"
        };
        void Still(string key, string cap, string role, string wordsLine, double t)
        {
            c.Image("RainLane", 210, 372, 420, 744, 0, .24);
            Text("乌 衣 巷    /    雨 巷 篇", 210, 89, 13, gold);
            Text(cap, 210, 139, 26, paper);
            c.Image(key, 210, 326, 420 + 8 * t, (key == "defeat0" || key == "defeat1" ? 210 : 239) + 5 * t, 0, 1);
            c.Line(27, 477, 393, 477, 1, "#635749");
            Gem(210, 477, 5, red);
            Text(role, 210, 521, 16, gold);
            Text(wordsLine, 210, 563, 16, paper);
        }

        void Story()
        {
            if (Screen == "opening")
            {
                int i = ShotIndex();
                double t = (Clock - (i == 0 ? 0 : ends[i - 1])) / (i == 0 ? 420.0 : ends[i] - ends[i - 1]);
                Still("open" + i, sceneNames[i], voices[i], words[i], t);
                if (i == 0 || i == 4)
                {
                    double dt = Clock - (i == 0 ? 35 : 1760);
                    int delay = i == 0 ? 93 : 320;
                    for (int j = 0; j < 3; j++)
                    {
                        double age = dt - (j == 0 ? 0 : j == 1 ? 28 : delay);
                        if (age >= 0 && age < (j == 2 ? 130 : 55))
                            c.Dot(210, 326, 6 + age * .85, paper, 1.4);
                    }

                    Text(dt < 0 ? "雨声" : dt < 28 ? "叩" : dt < delay ? "叩  ·  叩" : "叩  ·  叩  ─────  木门轻擦", 210, 605, 14, jade);
                }
                else if (i == 5 && t > .47)
                {
                    c.Dot(210, 326, 10 + 120 * t, paper, 1);
                    Text("裁   月", 210, 329, 53, paper);
                }

                c.Box(0, 739, 420 * Clock / 3000.0, 3, gold);
                if (Clock < 35)
                    c.Box(0, 0, 420, 744, "#020611");
                Btn(300, 22, 99, 38, "跳过", "skip");
                Btn(19, 22, 84, 38, "暂停", "pause");
            }
            else if (Screen == "bridge")
            {
                Still("Promise", "三百户的引路绳", "听霖", "“先看看桥上，还有多少人攥着这根绳。”", 0);
                Text("阿梭握住剪子。去年，是她依令封了水口。", 210, 604, 14, muted);
                Btn(68, 651, 284, 55, "迎战听霖", "enter", true);
            }
            else if (Screen == "death" || Screen == "victory")
            {
                bool loss = Screen == "death";
                if (Clock < (loss ? 56 : 75) && !Replay)
                {
                    c.Image("RainLane", 210, 372, 420, 744, 0, 1);
                    if (loss)
                    {
                        Hero(Max(0, (Clock - 15) / 41.0));
                        for (int i = 0; i < BulletCount; i++)
                        {
                            var b = Bullets[i];
                            c.Dot(b.X, b.Y + Max(0, Clock - 15), Clock <= 15 ? 5 : 2, Clock <= 15 ? colors[b.Color] : jade, 0);
                        }

                        c.Dot(X, Y, 3, paper, 0);
                    }
                    else
                        Umbrella(210, 255, Clock / 75.0);
                }
                else
                {
                    Still(loss ? "defeat0" : "defeat1", loss ? "隔    水" : "伞    外", loss ? "阿梭" : "听霖", loss ? "红线从指缝滑开。水底有人伸出了手。" : "“搭把手。往左点儿，漏。”", Clock / 300.0);
                    if (loss)
                        c.Dot(275, 379, 10 + (Clock % 80) * .6, jade, 1);
                    else
                        Text("阿梭接过伞，空出一只手拆开了信。", 210, 608, 14, jade);
                }

                Btn(299, 22, 99, 38, "跳过", "skip");
                if (loss && Clock >= 48 && !Replay)
                    Btn(80, 652, 260, 52, "本段续关", "enter", true);
            }
            else if (Screen == "letter")
            {
                Still("defeat1", "一只湿透的纸燕", "沈渡   ·   留书", "“醋在左袖。先别拉我上来。”", 0);
                Bird(200 + 13 * Sin(Clock * .06), 609, 14, gold);
                Btn(70, 651, 280, 55, Replay ? "返回旧事" : "给他回信", "enter", true);
            }
            else
            {
                c.Image("Promise", 210, 215, 420, 237, 0, 1);
                Text("回  敲", 210, 54, 27, paper);
                if (Screen == "answered")
                {
                    Text("水下又多敲了一声。", 210, 395, 20, gold);
                    Text("阿梭笑了。“他嫌我慢。”", 210, 464, 18, paper);
                    Text("丝线补满    ·    +3000 分", 210, 543, 15, jade);
                    Btn(67, 646, 286, 54, "收下线轴", "enter", true);
                }
                else
                {
                    Text(Mistake ? "再听一次。两短，一长。" : "照着门上的暗号，敲两短一长。", 210, 383, 17, paper);
                    for (int i = 0; i < 3; i++)
                        c.Dot(146 + 64 * i, 454, 23, i < Notes.Length ? gold : muted, 1.5);
                    for (int i = 0; i < Notes.Length; i++)
                        Text(Notes.Substring(i, 1), 146 + 64 * i, 454, 19, gold);
                    Btn(44, 513, 154, 52, "短   /   1", "short");
                    Btn(222, 513, 154, 52, "长   /   2", "long");
                    Btn(84, 639, 252, 50, "先把信收好", "enter");
                }
            }

            if (Screen != "opening")
                Btn(17, 20, 74, 36, "首页", "home");
        }
    }
}
