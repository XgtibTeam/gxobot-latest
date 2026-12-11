/**
 * Plugin loader + hot-reload.
 */
import fs from 'fs-extra';
import path from 'path';
import { pathToFileURL } from 'url';
import chalk from 'chalk';

const PLUGINS_DIR = path.join(process.cwd(), 'plugins');

export const plugins = new Map();
export const pluginList = [];

function walk(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const file of fs.readdirSync(dir)) {
    const full = path.join(dir, file);
    if (fs.statSync(full).isDirectory()) results.push(...walk(full));
    else if (file.endsWith('.js')) results.push(full);
  }
  return results;
}

export async function loadPlugins() {
  plugins.clear();
  pluginList.length = 0;

  const files = walk(PLUGINS_DIR);
  for (const file of files) {
    try {
      const href = pathToFileURL(file).href + `?t=${Date.now()}`;
      const mod = await import(href);
      const plugin = mod.default;
      if (!plugin || !plugin.command || typeof plugin.run !== 'function') {
        console.warn(chalk.yellow(`[loader] skip (invalid export): ${file}`));
        continue;
      }

      plugin.file = file;
      plugin.category = plugin.category || 'lainnya';
      plugin.help = plugin.help || [];
      plugin.premium = !!plugin.premium;
      plugin.limit = plugin.limit !== false;
      plugin.owner = !!plugin.owner;
      plugin.group = !!plugin.group;
      plugin.private = !!plugin.private;
      plugin.cooldown = plugin.cooldown ?? null;

      const cmds = Array.isArray(plugin.command) ? plugin.command : [plugin.command];
      for (const cmd of cmds) {
        plugins.set(cmd.toLowerCase(), plugin);
      }
      pluginList.push(plugin);
    } catch (e) {
      console.error(chalk.red(`[loader] gagal load ${file}:`), e.message);
    }
  }
  console.log(chalk.green(`[loader] ${pluginList.length} plugin, ${plugins.size} command siap`));
}

export async function reloadPlugins() {
  await loadPlugins();
}
