// Twelve additional original hard exercises. Same contract format as functionContracts.js.
const specs=[];
function add(spec){specs.push(spec);}
add({key:'split-load',title:'Smallest Heaviest Load',tags:'binarySearch',ret:'L',params:[['A','nums'],['I','groups']],read:'nKA',time:'O(n log total)',space:'O(1)',
 statement:'Given positive nums and groups, split nums into exactly groups nonempty contiguous parts. Return the smallest possible value of the largest part sum.',
 legacy:'Read n and groups then n positive integers. Split the sequence into exactly groups nonempty contiguous parts and print the smallest possible largest part sum. 1 <= groups <= n <= 100000; 1 <= value <= 1000000.',
 cases:[['5 2 7 2 5 10 8','18'],['4 4 1 9 3 2','9'],['1 1 6','6'],['5 1 1000000 1000000 1000000 1000000 1000000','5000000']],
 hints:['Guess a limit: can the sequence be split so that no part exceeds it?','A larger limit never needs more parts, so binary search the limit between the maximum value and the total.'],
 cpp:`long long left = *max_element(nums.begin(), nums.end()), right = accumulate(nums.begin(), nums.end(), 0LL);
while (left < right) {
    long long limit = (left+right)/2, sum = 0; int parts = 1;
    for (int value : nums) { if (sum+value > limit) { ++parts; sum = 0; } sum += value; }
    if (parts <= groups) right = limit; else left = limit+1;
}
return left;`,
 java:`long left = 0, right = 0;
for (int value : nums) { left = Math.max(left, value); right += value; }
while (left < right) {
    long limit = (left+right)/2, sum = 0; int parts = 1;
    for (int value : nums) { if (sum+value > limit) { ++parts; sum = 0; } sum += value; }
    if (parts <= groups) right = limit; else left = limit+1;
}
return left;`,
 js:`let left=0,right=0; for(const value of nums) { left=Math.max(left,value); right+=value; }
while(left<right) {
    const limit=Math.floor((left+right)/2); let parts=1,sum=0;
    for(const value of nums) { if(sum+value>limit) { ++parts; sum=0; } sum+=value; }
    if(parts<=groups) right=limit; else left=limit+1;
}
return left;`});
add({key:'wildcard-match',title:'Wildcard Name Filter',tags:'dp',ret:'S',params:[['S','pattern'],['S','text']],read:'SS',time:'O(n × m)',space:'O(m)',
 statement:'Given pattern and text, return "YES" if pattern matches the entire text, otherwise "NO". In pattern, ? matches exactly one letter and * matches any sequence of letters, including none.',
 legacy:'Read a pattern and a text. The pattern has lowercase letters, ? (exactly one letter) and * (any sequence, possibly empty). Print YES if the pattern matches the whole text, otherwise NO. Each length <= 1000.',
 cases:[['a*c?e abbcde','YES'],['a?c abbc','NO'],['* z','YES'],['ab* b','NO']],
 hints:['Define state (i, j): does the first i characters of the pattern match the first j letters of the text?','For *, either it matches nothing (i-1, j) or it absorbs one more letter (i, j-1).'],
 cpp:`int m = text.size(); vector<char> dp(m+1); dp[0] = 1;
for (char c : pattern) {
    vector<char> row(m+1); row[0] = c == '*' && dp[0];
    for (int j = 1; j <= m; ++j) row[j] = c == '*' ? (dp[j] || row[j-1]) : (dp[j-1] && (c == '?' || c == text[j-1]));
    dp = row;
}
return dp[m] ? "YES" : "NO";`,
 java:`int m = text.length(); boolean[] dp = new boolean[m+1]; dp[0] = true;
for (char c : pattern.toCharArray()) {
    boolean[] row = new boolean[m+1]; row[0] = c == '*' && dp[0];
    for (int j = 1; j <= m; ++j) row[j] = c == '*' ? (dp[j] || row[j-1]) : (dp[j-1] && (c == '?' || c == text.charAt(j-1)));
    dp = row;
}
return dp[m] ? "YES" : "NO";`,
 js:`const m=text.length; let dp=Array(m+1).fill(false); dp[0]=true;
for(const c of pattern) {
    const row=Array(m+1).fill(false); row[0]=c==='*'&&dp[0];
    for(let j=1;j<=m;++j) row[j]=c==='*' ? dp[j]||row[j-1] : dp[j-1]&&(c==='?'||c===text[j-1]);
    dp=row;
}
return dp[m] ? 'YES' : 'NO';`});
add({key:'covering-window',title:'Shortest Covering Window',tags:'slidingWindow',ret:'I',params:[['S','need'],['S','text']],read:'SS',time:'O(n + m)',space:'O(1)',
 statement:'Given lowercase words need and text, return the length of the shortest contiguous part of text that contains every letter of need with at least the same multiplicity. Return -1 if no such part exists.',
 legacy:'Read lowercase words need and text. Print the length of the shortest substring of text containing every letter of need with at least the same multiplicity, or -1 if none. Each length <= 100000.',
 cases:[['abc adobecodebanc','4'],['aa abca','4'],['a a','1'],['aab ab','-1']],
 hints:['Expand the right edge until every required letter is covered.','Keep one counter of letters still missing; while it is zero, record the length and move the left edge.'],
 cpp:`vector<int> count(26); for (char c : need) ++count[c-'a'];
int missing = need.size(), left = 0, best = INT_MAX;
for (int right = 0; right < (int)text.size(); ++right) {
    if (count[text[right]-'a']-- > 0) --missing;
    while (missing == 0) { best = min(best, right-left+1); if (++count[text[left++]-'a'] > 0) ++missing; }
}
return best == INT_MAX ? -1 : best;`,
 java:`int[] count = new int[26]; for (char c : need.toCharArray()) ++count[c-'a'];
int missing = need.length(), left = 0, best = Integer.MAX_VALUE;
for (int right = 0; right < text.length(); ++right) {
    if (count[text.charAt(right)-'a']-- > 0) --missing;
    while (missing == 0) { best = Math.min(best, right-left+1); if (++count[text.charAt(left++)-'a'] > 0) ++missing; }
}
return best == Integer.MAX_VALUE ? -1 : best;`,
 js:`const count=Array(26).fill(0),at=i=>text.charCodeAt(i)-97; for(const c of need) ++count[c.charCodeAt(0)-97];
let missing=need.length,left=0,best=Infinity;
for(let right=0;right<text.length;++right) {
    if(count[at(right)]-->0) --missing;
    while(missing===0) { best=Math.min(best,right-left+1); if(++count[at(left++)]>0) ++missing; }
}
return best===Infinity ? -1 : best;`});
add({key:'critical-links',title:'Critical Network Links',tags:'graph',ret:'I',params:[['I','n'],['M','edges']],read:'graph',time:'O(n + m)',space:'O(n + m)',
 statement:'Given an undirected graph with vertices 0 to n-1 and its edges, return the number of edges whose removal increases the number of connected components. Repeated edges between the same vertices are allowed and are never critical.',
 legacy:'Read n and m then m undirected edges u v on vertices 0..n-1 (no self-edges, repeated edges allowed). Print how many single edges would increase the number of connected components if removed. 1 <= n <= 10000; 0 <= m <= 20000.',
 cases:[['5 5 0 1 1 2 2 0 1 3 3 4','2'],['3 2 0 1 1 2','2'],['2 2 0 1 0 1','0'],['4 1 2 3','1']],
 hints:['An edge is critical exactly when it lies on no cycle.','In a DFS store the earliest discovery time reachable from each subtree. Skip the edge you arrived by using its index, not the parent vertex, so repeated edges work.'],
 cpp:`vector<vector<pair<int,int>>> graph(n);
for (int i = 0; i < (int)edges.size(); ++i) { graph[edges[i][0]].push_back({edges[i][1], i}); graph[edges[i][1]].push_back({edges[i][0], i}); }
vector<int> seen(n, -1), low(n), from(n, -1), next(n), stack; int clock = 0, critical = 0;
for (int start = 0; start < n; ++start) if (seen[start] == -1) {
    stack.push_back(start); seen[start] = low[start] = clock++;
    while (!stack.empty()) {
        int u = stack.back();
        if (next[u] < (int)graph[u].size()) {
            auto [v, id] = graph[u][next[u]++];
            if (id == from[u]) continue;
            if (seen[v] != -1) low[u] = min(low[u], seen[v]);
            else { from[v] = id; seen[v] = low[v] = clock++; stack.push_back(v); }
        } else {
            stack.pop_back();
            if (!stack.empty()) { int p = stack.back(); low[p] = min(low[p], low[u]); if (low[u] > seen[p]) ++critical; }
        }
    }
}
return critical;`,
 java:`List<List<int[]>> graph = new ArrayList<>(); for (int i = 0; i < n; ++i) graph.add(new ArrayList<>());
for (int i = 0; i < edges.length; ++i) { graph.get(edges[i][0]).add(new int[]{edges[i][1], i}); graph.get(edges[i][1]).add(new int[]{edges[i][0], i}); }
int[] seen = new int[n], low = new int[n], from = new int[n], next = new int[n], stack = new int[n+1];
Arrays.fill(seen, -1); Arrays.fill(from, -1); int clock = 0, critical = 0, size = 0;
for (int start = 0; start < n; ++start) if (seen[start] == -1) {
    stack[size++] = start; seen[start] = low[start] = clock++;
    while (size > 0) {
        int u = stack[size-1];
        if (next[u] < graph.get(u).size()) {
            int[] edge = graph.get(u).get(next[u]++); int v = edge[0];
            if (edge[1] == from[u]) continue;
            if (seen[v] != -1) low[u] = Math.min(low[u], seen[v]);
            else { from[v] = edge[1]; seen[v] = low[v] = clock++; stack[size++] = v; }
        } else {
            --size;
            if (size > 0) { int p = stack[size-1]; low[p] = Math.min(low[p], low[u]); if (low[u] > seen[p]) ++critical; }
        }
    }
}
return critical;`,
 js:`const graph=Array.from({length:n},()=>[]); edges.forEach(([u,v],id)=>{ graph[u].push([v,id]); graph[v].push([u,id]); });
const seen=Array(n).fill(-1),low=Array(n).fill(0),from=Array(n).fill(-1),next=Array(n).fill(0); let clock=0,critical=0;
for(let start=0;start<n;++start) if(seen[start]===-1) {
    const stack=[start]; seen[start]=low[start]=clock++;
    while(stack.length) {
        const u=stack.at(-1);
        if(next[u]<graph[u].length) {
            const [v,id]=graph[u][next[u]++];
            if(id===from[u]) continue;
            if(seen[v]!==-1) low[u]=Math.min(low[u],seen[v]);
            else { from[v]=id; seen[v]=low[v]=clock++; stack.push(v); }
        } else {
            stack.pop();
            if(stack.length) { const p=stack.at(-1); low[p]=Math.min(low[p],low[u]); if(low[u]>seen[p]) ++critical; }
        }
    }
}
return critical;`});
add({key:'merge-piles',title:'Cheapest Pile Merging',tags:'dp',ret:'L',params:[['A','piles']],read:'nA',time:'O(n³)',space:'O(n²)',
 statement:'Given a row of positive piles, repeatedly merge two neighboring piles into one. Each merge costs the combined size. Return the minimum total cost of ending with one pile. A single pile costs 0.',
 legacy:'Read n then n positive pile sizes in a row. A move merges two neighboring piles and costs their combined size. Print the minimum total cost to reach one pile. 1 <= n <= 120; 1 <= size <= 1000000.',
 cases:[['4 4 1 1 4','18'],['3 1 2 3','9'],['1 7','0'],['2 5 6','11']],
 hints:['The final merge joins two neighboring ranges, and its cost is the sum of everything.','best[l][r] = sum(l..r) + min over every split of best[l][split] + best[split+1][r]. Fill by increasing length.'],
 cpp:`int n = piles.size(); vector<long long> prefix(n+1); for (int i = 0; i < n; ++i) prefix[i+1] = prefix[i]+piles[i];
vector<vector<long long>> best(n, vector<long long>(n));
for (int length = 2; length <= n; ++length) for (int l = 0; l+length <= n; ++l) {
    int r = l+length-1; long long cost = LLONG_MAX;
    for (int split = l; split < r; ++split) cost = min(cost, best[l][split]+best[split+1][r]);
    best[l][r] = cost+prefix[r+1]-prefix[l];
}
return best[0][n-1];`,
 java:`int n = piles.length; long[] prefix = new long[n+1]; for (int i = 0; i < n; ++i) prefix[i+1] = prefix[i]+piles[i];
long[][] best = new long[n][n];
for (int length = 2; length <= n; ++length) for (int l = 0; l+length <= n; ++l) {
    int r = l+length-1; long cost = Long.MAX_VALUE;
    for (int split = l; split < r; ++split) cost = Math.min(cost, best[l][split]+best[split+1][r]);
    best[l][r] = cost+prefix[r+1]-prefix[l];
}
return best[0][n-1];`,
 js:`const n=piles.length,prefix=[0]; for(const size of piles) prefix.push(prefix.at(-1)+size);
const best=Array.from({length:n},()=>Array(n).fill(0));
for(let length=2;length<=n;++length) for(let l=0;l+length<=n;++l) {
    const r=l+length-1; let cost=Infinity;
    for(let split=l;split<r;++split) cost=Math.min(cost,best[l][split]+best[split+1][r]);
    best[l][r]=cost+prefix[r+1]-prefix[l];
}
return best[0][n-1];`});
add({key:'max-xor-pair',title:'Strongest XOR Pair',tags:'bit',ret:'I',params:[['A','nums']],read:'nA',time:'O(30 × n)',space:'O(n)',
 statement:'Given nonnegative nums with at least two elements, return the largest value of nums[i] XOR nums[j] for i < j.',
 legacy:'Read n then n nonnegative integers. Print the largest XOR of two values at different positions. 2 <= n <= 50000; 0 <= value < 1073741824.',
 cases:[['6 3 10 5 25 2 8','28'],['3 4 4 4','0'],['2 0 1073741823','1073741823'],['4 1 2 4 7','6']],
 hints:['Build the answer from the highest bit down; a higher bit is worth more than all lower bits together.','Assume the next bit can be 1. Keep the prefixes in a set and check whether two prefixes XOR to the candidate.'],
 cpp:`int best = 0, mask = 0;
for (int bit = 29; bit >= 0; --bit) {
    mask |= 1<<bit; int want = best | (1<<bit);
    unordered_set<int> prefixes; for (int value : nums) prefixes.insert(value & mask);
    for (int prefix : prefixes) if (prefixes.count(prefix ^ want)) { best = want; break; }
}
return best;`,
 java:`int best = 0, mask = 0;
for (int bit = 29; bit >= 0; --bit) {
    mask |= 1<<bit; int want = best | (1<<bit);
    Set<Integer> prefixes = new HashSet<>(); for (int value : nums) prefixes.add(value & mask);
    for (int prefix : prefixes) if (prefixes.contains(prefix ^ want)) { best = want; break; }
}
return best;`,
 js:`let best=0,mask=0;
for(let bit=29;bit>=0;--bit) {
    mask|=1<<bit; const want=best|(1<<bit),prefixes=new Set(nums.map(value=>value&mask));
    for(const prefix of prefixes) if(prefixes.has(prefix^want)) { best=want; break; }
}
return best;`});
add({key:'exact-distinct',title:'Windows With Exact Variety',tags:'slidingWindow',ret:'L',params:[['A','nums'],['I','k']],read:'nKA',time:'O(n)',space:'O(n)',
 statement:'Given nums and k, return the number of contiguous subarrays that contain exactly k different values.',
 legacy:'Read n and k then n integers. Print how many contiguous subarrays contain exactly k distinct values. 1 <= k <= n <= 100000; |value| <= 1000000.',
 cases:[['5 2 1 2 1 2 3','7'],['4 3 5 5 5 5','0'],['1 1 9','1'],['4 1 2 2 3 3','6']],
 hints:['Counting "at most k distinct" is easy with one moving left edge.','Exactly k equals at most k minus at most k-1.'],
 cpp:`auto atMost = [&](int limit) {
    unordered_map<int,int> count; long long total = 0; int left = 0;
    for (int right = 0; right < (int)nums.size(); ++right) {
        ++count[nums[right]];
        while ((int)count.size() > limit) { if (--count[nums[left]] == 0) count.erase(nums[left]); ++left; }
        total += right-left+1;
    }
    return total;
};
return atMost(k)-atMost(k-1);`,
 java:`long answer = 0;
for (int pass = 0; pass < 2; ++pass) {
    Map<Integer,Integer> count = new HashMap<>(); int left = 0, limit = k-pass; long total = 0;
    for (int right = 0; right < nums.length; ++right) {
        count.merge(nums[right], 1, Integer::sum);
        while (count.size() > limit) { if (count.merge(nums[left], -1, Integer::sum) == 0) count.remove(nums[left]); ++left; }
        total += right-left+1;
    }
    answer += pass == 0 ? total : -total;
}
return answer;`,
 js:`function atMost(limit) {
    const count=new Map(); let total=0,left=0;
    for(let right=0;right<nums.length;++right) {
        count.set(nums[right],(count.get(nums[right])||0)+1);
        while(count.size>limit) { const value=nums[left++],rest=count.get(value)-1; if(rest) count.set(value,rest); else count.delete(value); }
        total+=right-left+1;
    }
    return total;
}
return atMost(k)-atMost(k-1);`});
add({key:'queen-layouts',title:'Peaceful Queen Layouts',tags:'backtracking',ret:'I',params:[['I','n']],read:'I',time:'O(n!)',space:'O(n)',
 statement:'Return the number of ways to place n queens on an n by n board so that no two queens share a row, column or diagonal. Rotated and mirrored layouts count separately.',
 legacy:'Read n. Print the number of ways to place n queens on an n by n board with no two sharing a row, column or diagonal. 1 <= n <= 10.',
 cases:[['4','2'],['1','1'],['2','0'],['6','4']],
 hints:['Place exactly one queen per row and move to the next row.','Track used columns, r+c diagonals and r-c diagonals, and undo them when you return.'],
 cpp:`vector<char> column(n), down(2*n), up(2*n); int layouts = 0;
function<void(int)> place = [&](int row) {
    if (row == n) { ++layouts; return; }
    for (int c = 0; c < n; ++c) if (!column[c] && !down[row+c] && !up[row-c+n]) {
        column[c] = down[row+c] = up[row-c+n] = 1; place(row+1); column[c] = down[row+c] = up[row-c+n] = 0;
    }
};
place(0); return layouts;`,
 java:`int full = (1<<n)-1, layouts = 0;
Deque<int[]> stack = new ArrayDeque<>(); stack.push(new int[]{0, 0, 0});
while (!stack.isEmpty()) {
    int[] state = stack.pop();
    if (state[0] == full) { ++layouts; continue; }
    for (int free = full & ~(state[0]|state[1]|state[2]); free != 0; free &= free-1) {
        int bit = free & -free; stack.push(new int[]{state[0]|bit, ((state[1]|bit)<<1)&full, (state[2]|bit)>>1});
    }
}
return layouts;`,
 js:`const column=new Set(),down=new Set(),up=new Set(); let layouts=0;
function place(row) {
    if(row===n) { ++layouts; return; }
    for(let c=0;c<n;++c) if(!column.has(c)&&!down.has(row+c)&&!up.has(row-c)) {
        column.add(c); down.add(row+c); up.add(row-c); place(row+1); column.delete(c); down.delete(row+c); up.delete(row-c);
    }
}
place(0); return layouts;`});
add({key:'nested-boxes',title:'Nested Gift Boxes',tags:'dp',ret:'I',params:[['M','boxes']],read:'nM',time:'O(n log n)',space:'O(n)',
 statement:'Each box is [width, height]. A box fits inside another only if both its width and height are strictly smaller; boxes cannot be rotated. Return the largest number of boxes that can be nested one inside another.',
 legacy:'Read n then n boxes width height. A box fits inside another only when both dimensions are strictly smaller; no rotation. Print the length of the longest nesting chain. 1 <= n <= 100000; 1 <= width,height <= 1000000.',
 cases:[['4 5 4 6 4 6 7 2 3','3'],['3 1 1 1 1 1 1','1'],['1 9 2','1'],['4 2 5 2 6 3 1 4 7','2']],
 hints:['Sort by width, then the question is about heights only.','For equal widths sort heights in decreasing order so two equal widths are never nested. Then find the longest strictly increasing run of heights.'],
 cpp:`sort(boxes.begin(), boxes.end(), [](const vector<int>& a, const vector<int>& b) { return a[0] != b[0] ? a[0] < b[0] : a[1] > b[1]; });
vector<int> tails;
for (const auto& box : boxes) { auto it = lower_bound(tails.begin(), tails.end(), box[1]); if (it == tails.end()) tails.push_back(box[1]); else *it = box[1]; }
return tails.size();`,
 java:`Arrays.sort(boxes, (a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(b[1], a[1]));
int[] tails = new int[boxes.length]; int size = 0;
for (int[] box : boxes) { int at = Arrays.binarySearch(tails, 0, size, box[1]); if (at < 0) at = -at-1; tails[at] = box[1]; if (at == size) ++size; }
return size;`,
 js:`boxes.sort((a,b)=>a[0]-b[0]||b[1]-a[1]); const tails=[];
for(const [,height] of boxes) {
    let left=0,right=tails.length;
    while(left<right) { const mid=(left+right)>>1; if(tails[mid]<height) left=mid+1; else right=mid; }
    tails[left]=height;
}
return tails.length;`});
add({key:'valid-stretch',title:'Longest Balanced Stretch',tags:'stack',ret:'I',params:[['S','brackets']],read:'S',time:'O(n)',space:'O(n)',variants:{java:{space:'O(1)'}},
 statement:'Given a string containing only ( and ), return the length of its longest contiguous part that is correctly balanced. Return 0 if there is none.',
 legacy:'Read a nonempty string of ( and ). Print the length of its longest contiguous balanced part, or 0. Length <= 100000.',
 cases:[['(()())','6'],[')()())','4'],['(','0'],['()(()','2']],
 hints:['Store indices, not characters, so a closing bracket can measure a length.','Keep the index just before the current valid stretch at the bottom of the stack. After a match, the length is i minus the new top.'],
 cpp:`vector<int> stack = {-1}; int best = 0;
for (int i = 0; i < (int)brackets.size(); ++i) {
    if (brackets[i] == '(') { stack.push_back(i); continue; }
    stack.pop_back();
    if (stack.empty()) stack.push_back(i); else best = max(best, i-stack.back());
}
return best;`,
 java:`int best = 0, n = brackets.length();
for (int pass = 0; pass < 2; ++pass) {
    int open = 0, close = 0;
    for (int step = 0; step < n; ++step) {
        char c = brackets.charAt(pass == 0 ? step : n-1-step);
        if ((c == '(') == (pass == 0)) ++open; else ++close;
        if (open == close) best = Math.max(best, 2*close); else if (close > open) open = close = 0;
    }
}
return best;`,
 js:`const stack=[-1]; let best=0;
for(let i=0;i<brackets.length;++i) {
    if(brackets[i]==='(') { stack.push(i); continue; }
    stack.pop();
    if(!stack.length) stack.push(i); else best=Math.max(best,i-stack.at(-1));
}
return best;`});
add({key:'palindrome-cuts',title:'Fewest Mirror Cuts',tags:'dp',ret:'I',params:[['S','word']],read:'S',time:'O(n²)',space:'O(n)',
 statement:'Given a lowercase word, cut it into contiguous pieces so that every piece is a palindrome. Return the minimum number of cuts.',
 legacy:'Read a nonempty lowercase word. Print the minimum number of cuts so that every piece is a palindrome. Length <= 1000.',
 cases:[['aabxb','1'],['abc','2'],['a','0'],['racecar','0']],
 hints:['Let cuts[i] be the answer for the first i letters.','Expand around each center. Each palindrome from l to r offers cuts[l] + 1 for the prefix ending at r.'],
 cpp:`int n = word.size(); vector<int> cuts(n+1); iota(cuts.begin(), cuts.end(), -1);
for (int center = 0; center < n; ++center) for (int even = 0; even < 2; ++even)
    for (int l = center, r = center+even; l >= 0 && r < n && word[l] == word[r]; --l, ++r) cuts[r+1] = min(cuts[r+1], cuts[l]+1);
return cuts[n];`,
 java:`int n = word.length(); int[] cuts = new int[n+1]; for (int i = 0; i <= n; ++i) cuts[i] = i-1;
for (int center = 0; center < n; ++center) for (int even = 0; even < 2; ++even)
    for (int l = center, r = center+even; l >= 0 && r < n && word.charAt(l) == word.charAt(r); --l, ++r) cuts[r+1] = Math.min(cuts[r+1], cuts[l]+1);
return cuts[n];`,
 js:`const n=word.length,cuts=Array.from({length:n+1},(_,i)=>i-1);
for(let center=0;center<n;++center) for(let even=0;even<2;++even)
    for(let l=center,r=center+even;l>=0&&r<n&&word[l]===word[r];--l,++r) cuts[r+1]=Math.min(cuts[r+1],cuts[l]+1);
return cuts[n];`});
add({key:'land-rectangle',title:'Largest Land Rectangle',tags:'stack',ret:'I',params:[['W','grid']],read:'grid',time:'O(rows × cols)',space:'O(cols)',variants:{java:{time:'O(rows × cols²)'}},
 statement:'Given a grid of binary strings, return the area of the largest rectangle made only of 1 cells. Return 0 if there are none.',
 legacy:'Read rows and cols followed by rows binary strings. Print the area of the largest axis-aligned rectangle containing only 1 cells. 1 <= rows,cols <= 200; each string has exactly cols characters.',
 cases:[['4 5 10100 10111 11111 10010','6'],['1 1 0','0'],['1 4 1111','4'],['3 3 010 111 010','3']],
 hints:['For each row, count how many consecutive 1 cells stand above every column.','Each row is now a histogram. Use an increasing stack to find its largest rectangle.'],
 cpp:`int cols = grid[0].size(), best = 0; vector<int> heights(cols+1);
for (const string& row : grid) {
    for (int c = 0; c < cols; ++c) heights[c] = row[c] == '1' ? heights[c]+1 : 0;
    vector<int> stack;
    for (int c = 0; c <= cols; ++c) {
        while (!stack.empty() && heights[stack.back()] > heights[c]) { int h = heights[stack.back()]; stack.pop_back(); best = max(best, h*(c-(stack.empty() ? -1 : stack.back())-1)); }
        stack.push_back(c);
    }
}
return best;`,
 java:`int cols = grid[0].length(), best = 0; int[] heights = new int[cols];
for (String row : grid) {
    for (int c = 0; c < cols; ++c) heights[c] = row.charAt(c) == '1' ? heights[c]+1 : 0;
    for (int c = 0; c < cols; ++c) { int low = heights[c]; for (int left = c; left >= 0 && low > 0; --left) { low = Math.min(low, heights[left]); best = Math.max(best, low*(c-left+1)); } }
}
return best;`,
 js:`const cols=grid[0].length,heights=Array(cols+1).fill(0); let best=0;
for(const row of grid) {
    for(let c=0;c<cols;++c) heights[c]=row[c]==='1' ? heights[c]+1 : 0;
    const stack=[];
    for(let c=0;c<=cols;++c) {
        while(stack.length&&heights[stack.at(-1)]>heights[c]) { const h=heights[stack.pop()]; best=Math.max(best,h*(c-(stack.length ? stack.at(-1) : -1)-1)); }
        stack.push(c);
    }
}
return best;`});
module.exports=specs;
