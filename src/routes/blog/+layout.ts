export const trailingSlash = 'never';

/** The site's layout leaves out its own head (the home page's title, canonical and language links): these pages set theirs. */
export const load = () => ({ ownHead: true });
