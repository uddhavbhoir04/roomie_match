import { ImageResponse } from "next/og";

export const alt = "RoomieMatch — Find your space. Match your lifestyle.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#FFF9F4",
          padding: 72,
          color: "#20243A",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 40, fontWeight: 800 }}>
          <div style={{ width: 64, height: 64, borderRadius: 20, background: "#FF7058" }} />
          RoomieMatch
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, maxWidth: 950 }}>
            Your next roommate should match your lifestyle.
          </div>
          <div style={{ fontSize: 32, color: "#646879" }}>
            Find your space. Match your lifestyle. · Launching in Mumbai
          </div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {["Sleep schedule", "Cleaning", "Budget", "Smoking", "Guests"].map((t) => (
            <div
              key={t}
              style={{ display: "flex", padding: "10px 22px", borderRadius: 999, background: "#EFEAFD", color: "#5B47C4", fontSize: 26 }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
