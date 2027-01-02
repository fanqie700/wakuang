using System;
using System.IO;
using Silk;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;

public class SilkImport : AssetPostprocessor
{
    void OnPreprocessAsset()
    {
        if (assetPath == "Assets/Resources/Silk.otf" && assetImporter is TrueTypeFontImporter font)
        {
            font.fontTextureCase = FontTextureCase.Dynamic;
            font.includeFontData = true;
        }
    }

    void OnPreprocessTexture()
    {
        if (!assetPath.StartsWith("Assets/Resources/Art/", StringComparison.Ordinal))
            return;
        var importer = (TextureImporter)assetImporter;
        importer.textureType = TextureImporterType.Default;
        importer.mipmapEnabled = false;
        importer.isReadable = assetPath.EndsWith("/Battle.png", StringComparison.Ordinal);
        importer.alphaIsTransparency = true;
        importer.npotScale = TextureImporterNPOTScale.None;
        importer.wrapMode = TextureWrapMode.Clamp;
        importer.maxTextureSize = 2048;
        importer.textureCompression = importer.isReadable ? TextureImporterCompression.Uncompressed : TextureImporterCompression.Compressed;
    }
}

public static class SilkBuild
{
    const string Boot = "Assets/Scenes/Boot.unity";
    [MenuItem("Silk/检查资源与入口")]
    public static void Prepare()
    {
        var scene = AssetDatabase.LoadAssetAtPath<SceneAsset>(Boot);
        if (!scene)
            throw new BuildFailedException("入口场景丢失 " + Boot);
        foreach (string key in new[]
        {
            "Title",
            "Promise",
            "RainLane",
            "Battle",
            "Opening_2x3",
            "Defeat_1x2"
        }

        )
        {
            string path = "Assets/Resources/Art/" + key + ".png";
            var texture = AssetDatabase.LoadAssetAtPath<Texture2D>(path);
            if (!texture)
                throw new BuildFailedException("丢失 " + path);
            if (key == "Battle" && (!texture.isReadable || texture.width != 1254))
            {
                AssetDatabase.ImportAsset(path, ImportAssetOptions.ForceUpdate);
                if (!texture.isReadable || texture.width != 1254)
                    throw new BuildFailedException("无法切分图集 " + path);
            }
        }

        if (!Resources.Load<Font>("Silk") || !Resources.Load<TextAsset>("Parts") || !Resources.Load<AudioClip>("Audio/Moon"))
            throw new BuildFailedException("请核对字体、图集分片与音乐的导入结果");
        EditorBuildSettings.scenes = new[]
        {
            new EditorBuildSettingsScene(Boot, true)
        };
        EditorSettings.defaultBehaviorMode = EditorBehaviorMode.Mode2D;
        EditorSceneManager.playModeStartScene = scene;
        Debug.Log("裁月资源与场景检查通过");
    }

    [MenuItem("Silk/构建 Web")]
    public static void Web()
    {
        PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
        Build(BuildTarget.WebGL, "Build/Web");
    }

    [MenuItem("Silk/构建 Mac")]
    public static void Mac()
    {
        Build(BuildTarget.StandaloneOSX, "Build/Mac/SilkEclipse.app");
    }

    static void Build(BuildTarget target, string path)
    {
        Prepare();
        if (!BuildPipeline.IsBuildTargetSupported(BuildPipeline.GetBuildTargetGroup(target), target))
            throw new BuildFailedException("当前 Editor 缺少构建模块 " + target);
        Directory.CreateDirectory(Path.GetDirectoryName(path));
        var report = BuildPipeline.BuildPlayer(new[] { Boot }, path, target, BuildOptions.StrictMode);
        if (report.summary.result != BuildResult.Succeeded)
            throw new BuildFailedException("构建失败 " + report.summary.result);
        Debug.Log("构建完成 " + report.summary.outputPath);
    }
}
