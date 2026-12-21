import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { Monogram } from "@/components/brand";

export const alt = "Parth Panchal · Full-Stack Developer · Beyond the Code";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const studio = await sharp(join(process.cwd(), "public", "studio-preview.webp"))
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
        background: "radial-gradient(ellipse at 80% 42%, #343940, #15191c 58%, #090b0d 91%)",
        color: "#f3efe8",
      }}
    >
      {/* The artwork is the original procedural studio render. The image response embeds it at build time. */}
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
          color: "#e7c38d",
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
        <p style={{ fontSize: 21, letterSpacing: 3.5, color: "#c0c3c4", margin: "0 0 26px" }}>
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
          <span style={{ color: "#f3efe8" }}>Panchal.</span>
        </div>
        <p style={{ margin: "24px 0 0", fontSize: 37, fontStyle: "italic", color: "#e7c38d" }}>
          Beyond the Code.
        </p>
        <p style={{ margin: "20px 0 0", fontSize: 19, color: "#b1b3b5" }}>Ahmedabad, India</p>
      </div>
    </div>,
    size,
  );
}
