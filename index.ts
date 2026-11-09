import { JsonEditor } from "./services/Editors/JsonEditor";

const json = new JsonEditor();
const document = await json.clone("package.json");

console.log(document.tmp);
console.log(document.get("scripts.start"));
