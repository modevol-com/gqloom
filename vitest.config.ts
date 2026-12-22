import { createRequire } from "node:module"
import * as path from "path"
import { defineConfig, defineProject } from "vitest/config"

const alias = (name: string) => {
  const find = `@gqloom/${name}`
  const replacement = path.join(__dirname, "packages", name, "src")
  return { find, replacement }
}

/**
 * The entry point of graphql that Node itself loads, so that the code Vitest
 * transforms and the dependencies Node loads natively share one instance.
 * graphql v16 resolves to `index.js`; v17 has conditional exports and resolves
 * to `index.mjs` (`module-sync`), while Vite would pick `__dev__/index.mjs`
 * (`development`), a second instance.
 */
const graphqlPath = createRequire(path.join(__dirname, "package.json")).resolve(
  "graphql"
)

export const dedupeGraphqlConfig = defineProject({
  resolve: { dedupe: ["graphql"] },
  test: {
    deps: { optimizer: { ssr: { include: ["graphql"] } } },
    alias: [
      { find: "graphql", replacement: graphqlPath },
      { find: "graphql/index.js", replacement: graphqlPath },
      { find: "graphql/index.mjs", replacement: graphqlPath },
    ],
  },
})

export const projectConfig = defineProject({
  test: {
    alias: [
      alias("core"),
      alias("federation"),
      alias("json"),
      alias("mikro-orm"),
      alias("prisma"),
      alias("valibot"),
      alias("yup"),
      alias("zod"),
    ],
    include: ["test/**/*.{spec,spec-d}.ts", "src/**/*.{spec,spec-d}.ts"],
  },
})

export default defineConfig({
  test: {
    projects: ["packages/*", "examples/query-complexity", projectConfig],
    coverage: {
      exclude: [
        ".vercel/",
        "coverage/",
        "**/test/**",
        "**/dist/**",
        "**/examples/**/*",
        "**/*.spec-d.ts",
        "**/*.spec.ts",
        "**/*.config.ts",
        "**/draft/**",
        "website/**",
        "vitest.workspace.ts",
        "**/generated/*.ts",
        "**/bin/*",
        "packages/prisma/src/generator/index.ts",
        "packages/mikro-orm/src/entity-schema.ts",
      ],
    },
  },
})
