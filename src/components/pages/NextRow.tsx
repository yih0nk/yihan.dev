import Image from 'next/image'
import Link from 'next/link'

interface Props {
  /** Where "all …" goes, and what it says. */
  back: { href: string; label: string }
  kicker: string
  href: string
  title: string
  line: string
  image?: string
  /** A cut-out picture that leans over the edge instead of filling it. */
  cut?: boolean
}

/** The foot of a project or post: a way back to the list, and the next one in a small row. */
export default function NextRow({ back, kicker, href, title, line, image, cut }: Props) {
  return (
    <nav className="nx" aria-label="where next">
      <p className="back">
        <Link href={back.href}>← {back.label}</Link>
      </p>
      <Link className="nrow" href={href}>
        <span className="w">
          <i className="tag">{kicker}</i>
          <b>{title}</b>
          <span>{line}</span>
        </span>
        {image && <Image src={image} alt="" width={352} height={202} sizes="176px" className={cut ? 'cut' : undefined} />}
      </Link>
    </nav>
  )
}
