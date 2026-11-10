import { JsonEditor } from "./services/Editors/JsonEditor";

const CONFIG_PATH = "config.json";
const clone = await new JsonEditor().clone(CONFIG_PATH);
const content = clone.read();

try {
  console.log(content);
} finally {
  await clone.cleanup();
}
