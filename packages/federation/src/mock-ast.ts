/*
 * Original code from [@pothos/plugin-directives](https://github.com/hayes/pothos/tree/main/packages/plugin-directives)
 * Copyright (c) 2021 Michael Hayes
 * Licensed under the ISC License.
 */
import * as graphql from "graphql"
import {
  type ArgumentNode,
  astFromValue,
  type ConstDirectiveNode,
  type ConstValueNode,
  type DirectiveNode,
  type EnumValueDefinitionNode,
  type FieldDefinitionNode,
  type GraphQLArgument,
  GraphQLEnumType,
  type GraphQLEnumValue,
  type GraphQLField,
  type GraphQLFieldMap,
  type GraphQLInputField,
  type GraphQLInputFieldMap,
  GraphQLInputObjectType,
  type GraphQLInputType,
  GraphQLInterfaceType,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLScalarType,
  type GraphQLSchema,
  type GraphQLType,
  GraphQLUnionType,
  type InputValueDefinitionNode,
  Kind,
  type ListTypeNode,
  type NamedTypeNode,
  type OperationTypeNode,
  parseValue,
  type TypeNode,
  type ValueNode,
} from "graphql"

/**
 * Builds the AST of the default value of an argument or input field,
 * for both graphql.js v16 (`defaultValue`) and v17 (`default`, `defaultValue` deprecated).
 */
function defaultValueNode(
  input: GraphQLArgument | GraphQLInputField
): ConstValueNode | undefined {
  // `default` exists only in v17 (`defaultValue` is deprecated there)
  const v17Default = (
    input as { default?: { value?: unknown; literal?: ConstValueNode } }
  ).default
  if (v17Default != null) {
    if (v17Default.literal != null) return v17Default.literal
    // `valueToLiteral` exists only in v17: read it from the namespace,
    // a missing named import would break loading the module on v16.
    const { valueToLiteral } = graphql as unknown as {
      valueToLiteral?: (
        value: unknown,
        type: GraphQLInputType
      ) => ConstValueNode | undefined
    }
    if (valueToLiteral) return valueToLiteral(v17Default.value, input.type)
  }
  if (input.defaultValue === undefined) return undefined
  return astFromValue(input.defaultValue, input.type) as
    | ConstValueNode
    | undefined
}

/**
 * @apollo/subgraph 2.15's printSubgraphSchema delegates to
 * printSchemaWithDirectives, which iterates extensions.directives as a record.
 * Array-form directives would otherwise print as `@0(name: "key", ...)`.
 */
function normalizeDirectiveExtensions(target: {
  extensions?: Record<string, unknown> | null
}) {
  const directives = target.extensions?.directives as
    | DirectiveList
    | Record<string, {}>
    | undefined
  if (!Array.isArray(directives)) return

  const record: Record<string, {} | {}[]> = {}
  for (const directive of directives) {
    const args = directive.args ?? {}
    const existing = record[directive.name]
    if (existing == null) {
      record[directive.name] = args
    } else if (Array.isArray(existing)) {
      existing.push(args)
    } else {
      record[directive.name] = [existing, args]
    }
  }

  target.extensions = {
    ...target.extensions,
    directives: record,
  }
}

export function mockAst(schema: GraphQLSchema) {
  const types = schema.getTypeMap()
  normalizeDirectiveExtensions(
    schema as { extensions?: Record<string, unknown> }
  )

  schema.extensionASTNodes = [
    {
      kind: Kind.SCHEMA_EXTENSION,
      directives: directiveNodes(
        schema.extensions?.directives as DirectiveList
      ),
      operationTypes: (
        [
          {
            operation: "query" as OperationTypeNode,
            node: schema.getQueryType(),
          },
          {
            operation: "mutation" as OperationTypeNode,
            node: schema.getMutationType(),
          },
          {
            operation: "subscription" as OperationTypeNode,
            node: schema.getSubscriptionType(),
          },
        ] as const
      )
        .filter(
          ({ node, operation }) =>
            node &&
            node.name !== `${operation[0].toUpperCase()}${operation.slice(1)}`
        )
        .map(({ operation, node }) => ({
          kind: Kind.OPERATION_TYPE_DEFINITION,
          operation,
          type: {
            kind: Kind.NAMED_TYPE,
            name: { kind: Kind.NAME, value: node!.name },
          },
        })),
    },
  ]

  Object.keys(types).forEach((typeName) => {
    const type = types[typeName]
    normalizeDirectiveExtensions(
      type as { extensions?: Record<string, unknown> }
    )

    if (type instanceof GraphQLObjectType) {
      type.astNode = {
        kind: Kind.OBJECT_TYPE_DEFINITION,
        name: { kind: Kind.NAME, value: typeName },
        description: type.description
          ? { kind: Kind.STRING, value: type.description }
          : undefined,
        interfaces: type
          .getInterfaces()
          .map((iface) => typeNode(iface) as NamedTypeNode),
        fields: fieldNodes(type.getFields()),
        directives: directiveNodes(
          type.extensions?.directives as DirectiveList
        ),
      }
    } else if (type instanceof GraphQLInterfaceType) {
      type.astNode = {
        kind: Kind.INTERFACE_TYPE_DEFINITION,
        name: { kind: Kind.NAME, value: typeName },
        description: type.description
          ? { kind: Kind.STRING, value: type.description }
          : undefined,
        interfaces: type
          .getInterfaces()
          .map((iface) => typeNode(iface) as NamedTypeNode),
        fields: fieldNodes(type.getFields()),
        directives: directiveNodes(
          type.extensions?.directives as DirectiveList
        ),
      }
    } else if (type instanceof GraphQLUnionType) {
      type.astNode = {
        kind: Kind.UNION_TYPE_DEFINITION,
        name: { kind: Kind.NAME, value: typeName },
        description: type.description
          ? { kind: Kind.STRING, value: type.description }
          : undefined,
        types: type.getTypes().map((iface) => typeNode(iface) as NamedTypeNode),
        directives: directiveNodes(
          type.extensions?.directives as DirectiveList
        ),
      }
    } else if (type instanceof GraphQLEnumType) {
      type.astNode = {
        kind: Kind.ENUM_TYPE_DEFINITION,
        name: { kind: Kind.NAME, value: typeName },
        description: type.description
          ? { kind: Kind.STRING, value: type.description }
          : undefined,
        values: enumValueNodes(type.getValues()),
        directives: directiveNodes(
          type.extensions?.directives as DirectiveList
        ),
      }
    } else if (type instanceof GraphQLScalarType) {
      type.astNode = {
        kind: Kind.SCALAR_TYPE_DEFINITION,
        name: { kind: Kind.NAME, value: typeName },
        description: type.description
          ? { kind: Kind.STRING, value: type.description }
          : undefined,
        directives: directiveNodes(
          type.extensions?.directives as DirectiveList
        ),
      }
    } else if (type instanceof GraphQLInputObjectType) {
      type.astNode = {
        kind: Kind.INPUT_OBJECT_TYPE_DEFINITION,
        name: { kind: Kind.NAME, value: typeName },
        description: type.description
          ? { kind: Kind.STRING, value: type.description }
          : undefined,
        fields: inputFieldNodes(type.getFields()),
        directives: directiveNodes(
          type.extensions?.directives as DirectiveList
        ),
      }
    }
  })
  return schema
}

function typeNode(type: GraphQLType): TypeNode {
  if (type instanceof GraphQLList) {
    return { kind: Kind.LIST_TYPE, type: typeNode(type.ofType) }
  }

  if (type instanceof GraphQLNonNull) {
    return {
      kind: Kind.NON_NULL_TYPE,
      type: typeNode(type.ofType as GraphQLType) as
        | ListTypeNode
        | NamedTypeNode,
    }
  }

  return { kind: Kind.NAMED_TYPE, name: { kind: Kind.NAME, value: type.name } }
}

function valueNode(value: unknown): ValueNode {
  if (value == null) {
    return { kind: Kind.NULL }
  }

  if (Array.isArray(value)) {
    return { kind: Kind.LIST, values: value.map(valueNode) }
  }

  switch (typeof value) {
    case "object":
      return {
        kind: Kind.OBJECT,
        fields: Object.keys(value!).map((key) => ({
          kind: Kind.OBJECT_FIELD,
          name: { kind: Kind.NAME, value: key },
          value: valueNode((value as Record<string, unknown>)[key]),
        })),
      }
    default:
      return parseValue(JSON.stringify(value))
  }
}

function directiveNodes(
  directives: DirectiveList | Record<string, {}> | undefined,
  deprecationReason?: string | null
): readonly ConstDirectiveNode[] {
  let directiveList: { name: string; args?: {} }[] = []

  if (directives) {
    directiveList = Array.isArray(directives)
      ? directives
      : Object.keys(directives).flatMap((name) =>
          Array.isArray(directives[name])
            ? (directives[name] as {}[]).map((args) => ({
                name,
                args,
              }))
            : {
                name,
                args: directives[name],
              }
        )
  }

  if (deprecationReason) {
    directiveList.unshift({
      name: "deprecated",
      args: {
        reason: deprecationReason!,
      },
    })
  }

  return directiveList.map(
    (directive): DirectiveNode => ({
      kind: Kind.DIRECTIVE,
      name: { kind: Kind.NAME, value: directive.name },
      arguments:
        directive.args &&
        Object.keys(directive.args).map(
          (argName): ArgumentNode => ({
            kind: Kind.ARGUMENT,
            name: { kind: Kind.NAME, value: argName },
            value: valueNode(
              (directive.args as Record<string, unknown>)[argName]
            ),
          })
        ),
    })
  ) as readonly ConstDirectiveNode[]
}

function fieldNodes(
  fields: GraphQLFieldMap<unknown, unknown>
): FieldDefinitionNode[] {
  return Object.keys(fields).map((fieldName) => {
    const field: GraphQLField<unknown, unknown> = fields[fieldName]
    normalizeDirectiveExtensions(
      field as { extensions?: Record<string, unknown> }
    )

    field.astNode = {
      kind: Kind.FIELD_DEFINITION,
      description: field.description
        ? { kind: Kind.STRING, value: field.description }
        : undefined,
      name: { kind: Kind.NAME, value: fieldName },
      arguments: argumentNodes(field.args),
      type: typeNode(field.type),
      directives: directiveNodes(
        field.extensions?.directives as DirectiveList,
        field.deprecationReason
      ),
    }

    return field.astNode!
  })
}

function inputFieldNodes(
  fields: GraphQLInputFieldMap
): InputValueDefinitionNode[] {
  return Object.keys(fields).map((fieldName) => {
    const field: GraphQLInputField = fields[fieldName]
    normalizeDirectiveExtensions(
      field as { extensions?: Record<string, unknown> }
    )

    field.astNode = {
      kind: Kind.INPUT_VALUE_DEFINITION,
      description: field.description
        ? { kind: Kind.STRING, value: field.description }
        : undefined,
      name: { kind: Kind.NAME, value: fieldName },
      type: typeNode(field.type),
      defaultValue: defaultValueNode(field),
      directives: directiveNodes(
        field.extensions?.directives as DirectiveList,
        field.deprecationReason
      ),
    }

    return field.astNode!
  })
}

function argumentNodes(
  args: readonly GraphQLArgument[]
): InputValueDefinitionNode[] {
  return args.map((arg): InputValueDefinitionNode => {
    normalizeDirectiveExtensions(
      arg as { extensions?: Record<string, unknown> }
    )
    arg.astNode = {
      kind: Kind.INPUT_VALUE_DEFINITION,
      description: arg.description
        ? { kind: Kind.STRING, value: arg.description }
        : undefined,
      name: { kind: Kind.NAME, value: arg.name },
      type: typeNode(arg.type),
      defaultValue: defaultValueNode(arg),
      directives: directiveNodes(
        arg.extensions?.directives as DirectiveList,
        arg.deprecationReason
      ),
    }

    return arg.astNode
  })
}

function enumValueNodes(
  values: readonly GraphQLEnumValue[]
): readonly EnumValueDefinitionNode[] {
  return values.map((value): EnumValueDefinitionNode => {
    normalizeDirectiveExtensions(
      value as { extensions?: Record<string, unknown> }
    )
    value.astNode = {
      kind: Kind.ENUM_VALUE_DEFINITION,
      description: value.description
        ? { kind: Kind.STRING, value: value.description }
        : undefined,
      name: { kind: Kind.NAME, value: value.name },
      directives: directiveNodes(
        value.extensions?.directives as DirectiveList,
        value.deprecationReason
      ),
    }

    return value.astNode
  })
}

export type DirectiveList = { name: string; args?: {} }[]
