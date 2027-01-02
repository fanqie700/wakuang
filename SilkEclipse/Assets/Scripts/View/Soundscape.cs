using System.Collections.Generic;
using UnityEngine;

namespace Silk
{
    public sealed class Soundscape
    {
        readonly AudioSource theme, cues, rain;
        readonly Dictionary<string, AudioClip> clips = new Dictionary<string, AudioClip>();
        public Soundscape(GameObject host)
        {
            theme = host.AddComponent<AudioSource>();
            theme.loop = true;
            theme.clip = Resources.Load<AudioClip>("Audio/Moon");
            cues = host.AddComponent<AudioSource>();
            rain = host.AddComponent<AudioSource>();
            rain.loop = true;
            Add("rain", 2, 0, 0);
            rain.clip = clips["rain"];
            Add("short", .17f, 193, 78);
            Add("long", .91f, 116, 64);
            Add("china", .4f, 1030, 960);
            Add("cut", .23f, 1560, 130);
            Add("clear", .34f, 390, 1260);
            Add("pin", .1f, 440, 1350);
            Add("hit", .26f, 175, 39);
            Add("tap", .06f, 610, 920);
        }

        void Add(string id, float duration, float low, float high)
        {
            const int rate = 22050;
            int n = (int)(duration * rate);
            var samples = new float[n];
            var rng = new System.Random(715);
            float phase = 0, noise = 0;
            for (int i = 0; i < n; i++)
            {
                float k = (float)i / n;
                phase += Mathf.Lerp(low, high, k) * 2 * Mathf.PI / rate;
                noise = .78f * noise + .22f * ((float)rng.NextDouble() * 2 - 1);
                float tone = Mathf.Sin(phase) * .46f;
                if (id == "long" || id == "short")
                    tone += noise;
                samples[i] = id == "rain" ? noise : tone * Mathf.Exp(-6 * k);
            }

            var audio = AudioClip.Create(id, n, 1, rate, false);
            audio.SetData(samples, 0);
            clips.Add(id, audio);
        }

        public void Sync(Game g)
        {
            float v = g.Save.volume * .1f;
            bool playing = !g.Pause && g.Save.music && (g.Screen == "play" || g.Screen == "tutorial" || g.Screen == "weapon" || g.Screen == "clear" || g.Screen == "bridge");
            theme.volume = v * .43f;
            if (playing && !theme.isPlaying && theme.clip)
                theme.Play();
            if (!playing && theme.isPlaying)
                theme.Pause();
            rain.volume = g.ShotIndex() == 4 ? .02f * v : .15f * v;
            bool ambient = !g.Pause && g.Screen == "opening" && g.Save.sound;
            if (ambient && !rain.isPlaying)
                rain.Play();
            if (!ambient && rain.isPlaying)
                rain.Stop();
            if (g.Save.sound && clips.TryGetValue(g.Cue, out var clip))
                cues.PlayOneShot(clip, v * (g.Cue == "cut" ? Mathf.Min(1, .35f + .045f * g.LastCut) : .45f));
            g.Cue = "";
        }
    }
}
