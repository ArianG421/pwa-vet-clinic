// Sign-in methods. Passwords are the default (decision 8 in
// projektdokument/fragor-och-svar.md). E-mail codes are built and tested but
// switched off; set this to true to offer "Send me a code" on the login page.
export const AUTH_FEATURES = {
  emailCode: false,
} as const;

export const PASSWORD_MIN_LENGTH = 8; // Same as Supabase Auth's setting.
export const PASSWORD_MAX_LENGTH = 72; // bcrypt ignores anything longer.
