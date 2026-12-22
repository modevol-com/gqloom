import {
  buildSchema,
  type GraphQLArgumentConfig,
  GraphQLInputObjectType,
  GraphQLInt,
  GraphQLObjectType,
  GraphQLSchema,
  print,
  versionInfo,
} from "graphql"
import { describe, expect, it } from "vitest"
import { mockAst } from "../src/mock-ast"

function printDefault(node: { defaultValue?: unknown } | null | undefined) {
  const value = node?.defaultValue as Parameters<typeof print>[0] | undefined
  return value == null ? undefined : print(value)
}

describe("mockAst default values", () => {
  it("should keep defaults of a schema built from SDL", () => {
    // v16 stores them in `defaultValue`, v17 in `default.literal`
    const schema = buildSchema(/* GraphQL */ `
      input Filter {
        limit: Int = 10
      }
      type Query {
        f(x: Int = 1, filter: Filter): Int
      }
    `)
    mockAst(schema)

    const arg = schema.getQueryType()!.getFields().f.args[0]
    expect(printDefault(arg.astNode)).toBe("1")
    const filter = schema.getType("Filter") as GraphQLInputObjectType
    expect(printDefault(filter.getFields().limit.astNode)).toBe("10")
  })

  it("should keep defaults declared with `defaultValue`", () => {
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        name: "Query",
        fields: {
          f: {
            type: GraphQLInt,
            args: { x: { type: GraphQLInt, defaultValue: 2 } },
          },
        },
      }),
    })
    mockAst(schema)

    const arg = schema.getQueryType()!.getFields().f.args[0]
    expect(printDefault(arg.astNode)).toBe("2")
  })

  it.runIf(versionInfo.major >= 17)(
    "should keep defaults declared with the v17 `default`",
    () => {
      // `default` does not exist in the v16 typings
      const withDefault = (value: unknown) =>
        ({ type: GraphQLInt, default: { value } }) as GraphQLArgumentConfig
      const schema = new GraphQLSchema({
        query: new GraphQLObjectType({
          name: "Query",
          fields: {
            f: {
              type: GraphQLInt,
              args: {
                x: withDefault(3),
                filter: {
                  type: new GraphQLInputObjectType({
                    name: "Filter",
                    fields: { limit: withDefault(4) },
                  }),
                },
              },
            },
          },
        }),
      })
      mockAst(schema)

      const [x] = schema.getQueryType()!.getFields().f.args
      expect(printDefault(x.astNode)).toBe("3")
      const filter = schema.getType("Filter") as GraphQLInputObjectType
      expect(printDefault(filter.getFields().limit.astNode)).toBe("4")
    }
  )
})
