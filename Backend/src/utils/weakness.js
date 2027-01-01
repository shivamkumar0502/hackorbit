const {practicePlan}=require('./practiceGrowth');
const names={array:'Arrays',linkedList:'Linked lists',graph:'Graphs',dp:'Dynamic programming',string:'Strings',hash:'Hashing',twoPointers:'Two pointers',slidingWindow:'Sliding window',prefix:'Prefix sums',binarySearch:'Binary search',sorting:'Sorting',stack:'Stacks',queue:'Queues',tree:'Trees',bst:'Binary search trees',dsu:'Disjoint sets',greedy:'Greedy',heap:'Heaps',bit:'Bit manipulation',math:'Mathematics',backtracking:'Backtracking'};
const core={
 array:'How would you find the largest contiguous sum in an array that may contain only negative numbers?',linkedList:'How do you detect a cycle in a linked list without extra memory, and why must the two pointers meet?',
 graph:'When do you choose BFS over DFS? Explain with a shortest-path example and a disconnected graph.',dp:'How do you find the state, recurrence and base cases for a knapsack-style problem?',
 string:'How would you check whether two long strings are rearrangements of each other, and what changes for Unicode text?',hash:'How does a hash map turn a pair-sum search from quadratic to linear, and what happens with duplicates?',
 twoPointers:'Why is it safe to discard one side when you move a pointer in the trapped rainwater problem?',slidingWindow:'How do you decide when to shrink a sliding window? Use a longest-unique-substring example.',
 prefix:'How do prefix sums answer many range queries, and what would you do if values also change?',binarySearch:'How do you binary search on an answer range instead of an array? State the condition that must be monotonic.',
 sorting:'How can merge sort count inversions, and how are equal values handled?',stack:'How does a monotonic stack find the next greater element in linear time? Explain the amortized cost.',
 queue:'How does a deque produce every sliding-window maximum in linear time?',tree:'How would you compute the height and subtree sizes of a very deep tree without recursion?',
 bst:'How would you validate a binary search tree? Why is checking only the direct children not enough?',dsu:'How do path compression and union by size keep a disjoint set fast?',
 greedy:'How would you prove that choosing the meeting that ends first is optimal?',heap:'How would you return the k largest values of a stream that does not fit in memory?',
 bit:'How does XOR find the only unpaired number, and how would you extend it to two unpaired numbers?',math:'Why does the Euclidean algorithm finish in logarithmic time?',backtracking:'How do you avoid repeated work and undo choices correctly in a backtracking search?',
};
const label=topic=>names[topic]||topic;
// Topics with real incorrect submissions, most in need of practice first. Execution errors do not count.
function weakTopics(problems,submissions,limit=3){
 const plan=practicePlan(problems,submissions),titles=new Map(problems.map(p=>[String(p._id),p]));
 return plan.topics.filter(t=>t.wrong>0).sort((a,b)=>b.priority-a.priority||a.topic.localeCompare(b.topic)).slice(0,limit).map(t=>({topic:t.topic,label:label(t.topic),wrong:t.wrong,
  missed:[...new Set(submissions.filter(s=>s.status==='wrong'&&titles.get(String(s.problemId))?.tags===t.topic).map(s=>titles.get(String(s.problemId)).title))].slice(0,3)}));
}
// Five questions from the same evidence, used when AI questions are unavailable.
function weaknessQuestions(topics){
 const questions=[];
 for(const t of topics)questions.push({title:`${t.label}: core idea`,prompt:`${core[t.topic]||`Explain the key idea behind ${t.label.toLowerCase()} problems.`} Explain your reasoning, complexity and edge cases.`,checklist:['State the invariant or condition your approach relies on','Give time and space complexity','Name at least two edge cases']});
 for(const t of topics)for(const title of t.missed)questions.push({title:`${t.label}: ${title}`,prompt:`You submitted an incorrect solution to "${title}". Explain the correct approach from the beginning, and describe the input that would break a wrong attempt.`,checklist:['Describe the approach before any code','Trace one small example','Identify the edge case you missed']});
 questions.push({title:'Choosing the pattern',prompt:`You see a new problem. What clues tell you that it needs ${topics.map(t=>t.label.toLowerCase()).join(' or ')}? Give one example and one misleading clue.`,checklist:['Link clues to constraints','Compare with an alternative approach','Mention when the pattern fails']});
 questions.push({title:'Testing your solution',prompt:`How would you test a ${topics[0].label.toLowerCase()} solution before submitting it?`,checklist:['Smallest and largest inputs','Duplicates, negatives or empty cases','Compare with a slow correct solution']});
 questions.push({title:'Trade-offs',prompt:`Take one ${topics[0].label.toLowerCase()} solution you know. How would you change it if memory were very limited?`,checklist:['State what is stored','Explain the time cost of saving memory','Say when the change is worth it']});
 questions.push({title:'Learning from mistakes',prompt:'Describe a mistake you made in a recent coding problem and the habit that would prevent it next time.',checklist:['Describe the exact mistake','Explain how you found it','Give a concrete habit']});
 return questions.slice(0,5);
}
module.exports={weakTopics,weaknessQuestions,label};
