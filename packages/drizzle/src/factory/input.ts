import {
  getGraphQLType,
  mapValue,
  pascalCase,
  weaverContext,
} from "@gqloom/core"
import {
  type Column,
  getTableColumns,
  getTableName,
  type InferInsertModel,
  type InferSelectModel,
  type Many,
  type Table,
} from "drizzle-orm"
import {
  GraphQLBoolean,
  GraphQLEnumType,
  type GraphQLFieldConfig,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
  isNonNullType,
} from "graphql"
import { getValue, isColumnVisible } from "../helper"
import { type BaseDatabase, DrizzleWeaver } from "../index"
import type { DrizzleResolverFactoryOptions, DrizzleSilkConfig } from "../types"
import type {
  InferRelationTable,
  InferTableRelationalConfig,
  QueryBuilder,
} from "./types"

export class DrizzleInputFactory<TTable extends Table> {
  public constructor(
    public readonly table: TTable,
    public readonly options?: DrizzleResolverFactoryOptions<TTable>
  ) {}

  public selectArrayArgs() {
    const name = `${pascalCase(getTableName(this.table))}SelectArrayArgs`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType<SelectArrayArgs<TTable>>({
        name,
        fields: {
          offset: { type: GraphQLInt },
          limit: { type: GraphQLInt },
          orderBy: {
            type: this.orderBy(),
          },
          where: { type: this.filters() },
        },
      })
    )
  }

  public selectSingleArgs() {
    const name = `${pascalCase(getTableName(this.table))}SelectSingleArgs`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType<SelectSingleArgs<TTable>>({
        name,
        fields: {
          offset: { type: GraphQLInt },
          orderBy: {
            type: this.orderBy(),
          },
          where: { type: this.filters() },
        },
      })
    )
  }

  public countArgs() {
    const name = `${pascalCase(getTableName(this.table))}CountArgs`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType<CountArgs<TTable>>({
        name,
        fields: {
          where: { type: this.filters() },
        },
      })
    )
  }

  public relationToManyArgs() {
    const name = `${pascalCase(getTableName(this.table))}RelationToManyArgs`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType<RelationToManyArgs<TTable>>({
        name,
        fields: {
          where: { type: this.filters() },
          orderBy: { type: this.orderBy() },
          limit: { type: GraphQLInt },
          offset: { type: GraphQLInt },
        },
      })
    )
  }

  public relationToOneArgs() {
    const name = `${pascalCase(getTableName(this.table))}RelationToOneArgs`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType<RelationToOneArgs<TTable>>({
        name,
        fields: {
          where: { type: this.filters() },
        },
      })
    )
  }

  public insertArrayArgs() {
    const name = `${pascalCase(getTableName(this.table))}InsertArrayArgs`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType<InsertArrayArgs<TTable>>({
        name,
        fields: {
          values: {
            type: new GraphQLNonNull(
              new GraphQLList(new GraphQLNonNull(this.insertInput()))
            ),
          },
        },
      })
    )
  }

  public insertArrayWithOnConflictArgs() {
    const name = `${pascalCase(getTableName(this.table))}InsertArrayArgs`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType<InsertArrayWithOnConflictArgs<TTable>>({
        name,
        fields: {
          values: {
            type: new GraphQLNonNull(
              new GraphQLList(new GraphQLNonNull(this.insertInput()))
            ),
          },
          onConflictDoUpdate: { type: this.insertOnConflictDoUpdateInput() },
          onConflictDoNothing: { type: this.insertOnConflictDoNothingInput() },
        },
      })
    )
  }

  public insertSingleArgs() {
    const name = `${pascalCase(getTableName(this.table))}InsertSingleArgs`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType<InsertSingleArgs<TTable>>({
        name,
        fields: {
          value: { type: new GraphQLNonNull(this.insertInput()) },
        },
      })
    )
  }

  public insertSingleWithOnConflictArgs() {
    const name = `${pascalCase(getTableName(this.table))}InsertSingleArgs`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType<InsertSingleWithOnConflictArgs<TTable>>({
        name,
        fields: {
          value: { type: new GraphQLNonNull(this.insertInput()) },
          onConflictDoUpdate: { type: this.insertOnConflictDoUpdateInput() },
          onConflictDoNothing: { type: this.insertOnConflictDoNothingInput() },
        },
      })
    )
  }

  public updateArgs() {
    const name = `${pascalCase(getTableName(this.table))}UpdateArgs`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType<UpdateArgs<TTable>>({
        name,
        fields: {
          where: { type: this.filters() },
          set: { type: new GraphQLNonNull(this.updateInput()) },
        },
      })
    )
  }

  public deleteArgs() {
    const name = `${pascalCase(getTableName(this.table))}DeleteArgs`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType<DeleteArgs<TTable>>({
        name,
        fields: {
          where: { type: this.filters() },
        },
      })
    )
  }

  public tableColumnEnum() {
    const tableConfig = DrizzleWeaver.silkConfigs.get(this.table)
    const tableName = tableConfig?.name ?? getTableName(this.table)

    const name = `${pascalCase(tableName)}TableColumn`
    const existing = weaverContext.getNamedType(name) as GraphQLEnumType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLEnumType({
        name,
        values: mapValue(getTableColumns(this.table), (_, columnName) => {
          const columnConfig = DrizzleInputFactory.getResolvedColumnConfig(
            tableConfig,
            columnName
          )
          return {
            value: columnName,
            description: columnConfig.options.description,
          }
        }),
      })
    )
  }

  protected getColumnInputType(
    key: string,
    mutation: "insert" | "update",
    column: Column,
    columnConfig: ReturnType<typeof DrizzleInputFactory.getResolvedColumnConfig>
  ) {
    const colSilk = (() => {
      const behavior = this.options?.input?.[key]
      if (typeof behavior != "object" || behavior == null) return undefined
      if ("~standard" in behavior) {
        return behavior
      }
      const mutationConfigBehavior = behavior[mutation]
      if (
        typeof mutationConfigBehavior != "object" ||
        mutationConfigBehavior == null
      )
        return undefined
      return mutationConfigBehavior
    })()
    if (colSilk != null) return getGraphQLType(colSilk)
    return columnConfig.type ?? DrizzleWeaver.getColumnType(column)
  }

  public insertInput() {
    const tableConfig = DrizzleWeaver.silkConfigs.get(this.table)
    const tableName = tableConfig?.name ?? getTableName(this.table)

    const name = `${pascalCase(tableName)}InsertInput`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    const columns = getTableColumns(this.table)
    return weaverContext.memoNamedType(
      new GraphQLObjectType({
        name,
        description: tableConfig?.description,
        fields: mapValue(columns, (column, key) => {
          if (!isColumnVisible(key, this.options?.input ?? {}, "insert")) {
            return mapValue.SKIP
          }

          const fieldConfig = DrizzleInputFactory.getResolvedColumnConfig(
            tableConfig,
            key
          )
          if (fieldConfig.hidden) {
            return mapValue.SKIP
          }
          let type = this.getColumnInputType(key, "insert", column, fieldConfig)
          const isRequired = !column.hasDefault && column.notNull
          type = DrizzleWeaver.applyColumnNullability(type, isRequired)
          return { type, description: fieldConfig.options.description }
        }),
      })
    )
  }

  public insertOnConflictDoUpdateInput() {
    const tableConfig = DrizzleWeaver.silkConfigs.get(this.table)
    const tableName = tableConfig?.name ?? getTableName(this.table)

    const name = `${pascalCase(tableName)}InsertOnConflictDoUpdateInput`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType({
        name,
        fields: {
          target: {
            type: new GraphQLNonNull(
              new GraphQLList(new GraphQLNonNull(this.tableColumnEnum()))
            ),
          },
          set: { type: this.updateInput() },
          targetWhere: { type: this.filters() },
          setWhere: { type: this.filters() },
        },
      })
    )
  }

  public insertOnConflictDoNothingInput() {
    const tableConfig = DrizzleWeaver.silkConfigs.get(this.table)
    const tableName = tableConfig?.name ?? getTableName(this.table)

    const name = `${pascalCase(tableName)}InsertOnConflictDoNothingInput`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType({
        name,
        fields: {
          target: {
            type: new GraphQLList(new GraphQLNonNull(this.tableColumnEnum())),
          },
          where: { type: this.filters() },
        },
      })
    )
  }

  public updateInput() {
    const tableConfig = DrizzleWeaver.silkConfigs.get(this.table)
    const tableName = tableConfig?.name ?? getTableName(this.table)

    const name = `${pascalCase(tableName)}UpdateInput`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    const columns = getTableColumns(this.table)
    return weaverContext.memoNamedType(
      new GraphQLObjectType({
        name,
        description: tableConfig?.description,
        fields: mapValue(columns, (column, key) => {
          if (!isColumnVisible(key, this.options?.input ?? {}, "update")) {
            return mapValue.SKIP
          }
          const columnConfig = DrizzleInputFactory.getResolvedColumnConfig(
            tableConfig,
            key
          )
          if (columnConfig.hidden) {
            return mapValue.SKIP
          }
          let type = this.getColumnInputType(
            key,
            "update",
            column,
            columnConfig
          )
          if (isNonNullType(type)) {
            type = type.ofType
          }
          return { type, description: columnConfig.options.description }
        }),
      })
    )
  }

  public filters() {
    const tableConfig = DrizzleWeaver.silkConfigs.get(this.table)
    const tableName = tableConfig?.name ?? getTableName(this.table)

    const name = `${pascalCase(tableName)}Filters`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    const columns = getTableColumns(this.table)
    const filterFields: Record<
      string,
      GraphQLFieldConfig<any, any, any>
    > = mapValue(columns, (column, columnName) => {
      if (
        isColumnVisible(columnName, this.options?.input ?? {}, "filters") ===
        false
      ) {
        return mapValue.SKIP
      }
      const columnConfig = DrizzleInputFactory.getResolvedColumnConfig(
        tableConfig,
        columnName
      )
      return {
        type: DrizzleInputFactory.columnFilters(column),
        description: columnConfig.options.description,
      }
    })

    const filtersNested = new GraphQLObjectType({
      name: `${pascalCase(tableName)}FiltersNested`,
      fields: { ...filterFields },
    })
    return weaverContext.memoNamedType(
      new GraphQLObjectType({
        name,
        description: tableConfig?.description,
        fields: {
          ...filterFields,
          OR: { type: new GraphQLList(new GraphQLNonNull(filtersNested)) },
          AND: { type: new GraphQLList(new GraphQLNonNull(filtersNested)) },
          NOT: { type: filtersNested },
        },
      })
    )
  }

  protected static columnFilters(column: Column) {
    const rawType = DrizzleWeaver.getColumnType(column)
    const gqlType = isNonNullType(rawType) ? rawType.ofType : rawType
    const baseName = DrizzleInputFactory.columnFiltersBaseName(column, gqlType)
    const name = `${baseName}Filters`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    const gqlListType = new GraphQLList(new GraphQLNonNull(gqlType))
    const baseFields: Record<string, GraphQLFieldConfig<any, any, any>> = {
      eq: { type: gqlType },
      ne: { type: gqlType },
      lt: { type: gqlType },
      lte: { type: gqlType },
      gt: { type: gqlType },
      gte: { type: gqlType },
      ...(gqlType === GraphQLString && {
        like: { type: GraphQLString },
        notLike: { type: GraphQLString },
        ilike: { type: GraphQLString },
        notIlike: { type: GraphQLString },
      }),
      in: { type: gqlListType },
      notIn: { type: gqlListType },
      isNull: { type: GraphQLBoolean },
      isNotNull: { type: GraphQLBoolean },
    }

    const filtersNested = new GraphQLObjectType({
      name: `${baseName}FiltersNested`,
      fields: { ...baseFields },
    })

    return weaverContext.memoNamedType(
      new GraphQLObjectType({
        name,
        fields: {
          ...baseFields,
          OR: { type: new GraphQLList(new GraphQLNonNull(filtersNested)) },
          AND: { type: new GraphQLList(new GraphQLNonNull(filtersNested)) },
          NOT: { type: filtersNested },
        },
      })
    )
  }

  protected static columnFiltersBaseName(
    column: Column,
    gqlType: ReturnType<typeof DrizzleWeaver.getColumnType>
  ) {
    if (gqlType instanceof GraphQLEnumType) return gqlType.name
    return pascalCase(column.columnType)
  }

  public orderBy() {
    const tableConfig = DrizzleWeaver.silkConfigs.get(this.table)
    const tableName = tableConfig?.name ?? getTableName(this.table)

    const name = `${pascalCase(tableName)}OrderBy`
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    const columns = getTableColumns(this.table)
    return weaverContext.memoNamedType(
      new GraphQLObjectType({
        name,
        fields: mapValue(columns, (_, columnName) => {
          const type = DrizzleInputFactory.orderDirection()
          const columnConfig = DrizzleInputFactory.getResolvedColumnConfig(
            tableConfig,
            columnName
          )
          return { type, description: columnConfig.options.description }
        }),
      })
    )
  }

  protected static orderDirection() {
    const name = "OrderDirection"
    const existing = weaverContext.getNamedType(name) as GraphQLEnumType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLEnumType({
        name,
        values: {
          asc: { value: "asc" },
          desc: { value: "desc" },
        },
      })
    )
  }

  public static mutationResult() {
    const name = "MutationSuccessResult"
    const existing = weaverContext.getNamedType(name) as GraphQLObjectType
    if (existing != null) return existing

    return weaverContext.memoNamedType(
      new GraphQLObjectType({
        name,
        fields: {
          isSuccess: { type: new GraphQLNonNull(GraphQLBoolean) },
        },
      })
    )
  }

  protected static getResolvedColumnConfig(
    config: DrizzleSilkConfig<any> | undefined,
    columnName: string
  ) {
    const configFields = getValue(config?.fields) ?? {}
    return DrizzleWeaver.resolveFieldConfig(configFields[columnName])
  }
}

export interface SelectArrayArgs<TTable extends Table> {
  offset?: number
  limit?: number
  orderBy?: Partial<Record<keyof InferSelectModel<TTable>, "asc" | "desc">>
  where?: Filters<TTable>
}

export interface SelectSingleArgs<TTable extends Table> {
  offset?: number
  orderBy?: Partial<Record<keyof InferSelectModel<TTable>, "asc" | "desc">>
  where?: Filters<TTable>
}

export interface CountArgs<TTable extends Table> {
  where?: Filters<TTable>
}

export type RelationArgs<
  TDatabase extends BaseDatabase,
  TTable extends Table,
  TRelationName extends keyof InferTableRelationalConfig<
    QueryBuilder<TDatabase, TTable>
  >["relations"],
> =
  InferTableRelationalConfig<
    QueryBuilder<TDatabase, TTable>
  >["relations"][TRelationName] extends Many<any>
    ? RelationToManyArgs<InferRelationTable<TDatabase, TTable, TRelationName>>
    : RelationToOneArgs<InferRelationTable<TDatabase, TTable, TRelationName>>

export interface RelationToManyArgs<TTable extends Table> {
  where?: Filters<TTable>
  orderBy?: Partial<Record<keyof InferSelectModel<TTable>, "asc" | "desc">>
  limit?: number
  offset?: number
}

export interface RelationToOneArgs<TTable extends Table> {
  where?: Filters<TTable>
}

export interface InsertArrayArgs<TTable extends Table> {
  values: InferInsertModel<TTable>[]
}

export interface InsertArrayWithOnConflictArgs<TTable extends Table>
  extends InsertArrayArgs<TTable>,
    InsertOnConflictInputArgs<TTable> {}

export interface InsertSingleArgs<TTable extends Table> {
  value: InferInsertModel<TTable>
}

export interface InsertSingleWithOnConflictArgs<TTable extends Table>
  extends InsertSingleArgs<TTable>,
    InsertOnConflictInputArgs<TTable> {}

export interface InsertOnConflictInputArgs<TTable extends Table> {
  onConflictDoUpdate?: {
    target: string[]
    set?: Partial<InferInsertModel<TTable>>
    targetWhere?: Filters<TTable>
    setWhere?: Filters<TTable>
  }
  onConflictDoNothing?: {
    target?: string[]
    where?: Filters<TTable>
  }
}

export interface UpdateArgs<TTable extends Table> {
  where?: Filters<TTable>
  set: Partial<InferInsertModel<TTable>>
}

export interface DeleteArgs<TTable extends Table> {
  where?: Filters<TTable>
}

export type FiltersCore<TTable extends Table> = Partial<{
  [Column in keyof TTable["_"]["columns"]]: ColumnFilters<
    TTable["_"]["columns"][Column]["_"]["data"]
  >
}>

export type Filters<TTable extends Table> = FiltersCore<TTable> & {
  OR?: FiltersCore<TTable>[]
  AND?: FiltersCore<TTable>[]
  NOT?: FiltersCore<TTable>
}

export interface ColumnFiltersCore<TType = any> {
  eq?: TType
  ne?: TType
  gt?: TType
  gte?: TType
  lt?: TType
  lte?: TType
  in?: TType[]
  notIn?: TType[]
  like?: TType extends string ? string : never
  ilike?: TType extends string ? string : never
  notLike?: TType extends string ? string : never
  notIlike?: TType extends string ? string : never
  isNull?: boolean
  isNotNull?: boolean
}

export interface ColumnFilters<TType = any> extends ColumnFiltersCore<TType> {
  OR?: ColumnFiltersCore<TType>[]
  AND?: ColumnFiltersCore<TType>[]
  NOT?: ColumnFiltersCore<TType>
}

export interface MutationResult {
  isSuccess: boolean
}
