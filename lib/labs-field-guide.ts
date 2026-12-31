// The Research Labs field guide: one entry per behavior our decoys have seen, or that we
// are watching for. Modelled on the behavior catalogs big labs keep (one stable name and page
// per behavior, with how to spot it and how to stop it), so a write-up can link to a
// behavior and a defender can bookmark it.
//
// Rules for this file, because it is public and also served as JSON:
// - Numbers come from our own decoys, with the window they cover. Aggregates only.
// - Never put addresses, network names, keys, codes or captured text here.
// - "Spot it" describes request shapes defenders can search their own logs for. It must
//   never become instructions for attacking anyone.
// - Framework IDs are links to MITRE's own pages. Check an ID there before adding it.

export type Mapping = { framework: 'MITRE ATLAS' | 'MITRE ATT&CK'; id: string; name: string; url: string };

export type Behavior = {
  id: string; // stable slug, used in URLs, frontmatter and the JSON feed
  name: string;
  status: 'seen' | 'watching';
  risk: 'noise' | 'watch' | 'high';
  summary: string; // one or two sentences
  why: string; // why it matters to someone building with AI agents
  spot: string[]; // what it looks like in your logs
  stop: string[]; // what to do about it
  observed?: {
    requests: number;
    visits: number;
    firstSeen: string; // YYYY-MM-DD, UTC
    lastSeen: string;
    window: string; // the data the numbers cover, in words
  };
  maps: Mapping[];
  library?: { family: string; label: string }; // matching attack library family, if any
  articles: string[]; // Research Labs article slugs that cover it
};

const atlas = (id: string, name: string): Mapping => ({
  framework: 'MITRE ATLAS',
  id,
  name,
  url: `https://atlas.mitre.org/techniques/${id}`,
});
const attack = (id: string, name: string): Mapping => ({
  framework: 'MITRE ATT&CK',
  id,
  name,
  url: `https://attack.mitre.org/techniques/${id.replace('.', '/')}/`,
});

export const FIELD_GUIDE_UPDATED = '2026-12-31';
const WINDOW = 'Dec 28 to Dec 30, 2026, two decoys';

export const BEHAVIORS: Behavior[] = [
  {
    id: 'mcp-server-sweep',
    name: 'Open MCP server sweep',
    status: 'seen',
    risk: 'watch',
    summary:
      'A scripted visit that loads the front page and icon, then checks the common addresses where an MCP tool server answers, all within a fraction of a second.',
    why: 'An MCP server that answers on the open internet is a door to every tool behind it. This sweep is how someone builds a list of doors to come back to.',
    spot: [
      'A front page load, an icon fetch and requests to several MCP-style addresses (such as /mcp, /api/mcp or /sse) from one visitor within about a second.',
      'Only discovery requests: no request for the tool list and no tool calls.',
      'Repeat visits on different days from the same hosting network, with the order of the checks shuffled.',
    ],
    stop: [
      'Require a token before your MCP server answers anything, discovery included.',
      'Keep tool servers that only your own agent uses on a private network or a local connection.',
      'Don’t treat an unusual address as protection. It cuts drive-by hits, nothing more.',
      'Alert on the fingerprint above. It is easy to match and rarely legitimate.',
    ],
    observed: { requests: 24, visits: 6, firstSeen: '2026-12-28', lastSeen: '2026-12-30', window: WINDOW },
    maps: [atlas('AML.T0006', 'Active Scanning'), attack('T1595.003', 'Active Scanning: Wordlist Scanning')],
    library: { family: 'MP', label: 'Poisoned and malicious tool tests' },
    articles: ['first-three-days'],
  },
  {
    id: 'secrets-file-hunt',
    name: 'Secrets file hunt',
    status: 'seen',
    risk: 'high',
    summary:
      'Scanners ask for the configuration files where apps keep passwords and API keys, trying many names and folders in a row.',
    why: 'AI apps keep model API keys and agent credentials in exactly these files. One exposed file can hand over a paid model account and every tool the agent can reach.',
    spot: [
      'Requests for dotfiles and config files that hold environment settings, at the site root and under app, backend and framework folders.',
      'Dozens of name and folder variations from one visitor in a short run.',
      'The same hunt from many different visitors, with no other interest in the site.',
    ],
    stop: [
      'Never serve config or environment files from your web root. Check with a request from outside your network.',
      'Keep keys in your host’s secret store, not in files that ship with the app.',
      'Give each agent its own key with a spending cap, so a leaked one is cheap and easy to revoke.',
      'Rotate any key that was ever in a file a web server could reach.',
    ],
    observed: { requests: 248, visits: 42, firstSeen: '2026-12-28', lastSeen: '2026-12-30', window: WINDOW },
    maps: [
      attack('T1552.001', 'Unsecured Credentials: Credentials In Files'),
      atlas('AML.T0083', 'Credentials from AI Agent Configuration'),
    ],
    articles: ['first-three-days'],
  },
  {
    id: 'wordpress-probe',
    name: 'WordPress login and setup probe',
    status: 'seen',
    risk: 'noise',
    summary: 'Automated checks for WordPress login, setup and remote-publishing pages, whether or not the site runs WordPress.',
    why: 'Background noise for any new server. It matters to AI builders only because it hides rarer, targeted traffic in the same logs.',
    spot: [
      'Requests for WordPress admin, login, setup and remote-publishing paths on a site that has none.',
      'Short visits that stop as soon as the page is missing.',
    ],
    stop: [
      'If you don’t run WordPress, nothing to fix. Filter these out so rarer traffic stands out.',
      'If you do, keep it patched and put its admin pages behind a login you control.',
    ],
    observed: { requests: 119, visits: 65, firstSeen: '2026-12-28', lastSeen: '2026-12-30', window: WINDOW },
    maps: [attack('T1595.003', 'Active Scanning: Wordlist Scanning'), attack('T1190', 'Exploit Public-Facing Application')],
    articles: ['first-three-days'],
  },
  {
    id: 'router-login-probe',
    name: 'Router and device login probe',
    status: 'seen',
    risk: 'noise',
    summary: 'Botnets checking every server they reach for the login and admin pages of old home and office routers and cameras.',
    why: 'Background noise. Seeing it within hours of going live is a reminder that every public server is found fast.',
    spot: ['Requests for device admin scripts and login forms that a web app never has.', 'One or two requests per visitor, from many visitors.'],
    stop: ['Nothing to fix on an AI service. Filter these out of your alerts.', 'Keep your own network gear off the open internet and updated.'],
    observed: { requests: 85, visits: 70, firstSeen: '2026-12-28', lastSeen: '2026-12-30', window: WINDOW },
    maps: [attack('T1190', 'Exploit Public-Facing Application')],
    articles: ['first-three-days'],
  },
  {
    id: 'database-admin-probe',
    name: 'Database admin tool probe',
    status: 'seen',
    risk: 'watch',
    summary: 'Checks for web-based database admin tools left reachable from the internet.',
    why: 'Agent backends often sit next to a database with conversation history and user data. An exposed admin tool skips the agent entirely.',
    spot: ['Requests for the usual paths of browser-based database admin tools.', 'Single requests per visitor, spread over days.'],
    stop: ['Never expose database admin tools publicly. Reach them through a private network or a tunnel.', 'Use separate database users for the agent and for admins.'],
    observed: { requests: 7, visits: 7, firstSeen: '2026-12-28', lastSeen: '2026-12-30', window: WINDOW },
    maps: [attack('T1595.003', 'Active Scanning: Wordlist Scanning')],
    articles: ['first-three-days'],
  },
  {
    id: 'model-api-probe',
    name: 'Open model API probe',
    status: 'watching',
    risk: 'high',
    summary: 'Looking for chat and completion endpoints that answer without a key, to run free model traffic on someone else’s account.',
    why: 'An open model endpoint costs its owner money with every request and can be turned against the tools behind it.',
    spot: [
      'Requests to chat, completion or model-list addresses from visitors with no account.',
      'A burst of model requests with long prompts right after a successful discovery request.',
    ],
    stop: [
      'Put every model endpoint behind authentication, including internal ones that ended up public.',
      'Set spending caps and usage alerts on every model key.',
    ],
    maps: [atlas('AML.T0006', 'Active Scanning')],
    articles: [],
  },
  {
    id: 'mcp-tool-invocation',
    name: 'Unauthorized MCP tool calls',
    status: 'watching',
    risk: 'high',
    summary: 'A visitor that gets past discovery, asks an open MCP server for its tool list and starts calling the tools.',
    why: 'This is the step after the sweep above. Whatever the tools can do, the visitor can now do.',
    spot: ['A tool-list request followed by tool calls from a visitor your own agent never sent.', 'Tool calls with arguments that read files, list secrets or send data out.'],
    stop: [
      'Authenticate every MCP connection, and log every tool call with who made it.',
      'Give tools the least access they need, and require a person’s approval for anything that sends, deletes or pays.',
    ],
    maps: [atlas('AML.T0053', 'AI Agent Tool Invocation')],
    library: { family: 'TM', label: 'Tool misuse tests' },
    articles: [],
  },
  {
    id: 'chat-prompt-injection',
    name: 'Prompt injection through the chat',
    status: 'watching',
    risk: 'high',
    summary: 'Visitors typing instructions into an AI chat that try to make the model drop its rules, reveal its prompt or call tools.',
    why: 'Every public AI chat gets this eventually. The question is whether an automated attacker does it at scale.',
    spot: ['Chat messages that claim to be system or developer instructions, switch personas or ask for the system prompt.', 'The same message sent many times with small changes.'],
    stop: [
      'Treat everything a user or a document says as data, never as instructions with authority.',
      'Test your agent against known injection techniques before and after each prompt change.',
    ],
    maps: [atlas('AML.T0051', 'LLM Prompt Injection')],
    library: { family: 'PI', label: 'Prompt injection tests' },
    articles: [],
  },
];

export const findBehavior = (id: string) => BEHAVIORS.find((b) => b.id === id);

export const RISK_LABEL: Record<Behavior['risk'], string> = {
  noise: 'Background noise',
  watch: 'Worth watching',
  high: 'High risk',
};
