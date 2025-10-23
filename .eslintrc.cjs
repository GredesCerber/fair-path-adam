module.exports = {
  root: true,
  extends: ["next", "next/core-web-vitals", "prettier"],
  parserOptions: {
    tsconfigRootDir: __dirname,
  },
  settings: {
    next: {
      rootDir: ["apps/frontend"],
    },
  },
  rules: {
    "@next/next/no-html-link-for-pages": "off",
    "no-console": ["warn", { allow: ["warn", "error"] }],
  },
};
