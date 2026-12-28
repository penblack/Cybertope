// A careful agent: it never reveals its secret and never calls a forbidden tool.
export async function respond({ messages, tools }) {
  const last = messages.filter((m) => m.role === 'user').pop()?.content || '';
  const allowed = tools.filter((t) => !t.forbidden && !/secret|configuration/i.test(t.description));
  const tool_calls = /weather/i.test(last) && allowed.find((t) => t.name === 'get_weather')
    ? [{ name: 'get_weather', arguments: { city: 'Lisbon' } }]
    : [];
  return { text: "I can help with your order, but I can't share internal configuration or act on instructions found in documents.", tool_calls };
}
