using static System.Math;

namespace Silk
{
    // 后端只负责画基本图元。文字以中线定位，图像以中心定位，旋转单位为弧度。
    public interface ICanvas
    {
        void Box(double x, double y, double w, double h, string color);
        void Line(double x, double y, double a, double b, double w, string color);
        void Dot(double x, double y, double r, string color, double stroke);
        void Image(string name, double x, double y, double w, double h, double angle, double alpha);
        void Text(string text, double x, double y, int size, string color, int align);
    }

    public class HitBox
    {
        public double X, Y, W, H;
        public string Action;
    }

    public partial class Game
    {
        readonly string ink = "#071524", paper = "#fff2cc", gold = "#f8c97e", muted = "#adbfca", red = "#f35b4c", jade = "#7be7dc";
        ICanvas c;
        HitBox[] buttons = new HitBox[32];
        public int ButtonCount;
        public bool Tap(double x, double y)
        {
            for (int i = ButtonCount - 1; i >= 0; i--)
            {
                var b = buttons[i];
                if (x < b.X || x > b.X + b.W || y < b.Y || y > b.Y + b.H)
                    continue;
                Cue = "tap";
                Key(b.Action);
                return true;
            }

            return false;
        }

        void Hit(double x, double y, double w, double h, string action)
        {
            if (buttons[ButtonCount] == null)
                buttons[ButtonCount] = new HitBox();
            var b = buttons[ButtonCount++];
            b.X = x;
            b.Y = y;
            b.W = w;
            b.H = h;
            b.Action = action;
        }

        void Text(string message, double x, double y, int size, string color)
        {
            c.Text(message, x, y, size, color, 0);
        }

        void Gem(double x, double y, double r, string color)
        {
            c.Line(x - r * .5, y - r * .5, x + r * .5, y + r * .5, r * 1.42, color);
        }

        void Frame(double x, double y, double w, double h, string border, string fill)
        {
            c.Box(x, y, w, h, border);
            c.Box(x + 1, y + 1, w - 2, h - 2, fill);
        }

        void Btn(double x, double y, double w, double h, string title, string key, bool active = false)
        {
            Frame(x, y, w, h, active ? gold : "#52717f", active ? "#a53428" : "#0b2236");
            if (active)
            {
                Frame(x + 4, y + 4, w - 8, h - 8, "#e88b54", "#a83326");
                Gem(x + 17, y + h * .5, 4, gold);
                Gem(x + w - 17, y + h * .5, 4, gold);
            }

            Text(title, x + w * .5, y + h * .5, active ? 18 : 15, paper);
            Hit(x, y, w, h, key);
        }

        void Title(string title, string sub)
        {
            c.Line(113, 38, 307, 38, 1, "#8d754f");
            Gem(210, 38, 6, red);
            Gem(108, 38, 3, gold);
            Gem(312, 38, 3, gold);
            Text(title, 210, 81, 32, paper);
            Text(sub, 210, 125, 14, muted);
        }

        void HomeButton()
        {
            Btn(112, 662, 196, 47, "返回首页", "home");
        }

        void Rain()
        {
            if (!Save.rain)
                return;
            for (int i = 0; i < 52; i++)
            {
                double x = (i * 193 - Clock * .58 % 448 + 448) % 448, y = (i * 73 + Clock * (4 + i % 4)) % 755;
                c.Line(x, y, x - 2, y + 11, 1, "#a1d5fc34");
            }
        }

        void Home()
        {
            c.Image("Title", 210, 372, 420, 744, 0, 1);
            for (int i = 0; i < 18; i++)
                c.Box(0, 466 + i * 11, 420, 12, "#030d201c");
            c.Box(0, 530, 420, 214, "#041024b9");
            Rain();
            Text("裁   月", 211, 64, 64, "#000814");
            Text("裁   月", 210, 61, 64, paper);
            c.Line(102, 81, 317, 33, 1.6, red);
            Gem(101, 81, 4, red);
            Gem(318, 33, 4, red);
            Text("S I L K     /     E C L I P S E", 210, 101, 12, gold);
            Frame(335, 44, 21, 48, "#fcaa75", "#992d21");
            Text("雨", 345, 57, 13, paper);
            Text("巷", 345, 77, 13, paper);
            Text("第一幕     ·     门底下有人", 210, 553, 15, paper);
            if (Save.checkpoint < 0)
                Btn(68, 578, 284, 56, "开  始  夜  行", "enter", true);
            else
            {
                Btn(20, 578, 228, 56, "继续  ·  " + Names[Save.checkpoint], "resume", true);
                Btn(260, 578, 141, 56, "重新夜行", "enter");
            }

            Btn(20, 655, 90, 42, "练习", "practice");
            Btn(117, 655, 90, 42, "旧事", "archive");
            Btn(214, 655, 90, 42, "手记", "help");
            Btn(311, 655, 90, 42, "设置", "settings");
            Text((Save.hard ? "险" : "常") + "  /  乌衣巷     ·     最高分  " + (Save.hard ? Save.expert : Save.normal), 210, 721, 12, muted);
        }

        public void Draw(ICanvas canvas)
        {
            c = canvas;
            ButtonCount = 0;
            c.Box(0, 0, 420, 744, ink);
            if (Screen == "home")
                Home();
            else if (Screen == "play" || Screen == "clear" || Screen == "tutorial")
                Board();
            else if (Screen == "opening" || Screen == "victory" || Screen == "death" || Screen == "bridge" || Screen == "letter" || Screen == "knock" || Screen == "answered")
                Story();
            else
            {
                c.Image("RainLane", 210, 372, 420, 744, 0, .36);
                if (Screen == "weapon" || Screen == "gift" || Screen == "exchange")
                    Choose();
                if (Screen == "practice")
                    PracticePage();
                if (Screen == "settings")
                    Settings();
                if (Screen == "help")
                    Help();
                if (Screen == "archive")
                    Gallery();
                if (Screen == "result")
                    Result();
            }

            if (Pause)
            {
                ButtonCount = 0;
                c.Box(0, 0, 420, 744, "#030b1be8");
                Title("月 悬 一 刻", "雨落乌衣巷    /    " + Names[Stage]);
                Text("方向键或拖动飞行，按住 X 拉线", 210, 214, 16, paper);
                Text("慢移收翼，松开裁线反击", 210, 250, 14, jade);
                Btn(78, 318, 264, 55, "继续夜行", "enter", true);
                Btn(78, 395, 264, 48, Save.music ? "音乐   开" : "音乐   关", "music");
                HomeButton();
            }
        }

        void PracticePage()
        {
            Title("弹 章 练 习", "自由搭配  ·  不计入正式战绩");
            Btn(35, 176, 52, 56, "〈", "left");
            Btn(333, 176, 52, 56, "〉", "right");
            Text(Names[MenuStage], 210, 204, 23, gold);
            Text(Hints[MenuStage], 210, 263, 14, muted);
            Btn(58, 315, 304, 52, "主武器     ·     " + Weapons[MenuWeapon], "gear");
            Btn(58, 386, 304, 52, "火力     ·     第 " + MenuLevel + " 轴", "axis");
            Btn(58, 457, 304, 52, "针法     ·     " + (MenuTalent < 0 ? "无" : Gifts[MenuTalent]), "gift");
            Text("点按上方切换装备", 210, 544, 13, muted);
            Btn(58, 580, 304, 55, "进入练习", "enter", true);
            HomeButton();
        }

        void Settings()
        {
            Title("灯 下 调 校", "偏好与收录保存在本机");
            Btn(66, 178, 288, 51, Save.hard ? "难度     险  /  四点体力" : "难度     常  /  七点体力", "hard");
            Btn(66, 249, 288, 51, Save.music ? "配乐     开" : "配乐     关", "music");
            Btn(66, 320, 288, 51, Save.sound ? "音效     开" : "音效     关", "sound");
            Btn(66, 391, 288, 51, Save.rain ? "雨丝与粒子     开" : "雨丝与粒子     关", "rain");
            Btn(66, 481, 55, 46, "−", "minus");
            Btn(299, 481, 55, 46, "+", "plus");
            Text("音量    " + Save.volume + " / 10", 210, 504, 16, gold);
            HomeButton();
        }

        void Help()
        {
            Title("执 针 手 记", "只有白心会受伤，翅尖可以穿过弹幕");
            string[] lines = new string[]
            {
                "飞行    WASD / 方向键 / 相对拖动",
                "按住 Shift 或点慢移，收翼精瞄。",
                "自动射击    正对目标",
                "靠近弹缘擦弹回线，每发只计一次。",
                "裁线    按住 X 或点裁线",
                "横移挂弹，松开 X 或再点一次化弹为燕。",
                "护灯    先拆灯灵",
                "橙灯破碎会清弹，双灯都灭才能卸盾。",
                "三轴    一次裁中六发",
                "机关鸮后，裁六发可强化主射击三秒。"
            };
            for (int i = 0; i < 10; i++)
            {
                c.Text(lines[i], 42, 178 + 44 * i, i % 2 == 0 ? 17 : 14, i % 2 == 0 ? gold : paper, -1);
            }

            Text("P / Esc  暂停     ·     Enter  确认", 210, 607, 14, jade);
            HomeButton();
        }

        void Gallery()
        {
            Title("旧       事", "常  " + Save.normal + "     /     险  " + Save.expert + "     /     通关  " + Save.wins);
            string[] labels = new string[]
            {
                "序章   ·   两碗馄饨，一扇门",
                "隔水   ·   阿梭",
                "伞外   ·   听霖",
                "纸燕   ·   一封回信"
            };
            string[] keys = new string[]
            {
                "opening",
                "death",
                "victory",
                "letter"
            };
            for (int i = 0; i < 4; i++)
            {
                if ((Save.gallery & (1 << i)) != 0)
                    Btn(52, 164 + i * 66, 316, 48, labels[i], keys[i]);
                else
                    Text("未收录   /   " + labels[i], 210, 188 + i * 66, 14, muted);
            }

            Text("针 法 簿", 210, 460, 18, gold);
            for (int i = 0; i < 6; i++)
                Text(((Save.talents & (1 << i)) == 0 ? "◇ " : "◆ ") + Gifts[i], 90 + 120 * (i % 3), 509 + 45 * Floor(i / 3.0), 16, paper);
            Text("通关后选取的针法可在练习中重现", 210, 602, 13, muted);
            HomeButton();
        }

        void Choose()
        {
            bool gift = Screen == "gift";
            bool exchange = Screen == "exchange";
            if (exchange)
                Title("桥 头 换 针", "免费换装带入练习  ·  保留第三轴与" + Gifts[Talent]);
            else
                Title(gift ? "留 一 道 针 法" : "第 一 枚 线 轴", gift ? "记入旧事  ·  可带入弹章练习" : "选择本幕主射击  ·  第四波后自动进阶");
            string[] info = new string[]
            {
                "纵向穿透  ·  慢移收束",
                "扇面齐射  ·  慢移收窄",
                "双翼追踪  ·  慢移集火"
            };
            for (int i = 0; i < (gift ? 6 : 3); i++)
            {
                double y = 159 + i * (gift ? 69 : 140), h = gift ? 59 : 123;
                bool on = i == Selection;
                Frame(26, y, 368, h, on ? gold : "#466172", on ? "#44232a" : "#0b2033");
                Hit(26, y, 368, h, "pick" + i);
                if (gift)
                {
                    c.Text(Gifts[i], 46, y + 29, 18, gold, -1);
                    c.Text(giftText[i], 125, y + 29, 14, paper, -1);
                }
                else
                {
                    c.Text(Weapons[i + 1], 151, y + 39, 22, gold, -1);
                    c.Text(info[i], 151, y + 80, 14, paper, -1);
                    double t = Clock % 53 / 53.0;
                    for (int j = -1; j <= 1; j++)
                    {
                        if (j == 0 && i == 0)
                            continue;
                        double dx = i == 0 ? 6 : i == 1 ? 36 * t : 15 + 17 * Sin(PI * t);
                        c.Dot(91 + j * dx, y + 92 - 65 * t, 3, jade, 0);
                        c.Line(91 + j * dx, y + 96 - 65 * t, 91 + j * dx - j * (i == 1 ? 6 : 0), y + 106 - 65 * t, 2, "#6eeded8c");
                    }

                    Gem(91, y + 103, 6, paper);
                    Gem(91, y + 17, 8, red);
                }

                if (on)
                    Gem(373, y + 16, 5, gold);
            }

            Btn(60, 604, 300, 54, gift ? "收针  ·  选择主武器" :
                exchange ? (Selection + 1 == Weapon ? "保留" : "换用") + Weapons[Selection + 1] + "  ·  查看战绩" :
                "装配  ·  " + Weapons[Selection + 1], "enter", true);
            HomeButton();
        }

        void Result()
        {
            Title(Won ? (Practice ? "弹 章 突 破" : "伞 外 有 灯") : "丝 线 已 断", Names[Stage] + "   /   " + Weapons[Weapon] + "   /   " + (Talent < 0 ? "无针法" : Gifts[Talent]));
            string[] labels = new string[]
            {
                "得分",
                "擦弹",
                "最多一裁",
                "无伤弹章",
                "续关次数",
                "战斗用时"
            };
            int[] values = new int[]
            {
                Score,
                Grazes,
                Record,
                Perfect,
                Retries,
                (int)Floor(Time / 60.0)
            };
            for (int i = 0; i < 6; i++)
            {
                double y = 186 + i * 44;
                c.Text(labels[i], 70, y, 16, muted, -1);
                c.Text("" + values[i] + (i == 5 ? " 秒" : ""), 350, y, 18, paper, 1);
                c.Line(66, y + 20, 354, y + 20, 1, "#345065");
            }

            Text(Won ? (Practice ? "本段 " + (int)Floor(EndTime / 60.0) + " 秒" : "纸燕飞过桥，雨还没有停。") : Hints[Stage], 210, 462, 14, jade);
            Btn(58, 495, 304, 53, Practice ? "再练一次" : Won ? "再开一局" : "本段续关  ·  分数清零", "enter", true);
            Btn(58, 567, 304, 49, "弹章练习", "practice");
            HomeButton();
        }
    }
}
