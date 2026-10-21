// Optional verification tooling; normal builds need neither Lighthouse nor
// processor affinity settings. Keep reference and unrestricted runs separate.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const [label = 'reference', baseURL = 'http://127.0.0.1:4173'] = process.argv.slice(2);
if (!/^[\w-]+$/.test(label)) throw new Error('Use a simple report label.');
const cli = process.env.LIGHTHOUSE_CLI_PATH;
if (!cli) throw new Error('Set LIGHTHOUSE_CLI_PATH to the installed Lighthouse CLI.');
const affinity = process.env.BROWSER_CPU_AFFINITY;
if (affinity && (process.platform !== 'win32' || !/^\d+$/.test(affinity) || BigInt(affinity) < 1n || BigInt(affinity) > 9223372036854775807n)) throw new Error('Affinity requires Windows and a positive processor mask.');
const presets = process.env.LIGHTHOUSE_PRESET ? [process.env.LIGHTHOUSE_PRESET] : ['mobile', 'desktop'];
if (presets.some(value => !['mobile', 'desktop'].includes(value))) throw new Error('Use mobile or desktop.');
const run = promisify(execFile);
const require = createRequire(cli);
const launcher = await import(pathToFileURL(require.resolve('chrome-launcher')).href);
await mkdir('../artifacts/startup-accessibility', { recursive: true });

for (const preset of presets) for (let sample = 1; sample <= 3; sample++) {
  const chrome = await launcher.launch({ chromePath: process.env.CHROME_PATH, chromeFlags: ['--headless', '--disable-gpu'], startingUrl: 'about:blank' });
  try {
    let processes;
    if (affinity) {
      // Only this fresh Chrome process and its descendants are eligible. The
      // creation-time check also excludes old processes with a reused parent ID.
      const result = await run('powershell.exe', ['-NoProfile', '-Command', `$benchRootPid=${chrome.pid}; $benchRoot=Get-CimInstance Win32_Process -Filter "ProcessId=$benchRootPid"; $benchTree=@($benchRootPid); $benchAll=Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CreationDate -ge $benchRoot.CreationDate }; do { $benchAdded=@($benchAll | Where-Object { $_.ParentProcessId -in $benchTree -and $_.ProcessId -notin $benchTree } | ForEach-Object ProcessId); $benchTree+=$benchAdded } while($benchAdded.Count); $benchTree | ForEach-Object { $benchProc=Get-Process -Id $_; $benchProc.ProcessorAffinity=[IntPtr]${affinity}; [PSCustomObject]@{id=$benchProc.Id;affinity=$benchProc.ProcessorAffinity.ToInt64()} } | ConvertTo-Json -Compress`]);
      processes = JSON.parse(result.stdout);
    }
    const output = `../artifacts/startup-accessibility/${label}-${preset}-${sample}.json`;
    const args = [cli, `${baseURL}/en/`, `--port=${chrome.port}`, '--throttling-method=devtools', '--throttling.cpuSlowdownMultiplier=4', '--only-categories=performance', '--output=json', '--quiet', `--output-path=${output}`];
    if (preset === 'desktop') args.push('--preset=desktop');
    await run(process.execPath, args, { maxBuffer: 1024 * 1024 });
    const report = JSON.parse(await readFile(output, 'utf8'));
    await writeFile(output.replace('.json', '-conditions.json'), JSON.stringify({ affinity: affinity ?? null, processes, cpuSlowdown: 4, gpuDisabled: true }, null, 2));
    const error = report.audits['total-blocking-time'].errorMessage;
    console.log(JSON.stringify({ preset, sample, tbt: report.audits['total-blocking-time'].numericValue, lcp: report.audits['largest-contentful-paint'].numericValue, cls: report.audits['cumulative-layout-shift'].numericValue, error }));
    if (error) throw new Error(error);
  } finally { await chrome.kill(); }
}
