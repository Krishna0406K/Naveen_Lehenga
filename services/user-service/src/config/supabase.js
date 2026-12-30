const { createClient } = require('@supabase/supabase-js');
const env = require('./env');
const { createLogger } = require('@naveen/shared-utils');

const logger = createLogger('user-service:supabase');

let supabase = null;

if (env.SUPABASE_URL && env.SUPABASE_ANON_KEY && !env.SUPABASE_URL.includes('placeholder')) {
  try {
    supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
    logger.info('Supabase client initialized');
  } catch (error) {
    logger.error({ err: error.message }, 'Failed to initialize Supabase client');
  }
} else {
  logger.warn('Supabase credentials not configured or placeholder. Phone OTP will use development bypass mode.');
}

module.exports = supabase;
