using System.Collections;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEngine.TestTools;
using Silk;

public class SceneTest
{
    [UnityTest]
    public IEnumerator BootAndPause()
    {
        yield return SceneManager.LoadSceneAsync("Boot");
        yield return null;
        var host = Object.FindFirstObjectByType<SilkHost>();
        Assert.IsNotNull(host);
        var game = host.Session;
        Assert.AreEqual("home", game.Screen);
        game.Start(true);
        yield return null;
        game.Suspend();
        int before = game.World;
        yield return null;
        Assert.AreEqual(before, game.World);
        Assert.IsNotNull(Resources.Load<Font>("Silk"));
        Assert.IsNotNull(Resources.Load<AudioClip>("Audio/Moon"));
        game.Key("home");
    }
}
