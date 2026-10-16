import React from "react";
import { render } from "@testing-library/react-native";
import { QaStatusChip } from "../../../src/components/qa/QaStatusChip";
import { QaAliasChip } from "../../../src/components/qa/QaAliasChip";
import type { QaStatus } from "../../../src/types/qa.types";

describe("QaStatusChip", () => {
  const cases: Array<[QaStatus, string]> = [
    ["OPEN", "OPEN"],
    ["CLAIMED", "IN PROGRESS"],
    ["ANSWERED", "ANSWERED"],
    ["CLOSED", "CLOSED"],
  ];

  it.each(cases)("renders '%s' as %s", async (status, label) => {
    const { getByText } = await render(<QaStatusChip status={status} />);
    expect(getByText(label)).toBeTruthy();
  });
});

describe("QaAliasChip", () => {
  it("renders the alias", async () => {
    const { getByText } = await render(<QaAliasChip alias="Talib #482193" />);
    expect(getByText("Talib #482193")).toBeTruthy();
  });

  it("does not show 'Your question' by default", async () => {
    const { queryByText } = await render(<QaAliasChip alias="Talib #482193" />);
    expect(queryByText("Your question")).toBeNull();
  });

  it("shows 'Your question' tag when isOwn is true", async () => {
    const { getByText } = await render(
      <QaAliasChip alias="Talib #482193" isOwn />,
    );
    expect(getByText("Your question")).toBeTruthy();
    expect(getByText("Talib #482193")).toBeTruthy();
  });
});
