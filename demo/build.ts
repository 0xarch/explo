import { join, resolve } from "node:path";

const { build, startDevServer } = process.env.NGWG_CORE
  ? await import(resolve(process.env.NGWG_CORE,"src/index.ts"))
  : await import("ngwg-core");
const rootDir = import.meta.dir;
const pluginScript = join(rootDir, "node_modules/ngwg-cli/lib/ngwg-plugins.fish");
if (process.argv.includes("--dev")) {
  const server = await startDevServer({ rootDir, port:4610, pluginScript });
  for (const signal of ["SIGINT","SIGTERM"]) process.once(signal, async () => {
    await server.stop();
    process.exit(0);
  });
} else {
  await build(rootDir, { pluginScript });
}
