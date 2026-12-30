import type { Preview } from "@storybook/react";
import "@app/design-system/styles.css";
import "@app/design-system/fonts.css";
import { seojingTokens } from "@app/design-system/tokens";
import "./storybook.css";

const preview: Preview = {
  parameters: {
    layout: "centered",
    backgrounds: {
      default: "light",
      values: [
        { name: "light", value: seojingTokens.colors.page },
        { name: "dark", value: seojingTokens.darkColors.page },
        { name: "paper-light", value: seojingTokens.colors.paperLight },
        { name: "paper-dark", value: seojingTokens.colors.paperDark },
      ],
    },
  },
};

export default preview;
