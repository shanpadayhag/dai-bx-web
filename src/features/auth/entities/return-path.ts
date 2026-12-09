export const APP_HOME_PATH = '/today';
const SIGN_IN_PATH = '/sign-in';
const ACCOUNTS_SIGN_IN_START_PATH = '/backend/auth/sign-in/start';

export const buildSignInPath = (requestedPath: string) =>
  `${SIGN_IN_PATH}?next=${encodeURIComponent(requestedPath)}`;

export const buildAccountsSignInPath = (returnPath: string) =>
  `${ACCOUNTS_SIGN_IN_START_PATH}?next=${encodeURIComponent(returnPath)}`;

const isSameSitePath = (candidatePath: string) =>
  candidatePath.startsWith('/') && !candidatePath.startsWith('//') && !candidatePath.includes('\\');

const parseReturnPath = (rawNextPath: string | null) =>
  rawNextPath !== null && isSameSitePath(rawNextPath) ? rawNextPath : APP_HOME_PATH;

export const readRequestedReturnPath = (locationSearch: string) =>
  parseReturnPath(new URLSearchParams(locationSearch).get('next'));

export default parseReturnPath;
