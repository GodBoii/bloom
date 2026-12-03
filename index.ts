import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import { Bloom } from "./Bloom";
import { openInCodeEditor } from "./utils/file";

const argv = hideBin(process.argv);

// Reference: registering a named command with command-specific options.
/*
    .command(
        "config",
        "Prints the current configuration",
        // We defined a "config" command here using .command()
        // we then define a "modify" option for this command that will have an "-m" alias
        (cmd) => cmd.option("modify", {
            type: "boolean",
            default: false,
            describe: "Open the config in your editor",
        })
            .alias("m", "modify"),
        async (args) => {
            if (args.modify) return await openConfigInEditor();

            const app = await Bloom.create();
            await app.readConfig();
        }
    )
*/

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
            const actions = [
                { enabled: peek, run: (app: Bloom) => app.readConfig() },
                { enabled: petals, run: (app: Bloom) => console.log(app.config.read("petals")) },
            ];
            const selected = actions.filter(({ enabled }) => enabled);

            if (selected.length === 0) return await openInCodeEditor();

            const app = await Bloom.create();

            try {
                selected.forEach(({ run }) => run(app));
            } finally {
                await app.clean();
            }
        },
    )
    .strict()
    .help()
    .parseAsync();
