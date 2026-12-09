import "@/test/next-navigation";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { buildPreferenceDrafts } from "@/lib/onboarding";
import { PreferenceCard } from "./preference-card";
import { BasicInfoStep } from "./steps/basic-info-step";
import { BoundariesStep } from "./steps/boundaries-step";
import { STEP_FORM_ID } from "@/hooks/use-step-form";
import { PREFERENCE_META } from "@/constants/options";
const submitButton = () => (<button type="submit" form={STEP_FORM_ID}>
    Continue
  </button>);
describe("BasicInfoStep", () => {
    it("blocks Continue until required fields are valid", async () => {
        const onSubmit = vi.fn().mockResolvedValue(undefined);
        const user = userEvent.setup();
        render(<><BasicInfoStep defaultValues={{}} onSubmit={onSubmit}/>{submitButton()}</>);
        await user.click(screen.getByRole("button", { name: "Continue" }));
        expect(await screen.findByText("Enter your age")).toBeInTheDocument();
        expect(screen.getByText("Tell us what you do")).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();
        await user.type(screen.getByLabelText("Age"), "17");
        await user.click(screen.getByRole("button", { name: "Continue" }));
        expect(await screen.findByText("You must be at least 18")).toBeInTheDocument();
    });
    it("restores saved answers (Back navigation) and submits valid values", async () => {
        const onSubmit = vi.fn().mockResolvedValue(undefined);
        const user = userEvent.setup();
        render(<>
        <BasicInfoStep defaultValues={{ age: 27, occupation: "Designer", gender: "female", foodPreference: "vegan" }} onSubmit={onSubmit}/>
        {submitButton()}
      </>);
        expect(screen.getByLabelText("Occupation")).toHaveValue("Designer");
        expect(screen.getByRole("radio", { name: "Vegan" })).toBeChecked();
        await user.click(screen.getByRole("button", { name: "Continue" }));
        await waitFor(() => expect(onSubmit).toHaveBeenCalled());
        expect(onSubmit.mock.calls[0][0]).toMatchObject({ age: 27, occupation: "Designer", gender: "female", foodPreference: "vegan", companyName: "", bio: "" });
    });
    it("maps API field errors back onto inputs", async () => {
        const onSubmit = vi.fn().mockRejectedValue(new ApiError(422, "VALIDATION_ERROR", "Validation failed", [{ field: "age", message: "You must be at least 18" }]));
        const user = userEvent.setup();
        render(<><BasicInfoStep defaultValues={{ age: 27, occupation: "x", gender: "male", foodPreference: "jain" }} onSubmit={onSubmit}/>{submitButton()}</>);
        await user.click(screen.getByRole("button", { name: "Continue" }));
        expect(await screen.findByText("You must be at least 18")).toBeInTheDocument();
        expect(screen.getByLabelText("Age")).toHaveAttribute("aria-invalid", "true");
    });
    it("reports dirty state for the unsaved-changes guard", async () => {
        const onDirtyChange = vi.fn();
        const user = userEvent.setup();
        render(<BasicInfoStep defaultValues={{}} onSubmit={vi.fn()} onDirtyChange={onDirtyChange}/>);
        await user.type(screen.getByLabelText("Occupation"), "Chef");
        await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));
    });
});
describe("Boundaries", () => {
    it("requires at least three preferences", async () => {
        const onSubmit = vi.fn();
        const user = userEvent.setup();
        const drafts = buildPreferenceDrafts({}, []).map((d) => ({ ...d, enabled: false }));
        render(<><BoundariesStep lockedKeys={[]} defaultValues={{ preferences: drafts }} onSubmit={onSubmit}/>{submitButton()}</>);
        await user.click(screen.getByRole("button", { name: "Continue" }));
        expect(await screen.findByText("Choose at least 3 preferences that matter to you")).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();
    });
    it("PreferenceCard: non-negotiable forces very important; locked cards can't be switched off", async () => {
        const onChange = vi.fn();
        const user = userEvent.setup();
        const meta = PREFERENCE_META.find((m) => m.key === "smoking_habit");
        render(<PreferenceCard meta={meta} locked draft={{ key: "smoking_habit", enabled: true, value: ["never"], importanceLevel: "important", isNonNegotiable: false }} onChange={onChange}/>);
        expect(screen.getByRole("switch", { name: "Smoking: matters to me" })).toBeDisabled();
        await user.click(screen.getByRole("switch", { name: "Smoking: non-negotiable" }));
        expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ isNonNegotiable: true, importanceLevel: "very_important" }));
    });
});
