import { colors } from "../theme";
import { SANS, SERIF } from "../fonts";
import {
  BrandLockup,
  PaperCanvas,
} from "../recognition-recall/components/EditorialSystem";
import {
  DinnerAlreadySet,
  ShoppingBag,
  grammarColors,
} from "./components/GrammarSystem";

export const NeedntHaveThumbnail: React.FC = () => (
  <PaperCanvas name="Needn't have versus didn't need to thumbnail">
    <BrandLockup compact />
    <div
      style={{
        position: "absolute",
        left: 170,
        top: 300,
        width: 740,
        color: grammarColors.forest,
        fontFamily: SERIF,
        fontSize: 84,
        lineHeight: 1,
        fontWeight: 700,
        letterSpacing: -3,
        textAlign: "center",
      }}
    >
      NEEDN’T HAVE
    </div>
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 520,
        color: grammarColors.warmRed,
        fontFamily: SERIF,
        fontSize: 114,
        lineHeight: 1,
        fontWeight: 700,
        textAlign: "center",
      }}
    >
      ≠
    </div>
    <div
      style={{
        position: "absolute",
        left: 170,
        top: 730,
        width: 740,
        color: colors.ink,
        fontFamily: SERIF,
        fontSize: 77,
        lineHeight: 1,
        fontWeight: 700,
        letterSpacing: -2.8,
        textAlign: "center",
      }}
    >
      DIDN’T NEED TO
    </div>
    <div
      style={{
        position: "absolute",
        left: 220,
        top: 1030,
        width: 640,
        color: colors.inkSoft,
        fontFamily: SANS,
        fontSize: 48,
        lineHeight: 1.16,
        fontWeight: 700,
        textAlign: "center",
      }}
    >
      Do you know the difference?
    </div>
    <DinnerAlreadySet
      progress={1}
      style={{ left: 124, top: 1270, scale: 0.72 }}
    />
    <ShoppingBag
      progress={1}
      state="unspecified"
      style={{ right: 135, top: 1405, scale: 0.82 }}
    />
  </PaperCanvas>
);
