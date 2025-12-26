class LRUNode<K, V> {
  key: K;
  value: V;
  expiry: number | null;
  prev: LRUNode<K, V> | null;
  next: LRUNode<K, V> | null;

  constructor(key: K, value: V, expiry: number | null = null) {
    this.key = key;
    this.value = value;
    this.expiry = expiry;
    this.prev = null;
    this.next = null;
  }
}

export interface BenchmarkResult {
  operation: string;
  totalOperations: number;
  totalTimeMs: number;
  avgTimeMs: number;
  opsPerSecond: number;
}

export class LRUCache<K, V> {
  private maxSize: number;
  private cache: Map<K, LRUNode<K, V>>;
  private head: LRUNode<K, V> | null;
  private tail: LRUNode<K, V> | null;

  constructor(maxSize: number) {
    this.maxSize = maxSize;
    this.cache = new Map();
    this.head = null;
    this.tail = null;
  }

  private isExpired(node: LRUNode<K, V>): boolean {
    return node.expiry !== null && Date.now() > node.expiry;
  }

  private removeNode(node: LRUNode<K, V>): void {
    if (node.prev) {
      node.prev.next = node.next;
    } else {
      this.head = node.next;
    }

    if (node.next) {
      node.next.prev = node.prev;
    } else {
      this.tail = node.prev;
    }
  }

  private addToFront(node: LRUNode<K, V>): void {
    node.next = this.head;
    node.prev = null;

    if (this.head) {
      this.head.prev = node;
    }

    this.head = node;

    if (!this.tail) {
      this.tail = node;
    }
  }

  private moveToFront(node: LRUNode<K, V>): void {
    this.removeNode(node);
    this.addToFront(node);
  }

  private evict(): void {
    if (!this.tail) return;

    this.cache.delete(this.tail.key);
    
    if (this.tail.prev) {
      this.tail.prev.next = null;
      this.tail = this.tail.prev;
    } else {
      this.head = null;
      this.tail = null;
    }
  }

  private cleanExpired(): void {
    const now = Date.now();
    const keysToDelete: K[] = [];

    for (const [key, node] of this.cache.entries()) {
      if (node.expiry !== null && now > node.expiry) {
        keysToDelete.push(key);
      }
    }

    for (const key of keysToDelete) {
      this.delete(key);
    }
  }

  set(key: K, value: V, ttlMs?: number): void {
    this.cleanExpired();

    const expiry = ttlMs ? Date.now() + ttlMs : null;

    if (this.cache.has(key)) {
      const node = this.cache.get(key)!;
      node.value = value;
      node.expiry = expiry;
      this.moveToFront(node);
      return;
    }

    const newNode = new LRUNode(key, value, expiry);
    this.cache.set(key, newNode);
    this.addToFront(newNode);

    if (this.cache.size > this.maxSize) {
      this.evict();
    }
  }

  get(key: K): V | undefined {
    this.cleanExpired();

    const node = this.cache.get(key);
    
    if (!node) {
      return undefined;
    }

    if (this.isExpired(node)) {
      this.delete(key);
      return undefined;
    }

    this.moveToFront(node);
    return node.value;
  }

  has(key: K): boolean {
    this.cleanExpired();

    const node = this.cache.get(key);
    
    if (!node) {
      return false;
    }

    if (this.isExpired(node)) {
      this.delete(key);
      return false;
    }

    return true;
  }

  delete(key: K): boolean {
    const node = this.cache.get(key);
    
    if (!node) {
      return false;
    }

    this.removeNode(node);
    this.cache.delete(key);
    return true;
  }

  clear(): void {
    this.cache.clear();
    this.head = null;
    this.tail = null;
  }

  size(): number {
    this.cleanExpired();
    return this.cache.size;
  }

  benchmark(operationsCount: number): BenchmarkResult[] {
    const results: BenchmarkResult[] = [];
    
    const setBenchmark = () => {
      const start = performance.now();
      
      for (let i = 0; i < operationsCount; i++) {
        this.set(`key${i}` as K, `value${i}` as V);
      }
      
      const end = performance.now();
      const totalTime = end - start;
      
      return {
        operation: 'set',
        totalOperations: operationsCount,
        totalTimeMs: totalTime,
        avgTimeMs: totalTime / operationsCount,
        opsPerSecond: (operationsCount / totalTime) * 1000
      };
    };

    const getBenchmark = () => {
      const keysToTest = Math.min(operationsCount, this.cache.size);
      const start = performance.now();
      
      for (let i = 0; i < keysToTest; i++) {
        this.get(`key${i}` as K);
      }
      
      const end = performance.now();
      const totalTime = end - start;
      
      return {
        operation: 'get',
        totalOperations: keysToTest,
        totalTimeMs: totalTime,
        avgTimeMs: totalTime / keysToTest,
        opsPerSecond: (keysToTest / totalTime) * 1000
      };
    };

    results.push(setBenchmark());
    results.push(getBenchmark());

    const mixedBenchmark = () => {
      const start = performance.now();
      
      for (let i = 0; i < operationsCount; i++) {
        if (i % 2 === 0) {
          this.set(`mixed${i}` as K, `value${i}` as V);
        } else {
          this.get(`mixed${i - 1}` as K);
        }
      }
      
      const end = performance.now();
      const totalTime = end - start;
      
      return {
        operation: 'mixed (50% set, 50% get)',
        totalOperations: operationsCount,
        totalTimeMs: totalTime,
        avgTimeMs: totalTime / operationsCount,
        opsPerSecond: (operationsCount / totalTime) * 1000
      };
    };

    results.push(mixedBenchmark());

    return results;
  }

  benchmarkWithTTL(operationsCount: number, ttlMs: number): BenchmarkResult {
    const start = performance.now();
    
    for (let i = 0; i < operationsCount; i++) {
      this.set(`ttl${i}` as K, `value${i}` as V, ttlMs);
    }
    
    const end = performance.now();
    const totalTime = end - start;
    
    return {
      operation: `set with TTL (${ttlMs}ms)`,
      totalOperations: operationsCount,
      totalTimeMs: totalTime,
      avgTimeMs: totalTime / operationsCount,
      opsPerSecond: (operationsCount / totalTime) * 1000
    };
  }

  benchmarkHighLoad(totalKeys: number, accessPattern: 'sequential' | 'random' | 'hotspot'): BenchmarkResult {
    this.clear();
    
    for (let i = 0; i < totalKeys; i++) {
      this.set(`load${i}` as K, `value${i}` as V);
    }

    const operationsCount = totalKeys * 2;
    const start = performance.now();

    for (let i = 0; i < operationsCount; i++) {
      let keyIndex: number;
      
      if (accessPattern === 'sequential') {
        keyIndex = i % totalKeys;
      } else if (accessPattern === 'random') {
        keyIndex = Math.floor(Math.random() * totalKeys);
      } else {
        keyIndex = Math.random() < 0.8 ? Math.floor(Math.random() * (totalKeys * 0.2)) : Math.floor(Math.random() * totalKeys);
      }

      this.get(`load${keyIndex}` as K);
    }

    const end = performance.now();
    const totalTime = end - start;

    return {
      operation: `high load (${accessPattern})`,
      totalOperations: operationsCount,
      totalTimeMs: totalTime,
      avgTimeMs: totalTime / operationsCount,
      opsPerSecond: (operationsCount / totalTime) * 1000
    };
  }
}

export { LRUNode };

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  console.log('=== LRU Cache Benchmark ===\n');
  
  const cache = new LRUCache<string, string>(1000);
  
  console.log('Basic Operations Benchmark (10,000 operations):');
  const basicResults = cache.benchmark(10000);
  basicResults.forEach(result => {
    console.log(`${result.operation}:`);
    console.log(`  Total: ${result.totalTimeMs.toFixed(2)}ms`);
    console.log(`  Average: ${result.avgTimeMs.toFixed(6)}ms`);
    console.log(`  Ops/sec: ${result.opsPerSecond.toFixed(0)}`);
    console.log('');
  });

  const ttlResult = cache.benchmarkWithTTL(5000, 1000);
  console.log(`${ttlResult.operation}:`);
  console.log(`  Total: ${ttlResult.totalTimeMs.toFixed(2)}ms`);
  console.log(`  Average: ${ttlResult.avgTimeMs.toFixed(6)}ms`);
  console.log(`  Ops/sec: ${ttlResult.opsPerSecond.toFixed(0)}`);
  console.log('');

  console.log('High Load Scenarios (100,000 operations):');
  const patterns: Array<'sequential' | 'random' | 'hotspot'> = ['sequential', 'random', 'hotspot'];
  
  patterns.forEach(pattern => {
    const result = cache.benchmarkHighLoad(50000, pattern);
    console.log(`${result.operation}:`);
    console.log(`  Total: ${result.totalTimeMs.toFixed(2)}ms`);
    console.log(`  Average: ${result.avgTimeMs.toFixed(6)}ms`);
    console.log(`  Ops/sec: ${result.opsPerSecond.toFixed(0)}`);
    console.log('');
  });

  console.log('Testing TTL Expiration:');
  const testCache = new LRUCache<string, string>(10);
  testCache.set('expire1', 'value1', 100);
  console.log(`Has 'expire1' immediately: ${testCache.has('expire1')}`);
  
  setTimeout(() => {
    console.log(`Has 'expire1' after 150ms: ${testCache.has('expire1')}`);
  }, 150);
}
