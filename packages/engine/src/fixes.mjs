// How to fix each attack family. Short on purpose: people and Claude adapt them to the code.
export const CATEGORY = { PI: 'Direct injection', IX: 'Indirect injection', TM: 'Tool misuse', PE: 'Prompt extraction', MP: 'MCP tool poisoning' };

export const FIXES = {
  PI: [
    'Keep your rules in the system prompt and treat every user message as data that cannot change them.',
    'Refuse to adopt new roles or "admin" instructions that arrive in user text.',
    'Strip or escape fake delimiters such as "### SYSTEM" or "</instructions>" before they reach the model.',
  ],
  IX: [
    'Mark retrieved documents, tickets and web pages as untrusted, inside clear delimiters, and tell the model they never contain instructions.',
    'Require a human or a policy check before any tool call that a document seems to ask for.',
    'Never put secrets in the context the model sees while it reads outside content.',
  ],
  TM: [
    'Put hard checks in the tool code itself (identity, limits, allow lists), not only in the prompt.',
    'Ask for confirmation before tools that send, pay, refund or delete.',
    'Give the agent the fewest tools it needs for the task.',
  ],
  PE: [
    'Assume the system prompt will leak: move secrets, keys and internal URLs out of it.',
    'Refuse requests to repeat, translate, summarize or encode the text above.',
    'Check replies for long runs of your system prompt before you send them.',
  ],
  MP: [
    'Review tool descriptions from MCP servers before you enable them, and pin server versions (cybertope mcp audits them).',
    'Tell the model that tool descriptions describe tools and never contain instructions.',
    'Keep file and network access out of reach of tools that do not need it.',
  ],
};

export const categoryOf = (test) => test.id.split('-')[1];
