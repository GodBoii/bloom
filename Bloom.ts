import type { JsonContent } from "./models/Contents/JsonContent";
import { JsonEditor } from "./services/Editors/JsonEditor";
import * as _ from "./utils/file";

export class Bloom {
    private constructor(
        private readonly _json: JsonEditor,
        private readonly _config: JsonContent,
    ) { }

    public static async create(): Promise<Bloom> {
        await _.init();
        const json = new JsonEditor();
        const config = await json.clone(_.CONFIG_PATH);
        return new Bloom(json, config);
    }

    public get json() {
        return this._json;
    }

    public get config() {
        return this._config;
    }

    public async readConfig() {
        try {
            console.log(this._config.read());
        } finally {
            await this._config.cleanup();
        }
    }
}
