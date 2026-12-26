import { argv, cli } from "./cli";
import { report } from "./utils/cli";

try {
    if (argv.length === 0) cli.showHelp("log");
    else await cli.parseAsync();
} catch (error) {
    report(error);
}
