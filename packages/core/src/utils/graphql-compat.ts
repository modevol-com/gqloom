import type { GraphQLResolveInfo } from "graphql"

/**
 * Returns the runtime variable values of the operation as a plain map,
 * for both graphql.js v16 and v17.
 *
 * - v16: `info.variableValues` is the map itself.
 * - v17: `info.variableValues` is `{ sources, coerced }`; the values are in `coerced`.
 *
 * The shape is read from the object, not from the installed version: executors
 * other than graphql.js (e.g. graphql-jit) pass a plain map even on v17.
 */
export function getInfoVariableValues(
  info: Pick<GraphQLResolveInfo, "variableValues">
): Readonly<Record<string, unknown>> {
  const variableValues = info.variableValues as unknown
  if (variableValues == null || typeof variableValues !== "object") return {}
  const { coerced, sources } = variableValues as {
    coerced?: unknown
    sources?: unknown
  }
  if (
    coerced != null &&
    typeof coerced === "object" &&
    sources != null &&
    typeof sources === "object"
  ) {
    return coerced as Readonly<Record<string, unknown>>
  }
  return variableValues as Readonly<Record<string, unknown>>
}

/**
 * Returns the runtime value of one variable of the operation,
 * for both graphql.js v16 and v17.
 */
export function getVariableValue(
  info: Pick<GraphQLResolveInfo, "variableValues">,
  name: string
): unknown {
  return getInfoVariableValues(info)[name]
}
