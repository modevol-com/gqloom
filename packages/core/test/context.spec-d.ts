import { describe, expectTypeOf, it } from "vitest"
import { useContext } from "../src/context"
import type { RegisteredContext, ResolverPayload } from "../src/resolver"

describe("context type without a registration", () => {
  it("should keep the context of ResolverPayload as object", () => {
    expectTypeOf<RegisteredContext>().toEqualTypeOf<object>()
    expectTypeOf<ResolverPayload>().toEqualTypeOf<ResolverPayload<object>>()
  })

  it("should keep useContext() as object", () => {
    expectTypeOf(useContext()).toEqualTypeOf<object>()
    expectTypeOf(useContext<{ userId: string }>()).toEqualTypeOf<{
      userId: string
    }>()
  })
})
