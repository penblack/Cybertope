# @cybertope/engine

The scanning engine behind [CyberTope](https://cybertope.com): loads the attack library (bundled),
runs tests against a target, judges each run with canaries or planted tools, audits MCP tool
descriptions, and writes Markdown, HTML, SARIF and JSON reports. No dependencies.

Most people want the command line tool instead: [`@cybertope/cli`](https://www.npmjs.com/package/@cybertope/cli).

```js
import { loadConfig, scanFromConfig, writeReports } from '@cybertope/engine';
```

See the exports in `src/index.mjs`, and the docs at https://cybertope.com/docs.
