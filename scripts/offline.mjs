import { build } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";

// 单独编译自执行脚本。禁止输出额外依赖，避免 file 协议下的模块跨域请求。
const out = await build({
  configFile: false,
  publicDir: false,
  build: {
    write: false,
    target: "es2018",
    assetsInlineLimit: Infinity,
    rollupOptions: {
      input: "src/main.ts",
      output: { format: "iife", inlineDynamicImports: true },
    },
  },
});
if (
  Array.isArray(out) ||
  out.output.length !== 1 ||
  out.output[0].type !== "chunk"
)
  throw Error("离线版出现非内联资源");
const code = out.output[0].code.replace(/<\/script/gi, "<\\/script");
if (!code.includes("data:image/png;base64,"))
  throw Error("离线版未内联首页背景");
const template = await readFile("index.html", "utf8");
const entry = '<script type="module" src="./src/main.ts"></script>';
if (!template.includes(entry)) throw Error("找不到入口");
await mkdir("release", { recursive: true });
await writeFile(
  "release/wakuang-mvp.html",
  template.replace(entry, () => `<script>${code}</script>`),
);
