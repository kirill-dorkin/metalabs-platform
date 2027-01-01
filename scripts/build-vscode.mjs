// Собрать расширение VS Code: vscode/ → web/vscode/metalabs.vsix (файл в git, как ZIP практик: на Vercel нет zip).
// .vsix — это zip: [Content_Types].xml, extension.vsixmanifest и папка extension/ с файлами расширения.
// Запуск: node scripts/build-vscode.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'vscode');
const FILES = ['package.json', 'extension.js', 'hints.js', 'zip.js', 'README.md', 'LICENSE.md', 'icon.png', 'media/activity.svg'];
const pkg = JSON.parse(fs.readFileSync(path.join(SRC, 'package.json'), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vsix-'));
fs.mkdirSync(path.join(tmp, 'extension'));
for (const f of FILES) { fs.mkdirSync(path.dirname(path.join(tmp, 'extension', f)), { recursive: true }); fs.copyFileSync(path.join(SRC, f), path.join(tmp, 'extension', f)); }
fs.writeFileSync(path.join(tmp, '[Content_Types].xml'), '<?xml version="1.0" encoding="utf-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension=".json" ContentType="application/json"/><Default Extension=".js" ContentType="application/javascript"/><Default Extension=".md" ContentType="text/markdown"/><Default Extension=".png" ContentType="image/png"/><Default Extension=".svg" ContentType="image/svg+xml"/><Default Extension=".vsixmanifest" ContentType="text/xml"/></Types>');
fs.writeFileSync(path.join(tmp, 'extension.vsixmanifest'), `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="${pkg.name}" Version="${pkg.version}" Publisher="${pkg.publisher}" />
    <DisplayName>${esc(pkg.displayName)}</DisplayName>
    <Description xml:space="preserve">${esc(pkg.description)}</Description>
    <Categories>Education</Categories>
    <GalleryFlags>Public</GalleryFlags>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="${pkg.engines.vscode}" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionDependencies" Value="" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionPack" Value="" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="workspace" />
    </Properties>
  </Metadata>
  <Installation><InstallationTarget Id="Microsoft.VisualStudio.Code" /></Installation>
  <Dependencies />
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="extension/LICENSE.md" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Icons.Default" Path="extension/icon.png" Addressable="true" />
  </Assets>
</PackageManifest>
`);
const out = path.join(ROOT, 'web', 'vscode', 'metalabs.vsix');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.rmSync(out, { force: true });
// -X: без лишних атрибутов файлов — архив одинаковый при одинаковых исходниках
execFileSync('zip', ['-qrX', out, '[Content_Types].xml', 'extension.vsixmanifest', 'extension'], { cwd: tmp });
fs.rmSync(tmp, { recursive: true, force: true });
console.log('✓ web/vscode/metalabs.vsix — версия ' + pkg.version);
