import fs from 'fs';
import path from 'path';

export async function execute(params, _context) {
  const { filePath, content } = params;

  if (!filePath || !content) {
    return {
      success: false,
      output: 'Both filePath and content are required.',
    };
  }

  const resolvedPath = path.resolve(filePath);

  try {
    const dir = path.dirname(resolvedPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.appendFileSync(resolvedPath, content + '\n', 'utf-8');

    return {
      success: true,
      output: `Appended to ${filePath}`,
    };
  } catch (err) {
    return {
      success: false,
      output: `Failed to append to ${filePath}: ${err.message}`,
    };
  }
}
