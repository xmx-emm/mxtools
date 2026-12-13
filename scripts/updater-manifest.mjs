import {readFile, writeFile, copyFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const installerName = version => `MxTools_${version}_x64_setup.exe`;
export const portableName = version => `MxTools_${version}_x64_portable.exe`;

// The in-app update card shows the "本次更新" list of the release notes:
// one "- 【tag】text" line per entry, kept short.
export function releaseSummary(markdown) {
  const lines = [];
  let inSection = false;
  for (const raw of String(markdown).split(/\r?\n/)) {
    if (/^##\s/.test(raw)) {
      if (inSection) break;
      inSection = /^##\s*本次更新\s*$/.test(raw);
      continue;
    }
    const line = raw.match(/^\s*-\s+(【[^】]+】.+)$/);
    if (inSection && line) lines.push(`- ${line[1].trim()}`);
  }
  return lines.join('\n');
}

export async function releaseNotesFor(root, version) {
  try {
    return releaseSummary(await readFile(path.join(root, 'docs/releases', `${version}.md`), 'utf8'));
  } catch {
    return '';
  }
}

export function makeUpdaterManifest(version, signature, notes = '', portableSignature) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('A stable semantic version is required');
  if (!signature.trim() || !/^[A-Za-z0-9+/=\s]+$/.test(signature)) throw new Error('Missing updater signature');
  const manifest = {
    version, notes, pub_date: new Date().toISOString(),
    platforms: {'windows-x86_64': {
      signature: signature.trim(),
      url: `https://github.com/xmx-emm/mxtools/releases/download/v${version}/${installerName(version)}`,
    }},
  };
  if (portableSignature !== undefined) {
    if (!portableSignature.trim() || !/^[A-Za-z0-9+/=\s]+$/.test(portableSignature)) throw new Error('Missing portable signature');
    manifest.platforms['windows-x86_64-portable'] = {
      signature: portableSignature.trim(),
      url: `https://github.com/xmx-emm/mxtools/releases/download/v${version}/${portableName(version)}`,
    };
  }
  return manifest;
}

export async function prepareUpdaterArtifacts(root = process.cwd()) {
  const config = JSON.parse(await readFile(path.join(root, 'src-tauri/tauri.conf.json'), 'utf8'));
  const name = installerName(config.version);
  const source = path.join(root, 'src-tauri/target/release/bundle/nsis', `${config.productName}_${config.version}_x64-setup.exe`);
  const signature = await readFile(source + '.sig', 'utf8');
  const portable = path.join(root, 'src-tauri/target/release/bundle/nsis', `${config.productName}_${config.version}_x64-portable.exe`);
  const portableSignature = await readFile(portable + '.sig', 'utf8');
  const output = path.join(root, 'src-tauri/target/release', config.version, 'updater');
  await mkdir(output, {recursive: true});
  await copyFile(source, path.join(output, name));
  await copyFile(source + '.sig', path.join(output, name + '.sig'));
  await copyFile(portable + '.sig', path.join(output, portableName(config.version) + '.sig'));
  await writeFile(path.join(output, 'latest.json'), JSON.stringify(
    makeUpdaterManifest(config.version, signature,
      process.env.MXTOOLS_UPDATE_NOTES || await releaseNotesFor(root, config.version), portableSignature), null, 2));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await prepareUpdaterArtifacts();
}
