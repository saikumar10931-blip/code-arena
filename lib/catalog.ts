export const languages = ['Python','JavaScript','C','C++','Java'] as const;
export const games = [
  {id:'code-racer', title:'Code Racer', subject:'Programming', type:'Typing', difficulty:'Beginner', time:2, xp:100, semester:1, tone:'purple', description:'Build coding fluency one keystroke at a time.', skills:['Syntax','Typing accuracy'], languages},
  {id:'bug-hunter', title:'Bug Hunter', subject:'Programming', type:'Debugging', difficulty:'Intermediate', time:5, xp:150, semester:2, tone:'red', description:'Track down errors hiding in real code snippets.', skills:['Debugging','Control flow'], languages:['Python','JavaScript']},
  {id:'sorting-master', title:'Sorting Master', subject:'Algorithms', type:'Puzzle', difficulty:'Intermediate', time:6, xp:150, semester:3, tone:'blue', description:'Make every comparison count as you sort the sequence.', skills:['Sorting','Complexity'], languages:[]},
  {id:'output-predictor', title:'Output Predictor', subject:'Programming', type:'Quiz', difficulty:'Beginner', time:3, xp:120, semester:1, tone:'green', description:'Read the code, trace its state, and call the output.', skills:['Code tracing','Operators'], languages:['Python','JavaScript']},
  {id:'code-builder', title:'Code Builder', subject:'Programming', type:'Puzzle', difficulty:'Beginner', time:4, xp:120, semester:2, tone:'amber', description:'Arrange shuffled code blocks into a working program.', skills:['Execution order','Functions'], languages:['Python','JavaScript']},
] as const;
export type Game = typeof games[number];
export const paths = [
  {title:'Programming foundations', year:1, prerequisites:'Basic arithmetic', missions:['code-racer','output-predictor','code-builder']},
  {title:'Data structures & algorithms', year:2, prerequisites:'Loops and arrays', missions:['bug-hunter','sorting-master']},
  {title:'Systems foundations', year:3, prerequisites:'Programming foundations', missions:[]},
  {title:'Placement preparation', year:4, prerequisites:'Core programming and algorithms', missions:['output-predictor','bug-hunter','sorting-master']},
];
