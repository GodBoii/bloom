import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import { Bloom } from "./Bloom";
import { openInCodeEditor } from "./utils/file";

const argv = hideBin(process.argv);

await yargs(argv)
    .scriptName("bloom")
    .command(
        "$0",
        "Open the configuration in your editor",
        (cmd) => cmd
            .option("peek", {
                type: "boolean",
                describe: "Print the current configuration",
            })
            .option("petals", {
                alias: "p",
                type: "boolean",
                describe: "List the apps linked to Bloom",
            }),
        async ({ peek, petals }) => {
            if (!peek && !petals) return await openInCodeEditor();

            const app = await Bloom.create();
            await app.open({ peek, petals });
        },
    )
    .command(
        "apply",
        "Apply values from the app config into its `petals` and their listed fields",
        (cmd) => cmd.option("font", {
            type: "string",
            alias: "f",
            describe: "Override the configured font for this apply",
        }),
        async ({ font }) => {
            const bloom = await Bloom.create();
            await bloom.apply({ font });
        },
    )
    .strict()
    .help()
    .parseAsync();
