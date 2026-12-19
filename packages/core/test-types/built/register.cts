// A CommonJS copy of ../register/register.ts: keep the two in sync.
// The CommonJS typings (dist/*.d.cts) are a separate chunk from the ESM ones,
// so the registration is checked against both.
/**
 * Type-only fixture: an application that registers its context type through
 * `GQLoomRegister`. The augmentation is global to the TypeScript program, so
 * this file is checked in programs of its own (see the tsconfig files under
 * `test-types/`), never with the rest of the tests.
 */
import {
  field,
  type GraphQLSilk,
  type Middleware,
  mutation,
  query,
  type RegisteredContext,
  type ResolverPayload,
  resolver,
  subscription,
} from "@gqloom/core"
import { createContext, useContext } from "@gqloom/core/context"

interface AppContext {
  request: { headers: Map<string, string> }
  userId: string
}

declare module "@gqloom/core" {
  interface GQLoomRegister {
    context: AppContext
  }
}

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false
declare function assertType<T extends true>(_?: T): void

declare const StringSilk: GraphQLSilk<string, string>
declare const UserSilk: GraphQLSilk<{ id: string }, { id: string }>

// the registry
assertType<Equal<RegisteredContext, AppContext>>()
assertType<Equal<ResolverPayload["context"], AppContext>>()

// an explicit type argument still wins
interface OtherContext {
  other: number
}
assertType<Equal<ResolverPayload<OtherContext>["context"], OtherContext>>()
assertType<Equal<ReturnType<typeof useContext<OtherContext>>, OtherContext>>()

// useContext() without a type argument
const context = useContext()
assertType<Equal<typeof context, AppContext>>()
const userIdFromContext: string = context.userId

// inside the getter of createContext
const useCurrentUserId = createContext(() => useContext().userId)
assertType<Equal<ReturnType<typeof useCurrentUserId>, string>>()

export const helloResolver = resolver({
  hello: query(StringSilk).resolve((_input, payload) => {
    assertType<Equal<NonNullable<typeof payload>["context"], AppContext>>()
    // @ts-expect-error a property the registered context lacks
    payload?.context.missing
    return payload?.context.request.headers.get("Authorization") ?? "World"
  }),

  greet: mutation(StringSilk).resolve((_input, payload) => {
    assertType<Equal<NonNullable<typeof payload>["context"], AppContext>>()
    return payload?.context.userId ?? userIdFromContext
  }),

  tick: subscription(StringSilk)
    .subscribe(async function* (_input, payload) {
      assertType<Equal<NonNullable<typeof payload>["context"], AppContext>>()
      yield payload?.context.userId ?? ""
    })
    .resolve((value, _input, payload) => {
      assertType<Equal<NonNullable<typeof payload>["context"], AppContext>>()
      return value
    }),
})

export const userResolver = resolver.of(UserSilk, {
  name: field(StringSilk).resolve((user, _input, payload) => {
    assertType<Equal<NonNullable<typeof payload>["context"], AppContext>>()
    return user.id
  }),

  nickname: field(StringSilk).load((users, _input, payloads) => {
    for (const payload of payloads) {
      assertType<Equal<NonNullable<typeof payload>["context"], AppContext>>()
    }
    return users.map((user) => user.id)
  }),
})

export const logMiddleware: Middleware = ({ next, payload }) => {
  assertType<Equal<NonNullable<typeof payload>["context"], AppContext>>()
  return next()
}
