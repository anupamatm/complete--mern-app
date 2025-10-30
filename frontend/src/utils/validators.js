export function isEmail(value) {
  return typeof value === 'string' && /\S+@\S+\.\S+/.test(value);
}

// Basic E.164 phone check: + followed by 10-15 digits
export function isPhoneE164(value) {
  return typeof value === 'string' && /^\+\d{10,15}$/.test(value);
}

export function isPassword(value) {
  return typeof value === 'string' && value.length >= 6;
}

export function isNonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}
