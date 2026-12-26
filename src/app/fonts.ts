import { Instrument_Serif, Source_Code_Pro } from "next/font/google";
import localFont from "next/font/local";

/** next/font owns --font-*-face; sharing a name with the theme token would collide on <html> */
export const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-display-face",
  fallback: ["Georgia", "serif"],
});

export const mono = Source_Code_Pro({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  display: "swap",
  variable: "--font-mono-face",
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
});

export const body = localFont({
  src: "../../public/fonts/GeneralSans-Variable.woff2",
  // a weight range: the file is a variable font
  weight: "200 700",
  display: "swap",
  variable: "--font-body-face",
  // tokens.ts asks for this face by name; without it pages fall back to the system sans
  declarations: [{ prop: "font-family", value: '"General Sans"' }],
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
});
