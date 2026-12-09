import { apiRequest } from "@/lib/api/client";
import { safetyGuidelinesSchema } from "@/schemas/trust";

export async function getSafetyGuidelines(signal) {
  const { data } = await apiRequest("/v1/safety/guidelines", {
    auth: false,
    schema: safetyGuidelinesSchema,
    signal,
  });
  return data.guidelines;
}
