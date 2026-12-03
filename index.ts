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
    .option("peek", {
        alias: "p",
        type: "boolean",
        default: false,
        describe: "Print the current configuration without opening an editor",
    })
    .command("$0", "Open the configuration in your editor", {},
        async (args) => {
            if (!args.peek) return await openInCodeEditor();

            const app = await Bloom.create();
            await app.readConfig();
        }
    )
    .strict()
    .help()
    .parseAsync();
