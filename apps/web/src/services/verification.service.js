import { apiRequest } from "@/lib/api/client";
import { myVerificationSchema } from "@/schemas/trust";

export async function getMyVerification(signal) {
  const { data } = await apiRequest("/v1/verification/me", {
    schema: myVerificationSchema,
    signal,
  });
  return data;
}

export async function submitVerification({ documentType, file }) {
  const form = new FormData();
  form.append("documentType", documentType);
  form.append("document", file);
  const { data } = await apiRequest("/v1/verification/submit", {
    method: "POST",
    body: form,
    schema: myVerificationSchema,
  });
  return data;
}

export async function resubmitVerification({ documentType, file }) {
  const form = new FormData();
  form.append("documentType", documentType);
  form.append("document", file);
  const { data } = await apiRequest("/v1/verification/resubmit", {
    method: "POST",
    body: form,
    schema: myVerificationSchema,
  });
  return data;
}
