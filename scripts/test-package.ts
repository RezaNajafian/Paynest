import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { $ } from 'bun';

import manifest from '../package.json';

const EXPECTED_OUTPUT = 'zibal:42 zarinpal:ok nest:zibal';
const CONSUMER_DEPENDENCIES = new Set([
    '@types/bun',
    'typescript',
    '@nestjs/common',
    '@nestjs/core',
    'reflect-metadata',
    'rxjs',
]);

const consumerApp: Record<string, string> = {
    'src/main.ts': `import { Injectable, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { createPaynest, toman, type FetchLike } from '${manifest.name}';
import { ZarinpalGateway } from '${manifest.name}/zarinpal';
import { ZibalGateway } from '${manifest.name}/zibal';
import { InjectGateway, PaynestModule } from '${manifest.name}/nestjs';

const fetch: FetchLike = async () => ({
  status: 200,
  text: async () => JSON.stringify({ result: 100, trackId: 42 }),
});

const paynest = createPaynest({
  zibal: new ZibalGateway({ sandbox: true, fetch }),
  zarinpal: new ZarinpalGateway({
    merchantId: '1344b5d4-0048-11e8-94db-005056a205be',
    sandbox: true,
  }),
});

const session = await paynest.get('zibal').request({
  amount: toman(1_000),
  callbackUrl: 'https://shop.example/back',
  description: 'Package test',
});
const callback = paynest.get('zarinpal').parseCallback(
  'Authority=A00000000000000000000000000217885159&Status=OK',
);

@Injectable()
class Checkout {
  constructor(@InjectGateway('zibal') readonly gateway: ZibalGateway) {}
}

@Module({
  imports: [PaynestModule.forRoot({ gateways: { zibal: paynest.get('zibal') } })],
  providers: [Checkout],
})
class AppModule {}

const context = await NestFactory.createApplicationContext(AppModule, { logger: false });
try {
  const nest = context.get(Checkout).gateway.name;
  console.log(\`zibal:\${session.reference} zarinpal:\${callback.reportedSuccess ? 'ok' : 'nok'} nest:\${nest}\`);
} finally {
  await context.close();
}
`,
    'tsconfig.json': JSON.stringify({
        compilerOptions: {
            target: 'ESNext',
            module: 'NodeNext',
            moduleResolution: 'NodeNext',
            types: ['bun'],
            strict: true,
            experimentalDecorators: true,
            emitDecoratorMetadata: true,
            noEmit: true,
            skipLibCheck: false,
        },
        include: ['src'],
    }),
};

const argument = Bun.argv[2];
if (!argument) throw new Error('Pass the packed .tgz file to test');
const tarball = path.resolve(argument);

await verifyContents(tarball);

const cwd = await mkdtemp(path.join(tmpdir(), 'paynest-consumer-'));
try {
    await createConsumer(cwd, tarball);
    await $`bun install --ignore-scripts`.cwd(cwd);
    await $`bun run tsc --noEmit`.cwd(cwd);
    const output = await $`bun src/main.ts`.cwd(cwd).text();
    if (output.trim() !== EXPECTED_OUTPUT) {
        throw new Error(`Unexpected consumer output: ${output}`);
    }
    console.log(
        'Installed entry points, declarations and Nest injection passed.',
    );
} finally {
    await rm(cwd, { recursive: true, force: true });
}

async function verifyContents(file: string): Promise<void> {
    const archive = new Bun.Archive(await Bun.file(file).bytes());
    const listing = [...(await archive.files()).keys()];
    const allowed =
        /^package\/(?:package\.json|README\.md|CHANGELOG\.md|LICENSE|dist\/[\w./-]+\.(?:js|d\.ts))$/u;

    for (const name of listing) {
        if (!allowed.test(name)) {
            throw new Error(`Unexpected packaged file: ${name}`);
        }
    }

    for (const entry of [
        'index',
        'gateways/zibal/index',
        'gateways/zarinpal/index',
        'nestjs/index',
    ]) {
        for (const extension of ['js', 'd.ts']) {
            if (!listing.includes(`package/dist/${entry}.${extension}`)) {
                throw new Error(`Missing packaged file: ${entry}.${extension}`);
            }
        }
    }
}

async function createConsumer(dir: string, packageFile: string): Promise<void> {
    const dependencies = Object.fromEntries(
        Object.entries(manifest.devDependencies).filter(([name]) =>
            CONSUMER_DEPENDENCIES.has(name),
        ),
    );
    const files: Record<string, string | Blob> = {
        ...consumerApp,
        'package.json': JSON.stringify({
            name: 'paynest-consumer-test',
            private: true,
            type: 'module',
            dependencies: {
                ...dependencies,
                [manifest.name]: 'file:./paynest.tgz',
            },
        }),
        'paynest.tgz': Bun.file(packageFile),
    };

    await Promise.all(
        Object.entries(files).map(([name, contents]) =>
            Bun.write(path.join(dir, name), contents),
        ),
    );
}
