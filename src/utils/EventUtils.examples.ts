// Examples for EventUtils usage
// Import and call runEventExamples() from a small runner to try them.

import { EventBus, waitFor } from './EventUtils';

// Define a typed event map
interface MyEvents {
  hello: { name: string };
  tick: number;
}

export async function runEventExamples(): Promise<void> {
  const bus = new EventBus<MyEvents>();

  console.log('--- Basic on/emit ---');
  const onHello = (p: MyEvents['hello']) => console.log('on hello:', p);
  bus.on('hello', onHello);
  bus.emit('hello', { name: 'Alice' });

  console.log('\n--- once vs on ---');
  bus.once('tick', (n) => console.log('once tick got', n));
  bus.on('tick', (n) => console.log('on tick got', n));
  bus.emit('tick', 1); // triggers both listeners
  bus.emit('tick', 2); // triggers only the persistent one

  console.log('\n--- remove listener ---');
  bus.off('hello', onHello);
  bus.emit('hello', { name: 'Bob' }); // no output — listener removed

  console.log('\n--- waitFor helper with timeout ---');
  const waiter = waitFor<number>(bus as any, 'tick', 1000)
    .then((v) => console.log('waitFor resolved with', v))
    .catch((e) => console.log('waitFor error:', e.message));

  // Simulate async emit
  setTimeout(() => bus.emit('tick', 42), 200);
  await waiter;

  console.log('\nNow demonstrate timeout case (expect error):');
  try {
    await waitFor(bus as any, 'tick', 100); // no emit this time
  } catch (e: any) {
    console.log('Timed out as expected:', e.message);
  }

  console.log('\nDone with EventUtils examples.');
}
