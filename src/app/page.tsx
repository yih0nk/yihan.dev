import type { Metadata } from "next";

import Home from "@/components/home/Home";
import JsonLd from "@/components/seo/JsonLd";
import { EDUCATION } from "@/lib/experience";
import { CURRENT_ROLE, SEEKING, STRENGTHS } from "@/lib/recruiting";
import { EMAIL, SITE_DESCRIPTION, SITE_NAME, SITE_URL, SOCIALS } from "@/lib/site";
import { getInitialNowPlaying } from "@/lib/spotify";
import { FONTS } from "@/styles/tokens";

/** seconds: puts the playing track in the first HTML while the page stays a cached static file */
export const revalidate = 10;

/** this file must stay a server component: a client component cannot export metadata */
export const metadata: Metadata = {
  title: "Yihan Hong",
  // no description: inheriting SITE_DESCRIPTION keeps the meta tag and the OG card in agreement
  alternates: { canonical: "/" },
};

// the "@id" values are stable identifiers: post and project JSON-LD point their author at #person
const profileLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "@id": `${SITE_URL}/#profile`,
  url: SITE_URL,
  name: SITE_NAME,
  mainEntity: {
    "@type": "Person",
    "@id": `${SITE_URL}/#person`,
    name: SITE_NAME,
    url: SITE_URL,
    email: `mailto:${EMAIL}`,
    description: SITE_DESCRIPTION,
    image: `${SITE_URL}/images/pfp.jpg`,
    sameAs: SOCIALS,
    // only while a role is current: a finished internship is not an employer
    ...(CURRENT_ROLE ? { jobTitle: CURRENT_ROLE.title, worksFor: { "@type": "Organization", name: CURRENT_ROLE.org } } : {}),
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "University of Southern California",
      url: "https://www.usc.edu",
    },
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "degree",
      name: EDUCATION.title,
    },
    seeks: { "@type": "Demand", description: SEEKING },
    knowsAbout: STRENGTHS,
  },
};

export default async function HomePage() {
  const nowPlaying = await getInitialNowPlaying();

  return (
    <>
      <JsonLd data={profileLd} />
      <Home font={FONTS.display} nowPlaying={nowPlaying} />
    </>
  );
}
