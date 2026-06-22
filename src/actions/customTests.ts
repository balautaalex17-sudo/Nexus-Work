"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { safeActionError } from "@/lib/errors";
import { customTestDefinitionSchema, type CustomTestDefinition } from "@/lib/mock/types";

const saveSchema = z.object({
  name: z.string().trim().min(1).max(80),
  definition: customTestDefinitionSchema,
});

export interface SavedCustomTest {
  id: string;
  name: string;
  definition: CustomTestDefinition;
}

async function userId(supabase: Awaited<ReturnType<typeof createClient>>): Promise<string | null> {
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
}

export async function saveCustomTestAction(input: {
  name: string;
  definition: CustomTestDefinition;
}): Promise<{ id: string } | { error: string }> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { error: "Give the test a name and at least one part." };
  try {
    const supabase = await createClient();
    const uid = await userId(supabase);
    if (!uid) return { error: "Unauthorized" };

    const { data, error } = await supabase
      .from("custom_tests")
      .insert({ user_id: uid, name: parsed.data.name, definition: parsed.data.definition })
      .select("id")
      .single();
    if (error) return { error: safeActionError(error, "Could not save the test.") };

    revalidatePath("/practice/builder");
    return { id: data.id as string };
  } catch (error) {
    return { error: safeActionError(error, "Could not save the test. Try again.") };
  }
}

export async function listCustomTestsAction(): Promise<
  { tests: SavedCustomTest[] } | { error: string }
> {
  try {
    const supabase = await createClient();
    const uid = await userId(supabase);
    if (!uid) return { error: "Unauthorized" };

    const { data, error } = await supabase
      .from("custom_tests")
      .select("id, name, definition")
      .eq("user_id", uid)
      .order("created_at", { ascending: false });
    if (error) return { error: safeActionError(error, "Could not load saved tests.") };

    const tests: SavedCustomTest[] = [];
    for (const row of data ?? []) {
      const def = customTestDefinitionSchema.safeParse(row.definition);
      if (def.success) {
        tests.push({ id: row.id as string, name: row.name as string, definition: def.data });
      }
    }
    return { tests };
  } catch (error) {
    return { error: safeActionError(error, "Could not load saved tests.") };
  }
}

export async function deleteCustomTestAction(input: {
  id: string;
}): Promise<{ ok: boolean } | { error: string }> {
  const id = String(input.id ?? "").trim();
  if (!id) return { error: "Invalid test." };
  try {
    const supabase = await createClient();
    const uid = await userId(supabase);
    if (!uid) return { error: "Unauthorized" };

    const { error } = await supabase
      .from("custom_tests")
      .delete()
      .eq("id", id)
      .eq("user_id", uid);
    if (error) return { error: safeActionError(error, "Could not delete the test.") };

    revalidatePath("/practice/builder");
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not delete the test. Try again.") };
  }
}
