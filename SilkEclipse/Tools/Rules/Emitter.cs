// 内测浏览器适配。只转换本项目使用的无继承、无重载 C# 子集，入口与判定共用源码。
using System;
using System.IO;
using System.Linq;
using System.Text;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;

class Emitter : CSharpSyntaxRewriter
{
    SemanticModel model;
    public static void Export()
    {
        var trees = Directory.GetFiles("Assets/Scripts/Core", "*.cs").OrderBy(x => x).Select(path => CSharpSyntaxTree.ParseText(File.ReadAllText(path))).ToArray();
        var compilation = CSharpCompilation.Create("Shared", trees, new[] { MetadataReference.CreateFromFile(typeof(object).Assembly.Location) }, new CSharpCompilationOptions(OutputKind.DynamicallyLinkedLibrary));
        foreach (var error in compilation.GetDiagnostics().Where(d => d.Severity == DiagnosticSeverity.Error))
            throw new Exception(error.ToString());
        var js = new StringBuilder();
        var classes = trees.SelectMany(t => t.GetRoot().DescendantNodes().OfType<ClassDeclarationSyntax>()).GroupBy(c => c.Identifier.Text);
        foreach (var group in classes)
        {
            var members = group.SelectMany(c => c.Members).ToArray();
            var emit = new Emitter();
            js.AppendLine("class " + group.Key + "{constructor(){");
            foreach (var f in members.OfType<FieldDeclarationSyntax>())
            {
                emit.model = compilation.GetSemanticModel(f.SyntaxTree);
                foreach (var v in f.Declaration.Variables)
                {
                    var value = v.Initializer == null ? Default(f.Declaration.Type.ToString()) : emit.Visit(v.Initializer.Value).ToString();
                    js.AppendLine($"this.{v.Identifier}={value};");
                }
            }

            js.AppendLine("}");
            foreach (var m in members.OfType<MethodDeclarationSyntax>())
            {
                emit.model = compilation.GetSemanticModel(m.SyntaxTree);
                js.Append(m.Identifier.Text + "(" + string.Join(",", m.ParameterList.Parameters.Select(p => p.Identifier.Text + (p.Default == null ? "" : "=" + emit.Visit(p.Default.Value)))) + ")");
                js.AppendLine(emit.Visit(m.Body).ToFullString());
            }

            js.AppendLine("}");
        }

        Directory.CreateDirectory("Build");
        File.WriteAllText("Build/game.js", js.ToString());
    }

    static string Default(string t) => t == "bool" ? "false" : t == "int" || t == "double" ? "0" : "null";
    public override SyntaxNode VisitIdentifierName(IdentifierNameSyntax n)
    {
        string name = n.Identifier.Text;
        var symbol = model.GetSymbolInfo(n).Symbol;
        if (n.Parent is MemberAccessExpressionSyntax access && access.Name == n)
            return name == "Length" ? SyntaxFactory.IdentifierName("length").WithTriviaFrom(n) : name == "Substring" ? SyntaxFactory.IdentifierName("substr").WithTriviaFrom(n) : n;
        if (symbol?.ContainingType?.Name == "Math")
            name = "Math." + (name == "PI" ? "PI" : name.ToLowerInvariant());
        else if (symbol is IFieldSymbol || symbol is IMethodSymbol)
            name = "this." + name;
        return SyntaxFactory.IdentifierName(name).WithTriviaFrom(n);
    }

    public override SyntaxNode VisitVariableDeclaration(VariableDeclarationSyntax n) => ((VariableDeclarationSyntax)base.VisitVariableDeclaration(n)).WithType(SyntaxFactory.IdentifierName("let ").WithTriviaFrom(n.Type));
    public override SyntaxNode VisitArrayCreationExpression(ArrayCreationExpressionSyntax n)
    {
        var t = n.Type.ElementType.ToString();
        var code = n.Initializer != null ? "[" + string.Join(",", n.Initializer.Expressions.Select(e => Visit(e).ToString())) + "]" : "new Array(" + Visit(n.Type.RankSpecifiers[0].Sizes[0]) + ").fill(" + Default(t) + ")";
        return SyntaxFactory.IdentifierName(code).WithTriviaFrom(n);
    }

    public override SyntaxNode VisitCastExpression(CastExpressionSyntax n) => SyntaxFactory.IdentifierName("Math.trunc(" + Visit(n.Expression) + ")").WithTriviaFrom(n);
}
