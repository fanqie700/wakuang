using System;
using System.Collections.Generic;
using UnityEngine;

namespace Silk
{
    // 同一套逻辑画布在 IMGUI 上重放。贴图分区只在启动时建立，原画用 UV 引用。
    public sealed class Canvas2D : ICanvas, IDisposable
    {
        [Serializable]
        public class Cut
        {
            public string name;
            public int x;
            public int[] p;
        }

        [Serializable]
        public class Pieces
        {
            public Cut[] pieces;
        }

        struct Tile
        {
            public Texture2D texture;
            public Rect uv;
        }

        readonly Dictionary<string, Tile> images = new Dictionary<string, Tile>();
        readonly Dictionary<string, Color> colors = new Dictionary<string, Color>();
        readonly List<Texture2D> created = new List<Texture2D>();
        readonly Font font;
        GUIStyle style;
        Texture2D circle, ring;
        static Texture2D Art(string key)
        {
            var tex = Resources.Load<Texture2D>("Art/" + key);
            if (!tex)
                throw new InvalidOperationException("找不到画面 " + key);
            return tex;
        }

        void Region(string key, Texture2D tex, float x = 0, float y = 0, float w = 1, float h = 1)
        {
            images[key] = new Tile
            {
                texture = tex,
                uv = new Rect(x, 1 - y - h, w, h)
            };
        }

        public Canvas2D()
        {
            font = Resources.Load<Font>("Silk");
            if (!font)
                throw new InvalidOperationException("中文字体未导入");
            foreach (var key in new[]
            {
                "Title",
                "Promise",
                "RainLane"
            }

            )
                Region(key, Art(key));
            var opening = Art("Opening_2x3");
            var defeat = Art("Defeat_1x2");
            for (int i = 0; i < 6; i++)
                Region("open" + i, opening, (i % 2 * 675 + 3) / 1350f, (i / 2 * 388 + 3) / 1165f, 669 / 1350f, 382 / 1165f);
            for (int i = 0; i < 2; i++)
                Region("defeat" + i, defeat, 0, (i * 627 + 2) / 1254f, 1, 623 / 1254f);
            var atlas = Art("Battle");
            Region("owl", atlas, 0, .5f, .5f, .5f);
            Region("lamp", atlas, .5f, .5f, .5f, .5f);
            if (!atlas.isReadable || atlas.width != 1254 || atlas.height != 1254)
                throw new InvalidOperationException("Battle 图集需为原尺寸并允许读取，请执行 Silk/检查资源与入口");
            var pixels = atlas.GetPixels32();
            var parts = JsonUtility.FromJson<Pieces>(Resources.Load<TextAsset>("Parts").text);
            foreach (var part in parts.pieces)
                Slice(part, pixels);
            circle = Disc(false);
            ring = Disc(true);
        }

        Texture2D Make(int n, Color32[] rgba)
        {
            var tex = new Texture2D(n, n, TextureFormat.RGBA32, false);
            tex.wrapMode = TextureWrapMode.Clamp;
            tex.SetPixels32(rgba);
            tex.Apply(false, true);
            created.Add(tex);
            return tex;
        }

        // 扫描线填充关节多边形，采样半分辨率，避免复制十份 1254 贴图。
        void Slice(Cut cut, Color32[] pixels)
        {
            const int n = 314;
            int[] p = cut.p;
            var data = new Color32[n * n];
            var intersections = new List<int>(16);
            for (int row = 0; row < n; row++)
            {
                int y = row * 2;
                intersections.Clear();
                for (int i = 0; i < p.Length; i += 2)
                {
                    int j = (i + 2) % p.Length;
                    if ((p[i + 1] > y) == (p[j + 1] > y))
                        continue;
                    intersections.Add(p[i] + (y - p[i + 1]) * (p[j] - p[i]) / (p[j + 1] - p[i + 1]));
                }

                intersections.Sort();
                for (int k = 0; k + 1 < intersections.Count; k += 2)
                    for (int x = Math.Max(0, intersections[k] / 2); x < Math.Min(n, (intersections[k + 1] + 1) / 2); x++)
                        data[(n - 1 - row) * n + x] = pixels[(1253 - y) * 1254 + cut.x + x * 2];
            }

            Region(cut.name, Make(n, data));
        }

        Texture2D Disc(bool outline)
        {
            var a = new Color32[64 * 64];
            for (int i = 0; i < a.Length; i++)
            {
                float d = Vector2.Distance(new Vector2(i % 64, i / 64), new Vector2(31.5f, 31.5f));
                if (d < 32 && (!outline || d > 29))
                    a[i] = new Color32(255, 255, 255, 255);
            }

            return Make(64, a);
        }

        Color Tint(string key)
        {
            if (!colors.TryGetValue(key, out var value))
            {
                if (!ColorUtility.TryParseHtmlString(key, out value))
                    value = Color.white;
                colors[key] = value;
            }

            return value;
        }

        public void Box(double x, double y, double w, double h, string color)
        {
            GUI.color = Tint(color);
            GUI.DrawTexture(new Rect((float)x, (float)y, (float)w, (float)h), Texture2D.whiteTexture);
        }

        public void Line(double x, double y, double a, double b, double w, string color)
        {
            var matrix = GUI.matrix;
            GUIUtility.RotateAroundPivot((float)(Math.Atan2(b - y, a - x) * Mathf.Rad2Deg), new Vector2((float)x, (float)y));
            Box(x, y - w / 2, Math.Sqrt((a - x) * (a - x) + (b - y) * (b - y)), w, color);
            GUI.matrix = matrix;
        }

        public void Dot(double x, double y, double r, string color, double stroke)
        {
            GUI.color = Tint(color);
            GUI.DrawTexture(new Rect((float)(x - r), (float)(y - r), (float)(r * 2), (float)(r * 2)), stroke > 0 ? ring : circle);
        }

        public void Image(string name, double x, double y, double w, double h, double angle, double alpha)
        {
            var t = images[name];
            var matrix = GUI.matrix;
            if (angle != 0)
                GUIUtility.RotateAroundPivot((float)angle * Mathf.Rad2Deg, new Vector2((float)x, (float)y));
            GUI.color = new Color(1, 1, 1, (float)alpha);
            GUI.DrawTextureWithTexCoords(new Rect((float)(x - w / 2), (float)(y - h / 2), (float)w, (float)h), t.texture, t.uv);
            GUI.matrix = matrix;
        }

        public void Text(string text, double x, double y, int size, string color, int align)
        {
            if (style == null)
                style = new GUIStyle
                {
                    font = font,
                    wordWrap = false
                };
            style.alignment = align < 0 ? TextAnchor.MiddleLeft : align > 0 ? TextAnchor.MiddleRight : TextAnchor.MiddleCenter;
            style.fontSize = size;
            style.normal.textColor = Tint(color);
            GUI.color = Color.white;
            GUI.Label(new Rect((float)x - (align < 0 ? 0 : align > 0 ? 420 : 210), (float)y - size, 420, size * 2), text, style);
        }

        public void Dispose()
        {
            foreach (var tex in created)
                UnityEngine.Object.Destroy(tex);
        }
    }
}
