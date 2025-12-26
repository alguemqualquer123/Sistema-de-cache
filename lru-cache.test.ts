import { LRUCache } from './lru-cache.js';

class TestRunner {
  private passed: number = 0;
  private failed: number = 0;
  private tests: Array<{ name: string; fn: () => void | Promise<void> }> = [];

  test(name: string, fn: () => void | Promise<void>): void {
    this.tests.push({ name, fn });
  }

  async run(): Promise<void> {
    console.log('=== Running LRU Cache Tests ===\n');

    for (const test of this.tests) {
      try {
        await test.fn();
        this.passed++;
        console.log(`✓ ${test.name}`);
      } catch (error) {
        this.failed++;
        console.log(`✗ ${test.name}`);
        console.log(`  Error: ${error}`);
      }
    }

    console.log(`\n=== Test Results ===`);
    console.log(`Passed: ${this.passed}`);
    console.log(`Failed: ${this.failed}`);
    console.log(`Total: ${this.tests.length}`);
    
    if (this.failed > 0) {
      process.exit(1);
    }
  }
}

function assertEquals<T>(actual: T, expected: T, message?: string): void {
  if (actual !== expected) {
    throw new Error(message || `Expected ${expected}, got ${actual}`);
  }
}

function assertTrue(value: boolean, message?: string): void {
  if (!value) {
    throw new Error(message || 'Expected true, got false');
  }
}

function assertFalse(value: boolean, message?: string): void {
  if (value) {
    throw new Error(message || 'Expected false, got true');
  }
}

function assertUndefined<T>(value: T, message?: string): void {
  if (value !== undefined) {
    throw new Error(message || `Expected undefined, got ${value}`);
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

const runner = new TestRunner();

runner.test('should create cache with correct size', () => {
  const cache = new LRUCache<string, number>(5);
  assertEquals(cache.size(), 0);
});

runner.test('should set and get values', () => {
  const cache = new LRUCache<string, string>(3);
  cache.set('key1', 'value1');
  cache.set('key2', 'value2');
  
  assertEquals(cache.get('key1'), 'value1');
  assertEquals(cache.get('key2'), 'value2');
  assertEquals(cache.size(), 2);
});

runner.test('should return undefined for non-existent keys', () => {
  const cache = new LRUCache<string, string>(3);
  assertUndefined(cache.get('nonexistent'));
});

runner.test('should check if key exists with has()', () => {
  const cache = new LRUCache<string, string>(3);
  cache.set('key1', 'value1');
  
  assertTrue(cache.has('key1'));
  assertFalse(cache.has('key2'));
});

runner.test('should delete keys', () => {
  const cache = new LRUCache<string, string>(3);
  cache.set('key1', 'value1');
  
  assertTrue(cache.delete('key1'));
  assertFalse(cache.has('key1'));
  assertFalse(cache.delete('key1'));
});

runner.test('should clear all entries', () => {
  const cache = new LRUCache<string, string>(3);
  cache.set('key1', 'value1');
  cache.set('key2', 'value2');
  cache.set('key3', 'value3');
  
  cache.clear();
  assertEquals(cache.size(), 0);
  assertFalse(cache.has('key1'));
});

runner.test('should evict least recently used item when capacity exceeded', () => {
  const cache = new LRUCache<string, string>(3);
  cache.set('key1', 'value1');
  cache.set('key2', 'value2');
  cache.set('key3', 'value3');
  cache.set('key4', 'value4');
  
  assertFalse(cache.has('key1'));
  assertTrue(cache.has('key2'));
  assertTrue(cache.has('key3'));
  assertTrue(cache.has('key4'));
  assertEquals(cache.size(), 3);
});

runner.test('should update LRU order on get()', () => {
  const cache = new LRUCache<string, string>(3);
  cache.set('key1', 'value1');
  cache.set('key2', 'value2');
  cache.set('key3', 'value3');
  
  cache.get('key1');
  
  cache.set('key4', 'value4');
  
  assertTrue(cache.has('key1'));
  assertFalse(cache.has('key2'));
  assertTrue(cache.has('key3'));
  assertTrue(cache.has('key4'));
});

runner.test('should update LRU order on set() existing key', () => {
  const cache = new LRUCache<string, string>(3);
  cache.set('key1', 'value1');
  cache.set('key2', 'value2');
  cache.set('key3', 'value3');
  
  cache.set('key1', 'updated');
  cache.set('key4', 'value4');
  
  assertTrue(cache.has('key1'));
  assertFalse(cache.has('key2'));
  assertEquals(cache.get('key1'), 'updated');
});

runner.test('should handle TTL expiration', async () => {
  const cache = new LRUCache<string, string>(5);
  cache.set('key1', 'value1', 100);
  
  assertTrue(cache.has('key1'));
  assertEquals(cache.get('key1'), 'value1');
  
  await sleep(150);
  
  assertFalse(cache.has('key1'));
  assertUndefined(cache.get('key1'));
});

runner.test('should not expire items without TTL', async () => {
  const cache = new LRUCache<string, string>(5);
  cache.set('key1', 'value1');
  
  await sleep(100);
  
  assertTrue(cache.has('key1'));
  assertEquals(cache.get('key1'), 'value1');
});

runner.test('should handle mixed TTL and non-TTL items', async () => {
  const cache = new LRUCache<string, string>(5);
  cache.set('key1', 'value1');
  cache.set('key2', 'value2', 100);
  cache.set('key3', 'value3');
  
  await sleep(150);
  
  assertTrue(cache.has('key1'));
  assertFalse(cache.has('key2'));
  assertTrue(cache.has('key3'));
});

runner.test('should update TTL on set() existing key', async () => {
  const cache = new LRUCache<string, string>(5);
  cache.set('key1', 'value1', 100);
  
  await sleep(50);
  
  cache.set('key1', 'updated', 200);
  
  await sleep(100);
  
  assertTrue(cache.has('key1'));
  assertEquals(cache.get('key1'), 'updated');
  
  await sleep(150);
  
  assertFalse(cache.has('key1'));
});

runner.test('should clean expired entries automatically', async () => {
  const cache = new LRUCache<string, string>(5);
  cache.set('key1', 'value1', 50);
  cache.set('key2', 'value2', 50);
  cache.set('key3', 'value3');
  
  assertEquals(cache.size(), 3);
  
  await sleep(100);
  
  cache.set('key4', 'value4');
  
  assertEquals(cache.size(), 2);
  assertTrue(cache.has('key3'));
  assertTrue(cache.has('key4'));
});

runner.test('should handle numeric keys', () => {
  const cache = new LRUCache<number, string>(3);
  cache.set(1, 'one');
  cache.set(2, 'two');
  
  assertEquals(cache.get(1), 'one');
  assertEquals(cache.get(2), 'two');
});

runner.test('should handle object values', () => {
  const cache = new LRUCache<string, { id: number; name: string }>(3);
  cache.set('user1', { id: 1, name: 'Alice' });
  cache.set('user2', { id: 2, name: 'Bob' });
  
  const user1 = cache.get('user1');
  assertEquals(user1?.id, 1);
  assertEquals(user1?.name, 'Alice');
});

runner.test('should handle high volume operations', () => {
  const cache = new LRUCache<string, number>(1000);
  
  for (let i = 0; i < 5000; i++) {
    cache.set(`key${i}`, i);
  }
  
  assertEquals(cache.size(), 1000);
  
  for (let i = 4000; i < 5000; i++) {
    assertTrue(cache.has(`key${i}`));
  }
  
  for (let i = 0; i < 3000; i++) {
    assertFalse(cache.has(`key${i}`));
  }
});

runner.test('should maintain LRU order with complex access patterns', () => {
  const cache = new LRUCache<string, string>(5);
  
  cache.set('a', '1');
  cache.set('b', '2');
  cache.set('c', '3');
  cache.set('d', '4');
  cache.set('e', '5');
  
  cache.get('a');
  cache.get('c');
  cache.get('e');
  
  cache.set('f', '6');
  cache.set('g', '7');
  
  assertTrue(cache.has('a'));
  assertFalse(cache.has('b'));
  assertTrue(cache.has('c'));
  assertFalse(cache.has('d'));
  assertTrue(cache.has('e'));
  assertTrue(cache.has('f'));
  assertTrue(cache.has('g'));
});

runner.test('should handle single item cache', () => {
  const cache = new LRUCache<string, string>(1);
  
  cache.set('key1', 'value1');
  assertEquals(cache.get('key1'), 'value1');
  
  cache.set('key2', 'value2');
  assertFalse(cache.has('key1'));
  assertTrue(cache.has('key2'));
});

runner.test('should handle empty cache operations', () => {
  const cache = new LRUCache<string, string>(3);
  
  assertUndefined(cache.get('key'));
  assertFalse(cache.has('key'));
  assertFalse(cache.delete('key'));
  assertEquals(cache.size(), 0);
  
  cache.clear();
  assertEquals(cache.size(), 0);
});

runner.test('should run basic benchmark', () => {
  const cache = new LRUCache<string, string>(1000);
  const results = cache.benchmark(1000);
  
  assertTrue(results.length >= 3);
  assertTrue(results[0].totalOperations === 1000);
  assertTrue(results[0].totalTimeMs > 0);
  assertTrue(results[0].opsPerSecond > 0);
});

runner.test('should run TTL benchmark', () => {
  const cache = new LRUCache<string, string>(1000);
  const result = cache.benchmarkWithTTL(500, 1000);
  
  assertEquals(result.totalOperations, 500);
  assertTrue(result.totalTimeMs > 0);
  assertTrue(result.opsPerSecond > 0);
});

runner.test('should run high load benchmark', () => {
  const cache = new LRUCache<string, string>(5000);
  const result = cache.benchmarkHighLoad(1000, 'random');
  
  assertEquals(result.totalOperations, 2000);
  assertTrue(result.totalTimeMs > 0);
  assertTrue(result.opsPerSecond > 0);
});

runner.test('should maintain O(1) complexity for large caches', () => {
  const cache = new LRUCache<string, number>(10000);
  
  const setStart = performance.now();
  for (let i = 0; i < 10000; i++) {
    cache.set(`key${i}`, i);
  }
  const setEnd = performance.now();
  const avgSetTime = (setEnd - setStart) / 10000;
  
  const getStart = performance.now();
  for (let i = 0; i < 10000; i++) {
    cache.get(`key${i}`);
  }
  const getEnd = performance.now();
  const avgGetTime = (getEnd - getStart) / 10000;
  
  assertTrue(avgSetTime < 1);
  assertTrue(avgGetTime < 0.5);
});

runner.test('should handle concurrent-like operations', () => {
  const cache = new LRUCache<string, string>(100);
  
  for (let i = 0; i < 1000; i++) {
    cache.set(`key${i % 100}`, `value${i}`);
    cache.get(`key${(i - 1) % 100}`);
    if (i % 10 === 0) {
      cache.delete(`key${i % 100}`);
    }
  }
  
  assertTrue(cache.size() <= 100);
});

runner.run();
