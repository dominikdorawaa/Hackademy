export function mayBeSignedIn(cookies = typeof document === 'undefined' ? '' : document.cookie) {
  return /(?:^|;\s*)__client_uat(?:_[\w-]+)?=[1-9]/.test(cookies);
}
