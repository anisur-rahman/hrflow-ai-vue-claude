import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";

import PromptInput from "./PromptInput.vue";
import AIResponse from "./AIResponse.vue";
import ModelSelector from "./ModelSelector.vue";

describe("PromptInput", () => {

    const mountInput = (props: { modelValue: string; loading: boolean }) =>
        mount(PromptInput, { props: { placeholder: "Ask...", ...props } });

    it("disables Generate Response when the message is empty", () => {
        const wrapper = mountInput({ modelValue: "   ", loading: false });

        expect(wrapper.get('button[type="submit"]').attributes("disabled")).toBeDefined();
    });

    it("emits submit when the form is submitted", async () => {
        const wrapper = mountInput({ modelValue: "Hello", loading: false });

        await wrapper.get("form").trigger("submit");

        expect(wrapper.emitted("submit")).toHaveLength(1);
    });

    it("shows the character count", () => {
        const wrapper = mountInput({ modelValue: "Hello", loading: false });

        expect(wrapper.text()).toContain("5 / 12000");
    });

    it("shows a Stop button while loading and emits stop", async () => {
        const wrapper = mountInput({ modelValue: "Hello", loading: true });

        const stop = wrapper.findAll("button").find(button => button.text() === "Stop");
        expect(stop).toBeDefined();

        await stop!.trigger("click");

        expect(wrapper.emitted("stop")).toHaveLength(1);
        expect(wrapper.get('button[type="submit"]').text()).toBe("Generating...");
    });

    it("hides the Stop button when not loading", () => {
        const wrapper = mountInput({ modelValue: "Hello", loading: false });

        expect(wrapper.findAll("button").some(button => button.text() === "Stop")).toBe(false);
    });
});

describe("AIResponse", () => {

    const result = {
        success: true,
        answer: "You can carry over 5 days [1].",
        model: "llama3.2 (local, Ollama)",
        usage: { input_tokens: 10, output_tokens: 5, total_tokens: 15 }
    };

    it("shows the model and token count when done", () => {
        const wrapper = mount(AIResponse, { props: { result, state: "done" } });

        expect(wrapper.text()).toContain("Model: llama3.2 (local, Ollama)");
        expect(wrapper.text()).toContain("Tokens: 15");
    });

    it("shows a streaming cursor and disables Copy while streaming", () => {
        const wrapper = mount(AIResponse, { props: { result, state: "streaming" } });

        expect(wrapper.get(".response-text").classes()).toContain("streaming");
        expect(wrapper.text()).toContain("Generating...");
        expect(wrapper.get("button").attributes("disabled")).toBeDefined();
    });

    it("says when the answer was stopped", () => {
        const wrapper = mount(AIResponse, { props: { result, state: "stopped" } });

        expect(wrapper.text()).toContain("Stopped by user");
        expect(wrapper.text()).not.toContain("Model:");
    });

    it("lists sources with their match score", () => {
        const sources = [
            { number: 1, documentId: "leave", title: "Leave Policy", section: "Carrying over", score: 0.909, content: "Up to 5 days." },
            { number: 2, documentId: "leave", title: "Leave Policy", section: "Sick leave", score: 0.761, content: "Up to 10 days." }
        ];

        const wrapper = mount(AIResponse, { props: { result: { ...result, sources }, state: "done" } });

        const items = wrapper.findAll(".source summary").map(item => item.text().replace(/\s+/g, " "));
        expect(items).toEqual([
            "[1] Leave Policy › Carrying over 91% match",
            "[2] Leave Policy › Sick leave 76% match"
        ]);
        expect(wrapper.find(".source-content").text()).toBe("Up to 5 days.");
    });

    it("shows no Sources section without sources", () => {
        const wrapper = mount(AIResponse, { props: { result, state: "done" } });

        expect(wrapper.find(".sources").exists()).toBe(false);
    });

    it("renders model output as text, not HTML", () => {
        const wrapper = mount(AIResponse, {
            props: { result: { ...result, answer: "<img src=x onerror=alert(1)>" }, state: "done" }
        });

        expect(wrapper.find(".response-text img").exists()).toBe(false);
        expect(wrapper.get(".response-text").text()).toBe("<img src=x onerror=alert(1)>");
    });
});

describe("ModelSelector", () => {

    const models = [
        { id: "llama3.2:latest", label: "llama3.2:latest (3.2B)" },
        { id: "qwen2.5:1.5b", label: "qwen2.5:1.5b (1.5B)" }
    ];

    it("lists the models and shows the provider", () => {
        const wrapper = mount(ModelSelector, {
            props: { modelValue: "llama3.2:latest", provider: "ollama", models, disabled: false, error: "" }
        });

        expect(wrapper.findAll("option").map(option => option.text())).toEqual(models.map(m => m.label));
        expect(wrapper.get(".provider-badge").text()).toBe("Ollama · local, free");
    });

    it("marks the Claude provider as paid", () => {
        const wrapper = mount(ModelSelector, {
            props: { modelValue: "", provider: "claude", models: [], disabled: false, error: "" }
        });

        expect(wrapper.get(".provider-badge").text()).toBe("Claude API · paid");
    });

    it("updates the chosen model", async () => {
        const wrapper = mount(ModelSelector, {
            props: { modelValue: "llama3.2:latest", provider: "ollama", models, disabled: false, error: "" }
        });

        await wrapper.get("select").setValue("qwen2.5:1.5b");

        expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["qwen2.5:1.5b"]);
    });

    it("is disabled while an answer is streaming", () => {
        const wrapper = mount(ModelSelector, {
            props: { modelValue: "llama3.2:latest", provider: "ollama", models, disabled: true, error: "" }
        });

        expect(wrapper.get("select").attributes("disabled")).toBeDefined();
    });

    it("shows an error message", () => {
        const wrapper = mount(ModelSelector, {
            props: { modelValue: "", provider: null, models: [], disabled: false, error: "Ollama is not running." }
        });

        expect(wrapper.get(".model-error").text()).toBe("Ollama is not running.");
    });
});
