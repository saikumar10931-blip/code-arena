import {bugs,outputs,type Question} from './missions';

import {practiceFormats,type PracticeFormat,type QuizGame} from './practice-formats';
export {practiceFormats} from './practice-formats';

type Draft = Omit<Question,'answer'|'choices'> & {right:string;wrong:[string,string]};
type Template = (n:number)=>Draft;
function output(code:string,right:unknown,wrongA:unknown,wrongB:unknown,hint:string,why:string,language='Python'):Draft{
  return {prompt:'What does '+language+' print?',code,right:String(right),wrong:[String(wrongA),String(wrongB)],hint,why};
}
function repair(prompt:string,code:string,right:string,a:string,b:string,hint:string,why:string):Draft{
  return {prompt,code,right,wrong:[a,b],hint,why};
}
const tracing: Template[][] = [
  [
    n=>output(`print(${3*n+2} % 3)`,2,n+2,0,'Find the remainder after dividing by 3.','The remainder is 2 because the number is two above a multiple of 3.'),
    n=>output(`print(${2*n+1} // 2)`,n,n+1,n+.5,'Double slash takes the floor.','For positive operands, floor division drops the fractional half.'),
    n=>output(`values = [${n}, ${n+2}, ${n+4}]\nprint(values[1])`,n+2,n,n+4,'Index positions start at zero.','Index 1 selects the second value.'),
    n=>output(`word = "code"\nprint(word[-1] * ${n})`,'e'.repeat(n),'c'.repeat(n),'code'.repeat(n),'Index −1 addresses the last character.','The final character is e. Multiplying the string repeats it.'),
    n=>output(`print(len(list(range(${n}, ${n+3}))))`,3,4,2,'The endpoint is excluded.','The range contains the starting value and the following two numbers.'),
    n=>output(`total = ${n}\ntotal += 3\nprint(total * 2)`,(n+3)*2,(n+2)*2,n*2,'Update total before multiplying.','The augmented assignment adds 3 before the updated value is doubled.'),
    n=>output(`const scores = [${n}, ${n+1}];\nscores.push(${n+2});\nconsole.log(scores.length);`,3,2,4,'push appends an element.','Two initial entries plus one appended entry gives length 3.','JavaScript'),
    n=>output(`console.log("level-" + ${n} + 1);`,'level-'+n+'1','level-'+(n+1),n+1,'Evaluate the additions from left to right.','Both additions concatenate because the left operand is already a string.','JavaScript'),
    n=>output(`print(${n} > 0 and ${n} < ${n})`,'False','True',n,'Both comparisons must hold.','A number is never strictly less than itself, so the conjunction is false.'),
    n=>output(`stats = {"wins": ${n}, "losses": 2}\nprint(stats["wins"] + 1)`,n+1,n,3+n,'Look up only the wins key.','The wins value is retrieved and then incremented for the printed expression.'),
  ],
  [
    n=>output(`nums = [${n}, ${n+1}, ${n+2}, ${n+3}]\nprint(nums[1:3])`,`[${n+1}, ${n+2}]`,`[${n}, ${n+1}]`,`[${n+1}, ${n+2}, ${n+3}]`,'Slice stops before index 3.','Only indices 1 and 2 are included.'),
    n=>output(`print([x * x for x in [${n}, ${n+1}, ${n+2}] if x > ${n}])`,`[${(n+1)**2}, ${(n+2)**2}]`,`[${n**2}, ${(n+1)**2}, ${(n+2)**2}]`,`[${n+1}, ${n+2}]`,'Filter first, then apply the expression.','The smallest input fails the condition. The remaining two inputs are squared.'),
    n=>output(`total = ${n}\nfor i in range(4):\n    if i == 2:\n        continue\n    total += i\nprint(total)`,n+4,n+6,n+1,'continue skips the rest of one iteration.','The loop adds 0, 1 and 3 to the initial total.'),
    n=>output(`print(len({${n}, ${n+1}, ${n}, ${n+2}}))`,3,4,2,'A set stores unique values.','The repeated first value counts once, leaving three distinct values.'),
    n=>output(`counts = {"a": ${n}}\nprint(counts.get("b", 2) + counts["a"])`,n+2,n,2*n+2,'Check which key is absent.','The missing b key yields the default 2. The a key yields its stored value.'),
    n=>output(`def scale(value, factor=3):\n    return value * factor\nprint(scale(${n}) + scale(${n}, 2))`,5*n,6*n,n+5,'The second call supplies its own factor.','The first result is three times the input and the second is twice the input.'),
    n=>output(`const values = [${n}, ${n+1}, ${n+2}];\nconsole.log(values.filter(v => v > ${n}).length);`,2,3,1,'The comparison is strictly greater than.','Exactly the last two entries satisfy the predicate.','JavaScript'),
    n=>output(`const [head, ...tail] = [${n}, ${n+1}, ${n+2}];\nconsole.log(head + tail[1]);`,2*n+2,2*n+1,2*n+3,'The rest array starts at the second original value.','head is the first value; tail[1] is the last original value.','JavaScript'),
    n=>output(`const value = ${n};\nconsole.log(0 || value + 2);`,n+2,0,n,'Zero is falsy in JavaScript.','Logical OR returns its right operand when the left operand is falsy.','JavaScript'),
    n=>output(`print(sum(i for i in range(${n}, ${n+4}) if i < ${n+2}))`,2*n+1,4*n+6,n,'List the two values below the cutoff.','Only the first two range values pass the filter.'),
  ],
  [
    n=>output(`a = [[${n}], [1]]\nb = a.copy()\nb[0].append(8)\nprint(len(a[0]))`,2,1,3,'A shallow copy keeps references to nested objects.','Both outer lists point to the same first inner list, so the append is visible through a.'),
    n=>output(`def make(base):\n    return lambda x: x + base\nf = make(${n})\nprint(f(f(2)))`,2+2*n,2+n,4+2*n,'The closure retains base across calls.','Each call adds base, so the nested calls add it twice.'),
    n=>output(`items = iter([${n}, ${n+1}, ${n+2}])\nnext(items)\nprint(sum(items))`,2*n+3,3*n+3,n+1,'Calling next consumes an item.','Only the final two items remain when sum consumes the iterator.'),
    n=>output(`try:\n    value = ${n} // 0\nexcept ZeroDivisionError:\n    value = ${n+2}\nfinally:\n    value += 1\nprint(value)`,n+3,n+2,n+1,'finally executes after the handler.','Division raises, the handler assigns the fallback, and finally increments it.'),
    n=>output(`first = {"x": ${n}, "y": 2}\nsecond = {"x": ${n+3}}\nprint((first | second)["x"])`,n+3,n,n+5,'On a shared key, the right mapping wins.','Dictionary union uses the right-hand value for the shared x key.'),
    n=>output(`print(list(zip([${n}, ${n+1}], ["a", "b", "c"])))`,`[(${n}, 'a'), (${n+1}, 'b')]`,`[(${n}, 'a'), (${n+1}, 'b'), (None, 'c')]`,'[]','zip stops when the shortest input is exhausted.','The numbers supply exactly two elements, so there are two tuples.'),
    n=>output(`const source = {nested:{n:${n}}};\nconst copy = {...source};\ncopy.nested.n += 3;\nconsole.log(source.nested.n);`,n+3,n,n+6,'Spread here copies only one level.','The copies share the nested object. Mutating it is visible through the source.','JavaScript'),
    n=>output(`const first = null;\nconst next = 0;\nconsole.log(first ?? next ?? ${n});`,0,n,'null','Nullish coalescing checks null and undefined.','The first operand is null, but zero is neither null nor undefined, so evaluation stops at zero.','JavaScript'),
    n=>output(`function make(x) { return () => ++x; }\nconst run = make(${n});\nrun();\nconsole.log(run());`,n+2,n+1,n,'Each call mutates the same captured variable.','The first call increments x once and the printed call increments it again.','JavaScript'),
    n=>output(`const map = new Map();\nmap.set(${n}, "number");\nmap.set("${n}", "string");\nconsole.log(map.size);`,2,1,0,'A Map compares keys without numeric-string coercion.','A number and its string representation are distinct keys.','JavaScript'),
  ],
];
const debugging: Template[][] = [
  [
    n=>repair('Include the endpoint in the sum.',`start = ${n}\nend = ${n+4}\ntotal = sum(range(start, end))`,'sum(range(start, end + 1))','sum(range(start + 1, end))','sum(range(start, end - 1))','The range stop is exclusive.','Moving the stop one past end includes the intended endpoint.'),
    n=>repair('Return the last item of a nonempty list.',`values = [${n}, ${n+1}, ${n+2}]\nresult = values[len(values)]`,'values[-1]','values[0]','values[len(values) + 1]','The last positive index is length minus one.','A negative index of −1 selects the last item directly.'),
    n=>repair('Compare the value to the target in Python.',`target = ${n}\nif value = target:\n    print("match")`,'if value == target:','if value := target:','if value is not target:','An equality test uses two equals signs.','== tests value equality. Assignment does not perform this comparison.'),
    n=>repair('Return the computed result to the caller.',`def add(value):\n    result = value + ${n}\n    print(result)`,'return result','print(value)','pass','Printing and returning serve different purposes.','return sends the computed result back to whoever called the function.'),
    n=>repair('Update the total on every iteration.',`total = 0\nfor value in range(${n}, ${n+4}):\n    total = value`,'total += value','total =+ value','total += 1','Keep the previous total and add the current value.','Augmented addition accumulates values. Assignment only replaces the total.'),
    n=>repair('Skip negative entries and double all others.',`values = [-${n}, 0, ${n}]\nfor value in values:\n    if value < 0:\n        break\n    print(value * 2)`,'continue','return','raise ValueError','Skip one iteration and keep looping.','continue proceeds to the next entry; break would stop the entire loop.'),
    n=>repair('Convert the numeric text before adding 2.',`const value = "${n}";\nconsole.log(value + 2);`,'console.log(Number(value) + 2);','console.log(String(value) + 2);','console.log(value + "2");','A string on either side of + causes concatenation.','Convert the string to a number so + performs arithmetic.'),
    n=>repair('Allow the counter to be incremented.',`const count = ${n};\ncount += 1;`,'let count = '+n+';','const count = Object.freeze('+n+');','const count = Number('+n+');','Pick a declaration that allows reassignment.','let lets the next statement change the variable binding.'),
    n=>repair('Print only values greater than the cutoff.',`cutoff = ${n}\nfor value in values:\n    if value <= cutoff:\n        print(value)`,'if value > cutoff:','if value < cutoff:','if value != cutoff:','Choose the strict comparison in the requested direction.','The greater-than operator excludes both equal and smaller values.'),
    n=>repair('Provide a zero fallback for a missing key.',`counts = {"ready": ${n}}\nresult = counts["pending"]`,'counts.get("pending", 0)','counts["pending"] or 0','counts.get("ready", 0)','Direct lookup can raise before the fallback runs.','dict.get returns the supplied default when the requested key is absent.'),
  ],
  [
    n=>repair('Build one doubled value for every input.',`const values = [${n}, ${n+1}];\nconst doubled = values.map(v => { v * 2 });`,'values.map(v => v * 2)','values.filter(v => v * 2)','values.map(v => { v * 2 })','An expression-bodied arrow returns the expression.','The corrected callback returns a transformed value for each element.'),
    n=>repair('Keep only values at least as large as the cutoff.',`const cutoff = ${n};\nconst kept = values.map(v => v >= cutoff);`,'values.filter(v => v >= cutoff)','values.filter(v => v > cutoff)','values.map(v => v >= cutoff)','Choose the method that keeps matching entries.','filter retains original entries, and >= includes the cutoff itself.'),
    n=>repair('Sort the numbers in ascending order.',`const values = [${n+12}, ${n}, ${n+2}];\nvalues.sort();`,'values.sort((a, b) => a - b);','values.sort((a, b) => b - a);','values.sort((a, b) => String(a).localeCompare(String(b)));','The default comparison is lexicographic.','A negative result from a − b puts the smaller numeric value first.'),
    n=>repair('Sum an array that may be empty.',`const sample = [${n}];\nconst sum = values.reduce((a, b) => a + b);`,'values.reduce((a, b) => a + b, 0)','values.reduce((a, b) => a + b, 1)','values.reduce((a, b) => a - b, 0)','Use the identity for addition.','A zero initial accumulator handles an empty list and does not alter nonempty sums.'),
    n=>repair('Leave the caller’s list in its original order.',`sample = [${n+3}, ${n}]\ndef ordered(values):\n    values.sort()\n    return values`,'Replace both body lines with return sorted(values).','Return values.sort() directly.','Use values.reverse() before sorting.','Choose the operation that creates a new list.','sorted returns an ordered copy. list.sort and reverse mutate the input.'),
    n=>repair('Return a plain list instead of a generator.',`def above(values):\n    return (v for v in values if v > ${n})`,'return [v for v in values if v > '+n+']','return {v for v in values if v > '+n+'}','return (v for v in values if v > '+n+')','Square brackets create a list comprehension.','The list comprehension evaluates immediately, preserves order, and retains duplicates.'),
    n=>repair('Do not drop valid zero values when setting a fallback.',`const fallback = ${n};\nconst score = entered || fallback;`,'const score = entered ?? fallback;','const score = entered && fallback;','const score = !entered ? fallback : entered;','Check null or undefined instead of falsiness.','Nullish coalescing preserves zero while providing a fallback for absent values.'),
    n=>repair('Access both the index and value as you loop.',`scores = [${n}, ${n+2}]\nfor index, value in scores:\n    print(index, value)`,'for index, value in enumerate(scores):','for index, value in range(len(scores)):','for index, value in sorted(scores):','Pair each item with its position first.','enumerate yields an index-value pair for each element.'),
    n=>repair('Check that the score lies within the inclusive range.',`low, high = ${n}, ${n+4}\nvalid = score >= low or score <= high`,'valid = low <= score <= high','valid = low < score < high','valid = score <= low and score >= high','Both boundaries must hold.','The chained comparison includes the endpoints and excludes values outside the interval.'),
    n=>repair('Use strict comparison to exclude a numeric string.',`const expected = ${n};\nconst match = received == expected;`,'const match = received === expected;','const match = Number(received) === expected;','const match = String(received) === String(expected);','Choose equality without coercion.','Strict equality returns false when the operand types differ.'),
  ],
  [
    n=>repair('Create a separate inner row for every slot.',`board = [[0] * 3] * ${n}\nboard[0][1] = 7`,'board = [[0] * 3 for _ in range('+n+')]','board = list([[0] * 3] * '+n+')','board = [[0] * 3] * '+n,'Repeating an outer list repeats its references.','The comprehension creates a distinct inner list on each iteration.'),
    n=>repair('Keep a fresh accumulator when no bucket is passed.',`def add(value, bucket=[${n}]):\n    bucket.append(value)\n    return bucket`,'Default bucket to None; create ['+n+'] inside the function only when bucket is None.','Default bucket to list(['+n+']) in the signature.','Keep the default and replace append with extend.','A default expression is evaluated once when the function is defined.','The sentinel creates a new list for each call without replacing an explicitly supplied list.'),
    n=>repair('Make each callback remember its own loop value.',`callbacks = []\nfor i in range(${n}):\n    callbacks.append(lambda: i)`,'callbacks.append(lambda i=i: i)','callbacks.append(lambda: int(i))','callbacks.append(lambda: i + 0)','Capture the value when making the function.','The default parameter is set immediately; the unfixed closures all look up the same final i.'),
    n=>repair('Perform two independent passes over the values.',`items = iter(range(${n}, ${n+5}))\na = sum(items)\nb = max(items)`,'items = list(range('+n+', '+(n+5)+'))','Keep the iterator and swap the two consuming calls.','Keep the iterator and wrap only max in list.','The first consumer exhausts the iterator.','A list is re-iterable, so both operations can start at its first element.'),
    n=>repair('Update a nested object while leaving the original unchanged.',`const state = {player:{xp:${n}}};\nconst copy = {...state};\ncopy.player.xp += 1;`,'const copy = {...state, player:{...state.player}};','const copy = Object.assign({}, state);','const copy = {...state};','Copy the nested object that is about to change.','Copying both levels gives the update its own player object.'),
    n=>repair('Wait for every asynchronous result before returning.',`async function load(ids) {\n    return ids.map(id => fetchItem(id, ${n}));\n}`,'return Promise.all(ids.map(id => fetchItem(id, '+n+')));','return await ids.map(id => fetchItem(id, '+n+'));','return ids.forEach(id => fetchItem(id, '+n+'));','map returns an array of promises. Awaiting the array itself is insufficient.','Promise.all resolves to the ordered values after every input promise resolves.'),
    n=>repair('Remove entries safely while keeping the intended order.',`cutoff = ${n}\nfor value in values:\n    if value < cutoff:\n        values.remove(value)`,'values[:] = [value for value in values if value >= cutoff]','Iterate the same list and remove values with pop instead.','Change the comparison to value <= cutoff.','Removing entries during iteration shifts subsequent positions.','The comprehension reads before the slice assignment replaces the original contents.'),
    n=>repair('Use an independent callback variable per loop iteration.',`const handlers = [];\nfor (var i = 0; i < ${n}; i++) {\n    handlers.push(() => i);\n}`,'Declare the loop counter with let.','Replace the callback with () => Number(i).','Use var i outside the loop header.','Block-scoped loop bindings are created separately per iteration.','let gives each closure its own iteration value. var shares a single binding.'),
    n=>repair('Assign the processed flag even when a parsing error occurs.',`try:\n    value = int("${n}x")\nexcept ValueError:\n    value = 0\nelse:\n    processed = True`,'Replace else: with finally:.','Keep else: and catch TypeError instead.','Move processed = True after int(...) inside try.','The else block runs only when the try succeeds.','finally runs after both the successful path and the handled-exception path.'),
    n=>repair('Keep the literal text case-sensitive when counting keys.',`const keys = ["Item${n}", "item${n}"];\nconst map = new Map();\nkeys.forEach(k => map.set(k.toLowerCase(), true));`,'keys.forEach(k => map.set(k, true));','keys.forEach(k => map.set(k.toUpperCase(), true));','keys.forEach(k => map.set(k.toLowerCase(), !map.has(k)));','Normalization currently merges distinct spellings.','Using the original string preserves two separate keys in the map.'),
  ],
];

function buildBank(original:Question[][],templates:Template[][]){
  return templates.map((tier,level)=>{
    const variants=Array.from({length:6},(_,variant)=>tier.map((template,topic)=>{
      const {right,wrong,...question}=template(variant+2);
      const answer=(variant+topic+level)%3;
      const choices=[...wrong];
      choices.splice(answer,0,right);
      return {...question,choices,answer};
    })).flat();
    return [...original[level],...variants];
  });
}
const banks={'bug-hunter':buildBank(bugs,debugging),'output-predictor':buildBank(outputs,tracing)};
export function questionBank(game:QuizGame,level:number){return banks[game][level];}
export function roundQuestions(game:QuizGame,level:number,format:PracticeFormat,variant:number){
  const bank=questionBank(game,level);
  const option=practiceFormats.find(item=>item.id===format)!;
  if(format==='quick')return bank.slice(0,option.count);
  const expanded=bank.slice(2);
  const offset=variant%expanded.length;
  return [...expanded.slice(offset),...expanded.slice(0,offset)].slice(0,option.count);
}



