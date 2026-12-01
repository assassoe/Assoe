import { registerHooks } from 'node:module';

const adapter = new URL('./tar-node-streams.mjs', import.meta.url).href;

// Apply only inside the CLI process. tar/raw remains the unmodified tar 8 API.
registerHooks({
  resolve(specifier, context, nextResolve) {
    return specifier === 'tar'
      ? { url: adapter, shortCircuit: true }
      : nextResolve(specifier, context);
  },
});
