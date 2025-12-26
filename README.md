# Sistema de Cache LRU (Least Recently Used)

Implementação completa de um cache LRU do zero em TypeScript, sem dependências de produção, otimizado para ambientes de alta carga com complexidade O(1) garantida.

## 🚀 Características

### Funcionalidades Core
- **Política LRU Real**: Evicção automática dos itens menos recentemente usados
- **Complexidade O(1)**: Todas as operações (get, set, has, delete) executam em tempo constante
- **TTL por Item**: Suporte a Time-To-Live individual com expiração automática
- **Tipagem Genérica**: Suporte completo a tipos TypeScript para keys e values
- **Zero Dependências**: Sem bibliotecas externas em produção
- **Benchmarks Integrados**: Sistema interno de medição de performance

### Operações Suportadas
- `set(key, value, ttl?)`: Adiciona ou atualiza item (com TTL opcional)
- `get(key)`: Recupera valor e atualiza ordem LRU
- `has(key)`: Verifica existência do item
- `delete(key)`: Remove item específico
- `clear()`: Remove todos os itens
- `size()`: Retorna quantidade de itens ativos

### Benchmarks Integrados
- **Benchmark Básico**: Operações set, get e mistas
- **Benchmark com TTL**: Testa performance com expiração
- **Benchmark de Alta Carga**: Simula cenários reais com diferentes padrões de acesso
  - Sequential: Acesso sequencial às chaves
  - Random: Acesso aleatório
  - Hotspot: 80% dos acessos em 20% das chaves (simula cache quente)

## 📦 Instalação

### Instalação Local
```bash
npm install
```
💻 Uso Básico

```typescript
import { LRUCache } from './lru-cache.js
  "@types/node": "^25.0.3",
  "typescript": "^5.9.3",
  "tsx": "^4.21.0",
  "ts-node": "^10.9.2"
}
```

### Uso como Módulo
```bash
# Clone ou copie o arquivo lru-cache.ts para seu projeto
# Importe diretamente:
import { LRUCache } from './lru-cache.js';
```

## Uso Básico

```typescript
import { LRUCache } from './lru-cache';

const cache = new LRUCache<string, string>(100);

cache.set('user:1', 'Alice');
cache.set('user:2', 'Bob');

console.log(cache.get('user:1')); // 'Alice'
console.log(cache.has('user:2')); // true

cache.delete('user:1');
console.log(cache.get('user:1')); // undefined
```

## Uso com TTL

```typescript
const cache = new LRUCache<string, string>(100);

cache.set('session:abc', 'data', 5000);

setTimeout(() => {
  console.log(cache.get('session:abc')); // undefined (expirou)
}, 6000);
```

## Uso com Tipos Complexos

```typescript
interface User {
  id: number;
  name: string;
  email: string;
}

const userCache = new LRUCache<number, User>(1000);

userCache.set(1, {
  id: 1,
  name: 'Alice',
  email: 'alice@example.com'
});

const user = userCache.get(1);
console.log(user?.name); // 'Alice'
```

## 🔧 Scripts Disponíveis

```bash
npm run build       # Compila TypeScript para JavaScript (dist/)
npm run benchmark   # Executa benchmarks de performance
npm test           # Executa suite completa de testes
```

## 📊 Executando Benchmarks

### Método 1: Usando npm scripts (recomendado)
```bash
npm run benchmark
```

**Saída esperada:**
```
=== LRU Cache Benchmark ===

Basic Operations Benchmark (10,000 operations):
set:
  Total: 15.42ms
  Average: 0.001542ms
  Ops/sec: 648394

get:
  Total: 8.67ms
  Average: 0.000867ms
  Ops/sec: 1153402
...
```

### Método 2: Execução Direta
```bash
npx✅ Executando Testes

```bash
npm test
```

**Saída esperada:**
```
=== Running LRU Cache Tests ===

✓ should create cache with correct size
✓ should set and get values
✓ should evict least recently used item when capacity exceeded
✓ should handle TTL expiration
...

=== Test Results ===
Passed: 25
Failed: 0
Total: 25
```
🏗️ 
### Execução Direta
```bash
npx tsx lru-cache.test.ts
```

### Cobertura de Testes```typescript
const cache = new LRUCache<string, string>(1000);

const results = cache.benchmark(10000);
results.forEach(result => {
  console.log(`${result.operation}: ${result.opsPerSecond.toFixed(0)} ops/sec`);
});

const ttlResult = cache.benchmarkWithTTL(5000, 1000);
console.log(`TTL Ops/sec: ${ttlResult.opsPerSecond.toFixed(0)}`);

const highLoadResult = cache.benchmarkHighLoad(50000, 'hotspot');
console.log(`High Load: ${highLoadResult.opsPerSecond.toFixed(0)} ops/sec`);
```

## Executando Testes

```bash
npm test
```

Ou diretamente:
```bash
npx tsx lru-cache.test.ts
```

Os testes cobrem:
- Operações básicas (set, get, has, delete, clear)
- Evicção LRU correta
- Expiração por TTL
- Limpeza automática de itens expirados
- A⚡ Performance Esperada

### Operações por Segundo (benchmark interno)
- **Set**: 500k - 2M ops/sec
- **Get**: 800k - 3M ops/sec
- **Mixed**: 400k - 1.5M ops/sec
- **High Load (50k keys)**: 300k - 1M ops/sec

### Complexidade Computacional
| Operação | Complexidade | Estrutura |
|----------|-------------|-----------|
| `get()`  | O(1) | Map + List |
| `set()`  | O(1) | Map + List |
| `has()`  | O(1) | Map |
| `delete()` | O(1) | Map + List |
| `clear()` | O(1) | Reset |

*Valores variam conforme hardware e versão do Node.js*

## 📋**Doubly Linked List**: Mantém ordem LRU com inserção/remoção O(1)

### Nodo da Lista
```typescript
class LRUNode<K, V> {
  key: K;
  value: V;
  expiry: number | null;  // Timestamp de expiração
  prev: LRUNode<K, V> | null;
  next: LRUNode<K, V> | null;
}
```

### Fluxo de Operações

#### Set Operation
1. Limpa itens expirados (lazy cleanup)
2. Se chave existe: atualiza valor e move para frente
3. Se chave nova: cria nodo e adiciona na frente
4. Se capacidade excedida: evicta último item (LRU)

#### Get Operation
1. Limpa itens expirados
2. Busca nodo no Map (O(1))
3. Verifica expiração
4. Move nodo para frente da lista (mais recente)
5. Retorna valor

### Gerenciamento de Memória
- Limpeza preguiçosa (lazy): Remove expirados durante operações
- Evicção automática ao atingir capacidade máxima
- Remoção completa de referências para permitir garbage collection

## Performance Esperada

### Operações por Segundo (aprox.)
- **Set**: 500k - 2M ops/sec
- **Get**: 800k - 3M ops/sec
- **Mixed**: 400k - 1.5M ops/sec

*Valores variam conforme hardware e Node.js version*

## Casos de Uso

### Cache de API
```typescript
const apiCache = new LRUCache<string, any>(500);

async function fetchUser(id: string) {
  const cached = apiCache.get(id);
  if (cached) return cached;
  
  const user = await api.getUser(id);
  apiCache.set(id, user, 60000); // 1 minuto
  return user;
}
```

### Cache de Sessão
```⚠️ Limitações

- **Thread Safety**: Não é thread-safe nativamente (usar locks se necessário em ambientes concorrentes)
- **TTL**: Baseado em timestamp (requer relógio sincronizado)
- **Limpeza**: Expirados são removidos de forma lazy (não há timer ativo)
- **Tamanho**: Baseado em quantidade de items, não bytes de memória
- **Serialização**: Valores não são automaticamente serializados

## 🔄 Compatibilidade

| Ambiente | Versão | Status |
|----------|--------|--------|
| Node.js | 14+ | ✅ Testado |
| Browsers | ES2020+ | ✅ Compatível |
| Deno | 1.0+ | ✅ Compatível |
| Bun | 1.0+ | ✅ Compatível |

## 📁 Estrutura do Projeto

```
Sistema de cache/
├── lru-cache.ts        # Implementação principal do cache LRU
├── lru-cache.test.ts   # Suite de testes (25 testes)
├── package.json        # Configuração do projeto e scripts
├── tsconfig.json       # Configuração do TypeScript
├── .gitignore         # Arquivos ignorados pelo git
├── README.md          # Documentação
└── dist/              # Arquivos compilados (após npm run build)
    ├── lru-cache.js
    ├── lru-cache.d.ts
    └── lru-cache.js.map
```

## 🤝 Contribuição

Este é um projeto de desafio técnico. Sinta-se livre para:
- Reportar bugs
- Sugerir melhorias
- Fazer fork e experimentar
- Usar em seus projetos (licença MIT)

## 📝 Licença

MIT License - Use livremente em projetos pessoais e comerciais.

## 👨‍💻 Desenvolvimento

### Requisitos
- Node.js 14+
- npm ou yarn
- TypeScript 5+

### Setup
```bash
git clone <repository>
cd "Sistema de cache"
npm install
npm test
npm run benchmark
```

### Compilação
```bash
npm run build
# Output em dist/
```

---

**Sistema desenvolvido como desafio técnico de Backend.**

*Implementação pura, sem bibliotecas externas, otimizada para performance.*
  const result = n <= 1 ? n : fibonacci(n - 1) + fibonacci(n - 2);
  memoCache.set(key, result);
  return result;
}
```

## Limitações

- Não é thread-safe (usar locks se necessário em ambientes concorrentes)
- TTL baseado em timestamp (requer relógio sincronizado)
- Limpeza de expirados é lazy (não há timer ativo)
- Tamanho é baseado em quantidade de items, não bytes

## Compatibilidade

- Node.js 14+
- Browsers modernos (ES2017+)
- Deno
- Bun

## Licença

MIT

## Autor

Sistema desenvolvido como desafio técnico de Backend.
