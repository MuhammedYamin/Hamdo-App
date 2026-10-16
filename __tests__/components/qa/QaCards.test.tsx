jest.mock('react-native-haptic-feedback', () => ({
  __esModule: true,
  default: {
    trigger: jest.fn(),
    stop: jest.fn(),
  },
}));

import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import { QaFeedCard } from "../../../src/components/qa/QaFeedCard";
import { QaMyQuestionCard } from "../../../src/components/qa/QaMyQuestionCard";
import type {
  QaQuestionSummary,
  QaMyQuestionItem,
} from "../../../src/types/qa.types";

const feedQuestion: QaQuestionSummary = {
  id: "q1",
  askerAlias: "Talib #482193",
  body: "Is it permissible to pray while seated?",
  createdAt: "2026-10-16T10:00:00.000Z",
  answeredAt: "2026-10-16T14:30:00.000Z",
  answer: {
    id: "a1",
    body: "Yes, if you are unable to stand…",
    scholar: {
      id: "s1",
      name: "Ibn Kathir",
      avatarUrl: null,
      isVerified: true,
    },
    createdAt: "2026-10-16T14:30:00.000Z",
    updatedAt: "2026-10-16T14:30:00.000Z",
  },
  isOwnQuestion: false,
};

const myQuestionAnswered: QaMyQuestionItem = {
  id: "q1",
  askerAlias: "Talib #482193",
  body: "Is it permissible to pray while seated?",
  status: "ANSWERED",
  createdAt: "2026-10-16T10:00:00.000Z",
  answeredAt: "2026-10-16T14:30:00.000Z",
  answerScholarName: "Ibn Kathir",
  answerBody: "Yes, if you are unable to stand…",
};

const myQuestionOpen: QaMyQuestionItem = {
  ...myQuestionAnswered,
  status: "OPEN",
  answeredAt: null,
  answerScholarName: null,
  answerBody: null,
};

// ─────────────────────────────────────────────
describe("QaFeedCard", () => {
  it("renders alias, body, and scholar name", async () => {
    const { getByText } = await render(
      <QaFeedCard question={feedQuestion} onPress={() => {}} />,
    );
    expect(getByText("Talib #482193")).toBeTruthy();
    expect(
      getByText("Is it permissible to pray while seated?"),
    ).toBeTruthy();
    expect(getByText("Ibn Kathir")).toBeTruthy();
  });

  it("shows 'Your question' when isOwnQuestion is true", async () => {
    const { getByText } = await render(
      <QaFeedCard
        question={{ ...feedQuestion, isOwnQuestion: true }}
        onPress={() => {}}
      />,
    );
    expect(getByText("Your question")).toBeTruthy();
  });

  it("calls onPress when tapped", async () => {
    const onPress = jest.fn();
    const { getByText } = await render(
      <QaFeedCard question={feedQuestion} onPress={onPress} />,
    );
    await fireEvent.press(
      getByText("Is it permissible to pray while seated?"),
    );
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

// ─────────────────────────────────────────────
describe("QaMyQuestionCard", () => {
  it("renders alias, body, status chip, and scholar when answered", async () => {
    const { getByText } = await render(
      <QaMyQuestionCard question={myQuestionAnswered} onPress={() => {}} />,
    );
    expect(getByText("Talib #482193")).toBeTruthy();
    expect(getByText("Your question")).toBeTruthy();
    expect(getByText("ANSWERED")).toBeTruthy();
    expect(getByText("Ibn Kathir")).toBeTruthy();
  });

  it("renders 'Awaiting scholar' when unanswered", async () => {
    const { getByText } = await render(
      <QaMyQuestionCard question={myQuestionOpen} onPress={() => {}} />,
    );
    expect(getByText("OPEN")).toBeTruthy();
    expect(getByText("Awaiting scholar")).toBeTruthy();
  });

  it("calls onPress when tapped", async () => {
    const onPress = jest.fn();
    const { getByText } = await render(
      <QaMyQuestionCard question={myQuestionAnswered} onPress={onPress} />,
    );
    await fireEvent.press(
      getByText("Is it permissible to pray while seated?"),
    );
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
