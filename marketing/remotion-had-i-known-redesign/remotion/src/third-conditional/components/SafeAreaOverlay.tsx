import { Interactive } from "remotion";
import { SANS } from "../../fonts";

export const SafeAreaOverlay: React.FC<{ show: boolean }> = ({ show }) =>
  show ? (
    <Interactive.Div
      name="Exact TikTok safe-area review overlay"
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 100,
        pointerEvents: "none",
        fontFamily: SANS,
      }}
    >
      <div style={{ position: "absolute", inset: "0 0 1760px", backgroundColor: "rgba(168,84,72,0.14)" }} />
      <div style={{ position: "absolute", left: 0, top: 160, width: 80, height: 1480, backgroundColor: "rgba(168,84,72,0.14)" }} />
      <div style={{ position: "absolute", left: 860, top: 160, width: 220, height: 1480, backgroundColor: "rgba(168,84,72,0.14)" }} />
      <div style={{ position: "absolute", inset: "1640px 0 0", backgroundColor: "rgba(168,84,72,0.14)" }} />
      <div
        style={{
          position: "absolute",
          left: 80,
          top: 160,
          width: 780,
          height: 1480,
          border: "3px dashed rgba(93,112,82,0.78)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 96,
          top: 176,
          color: "#5D7052",
          fontSize: 18,
          fontWeight: 900,
          letterSpacing: 1.5,
        }}
      >
        ESSENTIAL CONTENT SAFE AREA
      </div>
    </Interactive.Div>
  ) : null;
