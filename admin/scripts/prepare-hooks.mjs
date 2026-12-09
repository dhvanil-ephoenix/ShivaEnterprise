import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url);

if (process.env.HUSKY !== '0' && existsSync(new URL('.git', root))) {
  process.chdir(fileURLToPath(root));
  const { default: installHooks } = await import('husky');
  const message = installHooks('admin/.husky');
  if (message) {
    console.error(message);
    process.exitCode = 1;
  }
}
