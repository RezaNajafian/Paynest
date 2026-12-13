import { defineConfig, type OxlintConfig } from 'oxlint';

export default defineConfig({
    options: {
        typeAware: true,
        reportUnusedDisableDirectives: 'error',
    },
    plugins: ['typescript', 'unicorn', 'oxc', 'import', 'promise'],
    categories: {
        correctness: 'error',
        suspicious: 'error',
        perf: 'error',
    },
    env: {
        builtin: true,
    },
    rules: {
        // Retries run one attempt at a time by design.
        'no-await-in-loop': 'off',
        // Nest modules are empty classes carrying a @Module decorator.
        'typescript/no-extraneous-class': [
            'error',
            { allowWithDecorator: true },
        ],
    },
    ignorePatterns: ['dist/**'],
} satisfies OxlintConfig);
