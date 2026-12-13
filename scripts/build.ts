import { existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';

import { $ } from 'bun';

const root = path.resolve(import.meta.dir, '..');
const sourceDir = path.join(root, 'src');
const outDir = path.join(root, 'dist');

const ENTRYPOINTS = [
    'index.ts',
    'gateways/zibal/index.ts',
    'gateways/zarinpal/index.ts',
    'nestjs/index.ts',
];

const EXTENSIONLESS_SPECIFIER =
    /((?:from\s+|import\()['"])(\.\.?(?:\/[^'"]*?)?)(?<!\.js)(['"])/gu;

function withExtension(file: string, specifier: string): string {
    const target = path.resolve(path.dirname(file), specifier);
    return existsSync(`${target}.d.ts`)
        ? `${specifier}.js`
        : `${specifier}/index.js`;
}

async function addDeclarationExtensions(): Promise<void> {
    const glob = new Bun.Glob('**/*.d.ts');

    for await (const name of glob.scan({ cwd: outDir })) {
        const filePath = path.join(outDir, name);
        const source = await Bun.file(filePath).text();
        const rewritten = source.replaceAll(
            EXTENSIONLESS_SPECIFIER,
            (_match, prefix: string, specifier: string, quote: string) =>
                `${prefix}${withExtension(filePath, specifier)}${quote}`,
        );

        if (rewritten !== source) {
            await Bun.write(filePath, rewritten);
        }
    }
}

await rm(outDir, { force: true, recursive: true });

await Bun.build({
    entrypoints: ENTRYPOINTS.map((name) => path.join(sourceDir, name)),
    root: sourceDir,
    outdir: outDir,
    target: 'node',
    format: 'esm',
    packages: 'external',
    splitting: true,
});

await $`tsc -p tsconfig.build.json`.cwd(root);
await addDeclarationExtensions();
