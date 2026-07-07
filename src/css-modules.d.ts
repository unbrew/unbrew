/**
 * Lets TypeScript understand CSS Module imports. Vite compiles
 * `*.module.css` files into locally scoped class names and exposes the
 * mapping as the default export.
 */
declare module '*.module.css' {
  const classes: Record<string, string>;
  export default classes;
}
