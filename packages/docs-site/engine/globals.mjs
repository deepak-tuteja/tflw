import { shopFetch } from './entry.mjs';

export { Buffer, process } from './node-shims.mjs';
// Called through a function so the two modules may import each other.
const fetchInPage = (input, init) => shopFetch(input, init);
export { fetchInPage as fetch };
