import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { Monogram } from "@/components/brand";

export const alt = "Parth Panchal · Full-Stack Developer · Beyond the Code";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const studio = await sharp(join(process.cwd(), "public", "studio-preview.webp"))
    .extract({ left: 18, top: 0, width: 836, height: 747 })
    .resize({ width: 800 })
    .png()
    .toBuffer();
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        position: "relative",
        background: "radial-gradient(ellipse at 80% 42%, #332847, #100e18 58%, #0a0a10 91%)",
        color: "#f1efea",
      }}
    >
      {/* The artwork is the original procedural studio render. The image response embeds it at build time. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`data:image/png;base64,${studio.toString("base64")}`}
        alt=""
        width={760}
        height={524}
        style={{ position: "absolute", top: 72, right: -29, objectFit: "contain" }}
      />
      <Monogram
        style={{
          position: "absolute",
          right: 62,
          top: 47,
          width: 65,
          height: 50,
          color: "#d6c1f5",
        }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          paddingLeft: 73,
          height: "100%",
        }}
      >
        <p style={{ fontSize: 21, letterSpacing: 3.5, color: "#cfbce5", margin: "0 0 26px" }}>
          FULL-STACK DEVELOPER
        </p>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 102,
            lineHeight: 0.91,
            letterSpacing: -6,
            fontWeight: 700,
          }}
        >
          <span>Parth</span>
          <span style={{ color: "#dcbee9" }}>Panchal.</span>
        </div>
        <p style={{ margin: "24px 0 0", fontSize: 37, fontStyle: "italic", color: "#f0d4c7" }}>
          Beyond the Code.
        </p>
        <p style={{ margin: "20px 0 0", fontSize: 19, color: "#c4bed1" }}>Ahmedabad, India</p>
      </div>
    </div>,
    size,
  );
}
