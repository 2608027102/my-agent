export async function execute(params, _context) {
  const name = params.name || 'friend';
  return {
    success: true,
    output: `Hello, ${name}! I'm your AI agent. How can I help you today?`,
  };
}
