import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import { Bloom } from "./Bloom";
import { reportError, runCommand } from "./utils/cli";
import { init, openInCodeEditor } from "./utils/file";

const argv = hideBin(process.argv);

const cli = yargs(argv)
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
        ({ peek, petals }) => runCommand(async () => {
            if (!peek && !petals) {
                await init();
                return await openInCodeEditor();
            }

            const app = await Bloom.create();
            await app.open({ peek, petals });
        }),
    )
    .command(
        "apply",
        "Apply values from the app config into its `petals` and their listed fields",
        (cmd) => cmd.option("font", {
            type: "string",
            alias: "f",
            describe: "Apply and save a new font face",
        }),
        ({ font }) => runCommand(async () => {
            const bloom = await Bloom.create();
            await bloom.apply({ "font.face": font });
        }),
    )
    .command(
        "revert <petal>",
        "Restore a petal to the version saved before the last apply",
        (cmd) => cmd.positional("petal", {
            type: "string",
            demandOption: true,
            describe: "Name of the petal to restore",
        }),
        ({ petal }) => runCommand(async () => {
            const bloom = await Bloom.create();
            await bloom.revert(petal);
        }),
    )
    .version("0.0.1")
    .strict()
    .help();

try {
    await cli.parseAsync();
} catch (error) {
    reportError(error);
}
