import * as esbuild from 'esbuild';

const watch = process.argv.includes('--watch');

const targets = [
  {
    entryPoints: ['src/extension.ts'],
    outfile: 'dist/extension.js',
    platform: 'node',
    format: 'cjs',
    external: ['vscode'],
  },
  {
    entryPoints: ['src/hook/claudeHook.ts'],
    outfile: 'dist/clutch-claude-hook.js',
    platform: 'node',
    format: 'cjs',
  },
  {
    entryPoints: [
      'src/ui/webview/panel.ts',
      'src/ui/webview/setup.ts',
      'src/ui/webview/panel.css',
    ],
    outdir: 'dist/webview',
    platform: 'browser',
    format: 'iife',
    loader: { '.ttf': 'file' },
    assetNames: '[name]',
  },
];

const contexts = await Promise.all(
  targets.map((target) =>
    esbuild.context({
      ...target,
      bundle: true,
      sourcemap: true,
      logLevel: 'info',
    }),
  ),
);

if (watch) {
  await Promise.all(contexts.map((context) => context.watch()));
} else {
  await Promise.all(contexts.map((context) => context.rebuild()));
  await Promise.all(contexts.map((context) => context.dispose()));
}
