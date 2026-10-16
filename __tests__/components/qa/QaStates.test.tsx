import React from "react";
import { render } from "@testing-library/react-native";
import { QaEmptyState } from "../../../src/components/qa/QaEmptyState";
import { QaLoadingState } from "../../../src/components/qa/QaLoadingState";

describe("QaEmptyState", () => {
  it("feed mode shows 'No answered questions yet'", async () => {
    const { getByText } = await render(<QaEmptyState mode="feed" />);
    expect(getByText("No answered questions yet")).toBeTruthy();
  });

  it("search mode shows 'No results'", async () => {
    const { getByText } = await render(<QaEmptyState mode="search" />);
    expect(getByText("No results")).toBeTruthy();
  });

  it("mine mode shows 'You haven't asked anything yet'", async () => {
    const { getByText } = await render(<QaEmptyState mode="mine" />);
    expect(getByText("You haven't asked anything yet")).toBeTruthy();
  });
});

describe("QaLoadingState", () => {
  it("renders without crashing", async () => {
    const { toJSON } = await render(<QaLoadingState />);
    expect(toJSON()).toBeTruthy();
  });
});
