using System;
using static System.Math;

namespace Silk
{
    [Serializable]
    public class Journal
    {
        public int version = 1, normal, expert, gallery, talents, wins;
        public bool music = true, sound = true, rain = true, hard;
        public int volume = 7;
        public int checkpoint = -1, weapon, axis, life, score, graze, cuts, record, perfect, retries, ticks, kills;
        public bool difficulty;
        public double stock;
    }

    // 整个挑战只有一个时钟入口。Clock 是当前镜头帧，World 是受拉线减速影响的敌方帧。
    public partial class Game
    {
        public Journal Save;
        public string Screen = "home", Cue = "", Notes = "", Tip = "";
        public int Clock, Revision, World, Stage, Level, Weapon, Talent = -1, Selection, MenuStage = 6, MenuLevel = 3, MenuWeapon = 1, MenuTalent = -1;
        public int Score, Life, Grazes, Record, Cuts, Kills, Retries, Perfect, Time, StageTime, TipTime, Combo, EndTime;
        public bool Pause, Practice, Replay, Slow, Hard, Won, Clean, Mistake, TutorialMoved, Skipped;
        public double X = 210, Y = 554, Stock = 2, Lean, Silk, Inv;
        public string[] Names = new string[]
        {
            "雨巷纸阵",
            "风灯渡口",
            "伞阵压街",
            "护灯成双",
            "钟楼来信",
            "雨停之前",
            "檐下初晴",
            "伞骨开花",
            "借步听雨",
            "千巷共一伞"
        };
        public string[] Hints = new string[]
        {
            "迎到纸鸢下方，金框标出目标",
            "击破橙灯，消弹回线",
            "先打掉一侧青伞，打开缺口",
            "先破双灯，机关鸮才会卸盾",
            "闪光锁定后再横移",
            "保留丝线，穿过伞阵",
            "等伞尖锁定，再横移",
            "顺着金色伞骨的方向走",
            "把水滴引向两侧",
            "雨帘总给灯留一道缺口"
        };
        public string[] Weapons = new string[]
        {
            "双针",
            "穿梭针",
            "雨剪",
            "归巢燕"
        };
        public string[] Gifts = new string[]
        {
            "长虹",
            "双燕",
            "飞梭",
            "续弦",
            "护心",
            "金针"
        };
        readonly string[] giftText = new string[]
        {
            "收线半径 28 → 45",
            "反击伤害提升 65%",
            "拉线更快，弹幕更慢",
            "擦弹回线翻倍",
            "立即恢复三点体力",
            "慢移半秒，火力提升 15%"
        };
        readonly int[] ends = new int[]
        {
            420,
            840,
            1380,
            1860,
            2400,
            3000
        };
        public int Seed = 715;
        int heldSlow, deathLength, flash, tutorialHit;
        double fraction;
        public void Boot(Journal profile)
        {
            Save = profile;
            if (profile == null || profile.version != 1)
                Save = new Journal();
            Save.volume = Max(0, Min(10, Save.volume));
            if (Save.checkpoint > 9 || Save.checkpoint < 0 || Save.life < 1 || Save.life > 8 || Save.axis < 0 || Save.axis > 3 || Save.weapon < 0 || Save.weapon > 3 || Save.stock < 0 || Save.stock > 2)
                Save.checkpoint = -1;
            InitializePools();
            Go("home");
        }

        void Go(string name)
        {
            Screen = name;
            Clock = 0;
            Pause = false;
            ButtonCount = 0;
            Slow = false;
            if (name == "home")
            {
                Replay = false;
                Practice = false;
                ResetField();
            }
        }

        void Keep(int flag)
        {
            Save.gallery |= flag;
            Revision++;
        }

        void Notify(string text)
        {
            Tip = text;
            TipTime = 96;
        }

        public void Start(bool practice)
        {
            Practice = practice;
            Replay = false;
            Hard = Save.hard;
            Skipped = false;
            Life = Hard ? 4 : 7;
            Stock = 2;
            Score = Grazes = Cuts = Kills = Retries = Record = Perfect = Time = 0;
            Weapon = practice ? MenuWeapon : 0;
            Level = practice ? MenuLevel : 0;
            Talent = practice ? MenuTalent : -1;
            if (Talent == 4)
                Life = Min(Life + 3, Hard ? 5 : 8);
            Stage = 0;
            Won = false;
            Notes = "";
            Mistake = false;
            ResetField();
            if (practice)
                Enter(MenuStage);
            else if ((Save.gallery & 1) == 0)
                Go("opening");
            else
                Enter(0);
        }

        void ResetField()
        {
            FoeCount = BulletCount = ShotCount = FxCount = ThreadAge = Caught = 0;
            Inv = 60;
            Combo = TipTime = World = StageTime = heldSlow = flash = Slash = NextSpawn = 0;
            X = 210;
            Y = 554;
            Lean = Silk = fraction = 0;
            Clean = true;
            Target = -1;
            Lock = -1;
            TouchFocus = false;
            Gap = 0;
            Aim = PI / 2;
            BossPose = 0;
            Direction = 1;
            Salvo = 0;
        }

        void Enter(int index)
        {
            Stage = index;
            ResetField();
            Go("play");
            if (Stage >= 6)
            {
                Spawn(5, 210, 150);
                Stock = Max(1, Stock);
            }

            if (Stage == 4)
                Stock = Max(1, Stock);
            if (!Practice)
                Checkpoint();
        }

        // 只保留进入波次或弹章时的快照，重进不累加战利品，练习不改正式局。
        void Checkpoint()
        {
            Save.checkpoint = Stage;
            Save.difficulty = Hard;
            Save.weapon = Weapon;
            Save.axis = Level;
            Save.life = Life;
            Save.stock = Stock;
            Save.score = Score;
            Save.graze = Grazes;
            Save.cuts = Cuts;
            Save.record = Record;
            Save.perfect = Perfect;
            Save.retries = Retries;
            Save.ticks = Time;
            Save.kills = Kills;
            Revision++;
        }

        void Restore()
        {
            Practice = Replay = Won = Mistake = false;
            Notes = "";
            Talent = -1;
            Hard = Save.difficulty;
            Weapon = Save.weapon;
            Level = Save.axis;
            Life = Save.life;
            Stock = Save.stock;
            Score = Save.score;
            Grazes = Save.graze;
            Cuts = Save.cuts;
            Record = Save.record;
            Perfect = Save.perfect;
            Retries = Save.retries;
            Time = Save.ticks;
            Kills = Save.kills;
            Enter(Save.checkpoint);
        }

        void Continue()
        {
            if (Practice)
            {
                Start(true);
                return;
            }

            Life = Hard ? 4 : 7;
            Stock = 2;
            Score = 0;
            Retries++;
            Enter(Stage);
        }

        void Complete()
        {
            Clean = Clean && Life > 0;
            if (Life < 1)
                Life = 1;
            if (Stage >= 6)
            {
                if (Clean)
                {
                    Perfect++;
                    Score += 18000;
                }

                Score += 8000 + (int)Floor(Max(0, 50 - World / 60.0) * 250);
            }

            EndTime = StageTime;
            if (ThreadAge > 0)
                Stock = Min(2, Stock + 1);
            BulletCount = ShotCount = ThreadAge = Caught = FoeCount = 0;
            Cue = "clear";
            if (Practice)
            {
                Won = true;
                Go("result");
                return;
            }

            if (Stage == 9)
            {
                Life = Min(Hard ? 5 : 8, Life + 1);
                Keep(4);
                Go("victory");
                return;
            }

            if (Stage == 3)
                Level = 2;
            if (Stage == 4)
                Level = 3;
            Go("clear");
        }

        void AfterStage()
        {
            if (Stage == 1)
            {
                Selection = 0;
                Go("weapon");
            }
            else if (Stage == 5)
                Go("bridge");
            else
                Enter(Stage + 1);
        }

        void EndRun()
        {
            Save.checkpoint = -1;
            Save.wins++;
            if (Hard)
                Save.expert = Max(Save.expert, Score);
            else
                Save.normal = Max(Save.normal, Score);
            Keep(8);
            Won = true;
            Go("result");
        }

        public void Suspend()
        {
            if (!Pause && (Screen == "play" || Screen == "tutorial" || Screen == "opening" || Screen == "victory" || Screen == "death"))
            {
                Pause = true;
                ButtonCount = 0;
            }
        }

        void AdvanceScene()
        {
            if (Replay)
            {
                Go("archive");
                Replay = false;
                return;
            }

            if (Screen == "opening")
            {
                Keep(1);
                Skipped = Clock < 3000;
                ResetField();
                TutorialMoved = false;
                tutorialHit = 0;
                Go("tutorial");
            }
            else if (Screen == "tutorial")
            {
                Stock = 2;
                Enter(0);
            }
            else if (Screen == "victory")
                Go("letter");
            else if (Screen == "death")
            {
                Won = false;
                Go("result");
            }
        }

        public void Key(string k)
        {
            if (k == "home")
            {
                Go("home");
                return;
            }

            if (k == "pause")
            {
                if (Pause)
                {
                    Pause = false;
                    ButtonCount = 0;
                }
                else if (Screen == "play" || Screen == "opening" || Screen == "tutorial" || Screen == "death" || Screen == "victory")
                    Suspend();
                else
                    Go("home");
                return;
            }

            if (Pause && k != "music")
            {
                if (k == "enter")
                {
                    Pause = false;
                    ButtonCount = 0;
                }

                return;
            }

            if (k == "music")
            {
                Save.music = !Save.music;
                Revision++;
                return;
            }

            if (Screen == "play" || Screen == "tutorial")
            {
                if ((k == "skip" || k == "enter") && Screen == "tutorial")
                {
                    AdvanceScene();
                    return;
                }

                if (k == "down" || (k == "thread" && ThreadAge == 0))
                    Pin();
                else if (k == "up" || k == "thread")
                    Cut();
                else if (k == "focus")
                    TouchFocus = !TouchFocus;
                return;
            }

            if (k == "skip")
            {
                AdvanceScene();
                return;
            }

            if (Screen == "home")
            {
                if (k == "resume" && Save.checkpoint >= 0)
                    Restore();
                else if (k == "enter")
                    Start(false);
                else if (k == "practice" || k == "archive" || k == "settings" || k == "help")
                    Go(k);
            }
            else if (Screen == "settings")
            {
                if (k == "hard")
                    Save.hard = !Save.hard;
                if (k == "sound")
                    Save.sound = !Save.sound;
                if (k == "rain")
                    Save.rain = !Save.rain;
                if (k == "minus")
                    Save.volume = Max(0, Save.volume - 1);
                if (k == "plus")
                    Save.volume = Min(10, Save.volume + 1);
                Revision++;
            }
            else if (Screen == "practice")
            {
                if (k == "left")
                    MenuStage = (MenuStage + 9) % 10;
                if (k == "right")
                    MenuStage = (MenuStage + 1) % 10;
                if (k == "axis")
                    MenuLevel = MenuLevel % 3 + 1;
                if (k == "gear")
                    MenuWeapon = (MenuWeapon + 1) % 4;
                if (k == "gift")
                    MenuTalent = (MenuTalent + 2) % 7 - 1;
                if (k == "enter")
                    Start(true);
            }
            else if (Screen == "archive")
            {
                if (k == "opening" || k == "death" || k == "victory" || k == "letter")
                {
                    Replay = true;
                    deathLength = 240;
                    Go(k);
                }
            }
            else if (Screen == "weapon" || Screen == "gift" || Screen == "exchange")
            {
                int n = Screen == "gift" ? 6 : 3;
                if (k == "left")
                    Selection = (Selection + n - 1) % n;
                if (k == "right")
                    Selection = (Selection + 1) % n;
                for (int i = 0; i < n; i++)
                    if (k == "pick" + i)
                        Selection = i;
                if (k == "enter")
                {
                    if (Screen == "weapon")
                    {
                        Weapon = Selection + 1;
                        Level = 1;
                        Enter(2);
                    }
                    else if (Screen == "gift")
                    {
                        Talent = Selection;
                        Selection = Weapon - 1;
                        Go("exchange");
                    }
                    else
                    {
                        // 结算保留实战武器；换装只传给练习和下一幕，不影响新局。
                        Save.talents |= 1 << Talent;
                        MenuTalent = Talent;
                        if (Talent == 4)
                            Life = Min(Hard ? 5 : 8, Life + 3);
                        if (Talent == 3)
                            Stock = 2;
                        MenuWeapon = Selection + 1;
                        MenuLevel = Level;
                        EndRun();
                    }
                }
            }
            else if (Screen == "knock")
            {
                if (k == "short" || k == "long")
                {
                    Cue = k;
                    Mistake = false;
                    Notes += k == "short" ? "短" : "长";
                    if (Notes.Length == 3)
                    {
                        if (Notes == "短短长")
                        {
                            Stock = 2;
                            Score += 3000;
                            Go("answered");
                        }
                        else
                        {
                            Mistake = true;
                            Notes = "";
                        }
                    }
                }
                else if (k == "enter")
                {
                    Selection = 0;
                    Go("gift");
                }
            }
            else if (k == "enter")
            {
                if (Screen == "death" && !Replay && Clock >= 48)
                    Continue();
                else if (Screen == "bridge")
                    Enter(6);
                else if (Screen == "letter")
                {
                    if (Replay)
                    {
                        Replay = false;
                        Go("archive");
                    }
                    else
                        Go("knock");
                }
                else if (Screen == "answered")
                {
                    Selection = 0;
                    Go("gift");
                }
                else if (Screen == "result")
                {
                    if (Won)
                        Start(Practice);
                    else
                        Continue();
                }
                else
                    AdvanceScene();
            }
            else if (Screen == "result" && k == "practice")
                Go("practice");
        }

        public bool TouchFocus;
        public int ShotIndex()
        {
            int i = 0;
            while (i < 5 && Clock >= ends[i])
                i++;
            return i;
        }

        public void Step(double dx, double dy, bool focus)
        {
            if (Pause)
                return;
            Clock++;
            if (Screen == "opening")
            {
                if (Clock == 35 || Clock == 62 || Clock == 1760 || Clock == 1790)
                    Cue = "short";
                if (Clock == 128 || Clock == 2080)
                    Cue = "long";
                if (Clock == 460)
                    Cue = "china";
                if (Clock >= 3000)
                    AdvanceScene();
            }
            else if (Screen == "death" || Screen == "victory")
            {
                if (Clock == 36)
                    Cue = "short";
                if (Clock >= (Screen == "death" ? deathLength : 300))
                    AdvanceScene();
            }
            else if (Screen == "clear")
            {
                if (Clock >= (Stage >= 6 ? 99 : 55))
                    AfterStage();
            }
            else if (Screen == "tutorial" || Screen == "play")
            {
                Slow = focus || TouchFocus;
                if (dx != 0 || dy != 0)
                    TutorialMoved = true;
                Move(dx, dy);
                if (Screen == "tutorial")
                    Teach();
                else
                    Combat();
            }
        }
    }
}
