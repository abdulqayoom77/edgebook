export type TagColor =
  | "blue"
  | "green"
  | "red"
  | "amber"
  | "purple"
  | "cyan"
  | "pink"
  | "gray";

export const TAG_COLORS: TagColor[] = [
  "blue",
  "green",
  "red",
  "amber",
  "purple",
  "cyan",
  "pink",
  "gray",
];

export interface CustomTag {
  id: string;
  name: string;
  category: string;
  color: TagColor;
  createdAt: string;
  updatedAt: string;
}