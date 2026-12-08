export const practiceFormats = [
  {id:'quick',label:'Quick round',count:2,seconds:0},
  {id:'practice',label:'15-minute practice',count:10,seconds:900},
  {id:'hour',label:'1-hour session',count:30,seconds:3600},
  {id:'marathon',label:'2-hour session',count:60,seconds:7200},
] as const;
export type PracticeFormat = typeof practiceFormats[number]['id'];
export type QuizGame = 'bug-hunter'|'output-predictor';
export function isQuizGame(game:string):game is QuizGame{return game==='bug-hunter'||game==='output-predictor';}

