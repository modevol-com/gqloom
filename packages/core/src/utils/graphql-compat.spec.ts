import type { GraphQLResolveInfo } from "graphql"
import { describe, expect, it } from "vitest"
import { getInfoVariableValues, getVariableValue } from "./graphql-compat"

const infoWith = (variableValues: unknown) =>
  ({ variableValues }) as Pick<GraphQLResolveInfo, "variableValues">

describe("getInfoVariableValues", () => {
  it("should read a plain map (graphql v16, graphql-jit)", () => {
    const info = infoWith({ show: true })
    expect(getInfoVariableValues(info)).toEqual({ show: true })
    expect(getVariableValue(info, "show")).toBe(true)
  })

  it("should read `coerced` of the graphql v17 shape", () => {
    const info = infoWith({ sources: { show: {} }, coerced: { show: true } })
    expect(getInfoVariableValues(info)).toEqual({ show: true })
    expect(getVariableValue(info, "show")).toBe(true)
  })

  it("should not mistake a variable named `coerced` for the v17 shape", () => {
    const info = infoWith({ coerced: { a: 1 } })
    expect(getVariableValue(info, "coerced")).toEqual({ a: 1 })
  })

  it("should return an empty map without variables", () => {
    expect(getInfoVariableValues(infoWith(undefined))).toEqual({})
    expect(getVariableValue(infoWith(null), "show")).toBeUndefined()
  })
})
