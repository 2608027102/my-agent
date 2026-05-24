export async function execute(params, _context) {
  return {
    success: true,
    output: params.message || 'Nothing to echo.',
  };
}
