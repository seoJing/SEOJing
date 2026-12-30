import type { Meta, StoryObj } from "@storybook/react";
import { IoAdd, IoClose, IoHeart, IoSearch, IoSettings } from "react-icons/io5";
import { IconButton } from "./icon-button";

const meta: Meta<typeof IconButton> = {
  title: "Components/IconButton",
  component: IconButton,
  argTypes: {
    size: { control: "select", options: ["sm", "md", "lg"] },
    variant: { control: "select", options: ["solid", "outline", "ghost"] },
    disabled: { control: "boolean" },
  },
};

export default meta;
type Story = StoryObj<typeof IconButton>;

export const Default: Story = {
  args: {
    size: "md",
    variant: "solid",
    children: <IoAdd />,
    "aria-label": "추가",
  },
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
      <IconButton aria-label="추가" size="sm">
        <IoAdd />
      </IconButton>
      <IconButton aria-label="추가" size="md">
        <IoAdd />
      </IconButton>
      <IconButton aria-label="추가" size="lg">
        <IoAdd />
      </IconButton>
    </div>
  ),
};

export const Solid: Story = {
  render: () => (
    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
      <IconButton aria-label="검색" variant="solid">
        <IoSearch />
      </IconButton>
      <IconButton aria-label="좋아요" variant="solid">
        <IoHeart />
      </IconButton>
      <IconButton aria-label="설정" variant="solid">
        <IoSettings />
      </IconButton>
      <IconButton aria-label="닫기" variant="solid">
        <IoClose />
      </IconButton>
    </div>
  ),
};

export const Outline: Story = {
  render: () => (
    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
      <IconButton aria-label="검색" variant="outline">
        <IoSearch />
      </IconButton>
      <IconButton aria-label="좋아요" variant="outline">
        <IoHeart />
      </IconButton>
      <IconButton aria-label="설정" variant="outline">
        <IoSettings />
      </IconButton>
      <IconButton aria-label="닫기" variant="outline">
        <IoClose />
      </IconButton>
    </div>
  ),
};

export const Ghost: Story = {
  render: () => (
    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
      <IconButton aria-label="검색" variant="ghost">
        <IoSearch />
      </IconButton>
      <IconButton aria-label="좋아요" variant="ghost">
        <IoHeart />
      </IconButton>
      <IconButton aria-label="설정" variant="ghost">
        <IoSettings />
      </IconButton>
      <IconButton aria-label="닫기" variant="ghost">
        <IoClose />
      </IconButton>
    </div>
  ),
};

export const Disabled: Story = {
  render: () => (
    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
      <IconButton aria-label="추가" variant="solid" disabled>
        <IoAdd />
      </IconButton>
      <IconButton aria-label="추가" variant="outline" disabled>
        <IoAdd />
      </IconButton>
      <IconButton aria-label="추가" variant="ghost" disabled>
        <IoAdd />
      </IconButton>
    </div>
  ),
};
