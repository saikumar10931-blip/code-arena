import {languages} from './catalog';
export type Question={prompt:string;code:string;choices:string[];answer:number;hint:string;why:string};
export const levels=['Beginner','Intermediate','Advanced'];
export const racers:Record<typeof languages[number],string[]> = {
  Python:['for i in range(3):\n    print(i)','values = [3, 1, 4]\nprint(sum(values))','def squares(values):\n    return [value ** 2 for value in values if value > 0]'],
  JavaScript:['const score = 42;\nconsole.log(score);','const values = [3, 1, 4];\nconsole.log(values.map(x => x * 2));','const tally = values => values.reduce((sum, value) => sum + value, 0);\nconsole.log(tally([3, 1, 4]));'],
  C:['int score = 42;\nprintf("%d", score);','for (int i = 0; i < 3; i++) {\n    printf("%d", i);\n}','int sum(const int a[], int n) {\n    int total = 0;\n    for (int i = 0; i < n; i++) total += a[i];\n    return total;\n}'],
  'C++':['int score = 42;\nstd::cout << score;','std::vector<int> values = {3, 1, 4};\nstd::sort(values.begin(), values.end());','auto twice = [](int value) { return value * 2; };\nfor (int value : values) {\n    std::cout << twice(value);\n}'],
  Java:['int score = 42;\nSystem.out.println(score);','int[] values = {3, 1, 4};\nfor (int value : values) {\n    System.out.println(value);\n}','static int sum(int[] values) {\n    int total = 0;\n    for (int value : values) total += value;\n    return total;\n}'],
};
export const bugs:Question[][]=[
  [{prompt:'Repair the Python loop header.',code:'for item in values\n    print(item)',choices:['for item in values:','for item of values:','for item = values:'],answer:0,hint:'Python opens an indented block with punctuation.',why:'A for statement uses in and ends in a colon.'},
   {prompt:'Return the first list element.',code:'def first(values):\n    return values[1]',choices:['return values[-1]','return values[0]','return values[2]'],answer:1,hint:'Python indexes start at zero.',why:'Index 0 returns the first item. Negative index −1 returns the last.'}],
  [{prompt:'Accept both boundary values 18 and 65.',code:'if age > 18 and age < 65:\n    print("Eligible")',choices:['if 18 < age <= 65:','if age >= 18 or age <= 65:','if 18 <= age <= 65:'],answer:2,hint:'Both comparisons must hold and include equality.',why:'The chained inclusive comparison covers the closed interval [18, 65].'},
   {prompt:'Stop before reading past the array.',code:'for (let i = 0; i <= values.length; i++) {\n    console.log(values[i]);\n}',choices:['i < values.length','i <= values.length + 1','i < values.length - 1'],answer:0,hint:'The last valid index is length minus one.',why:'A strict comparison keeps the index in the interval 0 through length − 1.'}],
  [{prompt:'Give each call a fresh list when no bucket is supplied.',code:'def add(value, bucket=[]):\n    bucket.append(value)\n    return bucket',choices:['Set bucket=None and initialize with [] inside the function if bucket is None.','Use bucket=list() in the signature.','Replace append(value) with extend([value]).'],answer:0,hint:'Default arguments are evaluated when the function is defined.',why:'A None sentinel avoids sharing one mutable default list across calls.'},
   {prompt:'Accumulate every element of the array.',code:'const sum = values => values.reduce((a, b) => { a + b }, 0);',choices:['(a, b) => { a - b }','(a, b) => a + b','(a, b) => b'],answer:1,hint:'An arrow function with braces needs an explicit return.',why:'An expression-bodied arrow returns the new accumulator on each iteration.'}],
];
export const outputs:Question[][]=[
  [{prompt:'What does Python print?',code:'print(7 // 2, 7 % 2)',choices:['3 1','3.5 1','4 0'],answer:0,hint:'// performs floor division.',why:'7 divided by 2 gives a floor quotient of 3 and a remainder of 1.'},
   {prompt:'What does JavaScript print?',code:'console.log([2, 4, 6].length);',choices:['2','3','6'],answer:1,hint:'Count the entries, including the first.',why:'The array contains three entries.'}],
  [{prompt:'What does Python print?',code:'items = [3, 5, 7, 9]\nprint(items[1:3])',choices:['[3, 5, 7]','[5, 7, 9]','[5, 7]'],answer:2,hint:'Slice endpoints are exclusive on the right.',why:'The slice includes indices 1 and 2 and stops before index 3.'},
   {prompt:'What does JavaScript print?',code:'let n = 1;\nfor (let i = 0; i < 3; i++) n *= 2;\nconsole.log(n);',choices:['6','8','16'],answer:1,hint:'List each of the three values of i.',why:'Each of the three iterations doubles n: 1 → 2 → 4 → 8.'}],
  [{prompt:'What does Python print?',code:'a = [1, 2]\nb = a\nb.append(3)\nprint(len(a))',choices:['1','2','3'],answer:2,hint:'Assignment does not copy a list.',why:'a and b reference the same list. Mutating b changes the object that a references.'},
   {prompt:'What does JavaScript print?',code:'const result = [1, 2, 3, 4]\n  .filter(x => x % 2 === 0)\n  .reduce((a, b) => a * b, 1);\nconsole.log(result);',choices:['8','6','24'],answer:0,hint:'Trace the filtered array before reducing.',why:'filter keeps 2 and 4. reduce multiplies them into the initial value of 1.'}],
];
export const builders=[
  {goal:'Add the even numbers and print the sum.',lines:['values = [4, 7, 2]','total = 0','for value in values:','    if value % 2 == 0:','        total += value','print(total)'],order:[3,5,0,4,1,2],valid:['0,1,2,3,4,5','1,0,2,3,4,5'],hint:'Initialize the list and sum before iterating. Print outside both blocks.',why:'The condition selects 4 and 2. The accumulator becomes 6.'},
  {goal:'Define a function, call it, and print its result.',lines:['def double(value):','    return value * 2','answer = double(6)','print(answer)'],order:[2,0,3,1],valid:['0,1,2,3'],hint:'The function must exist before it is called.',why:'The function returns 12, which is assigned to answer and printed.'},
  {goal:'Filter scores, compute the average, then print it.',lines:['const scores = [2, 4, 8, 10];','const passed = scores.filter(score => score >= 5);','const sum = passed.reduce((a, b) => a + b, 0);','const average = sum / passed.length;','console.log(average);'],order:[3,1,4,0,2],valid:['0,1,2,3,4'],hint:'Follow the dependency from scores to passed to sum.',why:'The filtered values are 8 and 10, and 18 divided by 2 is 9.'},
];
export const algorithms=['Bubble sort','Selection sort','Insertion sort','Merge sort','Quick sort'] as const;
type SortStep={a:number;b:number;move:boolean;note:string};
export function sortingPlan(input:number[],method:typeof algorithms[number]){
  const list=[...input];const steps:SortStep[]=[];
  const step=(a:number,b:number,move:boolean,note:string)=>{
    steps.push({a,b,move,note});
    if(move)[list[a],list[b]]=[list[b],list[a]];
  };
  if(method==='Bubble sort'){
    for(let end=list.length-1;end>0;end--)for(let a=0;a<end;a++)step(a,a+1,list[a]>list[a+1],'Compare adjacent values. Swap if the left value is larger.');
  }else if(method==='Selection sort'){
    for(let start=0;start<list.length-1;start++){
      let min=start;
      for(let j=start+1;j<list.length;j++){step(min,j,false,'Compare with the current minimum. Keep both tiles while scanning.');if(list[j]<list[min])min=j;}
      if(min!==start)step(start,min,true,'The scan found its minimum. Swap it into the first unsorted position.');
    }
  }else if(method==='Insertion sort'){
    for(let i=1;i<list.length;i++)for(let j=i;j>0;j--){const move=list[j-1]>list[j];step(j-1,j,move,'Compare with the previous value. Swap if the left value is larger.');if(!move)break;}
  }else if(method==='Merge sort'){
    // Merge adjacent sorted runs in place using rotations represented by adjacent swaps.
    for(let size=1;size<list.length;size*=2)for(let start=0;start<list.length;start+=size*2){
      let a=start;let mid=Math.min(start+size,list.length);const end=Math.min(start+size*2,list.length);let b=mid;
      while(a<mid&&b<end){
        const move=list[a]>list[b];step(a,b,false,'Compare the heads of two sorted runs. Keep the tiles in place for the comparison.');
        if(move){for(let j=b;j>a;j--)step(j-1,j,true,'Move the smaller right-run head left one position.');b++;mid++;}
        a++;
      }
    }
  }else{
    function partition(left:number,right:number){
      if(left>=right)return;
      let position=left;
      for(let j=left;j<right;j++){
        step(j,right,false,'Compare this value with the rightmost pivot. Keep tiles in place for the comparison.');
        if(list[j]<list[right]){if(position!==j)step(position,j,true,'Swap the smaller value into the left partition.');position++;}
      }
      if(position!==right)step(position,right,true,'Place the pivot between the two partitions.');
      partition(left,position-1);partition(position+1,right);
    }
    partition(0,list.length-1);
  }
  return steps;
}
export const sortComplexity={
  'Bubble sort':'Quadratic time, O(n²), and constant auxiliary space.',
  'Selection sort':'Quadratic comparisons, O(n²), even on sorted input.',
  'Insertion sort':'Linear on sorted input and quadratic in the worst case.',
  'Merge sort':'Standard merge sort uses O(n log n) time. This in-place exercise moves tiles with adjacent swaps, which can take O(n²) moves.',
  'Quick sort':'Average O(n log n) time with O(n²) worst-case time, including when the rightmost pivot repeatedly produces very uneven partitions.',
};
