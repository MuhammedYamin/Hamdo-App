import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import { QaReportDialog } from "../../../src/components/qa/QaReportDialog";

const baseProps = {
  visible: true,
  isSubmitting: false,
  onClose: jest.fn(),
  onSubmit: jest.fn(),
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe("QaReportDialog", () => {
  it("renders reason chips when visible", async () => {
    const { getByText } = await render(<QaReportDialog {...baseProps} />);
    expect(getByText("Spam")).toBeTruthy();
    expect(getByText("Abuse")).toBeTruthy();
    expect(getByText("Off topic")).toBeTruthy();
    expect(getByText("Personal info")).toBeTruthy();
    expect(getByText("Other")).toBeTruthy();
  });

  it("does not submit when no reason is selected", async () => {
    const { getByText } = await render(<QaReportDialog {...baseProps} />);
    await fireEvent.press(getByText("Report"));
    expect(baseProps.onSubmit).not.toHaveBeenCalled();
  });

  it("submits with the selected reason and no notes", async () => {
    const { getByText } = await render(<QaReportDialog {...baseProps} />);
    await fireEvent.press(getByText("Spam"));
    await fireEvent.press(getByText("Report"));
    expect(baseProps.onSubmit).toHaveBeenCalledWith("SPAM", undefined);
  });

  it("submits trimmed notes when provided", async () => {
    const onSubmit = jest.fn();
    const { getByText, getByPlaceholderText } = await render(
      <QaReportDialog {...baseProps} onSubmit={onSubmit} />,
    );
    await fireEvent.press(getByText("Abuse"));
    await fireEvent.changeText(
      getByPlaceholderText("Add more context (optional)"),
      "   duplicate of another post   ",
    );
    await fireEvent.press(getByText("Report"));
    expect(onSubmit).toHaveBeenCalledWith("ABUSE", "duplicate of another post");
  });

  it("omits notes when the trimmed value is empty", async () => {
    const onSubmit = jest.fn();
    const { getByText, getByPlaceholderText } = await render(
      <QaReportDialog {...baseProps} onSubmit={onSubmit} />,
    );
    await fireEvent.press(getByText("Other"));
    await fireEvent.changeText(
      getByPlaceholderText("Add more context (optional)"),
      "     ",
    );
    await fireEvent.press(getByText("Report"));
    expect(onSubmit).toHaveBeenCalledWith("OTHER", undefined);
  });

  it("calls onClose when Cancel is pressed", async () => {
    const { getByText } = await render(<QaReportDialog {...baseProps} />);
    await fireEvent.press(getByText("Cancel"));
    expect(baseProps.onClose).toHaveBeenCalledTimes(1);
  });

  it("caps notes at 2000 chars", async () => {
    const onSubmit = jest.fn();
    const { getByText, getByPlaceholderText } = await render(
      <QaReportDialog {...baseProps} onSubmit={onSubmit} />,
    );
    await fireEvent.press(getByText("Spam"));
    const long = "x".repeat(2500);
    await fireEvent.changeText(
      getByPlaceholderText("Add more context (optional)"),
      long,
    );
    await fireEvent.press(getByText("Report"));
    const call = onSubmit.mock.calls[0];
    expect((call[1] as string).length).toBe(2000);
  });

  it("does not fire submit while isSubmitting is true", async () => {
    const onSubmit = jest.fn();
    const { getByText, queryByText } = await render(
      <QaReportDialog {...baseProps} isSubmitting onSubmit={onSubmit} />,
    );
    // When submitting, the "Report" text is replaced with an ActivityIndicator
    expect(queryByText("Report")).toBeNull();
    // Cancel is disabled too — pressing it should not fire onClose
    await fireEvent.press(getByText("Cancel"));
    expect(baseProps.onClose).not.toHaveBeenCalled();
  });
});
