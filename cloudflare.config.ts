import { bindings, defineConfig, exports } from 'cf/config';
export default defineConfig({
  worker: {
    name: 'oorderit-showcase',
    entrypoint: './worker.mjs',
    compatibilityDate: '2026-12-13',
    compatibilityFlags: ['nodejs_compat'],
    exports: { DemoStore: exports.durableObject({ storage: 'sqlite' }) },
    env: {
      DEMO_STORE: bindings.durableObject({ worker: 'oorderit-showcase', exportName: 'DemoStore' }),
      DEMO_ACCESS_KEY: bindings.secret(),
    },
  },
});
