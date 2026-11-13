import { JsonEditor } from "./services/Editors/JsonEditor";
import * as fh from "./utils/file";

await fh.init();

const clone = await new JsonEditor().clone(fh.CONFIG_PATH);
const content = clone.read();

try {
    console.log(content);
} finally {
    await clone.cleanup();
}
