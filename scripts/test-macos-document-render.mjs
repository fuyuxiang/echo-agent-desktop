// Smoke-test the executable and font inside the mounted DMG, offline.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

const bundle = realpathSync(process.argv[2]);
const tools = join(bundle, "Contents/MacOS");
const executable = join(tools, process.argv[3] ?? "echoagent");
const font = join(bundle, "Contents/Resources/office/fonts/NotoSansCJKsc-Regular.otf");
execFileSync("/usr/bin/codesign", ["--verify", "--strict", executable]);
const sample = await PDFDocument.create();
sample.registerFontkit(fontkit);
const chinese = await sample.embedFont(readFileSync(font), { subset: true });
sample.addPage([240, 160]).drawText("PRIVATE");
const page = sample.addPage([240, 160]);
page.drawRectangle({ x: 60, y: 40, width: 120, height: 80, color: rgb(0, 0, 0) });
page.drawText("第二页", { x: 72, y: 130, size: 18, font: chinese });

const work = realpathSync(mkdtempSync(join(tmpdir(), "echo-render-check-")));
try {
  writeFileSync(join(work, "input.pdf"), await sample.save(), { mode: 0o400 });
  execFileSync("/usr/bin/sandbox-exec", [
    "-D", "tools=" + executable, "-D", "work=" + work,
    "-D", "binary=" + executable, "-D", "source=" + join(work, "input.pdf"),
    "-f", resolve(import.meta.dirname, "../src-tauri/src/document-render.sb"),
    executable, "--echo-document-pdf", "2",
  ], { cwd: work, env: { HOME: work, TMPDIR: work }, timeout: 25000 });
  assert.equal(readFileSync(join(work, "pages.txt"), "utf8"), "\f\f");
  assert(!existsSync(join(work, "page-1.png")));
  const png = readFileSync(join(work, "page-2.png"));
  assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a");
  assert.equal(png.readUInt32BE(16), 1600);
  assert.equal(png.readUInt32BE(20), 1067);
  console.log("Packaged PDF helper passed the sandboxed page-selection probe.");
} finally {
  rmSync(work, { recursive: true, force: true });
}
