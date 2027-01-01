import type { Metadata } from "next";
import "@fontsource-variable/gabarito";
import "@fontsource-variable/nunito-sans";
import { SavedLook } from "@/components/look/saved-look";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "WellAnswered",
    template: "%s | WellAnswered",
  },
  description: "Talk in interviews like you talk to friends. Spoken practice for students and working professionals.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below may change this element before React sees it.
    <html lang="en" suppressHydrationWarning>
      <head>
        <SavedLook />
      </head>
      <body>{children}</body>
    </html>
  );
}
