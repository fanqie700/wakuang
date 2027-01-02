using NUnit.Framework;
using Silk;

public class RulesTest
{
    [TestCase(1)]
    [TestCase(2)]
    [TestCase(3)]
    public void Practice(int weapon)
    {
        var game = new Game();
        game.Boot(new Journal());
        game.MenuWeapon = weapon;
        game.MenuStage = 3;
        game.Start(true);
        game.Step(0, 0, false);
        Assert.IsTrue(game.Foes[0].Shield);
        Assert.AreEqual(weapon, game.Weapon);
        Assert.Greater(game.ShotCount, 0);
    }

    [Test]
    public void Opening()
    {
        var game = new Game();
        game.Boot(new Journal());
        game.Start(false);
        for (int i = 0; i < 3000; i++)
            game.Step(0, 0, false);
        Assert.AreEqual("tutorial", game.Screen);
        Assert.AreEqual(1, game.Save.gallery);
    }
}
