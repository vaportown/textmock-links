export type Line = { readonly by: string; readonly text: string };
export type Options = { readonly dark?: boolean; readonly clock?: string };
export type View = { reader: string; contact: string; url: string };
export type Conversation = Options & {
  readonly name: string;
  readonly messages: readonly { readonly from: "me" | "them"; readonly text: string }[];
};
export const LIMITS: Readonly<{
  inputBytes: number; documentBytes: number; fragment: number;
  messages: number; text: number; name: number; clock: number;
}>;
/** Normalize and check a two-person dialogue in plain text or JSON. */
export function parseScript(source: string): Line[];
/** Return each person's view, in the order the speakers first appear. */
export function twoSides(script: string | readonly Line[], options?: Options): [View, View];
/** Build one view when the caller already knows who sends each message. */
export function encodeLink(input: Conversation): string;
