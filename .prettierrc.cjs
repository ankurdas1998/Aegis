module.exports = {
  plugins: [
    "@trivago/prettier-plugin-sort-imports",
    "prettier-plugin-embed",
    "prettier-plugin-sql",
  ],

  importOrder: ["^@core/(.*)$", "^@server/(.*)$", "^@ui/(.*)$", "^[./]"],
  importOrderSeparation: true,
  importOrderSortSpecifiers: true,

  // SQL formatting options
  language: "postgresql",
  keywordCase: "upper",
  linesBetweenQueries: 1,
};
