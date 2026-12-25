// Built-in offline engine. Everything here runs locally in the browser:
// no API keys, no network calls, no external services.

const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9+#. ]+/g, ' ').replace(/\s+/g, ' ').trim();
const words = s => norm(s).split(' ').filter(Boolean);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const STOP = new Set('the a an and or of to in is are was were be been being for with on at by from as it its this that these those you your i we they he she what which who whom how when where why can could should would do does did have has had will would there their them then than so such into about over under between'.split(' '));

// ---------------------------------------------------------------------------
// Exam knowledge base
// ---------------------------------------------------------------------------
const KB = [
  { id: 'deadlock', subject: 'Operating Systems', title: 'Deadlock',
    keys: ['deadlock', 'necessary conditions', 'circular wait', 'hold and wait'],
    body: `**Definition:** A deadlock is a state in which a set of processes are each holding a resource and waiting for a resource held by another process in the set, so none of them can ever proceed.

**The four necessary conditions** (all must hold simultaneously):
1. **Mutual exclusion** – at least one resource is held in a non-sharable mode; only one process can use it at a time.
2. **Hold and wait** – a process holds at least one resource while waiting to acquire additional resources held by others.
3. **No preemption** – resources cannot be forcibly taken away; a process releases them only voluntarily after completing its task.
4. **Circular wait** – there is a cycle P1 → P2 → … → Pn → P1, where each process waits for a resource held by the next.

**Example:** Process A holds the printer and waits for the scanner; process B holds the scanner and waits for the printer. Neither can proceed.

**Handling deadlock:** prevention (break one condition, e.g. impose a total ordering on resources to prevent circular wait), avoidance (Banker's algorithm), detection and recovery (resource-allocation graph / wait-for graph, then abort or preempt), or ignore it (the "ostrich algorithm", used by most general-purpose OSes).`,
    points: ['All four conditions must hold together', 'Resource ordering prevents circular wait', 'Detection uses a wait-for graph cycle'] },
  { id: 'bankers', subject: 'Operating Systems', title: "Banker's Algorithm",
    keys: ['banker', 'bankers algorithm', 'safe state', 'safe sequence', 'deadlock avoidance'],
    body: `**Definition:** The Banker's algorithm is a deadlock-**avoidance** algorithm. It grants a resource request only if the resulting state is **safe** — meaning there exists an order (a safe sequence) in which every process can obtain its maximum remaining resources, finish, and release everything.

**Data structures** (n processes, m resource types):
- **Available**[m] – instances of each resource currently free.
- **Max**[n][m] – maximum demand of each process.
- **Allocation**[n][m] – resources currently held.
- **Need**[n][m] = Max − Allocation – what a process may still request.

**Safety algorithm:**
1. Work = Available; Finish[i] = false for all i.
2. Find an unfinished process with Need[i] ≤ Work. If none, stop.
3. Pretend it finishes: Work += Allocation[i]; Finish[i] = true; repeat step 2.
4. If all processes finish, the state is safe and the order found is a safe sequence.

**Example:** Available = (3,3,2). P1 needs (1,2,2), P3 needs (0,1,1), P4 needs (4,3,1), P0 needs (7,4,3), P2 needs (6,0,0). P1 can run (need ≤ available), then P3, then P4, then P0, then P2 — so <P1, P3, P4, P0, P2> is a safe sequence and requests leading to this state may be granted.

**Limitations:** every process must declare its maximum demand in advance, the number of processes/resources is assumed fixed, and it is conservative — it may refuse requests that would not actually deadlock.`,
    points: ['Need = Max − Allocation', 'Grant only if the new state is safe', 'Requires maximum claims in advance'] },
  { id: 'process-thread', subject: 'Operating Systems', title: 'Process vs Thread',
    keys: ['process and a thread', 'process vs thread', 'process and thread', 'difference between process', 'multithreading'],
    body: `**Definition:** A **process** is a program in execution with its own address space. A **thread** is a unit of execution *within* a process; threads of one process share its address space.

| Aspect | Process | Thread |
|---|---|---|
| Address space | Separate, isolated | Shared with sibling threads |
| Creation cost | High (new PCB, memory) | Low |
| Context switch | Expensive (flush TLB etc.) | Cheap |
| Communication | IPC (pipes, sockets, shared memory) | Directly via shared variables |
| Fault isolation | A crash does not affect others | A crash can bring down the whole process |
| Example | Two browser instances | Tabs/rendering + network threads in one browser |

**Key points:** each thread has its own stack, registers and program counter, but shares code, heap and open files with the process. Threads give responsiveness and parallelism on multicore CPUs, but shared data needs synchronisation (mutexes/semaphores) to avoid race conditions.`,
    points: ['Threads share the address space; processes do not', 'Thread switch is cheaper than process switch', 'Shared data needs synchronisation'] },
  { id: 'scheduling', subject: 'Operating Systems', title: 'CPU Scheduling',
    keys: ['cpu scheduling', 'scheduling algorithm', 'fcfs', 'sjf', 'round robin', 'shortest job', 'priority scheduling', 'turnaround time', 'waiting time'],
    body: `**Definition:** CPU scheduling decides which ready process runs next, aiming to maximise CPU utilisation and throughput while minimising waiting time, turnaround time and response time.

**Algorithms:**
- **FCFS** – first come, first served. Simple, but suffers the convoy effect (a long job blocks short ones).
- **SJF / SRTF** – shortest job first (preemptive version: shortest remaining time first). Optimal average waiting time, but needs burst-time prediction and can starve long jobs.
- **Round Robin** – each process gets a fixed time quantum, then goes to the back of the queue. Fair and good for response time; quantum too small → context-switch overhead, too large → behaves like FCFS.
- **Priority scheduling** – highest priority first; starvation is fixed by **aging** (gradually raising the priority of waiting processes).
- **Multilevel feedback queue** – processes move between queues based on behaviour; used in real OSes.

**Formulas:** Turnaround time = completion time − arrival time. Waiting time = turnaround time − burst time. Response time = first CPU allocation − arrival time.`,
    points: ['SJF minimises average waiting time', 'Round robin quantum trades fairness vs overhead', 'Aging prevents starvation'] },
  { id: 'paging', subject: 'Operating Systems', title: 'Paging and Virtual Memory',
    keys: ['paging', 'virtual memory', 'page fault', 'page replacement', 'tlb', 'segmentation', 'demand paging', 'thrashing'],
    body: `**Definition:** Paging divides logical memory into fixed-size **pages** and physical memory into **frames** of the same size. A page table maps each page to a frame, so a process's memory need not be contiguous and external fragmentation disappears (some internal fragmentation remains in the last page).

**Address translation:** logical address = (page number, offset). The page number indexes the page table to get the frame number; physical address = frame × page size + offset. A **TLB** (translation lookaside buffer) caches recent translations for speed.

**Demand paging / virtual memory:** pages are loaded only when referenced. Referencing a page not in memory causes a **page fault**; the OS loads it from disk, possibly evicting another page.

**Page replacement:** FIFO (can suffer Belady's anomaly), **LRU** (evict least recently used — near-optimal in practice), Optimal (evict the page not used for the longest future time; theoretical benchmark only), Clock (second-chance approximation of LRU).

**Thrashing** occurs when a process spends more time paging than executing because its working set does not fit in memory; fixed by giving it more frames or reducing multiprogramming.`,
    points: ['No external fragmentation with paging', 'TLB speeds up translation', 'LRU approximates the optimal algorithm'] },
  { id: 'sync', subject: 'Operating Systems', title: 'Synchronisation, Semaphores and Race Conditions',
    keys: ['semaphore', 'mutex', 'race condition', 'critical section', 'producer consumer', 'synchronization', 'synchronisation'],
    body: `**Definition:** A **race condition** occurs when the result depends on the unpredictable timing of concurrent accesses to shared data. The code that touches shared data is the **critical section**; a correct solution needs mutual exclusion, progress, and bounded waiting.

**Mutex:** a lock owned by one thread at a time — lock before the critical section, unlock after. Only the owner can unlock it.

**Semaphore:** an integer counter with atomic wait (P) and signal (V) operations. A binary semaphore acts like a mutex; a **counting semaphore** controls access to a pool of identical resources. Classic use: producer–consumer with semaphores *empty*, *full* and *mutex*.

**Monitors** bundle shared data with procedures and condition variables (wait/signal) so mutual exclusion is automatic — e.g. Java's synchronized methods.

**Deadlock vs starvation:** deadlock = nobody can proceed; starvation = a process waits indefinitely while others proceed.`,
    points: ['Critical section needs mutual exclusion, progress, bounded waiting', 'Counting semaphore manages a resource pool', 'Mutex has ownership; semaphore does not'] },
  { id: 'normalization', subject: 'DBMS', title: 'Normalization and Normal Forms',
    keys: ['normaliz', 'normal form', '3nf', '2nf', '1nf', 'bcnf', 'transitive dependency', 'partial dependency', 'functional dependency'],
    body: `**Definition:** Normalization organises relations to remove redundancy and update anomalies (insertion, deletion, modification) by decomposing tables based on functional dependencies (FDs).

**Normal forms:**
- **1NF** – every attribute value is atomic (no repeating groups or lists in a cell).
- **2NF** – 1NF and no **partial dependency**: every non-key attribute depends on the *whole* primary key (relevant for composite keys).
- **3NF** – 2NF and no **transitive dependency**: non-key attributes depend only on the key, not on other non-key attributes. ("The key, the whole key, and nothing but the key.")
- **BCNF** – for every FD X → Y, X is a superkey. Stricter than 3NF.

**Worked example:** R(A,B,C,D) with FDs A→B, B→C, C→D.
- The candidate key is A (A determines B, C and D). R is in 2NF (single-attribute key, so no partial dependency).
- But B→C and C→D are transitive dependencies (A→B→C→D), so R is **not in 3NF**.
- Decompose along the FDs: **R1(A,B)**, **R2(B,C)**, **R3(C,D)**. Each relation now has its determinant as key, the decomposition is lossless-join and dependency-preserving, and all three are in 3NF (in fact BCNF).

**Trade-off:** higher normal forms reduce redundancy but may need more joins at query time; reporting/OLAP schemas sometimes deliberately denormalize.`,
    points: ['2NF removes partial dependency', '3NF removes transitive dependency', 'BCNF: every determinant is a superkey'] },
  { id: 'acid', subject: 'DBMS', title: 'ACID Properties and Transactions',
    keys: ['acid', 'transaction', 'atomicity', 'consistency isolation durability', 'serializability', 'two phase locking', '2pl'],
    body: `**Definition:** A transaction is a logical unit of work (a sequence of reads/writes) that must satisfy the **ACID** properties:

- **Atomicity** – all operations happen or none do; a failed transaction is rolled back (using the log/undo records).
- **Consistency** – the database moves from one valid state to another; constraints (keys, checks, referential integrity) hold before and after.
- **Isolation** – concurrent transactions appear to run one after another (serializability), so intermediate results are not visible to others.
- **Durability** – once committed, changes survive crashes (write-ahead logging: log first, then data).

**Concurrency control:** locking (shared/exclusive locks; **two-phase locking** — growing phase then shrinking phase — guarantees serializability but can deadlock), timestamp ordering, and MVCC (each transaction sees a snapshot; readers don't block writers).

**Isolation levels** (weakest to strongest): Read Uncommitted → Read Committed → Repeatable Read → Serializable, progressively preventing dirty reads, non-repeatable reads and phantom reads.`,
    points: ['Atomicity via rollback/logging', '2PL guarantees serializability', 'WAL gives durability'] },
  { id: 'keys', subject: 'DBMS', title: 'Keys in DBMS',
    keys: ['candidate key', 'primary key', 'super key', 'foreign key', 'alternate key', 'keys in dbms'],
    body: `**Definitions:**
- **Super key** – any set of attributes that uniquely identifies a tuple.
- **Candidate key** – a *minimal* super key (removing any attribute breaks uniqueness).
- **Primary key** – the candidate key chosen by the designer; cannot be NULL and must be unique.
- **Alternate key** – a candidate key not chosen as primary.
- **Foreign key** – an attribute (set) in one relation that references the primary key of another (or the same) relation; enforces **referential integrity**.
- **Composite key** – a key made of two or more attributes.
- **Unique key** – like a primary key but may allow NULLs (database-dependent) and a table can have several.

**Example:** Student(USN, Email, Name, DeptID). {USN} and {Email} are candidate keys; {USN, Name} is a super key but not a candidate key. If USN is primary, Email is an alternate key, and DeptID is a foreign key referencing Department(DeptID).

**Entity integrity:** no part of a primary key may be NULL. **Referential integrity:** every foreign-key value must match an existing primary-key value or be NULL.`,
    points: ['Candidate key = minimal super key', 'Primary key cannot be NULL', 'Foreign key enforces referential integrity'] },
  { id: 'joins', subject: 'DBMS', title: 'SQL Joins',
    keys: ['join', 'inner join', 'outer join', 'left join', 'cross join', 'natural join'],
    body: `**Definition:** A join combines rows from two tables based on a matching condition, usually a foreign key = primary key.

- **INNER JOIN** – only rows with a match in both tables.
- **LEFT (OUTER) JOIN** – all rows from the left table; unmatched right-side columns are NULL.
- **RIGHT JOIN** – mirror image of left join.
- **FULL OUTER JOIN** – all rows from both sides, NULLs where unmatched.
- **CROSS JOIN** – Cartesian product: every left row with every right row (m × n rows).
- **SELF JOIN** – a table joined to itself (e.g. employee → manager).
- **NATURAL JOIN** – joins on all identically named columns automatically (use with care).

**Example:**
\`\`\`sql
SELECT s.name, d.dept_name
FROM Student s LEFT JOIN Department d ON s.dept_id = d.dept_id;
\`\`\`
This lists every student, with NULL department for students not yet assigned one. Use INNER JOIN instead to list only assigned students.

**Tip:** WHERE filters rows before grouping; HAVING filters groups after GROUP BY.`,
    points: ['Left join keeps all left rows with NULLs', 'Cross join = Cartesian product', 'HAVING filters after GROUP BY'] },
  { id: 'indexing', subject: 'DBMS', title: 'Indexing and B+ Trees',
    keys: ['indexing', 'b+ tree', 'b tree', 'clustered index', 'database index'],
    body: `**Definition:** An index is an auxiliary data structure that speeds up lookups on a column at the cost of extra storage and slower writes — like the index at the back of a textbook.

**B+ tree index** (the standard): a balanced tree where internal nodes hold only keys (routing), all records/pointers live in leaf nodes, and leaves are linked in order. This gives O(log n) search with very few disk reads (high fan-out → shallow tree) and fast range scans via the leaf links.

**Types:**
- **Clustered (primary) index** – the table rows themselves are stored in index order; only one per table.
- **Non-clustered (secondary) index** – separate structure pointing to rows; many allowed.
- **Dense vs sparse** – an entry for every record vs one per block.
- **Composite index** – on multiple columns; useful when queries filter on the leading columns.

**When not to index:** tiny tables, columns with very low cardinality (e.g. boolean), or write-heavy tables where every insert must update many indexes.`,
    points: ['B+ tree leaves are linked for range scans', 'One clustered index per table', 'Indexes speed reads, slow writes'] },
  { id: 'osi', subject: 'Computer Networks', title: 'OSI and TCP/IP Models',
    keys: ['osi model', 'osi layer', 'tcp/ip model', 'tcp ip model', 'network layers'],
    body: `**Definition:** Layered models split networking into independent layers, each offering services to the layer above. This modularity lets each layer evolve separately.

**OSI model (7 layers, top to bottom):**
7. **Application** – HTTP, DNS, SMTP (user-facing protocols)
6. **Presentation** – encryption, compression, data formats (TLS, JPEG)
5. **Session** – session setup/teardown, synchronisation
4. **Transport** – TCP/UDP: end-to-end delivery, ports
3. **Network** – IP: logical addressing and routing
2. **Data Link** – Ethernet/Wi-Fi: MAC addresses, frames, error detection
1. **Physical** – cables, signals, bits on the wire

**TCP/IP model (4 layers):** Application (OSI 5–7), Transport, Internet, Network Access (OSI 1–2). It is the model the real Internet uses.

**Encapsulation:** as data goes down, each layer adds its own header — data → segment (transport) → packet (network) → frame (data link) → bits (physical). The receiver strips them in reverse.

**Mnemonic:** "Please Do Not Throw Sausage Pizza Away" (Physical → Application).`,
    points: ['Transport layer uses ports; network uses IP; data link uses MAC', 'Encapsulation adds a header per layer', 'TCP/IP merges OSI layers 5-7 and 1-2'] },
  { id: 'tcp-udp', subject: 'Computer Networks', title: 'TCP vs UDP',
    keys: ['tcp vs udp', 'tcp and udp', 'difference between tcp', 'udp'],
    body: `**Definition:** TCP and UDP are the two main transport-layer protocols. TCP is connection-oriented and reliable; UDP is connectionless and best-effort.

| Aspect | TCP | UDP |
|---|---|---|
| Connection | 3-way handshake (SYN, SYN-ACK, ACK) | None |
| Reliability | ACKs, retransmission, ordering guaranteed | No guarantee; packets may be lost/reordered |
| Flow/congestion control | Yes (window, slow start) | No |
| Header size | 20 bytes minimum | 8 bytes |
| Speed | Slower, more overhead | Faster, low latency |
| Use cases | Web (HTTP), email, file transfer, SSH | DNS, VoIP, video streaming, gaming, DHCP |

**Key idea:** choose TCP when every byte must arrive correctly and in order; choose UDP when timeliness matters more than perfection — a late retransmitted video frame is useless, so it is better dropped.

**Note:** QUIC (HTTP/3) runs over UDP and adds reliability in user space to get TCP-like guarantees with lower latency.`,
    points: ['TCP: reliable, ordered, handshake', 'UDP: fast, no guarantees', 'Streaming/gaming prefer UDP'] },
  { id: 'dns-http', subject: 'Computer Networks', title: 'DNS and HTTP',
    keys: ['dns', 'domain name', 'http', 'https', 'what happens when you type', 'arp', 'dhcp'],
    body: `**DNS (Domain Name System):** translates human-readable names (example.com) into IP addresses. Resolution is hierarchical and cached: browser cache → OS cache → recursive resolver (ISP) → root server → TLD server (.com) → authoritative server for the domain. DNS normally uses **UDP port 53** (TCP for large responses/zone transfers). Record types: A (IPv4), AAAA (IPv6), CNAME (alias), MX (mail), TXT.

**HTTP:** a stateless, request–response application protocol (port 80; HTTPS = HTTP over TLS, port 443). Methods: GET (fetch), POST (create/submit), PUT (replace), PATCH (partial update), DELETE. Status codes: 2xx success (200 OK, 201 Created), 3xx redirection, 4xx client error (404 Not Found), 5xx server error. Statelessness is worked around with cookies/sessions/tokens.

**What happens when you type a URL:** DNS lookup → TCP connection (3-way handshake) → TLS handshake (HTTPS) → HTTP GET request → server responds with HTML → browser parses and fetches CSS/JS/images → page renders.

**Related protocols:** ARP maps IP → MAC on a LAN; DHCP automatically assigns IP addresses; ICMP carries error/diagnostic messages (ping).`,
    points: ['DNS is hierarchical and cached, UDP port 53', 'HTTP is stateless; cookies add state', 'HTTPS = HTTP + TLS on port 443'] },
  { id: 'oop', subject: 'OOP', title: 'OOP Concepts',
    keys: ['oop', 'object oriented', 'encapsulation', 'polymorphism', 'inheritance', 'abstraction', 'overloading', 'overriding'],
    body: `**Definition:** Object-oriented programming organises code around objects (data + behaviour) built from classes. The four pillars:

1. **Encapsulation** – bundling data with the methods that operate on it and hiding internals (private fields + public getters/setters). Protects invariants.
2. **Abstraction** – exposing only essential features through an interface/abstract class, hiding implementation detail.
3. **Inheritance** – a subclass reuses and extends a superclass ("is-a" relationship), e.g. \`class Dog extends Animal\`.
4. **Polymorphism** – one interface, many forms. **Compile-time** (method overloading: same name, different parameters) and **runtime** (method overriding: subclass redefines a parent method; the call is resolved by the object's actual type — dynamic dispatch).

**Related ideas:** composition ("has-a") is often preferred over inheritance for flexibility; interfaces define contracts without implementation; SOLID principles guide maintainable OO design.

**Example:** \`Shape s = new Circle(); s.area();\` calls Circle's area() even though s is declared as Shape — runtime polymorphism.`,
    points: ['Encapsulation hides data; abstraction hides detail', 'Overloading = compile-time, overriding = runtime', 'Prefer composition over inheritance'] },
  { id: 'dsa-complexity', subject: 'DSA', title: 'Time Complexity and Big-O',
    keys: ['big o', 'time complexity', 'space complexity', 'asymptotic', 'complexity analysis'],
    body: `**Definition:** Big-O notation describes how an algorithm's running time (or memory) grows as input size n grows, ignoring constants and lower-order terms. It is an upper bound on growth rate.

**Common classes (fastest to slowest):** O(1) constant < O(log n) logarithmic (binary search) < O(n) linear < O(n log n) (merge sort, quicksort average) < O(n²) quadratic (bubble sort, nested loops) < O(2ⁿ) exponential (naive Fibonacci) < O(n!) factorial (permutations).

**Rules:** drop constants (O(3n) → O(n)), keep only the dominant term (O(n² + n) → O(n²)), nested loops multiply, sequential blocks add.

**Example:** two nested loops over n elements = O(n²); halving the search space each step = O(log n); a hash-map lookup is O(1) average.

**Also know:** Big-Ω (lower bound), Big-Θ (tight bound), and the difference between worst, average and best case (e.g. quicksort: O(n²) worst, O(n log n) average).`,
    points: ['Drop constants and lower-order terms', 'Nested loops multiply complexities', 'Binary search is O(log n)'] },
  { id: 'dsa-structures', subject: 'DSA', title: 'Arrays, Linked Lists, Stacks, Queues, Trees and Graphs',
    keys: ['linked list', 'stack', 'queue', 'binary search tree', 'bst', 'hash map', 'hashing', 'graph traversal', 'bfs', 'dfs', 'binary tree'],
    body: `**Core structures:**
- **Array** – O(1) index access, O(n) insert/delete in the middle; contiguous memory, cache-friendly.
- **Linked list** – nodes with pointers; O(1) insert/delete at a known position, O(n) search, no random access.
- **Stack** – LIFO; push/pop/peek O(1). Used for undo, expression evaluation, DFS, call stack.
- **Queue** – FIFO; enqueue/dequeue O(1). Used for BFS, scheduling, buffering. A **priority queue** (heap) always returns the min/max in O(log n) per insert/delete.
- **Hash map** – key→value via a hash function; O(1) average lookup/insert, O(n) worst case with many collisions (handled by chaining or open addressing).
- **Binary search tree** – left < node < right; search/insert/delete O(log n) average, O(n) if degenerate. Balanced variants (AVL, Red-Black) guarantee O(log n). Inorder traversal of a BST gives sorted order.
- **Graph** – vertices + edges; stored as adjacency list (sparse) or matrix (dense). **BFS** (queue) finds shortest paths in unweighted graphs; **DFS** (stack/recursion) explores deep first — used for cycle detection and topological sort.

**Sorting:** bubble/selection/insertion O(n²); merge sort O(n log n) stable, O(n) extra space; quicksort O(n log n) average, O(n²) worst, in-place; heap sort O(n log n) in-place, not stable.`,
    points: ['Stack = LIFO, queue = FIFO', 'Hash map O(1) average', 'BFS = shortest path in unweighted graph'] },
  { id: 'java-python', subject: 'Programming', title: 'Java and Python Basics',
    keys: ['java vs', 'python', 'jvm', 'garbage collection', 'interpreter', 'compiler', 'jdk', 'difference between java'],
    body: `**Java:** statically typed, compiled to **bytecode** that runs on the **JVM** ("write once, run anywhere"). The JDK = JRE + compiler/tools; the JRE = JVM + libraries. Memory is managed by **garbage collection** (mark-and-sweep style collectors reclaim unreachable objects). Key features: strong OOP, interfaces, exceptions (checked vs unchecked), multithreading, platform independence.

**Python:** dynamically typed, interpreted (compiled to bytecode for the CPython VM), indentation-based syntax, huge standard library. Everything is an object; duck typing ("if it walks like a duck…"). The **GIL** (global interpreter lock) limits true CPU parallelism between threads in CPython — use multiprocessing for CPU-bound work.

**Compiler vs interpreter:** a compiler translates the whole program before execution (faster run, slower start); an interpreter executes line by line (faster development, slower run). Java and Python are hybrids: both compile to bytecode, then a VM interprets/JIT-compiles it. The JIT compiles hot code to native machine code at runtime.

**Common viva points:** String immutability in Java (security, caching, thread safety), \`==\` vs \`.equals()\`, list vs tuple in Python (mutable vs immutable), and why Python is slower but quicker to write.`,
    points: ['Java: bytecode + JVM; Python: interpreted, dynamic', 'GIL limits Python thread parallelism', 'JIT compiles hot bytecode to native code'] },
  { id: 'daa', subject: 'DAA', title: 'Divide and Conquer, Greedy and Dynamic Programming',
    keys: ['dynamic programming', 'greedy', 'divide and conquer', 'knapsack', 'recurrence', 'master theorem'],
    body: `**Divide and conquer:** split the problem into independent subproblems, solve recursively, combine. Examples: merge sort, quicksort, binary search. Analyse with recurrences, e.g. T(n) = 2T(n/2) + O(n) → O(n log n) by the Master Theorem.

**Greedy:** make the locally optimal choice at each step, hoping for a global optimum. Works when the problem has the greedy-choice property and optimal substructure: activity selection, Huffman coding, Dijkstra, Kruskal/Prim (MST), fractional knapsack. Fails for 0/1 knapsack.

**Dynamic programming:** for problems with **overlapping subproblems** and optimal substructure — solve each subproblem once and store the answer (memoization top-down, tabulation bottom-up). Examples: Fibonacci, 0/1 knapsack, LCS, edit distance, coin change, Floyd–Warshall.

**Greedy vs DP:** greedy commits to one choice and never revisits it; DP considers all choices and combines stored results. If a locally best choice can block the global optimum, you need DP.`,
    points: ['DP = overlapping subproblems + stored results', 'Greedy needs the greedy-choice property', 'Master Theorem solves divide-and-conquer recurrences'] },
];

function scoreTopic(topic, query) {
  const q = ' ' + norm(query) + ' ';
  let score = 0;
  for (const key of topic.keys) {
    if (q.includes(' ' + key) || q.includes(key + ' ') || q.includes(key)) score += key.split(' ').length * 3;
  }
  const titleWords = words(topic.title).filter(w => !STOP.has(w));
  for (const w of titleWords) if (q.includes(' ' + w + ' ')) score += 1;
  return score;
}

export function matchTopic(query) {
  let best = null, bestScore = 0;
  for (const topic of KB) {
    const s = scoreTopic(topic, query);
    if (s > bestScore) { bestScore = s; best = topic; }
  }
  return bestScore >= 3 ? best : null;
}

export const KB_TOPICS = KB.map(t => t.title);

function vivaQuestions(topic) {
  return [
    `What is the one-line definition of ${topic.title.toLowerCase()}?`,
    `Give a real-world example related to ${topic.title.toLowerCase()}.`,
    `What are the limitations or trade-offs here? (${topic.points[0]})`,
  ];
}

export function examAnswer(query, { strict = false } = {}) {
  const topic = matchTopic(query);
  if (!topic) {
    const list = KB_TOPICS.join(', ');
    return `I don't have a built-in answer for that yet — this assistant works fully offline from a fixed knowledge base, so I can only answer topics it contains rather than inventing an answer.\n\n**Topics I can answer:** ${list}.\n\n**Study guidance:** break the question into its key terms, check whether one of the topics above covers part of it, and revise the definition → working/example → advantages/limitations structure, which is how most exam answers are marked.${strict ? '\n\n(Strict syllabus mode is on, so I will only answer from the built-in syllabus topics.)' : ''}`;
  }
  const marks = (String(query).match(/\((\d+)\)/) || [])[1];
  let out = `## ${topic.title} (${topic.subject})\n\n${topic.body}\n\n**Key points to remember:**\n${topic.points.map(p => `- ${p}`).join('\n')}`;
  if (marks) out += `\n\n*Mark scheme hint: this looks like a ${marks}-mark question — ${Number(marks) <= 4 ? 'keep it to the definition plus the main points above.' : 'write the full explanation with the example and key points.'}*`;
  out += `\n\n**Probable viva questions:**\n${vivaQuestions(topic).map((q, i) => `${i + 1}. ${q}`).join('\n')}`;
  return out;
}

export function splitPaper(text) {
  const cleaned = String(text || '').trim();
  if (!cleaned) return [];
  const parts = cleaned.split(/\n(?=\s*(?:Q\.?\s*\d+|Question\s+\d+|\d+\s*[.)]\s))/i).map(s => s.trim()).filter(Boolean);
  return parts.length ? parts : [cleaned];
}

export function solvePaper(text, { strict = false } = {}) {
  const questions = splitPaper(text);
  if (!questions.length) return 'Paste or upload a question paper first, then I will solve each question from the built-in knowledge base.';
  const sections = questions.map((q, i) => {
    const topic = matchTopic(q);
    const head = `### Question ${i + 1}\n> ${q.replace(/\n/g, '\n> ')}`;
    if (!topic) {
      return `${head}\n\n**No built-in answer for this one.** The offline knowledge base does not cover it, so I won't guess. Study guidance: identify the unit this belongs to, revise its core definitions and one worked example, and structure your answer as definition → explanation/diagram → example → key points. Topics I *can* solve include: ${KB_TOPICS.slice(0, 8).join(', ')}, and more.`;
    }
    return `${head}\n\n${examAnswer(q, { strict })}`;
  });
  return `Here ${questions.length === 1 ? 'is the solved question' : `are all ${questions.length} questions solved in order`} from the built-in offline knowledge base:\n\n${sections.join('\n\n---\n\n')}`;
}

export function solveSelected(text, label) {
  const questions = splitPaper(text);
  const want = norm(label).replace(/[^0-9a-z]/g, '');
  const found = questions.find(q => norm(q.split('\n')[0]).replace(/[^0-9a-z]/g, '').startsWith(want) || norm(q).replace(/[^0-9a-z]/g, '').includes(want));
  if (!found) return `I couldn't find "${label}" in the pasted paper. Paste the paper above first (or load the sample paper), then ask for a question like Q.1(b).`;
  return `### ${label}\n> ${found.replace(/\n/g, '\n> ')}\n\n${examAnswer(found)}`;
}

// ---------------------------------------------------------------------------
// Mock interview
// ---------------------------------------------------------------------------
const INTERVIEW_BANKS = {
  project: [
    { q: 'Walk me through your best project: what problem does it solve, who is it for, and what was your personal contribution?',
      keys: ['problem', 'user', 'built', 'feature', 'role', 'result'],
      ideal: 'My project solves a specific problem for a clear set of users. I personally designed and built the core features, chose the tech stack for stated reasons, and can point to a measurable result such as users, performance improvement, or a successful demo.' },
    { q: 'Explain the architecture of that project. How does data flow from the user action to storage and back?',
      keys: ['frontend', 'backend', 'api', 'database', 'request', 'response', 'auth'],
      ideal: 'The frontend sends requests to a backend API, which validates input, applies business logic, reads or writes the database, and returns a response the UI renders. Authentication is checked on the server for every protected route.' },
    { q: 'What was the hardest bug or technical challenge in the project, and how did you debug it?',
      keys: ['bug', 'debug', 'logs', 'reproduce', 'cause', 'fix', 'test'],
      ideal: 'I reproduced the bug reliably first, narrowed it down with logs and by isolating components, found the root cause rather than patching symptoms, fixed it, and added a test or check so it would not regress.' },
    { q: 'Why did you choose your tech stack over the alternatives? What trade-offs did you accept?',
      keys: ['trade-off', 'alternative', 'because', 'performance', 'learning', 'community', 'scale'],
      ideal: 'I compared the realistic alternatives on performance, ecosystem, learning curve and deployment cost, picked the best fit for the constraints, and can name the trade-offs I accepted and when I would choose differently.' },
    { q: 'How would your project handle 10x more users? Where is the first bottleneck?',
      keys: ['cache', 'database', 'index', 'scale', 'load', 'bottleneck', 'queue'],
      ideal: 'The first bottleneck is usually the database or a single server. I would add indexes and caching for hot reads, paginate large responses, move heavy work to a queue, and scale the stateless backend horizontally behind a load balancer.' },
    { q: 'How do you handle authentication and security in the project?',
      keys: ['password', 'hash', 'token', 'session', 'https', 'validation', 'permission'],
      ideal: 'Passwords are hashed with a strong algorithm like bcrypt, sessions or tokens expire and are sent over HTTPS, all input is validated on the server, and authorisation checks ensure users can only access their own data.' },
    { q: 'How did you test the project, and what would you improve if you had another month?',
      keys: ['test', 'manual', 'unit', 'edge case', 'improve', 'refactor', 'feature'],
      ideal: 'I tested the main flows and edge cases, ideally with some automated unit or integration tests. With another month I would prioritise the biggest user-facing gap, improve error handling, and refactor the messiest module.' },
    { q: 'If I opened your GitHub repository now, what would I see? How do you keep the code maintainable?',
      keys: ['readme', 'structure', 'commit', 'component', 'naming', 'documentation'],
      ideal: 'A clear README with setup steps and screenshots, a sensible folder structure, small focused components or modules, meaningful names and commit messages, and no secrets committed to the repo.' },
  ],
  dsa: [
    { q: 'Given an array and a target, find two numbers that add up to the target. Explain your approach and complexity.',
      keys: ['hash map', 'complement', 'o(n)', 'index', 'single pass'],
      ideal: 'Use a hash map from value to index. For each number x, check whether target minus x is already in the map; if yes return both indices, otherwise store x. This is O(n) time and O(n) space, versus O(n squared) for brute force.' },
    { q: 'How do you detect a cycle in a linked list? Why does that method work?',
      keys: ['slow', 'fast', 'pointer', 'floyd', 'meet', 'o(n)'],
      ideal: 'Use Floyd\'s tortoise and hare: move one pointer one step and another two steps. If there is a cycle the fast pointer eventually laps the slow one and they meet; if the fast pointer reaches null there is no cycle. O(n) time, O(1) space.' },
    { q: 'Explain binary search. What condition must the data satisfy, and what is the complexity?',
      keys: ['sorted', 'mid', 'half', 'o(log n)', 'low', 'high'],
      ideal: 'Binary search needs sorted data. Compare the target with the middle element and discard half the range each step, giving O(log n) time and O(1) space iteratively. Care is needed with mid calculation and loop bounds.' },
    { q: 'When would you use a hash map, and what can go wrong with hashing?',
      keys: ['o(1)', 'collision', 'key', 'lookup', 'average', 'worst'],
      ideal: 'Use a hash map for fast key-based lookup, counting and deduplication: O(1) average. Collisions are handled by chaining or open addressing; a bad hash function or many collisions degrades it toward O(n), and ordering is not preserved.' },
    { q: 'Compare BFS and DFS. When is each the right choice?',
      keys: ['queue', 'stack', 'shortest', 'level', 'recursion', 'graph'],
      ideal: 'BFS uses a queue and explores level by level, so it finds shortest paths in unweighted graphs. DFS uses a stack or recursion and goes deep first, suiting cycle detection, topological sort and backtracking. Both are O(V + E).' },
    { q: 'How does quicksort work, and when does it degrade? How do you prevent that?',
      keys: ['pivot', 'partition', 'o(n log n)', 'worst', 'random', 'sorted'],
      ideal: 'Quicksort picks a pivot, partitions smaller elements left and larger right, then recurses. Average O(n log n), but O(n squared) if pivots are consistently extreme, e.g. already-sorted input with first-element pivot. Random or median-of-three pivots prevent this.' },
    { q: 'What is dynamic programming? Give an example and explain the two properties a problem needs.',
      keys: ['overlapping', 'subproblem', 'optimal substructure', 'memoization', 'tabulation', 'store'],
      ideal: 'Dynamic programming solves problems with overlapping subproblems and optimal substructure by storing subproblem answers instead of recomputing them, via memoization or tabulation. Examples: Fibonacci, coin change, knapsack, longest common subsequence.' },
    { q: 'Design a data structure supporting insert, delete and getRandom, all in O(1).',
      keys: ['array', 'hash map', 'index', 'swap', 'last', 'random'],
      ideal: 'Keep values in an array and a hash map from value to its array index. Insert appends; delete swaps the element with the last one, updates the map, and pops; getRandom picks a random array index. All operations are O(1) average.' },
  ],
  core: [
    { q: 'What is a deadlock? State the four necessary conditions.',
      keys: ['mutual exclusion', 'hold and wait', 'no preemption', 'circular wait', 'resource'],
      ideal: 'A deadlock is a set of processes each holding a resource and waiting for one held by another, so none can proceed. The four necessary conditions are mutual exclusion, hold and wait, no preemption, and circular wait.' },
    { q: 'What is the difference between a process and a thread?',
      keys: ['address space', 'share', 'stack', 'context switch', 'isolation'],
      ideal: 'A process has its own isolated address space; threads live inside a process and share its memory, code and files, each with its own stack and registers. Threads are cheaper to create and switch, but a crash or race can affect the whole process.' },
    { q: 'Explain normalization. What problem does 3NF solve?',
      keys: ['redundancy', 'anomaly', 'transitive', 'dependency', '2nf', 'key'],
      ideal: 'Normalization decomposes tables to remove redundancy and update anomalies. 1NF makes values atomic, 2NF removes partial dependencies on part of a composite key, and 3NF removes transitive dependencies where non-key attributes depend on other non-key attributes.' },
    { q: 'What are the ACID properties of a transaction?',
      keys: ['atomicity', 'consistency', 'isolation', 'durability', 'rollback', 'log'],
      ideal: 'Atomicity: all or nothing, with rollback on failure. Consistency: constraints hold before and after. Isolation: concurrent transactions appear serial. Durability: committed data survives crashes, typically via write-ahead logging.' },
    { q: 'TCP vs UDP: when would you choose each?',
      keys: ['reliable', 'handshake', 'ordered', 'latency', 'streaming', 'dns'],
      ideal: 'TCP is connection-oriented with a handshake, acknowledgements, ordering and retransmission — right for web, email and file transfer. UDP is connectionless and best-effort with low latency — right for DNS, streaming, VoIP and gaming where timeliness beats perfection.' },
    { q: 'What happens, step by step, when you type a URL into a browser and press Enter?',
      keys: ['dns', 'tcp', 'tls', 'http', 'request', 'render'],
      ideal: 'DNS resolves the domain to an IP, a TCP connection is opened with the three-way handshake, TLS negotiates encryption for HTTPS, the browser sends an HTTP GET, the server responds, and the browser parses HTML and fetches CSS, JS and images to render the page.' },
    { q: 'Explain the four pillars of OOP with a small example each.',
      keys: ['encapsulation', 'abstraction', 'inheritance', 'polymorphism', 'override'],
      ideal: 'Encapsulation hides data behind methods, abstraction exposes only essential behaviour via interfaces, inheritance reuses and extends a parent class, and polymorphism lets one interface have many forms — overloading at compile time and overriding at runtime.' },
    { q: 'What is virtual memory and what happens on a page fault?',
      keys: ['page', 'frame', 'disk', 'tlb', 'replacement', 'demand'],
      ideal: 'Virtual memory lets a process use a larger logical address space than physical RAM by paging: pages are loaded on demand. A page fault occurs when a referenced page is not in memory; the OS loads it from disk, possibly evicting another page using an algorithm like LRU.' },
  ],
  hr: [
    { q: 'Tell me about yourself.',
      keys: ['student', 'skill', 'project', 'interest', 'goal', 'experience'],
      ideal: 'A concise 60–90 second story: who you are and what you study, your strongest skills with a project or internship as proof, and why this role is the logical next step. End looking forward, not with your life history.' },
    { q: 'Why do you want to join this company?',
      keys: ['company', 'product', 'learn', 'team', 'growth', 'align'],
      ideal: 'Show you researched the company: name a product, technology or value that genuinely interests you, connect it to your skills and goals, and explain what you will contribute — not just what you will get.' },
    { q: 'Describe a time you faced a difficult problem in a team. How did you handle it? (Use STAR.)',
      keys: ['situation', 'task', 'action', 'result', 'team', 'learned'],
      ideal: 'Use STAR: the Situation and your Task briefly, the specific Actions you took (the bulk of the answer), and the Result with numbers if possible. Finish with what you learned and would do differently.' },
    { q: 'What is your greatest strength, and what is a weakness you are working on?',
      keys: ['example', 'strength', 'weakness', 'improve', 'practice', 'result'],
      ideal: 'Pick a strength relevant to the role and prove it with a short example. For the weakness, choose something real but not fatal, and spend most of the answer on the concrete steps you are taking to improve it.' },
    { q: 'Tell me about a time you failed or made a mistake. What did you learn?',
      keys: ['mistake', 'responsibility', 'learned', 'changed', 'result', 'honest'],
      ideal: 'Own the mistake without blaming others, explain briefly what went wrong, what you did to fix it, and the lasting change you made — a checklist, tests, asking earlier — so it does not repeat.' },
    { q: 'How do you handle tight deadlines or multiple tasks at once?',
      keys: ['prioritise', 'plan', 'list', 'communicate', 'deadline', 'focus'],
      ideal: 'I list everything, prioritise by impact and deadline, break work into small steps, communicate early if something will slip, and protect focus time. Give a real example from college or a project.' },
    { q: 'Where do you see yourself in three to five years?',
      keys: ['grow', 'skill', 'responsibility', 'learn', 'contribute', 'goal'],
      ideal: 'Show ambition aligned with the role: deeper technical skill, owning features end to end, mentoring juniors, and growing with the team — realistic steps rather than a job title you cannot justify.' },
    { q: 'Do you have any questions for us?',
      keys: ['team', 'project', 'learn', 'growth', 'mentor', 'success'],
      ideal: 'Always ask something thoughtful: what the team is building, how success is measured in the first six months, what mentoring looks like, or the biggest challenge facing the team. Never ask only about salary or leave in a first interview.' },
  ],
};

function personalisedProjectQuestions(profile) {
  const out = [];
  const resume = profile?.parsed_resume_json || {};
  const projects = [].concat(resume.projects || []).filter(Boolean);
  const skills = [].concat(resume.skills || []).filter(Boolean);
  if (projects.length) {
    out.push({
      q: `I see "${String(projects[0]).slice(0, 80)}" on your profile. Explain what it does, your exact role, and the most interesting technical decision you made in it.`,
      keys: ['built', 'role', 'feature', 'decision', 'because', 'result'],
      ideal: 'Describe the problem and users, your personal contribution versus the team\'s, one key technical decision with the alternatives you rejected, and the outcome with any numbers you have.',
    });
  }
  if (skills.length >= 2) {
    out.push({
      q: `Your profile lists ${skills.slice(0, 4).join(', ')}. Pick the one you know best and explain a concept from it that beginners usually get wrong.`,
      keys: ['because', 'example', 'concept', 'mistake', 'works'],
      ideal: 'Pick one skill, name a commonly misunderstood concept, explain it from first principles with a concrete example, and mention how you have used it in a real project.',
    });
  }
  return out;
}

function scoreAnswer(answer, item, mode) {
  const text = norm(answer);
  const nWords = words(answer).length;
  const covered = item.keys.filter(k => text.includes(norm(k)));
  const missed = item.keys.filter(k => !text.includes(norm(k)));
  const coverage = item.keys.length ? covered.length / item.keys.length : 0;
  const sentences = String(answer).split(/[.!?]+/).filter(s => s.trim().length > 2).length;
  const structureSignals = ['first', 'then', 'because', 'for example', 'example', 'result', 'however', 'trade', 'so that', 'in my project', 'i learned', 'situation', 'action']
    .filter(s => text.includes(s)).length;
  const hasNumbers = /\d/.test(answer);
  const technical = clamp(Math.round(1.5 + coverage * 7 + (nWords >= 40 ? 1 : nWords >= 20 ? 0.5 : 0)), 1, 10);
  const clarity = clamp(Math.round(3 + Math.min(sentences, 5) + Math.min(structureSignals, 3) - (nWords > 0 && sentences <= 1 && nWords > 60 ? 2 : 0) - (nWords < 12 ? 2 : 0)), 1, 10);
  const depth = clamp(Math.round(2 + coverage * 5 + Math.min(structureSignals, 3) * 0.7 + (hasNumbers ? 1 : 0) + (nWords >= 80 ? 1 : 0)), 1, 10);
  return { technical, clarity, depth, covered, missed, coverage, nWords };
}

export function makeInterview(mode, profile) {
  const bank = [...(mode === 'project' ? personalisedProjectQuestions(profile) : []), ...(INTERVIEW_BANKS[mode] || INTERVIEW_BANKS.core)];
  let index = -1;
  const scores = [];
  const askNext = () => {
    index += 1;
    if (index >= bank.length) {
      const avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : '–';
      return `That was the last question. **Interview complete** — your average score across ${scores.length} answers was **${avg}/10**.\n\nReview the ideal answers above, note the keywords you missed, then press **Start interview** again or switch modes to practise more.`;
    }
    return `**Question ${index + 1} of ${bank.length}:** ${bank[index].q}`;
  };
  return {
    start() {
      index = -1; scores.length = 0;
      return `Let's begin. I will ask one question at a time and score each answer on technical accuracy, clarity and depth, with an ideal answer to compare against.\n\n${askNext()}`;
    },
    answer(text) {
      if (index < 0) return this.start();
      if (index >= bank.length) return 'The interview is complete. Press **Start interview** to run it again, or pick another mode above.';
      const item = bank[index];
      const s = scoreAnswer(text, item, mode);
      scores.push(Math.round((s.technical + s.clarity + s.depth) / 3));
      const praise = s.coverage >= 0.6 ? 'Good answer — you covered the main points.' : s.coverage >= 0.3 ? 'A reasonable start, but some key points are missing.' : 'That answer needs more substance — compare it with the ideal answer below.';
      const coveredLine = s.covered.length ? `\n\nYou covered: ${s.covered.join(', ')}.` : '';
      const missedLine = s.missed.length ? `\n\nTry to also mention: **${s.missed.join(', ')}**.` : '';
      const lengthLine = s.nWords < 25 ? '\n\nTip: aim for 60–120 words — definition, explanation, then an example.' : '';
      const json = JSON.stringify({ technical: s.technical, clarity: s.clarity, depth: s.depth, ideal: item.ideal });
      return `${praise}${coveredLine}${missedLine}${lengthLine}\n\n\`\`\`json\n${json}\n\`\`\`\n\n${askNext()}`;
    },
  };
}

// ---------------------------------------------------------------------------
// Quiz bank (built-in, offline)
// ---------------------------------------------------------------------------
// Each entry: [question, [options], correctIndex, explanation]
const QUIZ_BANK = {
  'Operating Systems': [
    ['Which condition is NOT required for a deadlock?', ['Mutual exclusion', 'Hold and wait', 'Preemption', 'Circular wait'], 2, 'Deadlock needs NO preemption. Being able to preempt resources prevents it.'],
    ['Which scheduling algorithm can cause starvation of long processes?', ['FCFS', 'SJF', 'Round Robin', 'FIFO'], 1, 'Shortest Job First keeps picking short jobs, so long jobs may wait indefinitely. Aging fixes this.'],
    ['A page fault occurs when…', ['The page is in cache', 'The referenced page is not in main memory', 'The TLB is full', 'A process terminates'], 1, 'The OS must load the page from disk into a frame, possibly evicting another page.'],
    ['Threads of the same process share…', ['Stack', 'Program counter', 'Address space', 'Registers'], 2, 'Threads share code, heap and files, but each has its own stack, registers and PC.'],
    ['Which page replacement algorithm can suffer from Belady\'s anomaly?', ['LRU', 'Optimal', 'FIFO', 'Clock'], 2, 'With FIFO, more frames can sometimes cause more page faults.'],
    ['A binary semaphore is most similar to…', ['A mutex', 'A monitor', 'A pipe', 'A socket'], 0, 'Both allow only one thread in the critical section at a time.'],
    ['Thrashing happens when…', ['CPU is idle', 'Processes spend more time paging than executing', 'Too many threads run', 'Disk is full'], 1, 'The working set does not fit in memory, so page faults dominate.'],
    ['Round Robin performance depends most on…', ['Number of processes', 'Time quantum size', 'Memory size', 'Disk speed'], 1, 'Too small a quantum wastes time on context switches; too large behaves like FCFS.'],
    ['Which of these is stored in the Process Control Block?', ['Process state and registers', 'Source code', 'User passwords', 'File contents'], 0, 'The PCB holds state, PC, registers, scheduling and memory info.'],
    ['Banker\'s algorithm is used for…', ['Deadlock detection', 'Deadlock avoidance', 'Memory allocation', 'Disk scheduling'], 1, 'It grants requests only if the resulting state is safe.'],
    ['External fragmentation is a problem in…', ['Paging', 'Segmentation with variable partitions', 'Virtual memory', 'TLB'], 1, 'Free memory gets split into small unusable holes. Paging avoids it.'],
    ['In demand paging, pages are loaded…', ['All at process start', 'Only when referenced', 'At compile time', 'By the user'], 1, 'Lazy loading: a page is brought in on its first reference (page fault).'],
  ],
  'DBMS': [
    ['Which normal form removes transitive dependencies?', ['1NF', '2NF', '3NF', 'None of these'], 2, '3NF removes transitive dependencies of non-key attributes on the key.'],
    ['Which clause filters groups after GROUP BY?', ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'], 1, 'HAVING filters aggregated groups; WHERE filters rows before grouping.'],
    ['A candidate key is…', ['Any super key', 'A minimal super key', 'A foreign key', 'A key with NULLs'], 1, 'Removing any attribute from a candidate key breaks uniqueness.'],
    ['ACID: the "I" stands for…', ['Integrity', 'Isolation', 'Indexing', 'Inheritance'], 1, 'Isolation makes concurrent transactions appear to run serially.'],
    ['Which join returns all rows from the left table?', ['Inner join', 'Left outer join', 'Cross join', 'Self join'], 1, 'Unmatched right-side columns are filled with NULL.'],
    ['A clustered index means…', ['Many indexes per table', 'Rows stored in index order', 'Index on text only', 'No index'], 1, 'The table data itself is ordered by the clustered index key; only one per table.'],
    ['Which SQL command removes a table structure completely?', ['DELETE', 'TRUNCATE', 'DROP', 'REMOVE'], 2, 'DROP deletes the table definition and data. DELETE removes rows.'],
    ['Referential integrity is enforced by…', ['Primary keys', 'Foreign keys', 'Indexes', 'Views'], 1, 'Every foreign key value must match an existing primary key or be NULL.'],
    ['2NF removes…', ['Transitive dependency', 'Partial dependency', 'Multivalued dependency', 'Join dependency'], 1, 'Non-key attributes must depend on the whole composite key.'],
    ['Which data structure is used for most database indexes?', ['Hash table only', 'B+ tree', 'Linked list', 'Stack'], 1, 'B+ trees give shallow, balanced search and fast range scans via linked leaves.'],
    ['A transaction that is rolled back shows which ACID property?', ['Durability', 'Atomicity', 'Consistency', 'Isolation'], 1, 'All-or-nothing: partial changes are undone.'],
    ['COUNT(*) in SQL counts…', ['Non-null values only', 'All rows including NULLs', 'Distinct rows', 'Columns'], 1, 'COUNT(*) counts rows; COUNT(column) skips NULLs in that column.'],
  ],
  'Computer Networks': [
    ['Which protocol maps an IP address to a MAC address?', ['DNS', 'ARP', 'DHCP', 'ICMP'], 1, 'ARP resolves IP addresses to MAC addresses on a local network.'],
    ['TCP is…', ['Connectionless and unreliable', 'Connection-oriented and reliable', 'Only for streaming', 'A network layer protocol'], 1, 'TCP uses a handshake, ACKs and retransmission for reliable ordered delivery.'],
    ['DNS normally uses which port?', ['80', '443', '53', '25'], 2, 'DNS queries use UDP port 53 (TCP for large responses).'],
    ['Which OSI layer handles routing?', ['Data link', 'Network', 'Transport', 'Session'], 1, 'The network layer (IP) routes packets between networks.'],
    ['HTTPS runs on port…', ['80', '443', '8080', '21'], 1, 'HTTP is 80; HTTPS (HTTP over TLS) is 443.'],
    ['A switch forwards frames based on…', ['IP addresses', 'MAC addresses', 'Port numbers', 'URLs'], 1, 'Switches learn MAC addresses per port. Routers use IP addresses.'],
    ['Which protocol automatically assigns IP addresses?', ['ARP', 'DNS', 'DHCP', 'FTP'], 2, 'DHCP leases IP address, gateway and DNS settings to clients.'],
    ['UDP is preferred for…', ['File transfer', 'Email', 'Live video streaming', 'Banking transactions'], 2, 'Low latency matters more than perfect delivery for live media.'],
    ['The TCP three-way handshake sequence is…', ['SYN, ACK, SYN-ACK', 'SYN, SYN-ACK, ACK', 'ACK, SYN, FIN', 'SYN, FIN, ACK'], 1, 'Client SYN, server SYN-ACK, client ACK — then data flows.'],
    ['Which status code means "Not Found"?', ['200', '301', '404', '500'], 2, '4xx are client errors; 404 is Not Found. 500 is a server error.'],
    ['IPv4 addresses are how many bits?', ['16', '32', '64', '128'], 1, 'IPv4 is 32 bits; IPv6 is 128 bits.'],
    ['Ping uses which protocol?', ['TCP', 'UDP', 'ICMP', 'HTTP'], 2, 'Ping sends ICMP echo requests and waits for echo replies.'],
  ],
  'OOP': [
    ['Which concept lets a subclass give its own version of a parent method?', ['Encapsulation', 'Overloading', 'Overriding', 'Abstraction'], 2, 'Method overriding redefines an inherited method; calls resolve at runtime.'],
    ['Encapsulation means…', ['Hiding data behind methods', 'Multiple inheritance', 'Copying objects', 'Static binding'], 0, 'Private fields with controlled public access protect invariants.'],
    ['Method overloading is decided at…', ['Runtime', 'Compile time', 'Link time', 'Never'], 1, 'Overloading differs by parameter list, resolved by the compiler.'],
    ['An interface in Java…', ['Can be instantiated', 'Defines a contract of methods', 'Must contain fields', 'Replaces classes'], 1, 'Classes implement interfaces; interfaces cannot be instantiated directly.'],
    ['"Has-a" relationship describes…', ['Inheritance', 'Composition', 'Polymorphism', 'Abstraction'], 1, 'A Car has-an Engine: composition. "Is-a" is inheritance.'],
    ['Which keyword prevents a Java class from being inherited?', ['static', 'final', 'abstract', 'private'], 1, 'A final class cannot be extended; final methods cannot be overridden.'],
    ['Runtime polymorphism is achieved through…', ['Overloading', 'Overriding with dynamic dispatch', 'Constructors', 'Static methods'], 1, 'The object\'s actual type decides which overridden method runs.'],
    ['A constructor…', ['Returns a value', 'Initialises a new object', 'Must be static', 'Is inherited'], 1, 'Constructors have the class name and no return type.'],
    ['Abstraction is best shown by…', ['Private variables', 'An interface hiding implementation', 'A long method', 'Global variables'], 1, 'Users see what it does, not how.'],
    ['In Python, a tuple differs from a list because it is…', ['Faster always', 'Immutable', 'Unordered', 'Typed'], 1, 'Tuples cannot be changed after creation; lists can.'],
    ['Which access modifier is most restrictive in Java?', ['public', 'protected', 'default', 'private'], 3, 'Private members are visible only within the class.'],
    ['SOLID: the "S" stands for…', ['Static', 'Single responsibility', 'Subclassing', 'Separation'], 1, 'A class should have one reason to change.'],
  ],
  'Data Structures': [
    ['Binary search requires the array to be…', ['Unsorted', 'Sorted', 'Small', 'Of integers only'], 1, 'It discards half the range each step, which needs sorted order.'],
    ['Which structure gives LIFO order?', ['Queue', 'Stack', 'Heap', 'Graph'], 1, 'Last In, First Out: push and pop at the top.'],
    ['Average lookup time in a hash map is…', ['O(n)', 'O(log n)', 'O(1)', 'O(n log n)'], 2, 'Hashing gives constant average time; worst case is O(n) with collisions.'],
    ['BFS on a graph uses a…', ['Stack', 'Queue', 'Priority queue', 'Set only'], 1, 'A queue explores level by level, finding shortest unweighted paths.'],
    ['Inorder traversal of a BST gives…', ['Random order', 'Sorted order', 'Reverse order', 'Level order'], 1, 'Left-root-right visits keys in ascending order.'],
    ['Which sort is stable and O(n log n) in the worst case?', ['Quicksort', 'Merge sort', 'Bubble sort', 'Selection sort'], 1, 'Merge sort guarantees O(n log n) and preserves equal-element order.'],
    ['A linked list beats an array at…', ['Random access', 'Insert/delete at a known position', 'Cache locality', 'Binary search'], 1, 'Pointer changes are O(1) once you are at the node.'],
    ['Floyd\'s cycle detection uses…', ['Two pointers at different speeds', 'A hash set only', 'Recursion', 'Sorting'], 0, 'Slow and fast pointers meet inside a cycle. O(1) space.'],
    ['A heap is typically implemented using…', ['Linked list', 'Array', 'Hash map', 'Tree of pointers'], 1, 'Parent/children indices are computed arithmetically in an array.'],
    ['Dynamic programming needs…', ['Greedy choice', 'Overlapping subproblems', 'Sorted input', 'Recursion only'], 1, 'Plus optimal substructure; results are stored and reused.'],
    ['Two Sum in O(n) uses…', ['Nested loops', 'A hash map of complements', 'Sorting only', 'A stack'], 1, 'For each x, check if target − x was already seen.'],
    ['Worst-case quicksort complexity is…', ['O(n log n)', 'O(n²)', 'O(n)', 'O(log n)'], 1, 'Bad pivots (e.g. sorted input, first-element pivot) degrade it.'],
  ],
  'Aptitude': [
    ['If a train travels 120 km in 2 hours, its average speed is…', ['40 km/h', '50 km/h', '60 km/h', '80 km/h'], 2, 'Speed = distance / time = 120 / 2 = 60 km/h.'],
    ['What is 15% of 200?', ['20', '25', '30', '35'], 2, '0.15 × 200 = 30.'],
    ['Next in series: 2, 6, 12, 20, 30, …', ['36', '40', '42', '44'], 2, 'Differences increase by 2: +4, +6, +8, +10, +12 → 42.'],
    ['If 5 workers finish a job in 12 days, 10 workers take…', ['3 days', '6 days', '10 days', '24 days'], 1, 'Work = 60 worker-days; 60 / 10 = 6 days.'],
    ['The average of 10, 20, 30, 40 is…', ['20', '25', '30', '35'], 1, 'Sum 100 / 4 = 25.'],
    ['A price rises from ₹500 to ₹600. Percentage increase?', ['10%', '15%', '20%', '25%'], 2, '100 / 500 × 100 = 20%.'],
    ['If x + 1/x = 5, then x² + 1/x² = …', ['21', '23', '25', '27'], 1, 'Square both sides: x² + 2 + 1/x² = 25, so the value is 23.'],
    ['Probability of getting heads twice in two coin tosses?', ['1/2', '1/3', '1/4', '3/4'], 2, 'Only HH out of 4 equally likely outcomes.'],
    ['Simple interest on ₹1000 at 10% for 3 years is…', ['₹100', '₹300', '₹330', '₹1000'], 1, 'SI = PRT/100 = 1000 × 10 × 3 / 100 = ₹300.'],
    ['If A is twice as old as B, and together they are 36, A is…', ['18', '24', '12', '30'], 1, '2B + B = 36 → B = 12, A = 24.'],
    ['How many ways to arrange the letters of "CAT"?', ['3', '6', '9', '12'], 1, '3! = 6 permutations.'],
    ['A shopkeeper sells at ₹450 with 10% loss. Cost price?', ['₹400', '₹480', '₹500', '₹550'], 2, '450 is 90% of CP, so CP = 450 / 0.9 = ₹500.'],
  ],
};

export const QUIZ_SUBJECTS = Object.keys(QUIZ_BANK);
export const QUIZ_TOTAL = Object.values(QUIZ_BANK).reduce((s, a) => s + a.length, 0);

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function seededShuffle(arr, seedStr) {
  const a = [...arr];
  let h = hashSeed(seedStr) || 1;
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const toQuestion = (subject, [q, options, answer, explain], seedStr) => {
  const order = seededShuffle(options.map((t, i) => [t, i]), seedStr + q);
  return { subject, q, options: order.map(x => x[0]), answer: order.findIndex(x => x[1] === answer), explain };
};

export function dailyQuiz(dateStr) {
  // One question per subject, deterministic for the date: everyone gets the
  // same set on the same day, and it changes tomorrow.
  return QUIZ_SUBJECTS.map(subject => {
    const bank = QUIZ_BANK[subject];
    const idx = hashSeed(dateStr + '|' + subject) % bank.length;
    return toQuestion(subject, bank[idx], dateStr);
  });
}

const SUBJECT_ALIASES = [
  [/operating|os\b|deadlock|scheduling|paging/, 'Operating Systems'],
  [/dbms|database|sql|normal/, 'DBMS'],
  [/network|tcp|udp|dns|http|osi/, 'Computer Networks'],
  [/oop|object|java|python|programming|inheritance|polymorphism/, 'OOP'],
  [/data structure|dsa|algorithm|sorting|tree|graph|linked|stack|queue/, 'Data Structures'],
  [/aptitude|quant|maths|math|reasoning|percentage|probability/, 'Aptitude'],
];

export function practiceQuiz(topic, dateStr = '') {
  const t = norm(topic);
  const alias = SUBJECT_ALIASES.find(([re]) => re.test(t));
  if (alias) {
    const subject = alias[1];
    const picked = seededShuffle(QUIZ_BANK[subject], dateStr + '|' + t).slice(0, 5);
    return { qs: picked.map(q => toQuestion(subject, q, dateStr + t)), note: '' };
  }
  // Keyword search across the whole bank.
  const hits = [];
  for (const [subject, bank] of Object.entries(QUIZ_BANK)) {
    for (const q of bank) if (norm(q[0] + ' ' + q[3]).includes(t)) hits.push([subject, q]);
  }
  if (hits.length) {
    const picked = seededShuffle(hits, dateStr + '|' + t).slice(0, 5);
    return { qs: picked.map(([s, q]) => toQuestion(s, q, dateStr + t)), note: hits.length < 5 ? `Only ${hits.length} built-in question(s) match "${topic}", so this set is shorter.` : '' };
  }
  return { qs: [], note: `No built-in questions for "${topic}" yet. Try: ${QUIZ_SUBJECTS.join(', ')}.` };
}

// ---------------------------------------------------------------------------
// Extractive summariser
// ---------------------------------------------------------------------------
function splitSentences(text) {
  return String(text || '')
    .replace(/\r/g, '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map(s => s.replace(/^#+\s*/, '').trim())
    .filter(s => s.length > 25 && /[a-zA-Z]/.test(s));
}

export function summarise(text, style = 'exam') {
  const raw = String(text || '').trim();
  const sentences = splitSentences(raw);
  if (sentences.length < 3) {
    return `**Summary**\n\n${raw || 'Nothing to summarise yet.'}\n\n*This text is too short for extractive summarisation, so it is shown as-is. Paste longer notes for key points, definitions and viva questions.*`;
  }
  const freq = {};
  for (const w of words(raw)) if (!STOP.has(w) && w.length > 2) freq[w] = (freq[w] || 0) + 1;
  const keywords = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([w]) => w);
  const scored = sentences.map((s, i) => {
    const ws = words(s).filter(w => !STOP.has(w));
    const score = ws.reduce((sum, w) => sum + (freq[w] || 0), 0) / Math.max(ws.length, 1)
      + (i < 3 ? 1.5 : 0) // lead sentences usually carry the topic
      + (/is defined as|refers to|means|important|key|note/i.test(s) ? 2 : 0);
    return { s, i, score };
  });
  const counts = { short: 6, detailed: 12, exam: 9 };
  const top = [...scored].sort((a, b) => b.score - a.score).slice(0, Math.min(counts[style] || 8, sentences.length))
    .sort((a, b) => a.i - b.i);
  const definitions = sentences.filter(s => /\b(is|are|refers to|means|defined as)\b/i.test(s) && s.length < 220).slice(0, 6);
  const headings = raw.split('\n').map(l => l.trim()).filter(l => /^#{1,4}\s/.test(l) || (/^[A-Z][A-Za-z ]{2,40}:?$/.test(l) && l.split(' ').length <= 5)).slice(0, 6)
    .map(l => l.replace(/^#+\s*/, '').replace(/:$/, ''));
  const vivaBase = headings.length ? headings : keywords.slice(0, 5);
  const viva = vivaBase.slice(0, 5).map(h => `Explain "${h}" in your own words, with one example.`);

  let out = `**Key terms:** ${keywords.slice(0, 8).join(', ')}\n\n## Summary\n${top.map(x => `- ${x.s}`).join('\n')}`;
  if (style !== 'short' && definitions.length) out += `\n\n## Definitions found in your notes\n${definitions.map(d => `- ${d}`).join('\n')}`;
  if (style === 'exam') {
    out += `\n\n## Probable viva questions\n${viva.map((q, i) => `${i + 1}. ${q}`).join('\n')}`;
    out += `\n\n## Last-minute checklist\n${keywords.slice(0, 5).map(k => `- Can I define and give an example of **${k}**?`).join('\n')}`;
  }
  out += `\n\n*Generated offline by extracting the most information-dense sentences from your own notes — nothing was added from outside, so check facts against the original.*`;
  return out;
}

// ---------------------------------------------------------------------------
// Resume parser (plain text / markdown)
// ---------------------------------------------------------------------------
const SKILL_DICTIONARY = ['JavaScript', 'TypeScript', 'React', 'Angular', 'Vue', 'Node.js', 'Express', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'PHP', 'Ruby', 'Kotlin', 'Swift', 'Flutter', 'React Native', 'HTML', 'CSS', 'Tailwind', 'SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Firebase', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Git', 'GitHub', 'Linux', 'REST API', 'GraphQL', 'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'scikit-learn', 'Pandas', 'NumPy', 'Data Structures', 'Algorithms', 'Operating Systems', 'DBMS', 'Computer Networks', 'OOP', 'System Design', 'Figma', 'Excel', 'Power BI', 'Tableau', 'Selenium', 'JUnit', 'Jest', 'Spring Boot', 'Django', 'Flask', 'Next.js', 'Vite', 'Webpack'];

export function parseResume(text) {
  const raw = String(text || '');
  const lower = ' ' + norm(raw) + ' ';
  const skills = SKILL_DICTIONARY.filter(s => {
    const key = norm(s).replace('.', ' ');
    return lower.includes(' ' + key + ' ') || lower.includes(' ' + norm(s) + ' ') || raw.toLowerCase().includes(s.toLowerCase());
  });
  const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
  const section = names => {
    const start = lines.findIndex(l => names.some(n => new RegExp('^' + n + '\\b', 'i').test(l.replace(/[#*:]/g, '').trim())));
    if (start < 0) return [];
    const out = [];
    for (let i = start + 1; i < lines.length && out.length < 6; i++) {
      const l = lines[i];
      if (/^(skills|projects|experience|internships?|education|achievements|certifications|summary|objective|contact)\b/i.test(l.replace(/[#*:]/g, '').trim()) && l.length < 40) break;
      if (l.length > 3) out.push(l.replace(/^[-•*]\s*/, ''));
    }
    return out;
  };
  const projects = section(['projects?', 'personal projects', 'academic projects']);
  const internships = section(['internships?', 'experience', 'work experience', 'employment']);
  const education = section(['education', 'academic background', 'qualifications']);
  const hasEmail = /[\w.+-]+@[\w-]+\.[\w.]+/.test(raw);
  const hasLinks = /(github\.com|linkedin\.com|leetcode\.com)/i.test(raw);
  const quantified = (raw.match(/\d+\s*(%|users|ms|seconds|x\b|\+)/gi) || []).length;
  const actionVerbs = (raw.match(/\b(built|developed|designed|implemented|led|improved|reduced|increased|automated|deployed|created|optimised|optimized)\b/gi) || []).length;

  let score = 20;
  score += Math.min(skills.length, 12) * 2.5;          // up to 30
  score += projects.length ? 15 : 0;
  score += internships.length ? 12 : 0;
  score += education.length ? 8 : 0;
  score += hasEmail ? 5 : 0;
  score += hasLinks ? 5 : 0;
  score += Math.min(quantified, 3) * 2;                // up to 6
  score += Math.min(actionVerbs, 4);                   // up to 4
  score = clamp(Math.round(score), 5, 97);

  const tips = [];
  if (!hasLinks) tips.push('Add a links row with your GitHub and LinkedIn (and LeetCode) URLs.');
  if (quantified < 2) tips.push('Quantify impact in project bullets, e.g. "cut load time 40%" or "used by 200+ students".');
  if (skills.length < 8) tips.push('List more concrete technical skills — recruiters and ATS filters scan for exact keywords.');
  if (!projects.length) tips.push('Add a Projects section with 2–3 projects, the stack used, and your personal contribution.');
  if (!internships.length) tips.push('No internship/experience section found — add internships, freelance work, or open-source contributions if you have any.');
  if (actionVerbs < 3) tips.push('Start bullets with strong action verbs: built, implemented, automated, reduced.');
  if (!education.length) tips.push('Add an Education section with degree, college, year and CGPA.');
  if (!tips.length) tips.push('Strong resume. Keep it to one page and tailor the skills order to each job description.');

  return { skills, projects, internships, education, ats_score: score, tips: tips.slice(0, 5) };
}

// ---------------------------------------------------------------------------
// Offline code review for the daily challenge
// ---------------------------------------------------------------------------
const TOPIC_EXPECTATIONS = [
  [/hash|two sum|anagram/i, [['hash map / dictionary / object', /map|dict|{|unordered_map|hashmap/i]], 'A hash map gives O(1) average lookups for this problem.'],
  [/stack|parenthes/i, [['a stack', /stack|push|append|pop/i]], 'A stack models last-opened-first-closed matching.'],
  [/linked list/i, [['pointer manipulation (prev/current/next)', /prev|next|current|curr|head/i]], 'Track prev, current and next pointers while rewiring.'],
  [/binary search/i, [['low/high/mid pointers', /mid|low|high|left|right/i]], 'Halve the range each step for O(log n).'],
  [/sliding window|substring/i, [['a sliding window with two pointers', /left|right|window|start|end/i], ['a set/map of seen characters', /set|map|dict|seen/i]], 'Expand the right edge, shrink from the left on repeats.'],
  [/dynamic|subarray|stairs|coin/i, [['DP state (dp array or rolling variables)', /dp|prev|best|memo/i]], 'Define the state clearly: what does dp[i] mean?'],
  [/graph|island|dfs|bfs/i, [['DFS or BFS traversal', /dfs|bfs|stack|queue|visited|recur/i]], 'Mark cells visited so each is processed once.'],
  [/tree|ancestor|bst/i, [['tree traversal / BST ordering', /left|right|root|node/i]], 'Use the BST ordering to decide which side to descend.'],
  [/sorting|interval/i, [['sorting first', /sort/i]], 'Sorting by start time makes overlaps easy to merge.'],
  [/two pointers|rain water|stock/i, [['two pointers or a running best', /left|right|best|min|max|profit/i]], 'Track the best-so-far value in one pass.'],
];

export function reviewCode({ title = '', topic = '', code = '', language = '' }) {
  const src = String(code || '');
  const checks = [];
  const add = (ok, label) => checks.push({ ok, label });
  add(src.trim().length >= 40, 'Solution has enough substance (not just a stub)');
  add(/\b(return|print|console\.log|System\.out)\b/.test(src), 'Produces a result (return/print)');
  add(/\b(for|while)\b/.test(src) || /\b\w+\s*\([^)]*\)\s*\{?[^}]*\b\1\s*\(/.test(src) || /recursi/i.test(src), 'Uses iteration or recursion to process the input');
  add(/map|dict|set|stack|queue|list|array|vector|heap|deque|\{\}|\[\]|set\(|new Map|new Set/i.test(src), 'Uses a suitable data structure');
  add(/o\(|complexity|time:|space:/i.test(src), 'States time/space complexity (add a comment like `// O(n) time, O(1) space`)');
  add(/if\b[^\n]*(null|none|empty|==\s*0|length|size|not\s+\w+|len\()/i.test(src) || /edge|empty/i.test(src), 'Handles an edge case (empty/null/single element)');
  add(!/TODO|pass\s*$|\.\.\./m.test(src), 'No TODOs or placeholders left');

  let topicNote = '';
  for (const [re, expectations, note] of TOPIC_EXPECTATIONS) {
    if (re.test(title + ' ' + topic)) {
      for (const [label, pattern] of expectations) add(pattern.test(src), `Uses ${label}`);
      topicNote = note;
      break;
    }
  }
  const passed = checks.filter(c => c.ok).length;
  const ratio = passed / checks.length;
  const verdict = ratio >= 0.75 ? 'strong' : ratio >= 0.5 ? 'promising' : 'needs work';
  const lines = checks.map(c => `- ${c.ok ? '✅' : '⬜'} ${c.label}`).join('\n');
  const text = `**Offline review** (heuristic checks on your ${language || 'code'} — this does not run your code, so test it against the example and edge cases yourself).\n\n${lines}\n\n${topicNote ? `**Hint for this problem:** ${topicNote}\n\n` : ''}**Verdict:** ${verdict === 'strong' ? 'Strong attempt — the structure looks right. Now verify with tricky inputs (empty, single element, duplicates, maximum size).' : verdict === 'promising' ? 'Promising, but a few checks above are missing. Address them, then test edge cases.' : 'Needs more work — start from the hint, write the brute force first, then optimise.'}`;
  return { text, ok: ratio >= 0.75, verdict, passed, total: checks.length };
}
