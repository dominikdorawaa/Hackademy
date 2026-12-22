/** Clerk keeps the time of the last sign-in in this cookie, or 0 after signing out. It is readable before Clerk loads. */
export function mayBeSignedIn(cookies = typeof document === 'undefined' ? '' : document.cookie) {
  return /(?:^|;\s*)__client_uat(?:_[\w-]+)?=[1-9]/.test(cookies);
}
