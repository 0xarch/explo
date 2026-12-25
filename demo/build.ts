import { copyFileSync, mkdtempSync, rmSync, writeFileSync, readFileSync, watch } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const { build, startDevServer } = process.env.NGWG_CORE
  ? await import(resolve(process.env.NGWG_CORE,"src/index.ts"))
  : await import("ngwg-core");
const rootDir = import.meta.dir;
const pluginScript = join(rootDir, "node_modules/ngwg-cli/lib/ngwg-plugins.fish");
if (process.argv.includes("--dev")) {
  // Keep generated output outside the theme's recursive watch root.
  const preview = mkdtempSync(join(tmpdir(), "explo-preview-"));
  process.on("exit", () => rmSync(preview, { recursive:true, force:true }));
  // Use the same locked plugin checkouts for preview and static builds.
  process.env.NGWG_PLUGIN_DIR ??= join(rootDir, ".ngwg/plugins");
  copyFileSync(join(rootDir, "ngwg.lock"), join(preview, "ngwg.lock"));
  const sync = () => {
    const config = Bun.YAML.parse(readFileSync(join(rootDir, "ngwg.yaml"), "utf8"));
    const absolute = (value: string) => value.startsWith(".") ? resolve(rootDir, value) : value;
    config.source_dir = resolve(rootDir, config.source_dir);
    config.themes.explo = absolute(config.themes.explo);
    for (const plugin of Object.values(config.plugins) as { url?:string }[]) {
      if (plugin.url) plugin.url = absolute(plugin.url);
    }
    writeFileSync(join(preview, "ngwg.yaml"), Bun.YAML.stringify(config));
  };
  sync();
  const server = await startDevServer({ rootDir:preview, port:4610, pluginScript });
  // The template deployer resolves CommonJS helpers through Bun's module cache.
  const lib = resolve(rootDir, "../lib");
  const helpers = watch(lib, (_, name) => {
    if (name?.endsWith(".cjs")) delete require.cache[join(lib, name)];
  });
  const configWatch = watch(rootDir, (_, name) => {
    if (name !== "ngwg.yaml") return;
    try { sync(); } catch (error) { console.error(error); }
  });
  for (const signal of ["SIGINT","SIGTERM"]) process.once(signal, async () => {
    helpers.close();
    configWatch.close();
    await server.stop();
    process.exit(0);
  });
} else {
  await build(rootDir, { pluginScript });
}
