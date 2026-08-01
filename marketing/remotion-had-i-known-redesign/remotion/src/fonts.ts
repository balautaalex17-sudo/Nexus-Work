import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const SERIF = "Fraunces Nexas";
export const SANS = "Nunito Nexas";

await Promise.all([
  loadFont({
    family: SERIF,
    url: staticFile("fonts/Fraunces.ttf"),
    weight: "400",
  }),
  loadFont({
    family: SERIF,
    url: staticFile("fonts/Fraunces.ttf"),
    weight: "700",
  }),
  loadFont({
    family: SANS,
    url: staticFile("fonts/Nunito.ttf"),
    weight: "400",
  }),
  loadFont({
    family: SANS,
    url: staticFile("fonts/Nunito.ttf"),
    weight: "700",
  }),
]);
