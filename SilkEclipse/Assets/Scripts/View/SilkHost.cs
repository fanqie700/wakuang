using UnityEngine;

namespace Silk
{
    [RequireComponent(typeof(Camera), typeof(AudioListener))]
    public sealed class SilkHost : MonoBehaviour
    {
        const string SaveKey = "silk-eclipse.journal.1";
        public Game Session { get; private set; }

        Canvas2D canvas;
        Soundscape soundscape;
        Rect area;
        float scale;
        int pointer = -1, revision;
        Vector2 origin, goal;
        double accumulator;
        bool skipFrame;
        // 空场景直接 Play 时也能装配；正式构建的 Boot 场景包含序列化入口。
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void EnsureBoot()
        {
            if (Object.FindFirstObjectByType<SilkHost>() == null)
                new GameObject("Silk Eclipse").AddComponent<SilkHost>();
        }

        void Awake()
        {
            var camera = GetComponent<Camera>();
            camera.orthographic = true;
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.backgroundColor = new Color(.02f, .05f, .09f);
            Application.targetFrameRate = 60;
            Input.multiTouchEnabled = true;
            Journal journal = null;
            try
            {
                journal = JsonUtility.FromJson<Journal>(PlayerPrefs.GetString(SaveKey, "{}"));
            }
            catch (System.Exception)
            {
                Debug.LogWarning("存档损坏，将使用新的本地记录");
            }

            Session = new Game();
            Session.Boot(journal);
            canvas = new Canvas2D();
            soundscape = new Soundscape(gameObject);
            Resize();
        }

        void Resize()
        {
            var safe = Screen.safeArea;
            if (safe.width < 1 || safe.height < 1)
                safe = new Rect(0, 0, Screen.width, Screen.height);
            scale = Mathf.Min(safe.width / 420, safe.height / 744);
            area = new Rect(safe.center.x - 210 * scale, Screen.height - safe.center.y - 372 * scale, 420 * scale, 744 * scale);
        }

        void Pointer(int id, Vector2 position, bool start, bool end)
        {
            var p = (new Vector2(position.x, Screen.height - position.y) - area.position) / scale;
            var g = Session;
            if (start && p.x >= 0 && p.y >= 0 && p.x < 420 && p.y < 744)
            {
                if (g.Tap(p.x, p.y))
                    return;
                if (pointer < 0 && !g.Pause && (g.Screen == "play" || g.Screen == "tutorial"))
                {
                    pointer = id;
                    origin = new Vector2((float)g.X, (float)g.Y) - p;
                }
            }

            if (id == pointer)
            {
                goal = p + origin;
                if (end)
                    pointer = -1;
            }
        }

        void HandleInput()
        {
            var g = Session;
            if (Input.GetKeyDown(KeyCode.P) || Input.GetKeyDown(KeyCode.Escape))
                g.Key("pause");
            if (Input.GetKeyDown(KeyCode.M))
                g.Key("music");
            if (Input.GetKeyDown(KeyCode.Return) || Input.GetKeyDown(KeyCode.Space))
                g.Key("enter");
            if (Input.GetKeyDown(KeyCode.X))
                g.Key("down");
            if (Input.GetKeyUp(KeyCode.X))
                g.Key("up");
            if (Input.GetKeyDown(KeyCode.Alpha1))
                g.Key("short");
            if (Input.GetKeyDown(KeyCode.Alpha2))
                g.Key("long");
            if (Input.GetKeyDown(KeyCode.LeftArrow) || Input.GetKeyDown(KeyCode.A))
                g.Key("left");
            if (Input.GetKeyDown(KeyCode.RightArrow) || Input.GetKeyDown(KeyCode.D))
                g.Key("right");
            for (int i = 0; i < Input.touchCount; i++)
            {
                var t = Input.GetTouch(i);
                Pointer(t.fingerId, t.position, t.phase == TouchPhase.Began, t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled);
            }

            if (Input.touchCount == 0 && (Input.GetMouseButton(0) || Input.GetMouseButtonUp(0)))
                Pointer(int.MaxValue, Input.mousePosition, Input.GetMouseButtonDown(0), Input.GetMouseButtonUp(0));
        }

        void Update()
        {
            Resize();
            var g = Session;
            var previous = g.Screen;
            HandleInput();
            if (g.Pause || skipFrame || previous != g.Screen)
            {
                accumulator = 0;
                pointer = -1;
                skipFrame = false;
            }
            else
                accumulator += Mathf.Min(.12f, Time.unscaledDeltaTime);
            while (accumulator >= 1.0 / 60)
            {
                accumulator -= 1.0 / 60;
                double dx = (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow) ? 1 : 0) - (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow) ? 1 : 0);
                double dy = (Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow) ? 1 : 0) - (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.UpArrow) ? 1 : 0);
                if (pointer >= 0)
                {
                    dx = (goal.x - g.X) / 4.1;
                    dy = (goal.y - g.Y) / 4.1;
                }

                g.Step(dx, dy, Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift));
            }

            if (previous != g.Screen)
                pointer = -1;
            soundscape.Sync(g);
            Persist();
        }

        void Persist()
        {
            if (Session == null || revision == Session.Revision)
                return;
            revision = Session.Revision;
            try
            {
                PlayerPrefs.SetString(SaveKey, JsonUtility.ToJson(Session.Save));
                PlayerPrefs.Save();
            }
            catch (System.Exception)
            {
                Debug.LogWarning("无法写入本地记录，本局可继续");
            }
        }

        void OnGUI()
        {
            if (Event.current.type != EventType.Repaint || canvas == null)
                return;
            var old = GUI.matrix;
            GUI.matrix = Matrix4x4.TRS(area.position, Quaternion.identity, new Vector3(scale, scale, 1));
            GUI.BeginGroup(new Rect(0, 0, 420, 744));
            Session.Draw(canvas);
            GUI.EndGroup();
            GUI.color = Color.white;
            GUI.matrix = old;
        }

        void OnApplicationPause(bool paused)
        {
            OnApplicationFocus(!paused);
        }

        void OnApplicationFocus(bool focused)
        {
            if (!focused && Session != null)
            {
                Session.Suspend();
                soundscape?.Sync(Session);
                Persist();
            }

            pointer = -1;
            skipFrame = true;
        }

        void OnDestroy()
        {
            canvas?.Dispose();
        }
    }
}
