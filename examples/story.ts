import { twoSides, type Line } from "@vaportown/textmock-links";

const scene: Line[] = [
  { by: "Jo", text: "What are you doing?" },
  { by: "Kit", text: "Negotiating with the cat." }
];

for (const view of twoSides(scene, { dark: true })) {
  console.log(view.reader, view.url);
}
