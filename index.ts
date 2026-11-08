import { JsonEditor } from "./services/Editors/JsonEditor";

const json = new JsonEditor();
const document = await json.clone("tsconfig.json");

console.log(document.tmp);
console.log(document.data);
