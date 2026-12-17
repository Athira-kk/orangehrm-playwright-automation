// Minimal levelled logger. Set LOG_LEVEL=debug|info|warn|error.
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const current = LEVELS[(process.env.LOG_LEVEL || 'info').toLowerCase()] ?? LEVELS.info;

const log = (level, ...args) => {
  if (LEVELS[level] < current) return;
  const line = `[${new Date().toISOString()}] [${level.toUpperCase()}]`;
  (level === 'error' ? console.error : console.log)(line, ...args);
};

module.exports = {
  debug: (...a) => log('debug', ...a),
  info: (...a) => log('info', ...a),
  warn: (...a) => log('warn', ...a),
  error: (...a) => log('error', ...a),
};
