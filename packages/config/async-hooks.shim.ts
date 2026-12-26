// expo-font's server-rendering context imports Node's AsyncLocalStorage. In the
// browser it's never instantiated (expo-font guards on `window`), so an empty
// class satisfies the import without pulling Node APIs into the bundle.
export class AsyncLocalStorage {}
