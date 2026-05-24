export async function execute(params, _context) {
  const now = new Date();

  const format = params.format || 'YYYY-MM-DD HH:mm:ss';

  const map = {
    'YYYY': now.getFullYear().toString(),
    'MM': String(now.getMonth() + 1).padStart(2, '0'),
    'DD': String(now.getDate()).padStart(2, '0'),
    'HH': String(now.getHours()).padStart(2, '0'),
    'mm': String(now.getMinutes()).padStart(2, '0'),
    'ss': String(now.getSeconds()).padStart(2, '0'),
  };

  let formatted = format;
  for (const [key, val] of Object.entries(map)) {
    formatted = formatted.replace(key, val);
  }

  return {
    success: true,
    output: formatted,
    data: {
      iso: now.toISOString(),
      unix: Math.floor(now.getTime() / 1000),
      formatted,
    },
  };
}
