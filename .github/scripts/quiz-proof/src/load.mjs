// Evaluate the same declarations as the page, without starting the DOM controllers.
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=name=>readFileSync("quiz/"+name+".js","utf8");
const exercises=read("exercises");
const study=read("study");
const glossary=runInNewContext(study.slice(study.indexOf("const terms="),study.indexOf("const dialog="))+"terms");
const bank=read("quiz").split("const $ =")[0];
const repairs=runInNewContext(bank+exercises.slice(exercises.indexOf("const tasks ="),exercises.indexOf("let cancel"))+
  `tasks.map(([, ,source,,inputs,outputs],i)=>{
    const [from,to]=[['"1"','1'],['if n do','if n > 0 do'],['amount','n']][i];
    return [source.replace(from,to)+"\\n\\n"+program(inputs.map(n=>"stdio.println(solve("+n+"));").join("\\n  ")),outputs.join("\\n")];
  })`);
const peers=runInNewContext(exercises.slice(exercises.indexOf("const examples ="),exercises.indexOf("function compare()"))+"examples");
const data=runInNewContext(bank+"\nconst allQuestions = questions;\n"+read("references")+
  exercises.slice(exercises.indexOf("const calculations ="),exercises.indexOf("const node=labUI.node;"))+
  "({bank:questions.map(q=>({...q,reference:references.entries.get(q)?.path})), calculations})");
// Invoke the same handler as the page with the repaired expression.
const receiptCode={};
const receiptRun={};
let receipt;
runInNewContext(bank+exercises.slice(exercises.indexOf('$("receipt-run").onclick'),exercises.indexOf('  restart();\n  window.addEventListener')),{
  $:id=>id==='receipt-code'?receiptCode:receiptRun,
  execute:(_,source,expected)=>{receipt=[source,expected];}
});
receiptCode.value="fnc receipt(int items): int { return items * 6 + 2; }";
receiptRun.onclick();
process.stdout.write(JSON.stringify({...data,peers,repairs,glossary,receipt}));
