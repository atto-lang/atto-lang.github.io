import { createActorHost } from '../src/actor-host.js';
import { actorNames, guestImports, usesStateLeases } from '../src/guest.js';
import { createStateRuntime } from '../src/state-runtime.js';
import { createOresVM, taskGuestAbi } from '../src/ores-vm.js';
import { createVirtualClock } from '../src/ores-reactor.js';

/** Run a guest the way the playground does, with a virtual clock for tasks. */
export async function executeProgram(bytes) {
  const module = await WebAssembly.compile(bytes);
  const output = { text: '', truncated: false };
  const state = usesStateLeases(module) ? createStateRuntime() : null;
  const names = actorNames(module);
  const actors = names.length ? createActorHost({ module, names, out: output }) : null;
  try {
    const { imports, bind } = guestImports(module, output, actors, null, { state });
    const instance = await WebAssembly.instantiate(module, imports);
    bind(instance);
    const value = taskGuestAbi(module)
      ? (await createOresVM({ instance, clock: createVirtualClock() }).run()).value
      : instance.exports.main();
    state?.complete();
    const fault = await actors?.drain();
    if (fault) throw new Error(fault);
    if (output.truncated) throw new Error('program output was truncated');
    return { return: String(value), stdout: output.text };
  } finally {
    actors?.close();
  }
}
